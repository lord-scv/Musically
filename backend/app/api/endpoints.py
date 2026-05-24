import os
import uuid
import asyncio
from fastapi import APIRouter, BackgroundTasks, HTTPException, Response
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict

from backend.app.core.config import settings
from backend.app.ml.generate import MusicGenerator

router = APIRouter()

# In-memory job state store
jobs: Dict[str, Dict] = {}

# Initialize Music Generator (preloads model / latest checkpoints)
generator = MusicGenerator()

class GenerateRequest(BaseModel):
    genre: str = Field(default="classical", description="Genre of composition (classical, jazz, blues, ambient, lo-fi)")
    tempo: int = Field(default=120, ge=60, le=180, description="Tempo in beats per minute")
    key: str = Field(default="C", description="Key signature root note (C, D, E...)")
    mode: str = Field(default="major", description="Scale mode (major, minor, dorian, pentatonic)")
    length_bars: int = Field(default=16, ge=8, le=128, description="Length of the generation in musical bars")
    temperature: float = Field(default=1.0, ge=0.5, le=1.5, description="Sampling creativity index")
    seed: Optional[str] = Field(default=None, description="Optional seed string")

class GenerateResponse(BaseModel):
    job_id: str
    status: str
    estimated_seconds: float

class StatusResponse(BaseModel):
    job_id: str
    status: str
    midi_url: Optional[str] = None
    notes: Optional[List[Dict]] = None

async def run_generation_task(job_id: str, req: GenerateRequest):
    jobs[job_id]["status"] = "generating"
    
    try:
        # Run inference in a thread-pool since PyTorch forward passes are CPU/GPU bound
        loop = asyncio.get_running_loop()
        
        # 1. Autoregressive generate tokens
        tokens = await loop.run_in_executor(
            None,
            generator.generate,
            req.genre,
            req.tempo,
            req.key,
            req.mode,
            req.length_bars,
            req.temperature
        )
        
        # 2. Render tokens to MIDI bytes and JSON notes list
        midi_bytes, notes = await loop.run_in_executor(
            None,
            generator.tokens_to_midi,
            tokens,
            req.tempo
        )
        
        # 3. Write MIDI file to disk
        filename = f"{job_id}.mid"
        file_path = os.path.join(settings.OUTPUT_DIR, filename)
        with open(file_path, "wb") as f:
            f.write(midi_bytes)
            
        # 4. Save metadata to jobs database
        jobs[job_id].update({
            "status": "complete",
            "midi_url": f"/v1/download/{job_id}",
            "notes": notes,
            "filename": filename
        })
        
    except Exception as e:
        print(f"Generation error on job {job_id}: {e}")
        jobs[job_id].update({
            "status": "failed",
            "error": str(e)
        })

@router.post("/generate", response_model=GenerateResponse)
async def generate_music(req: GenerateRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())[:8] # Generate a compact ID
    
    jobs[job_id] = {
        "status": "queued",
        "genre": req.genre,
        "tempo": req.tempo,
        "key": req.key,
        "mode": req.mode,
        "length_bars": req.length_bars,
        "temperature": req.temperature,
    }
    
    # Enqueue background task
    background_tasks.add_task(run_generation_task, job_id, req)
    
    return GenerateResponse(
        job_id=job_id,
        status="queued",
        estimated_seconds=3.0
    )

@router.get("/status/{job_id}", response_model=StatusResponse)
async def get_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
        
    job = jobs[job_id]
    return StatusResponse(
        job_id=job_id,
        status=job["status"],
        midi_url=job.get("midi_url"),
        notes=job.get("notes")
    )

@router.get("/download/{job_id}")
async def download_midi(job_id: str):
    if job_id not in jobs or jobs[job_id]["status"] != "complete":
        raise HTTPException(status_code=404, detail="MIDI file not found or not generated yet")
        
    filename = jobs[job_id]["filename"]
    file_path = os.path.join(settings.OUTPUT_DIR, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File missing on disk")
        
    return FileResponse(
        path=file_path,
        media_type="audio/midi",
        filename=f"museai_{job_id}.mid"
    )

@router.get("/genres")
async def get_genres():
    return {
        "genres": [
            {"id": "classical", "display_name": "Classical Piano", "description": "Symmetrical harmonies and structured counterpoint in the style of Bach and Mozart."},
            {"id": "jazz", "display_name": "Smooth Jazz", "description": "7th and 9th chords, syncopated chord structures, and melodic swing intervals."},
            {"id": "blues", "display_name": "Chicago Blues", "description": "12-bar blues foundations with expressive minor pentatonic scale sequences."},
            {"id": "ambient", "display_name": "Ambient Space", "description": "Slow attack chords, spacious delays, and long sustained note environments."},
            {"id": "lo-fi", "display_name": "Lo-Fi Beats", "description": "Chill, jazzy melodies with soft dynamics and laid-back grooves."}
        ]
    }

@router.get("/health")
async def get_health():
    return {"status": "healthy", "service": "MuseAI Platform Backend"}
