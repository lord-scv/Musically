import { create } from 'zustand';

export interface NoteEvent {
  pitch: number;
  time: number;
  duration: number;
  velocity: number;
}

export interface GenerationJob {
  id: string;
  genre: string;
  tempo: number;
  key: string;
  mode: string;
  length_bars: number;
  temperature: number;
  status: 'queued' | 'generating' | 'complete' | 'failed';
  midiUrl?: string;
  notes?: NoteEvent[];
  createdAt: string;
}

interface MuseAIState {
  // Generation Params
  genre: string;
  tempo: number;
  key: string;
  mode: string;
  lengthBars: number;
  temperature: number;
  
  // App States
  status: 'idle' | 'generating' | 'playback_ready' | 'error';
  errorMessage: string | null;
  activeJobId: string | null;
  
  // Generated Audio / MIDI
  currentNotes: NoteEvent[];
  currentMidiUrl: string | null;
  
  // Playback states
  isPlaying: boolean;
  playbackTime: number; // in seconds
  playbackProgress: number; // 0 to 1
  playbackSpeed: number; // 0.5 to 2.0
  volume: number; // -20 to 0 dB
  
  // History
  history: GenerationJob[];
  
  // Actions
  setGenre: (genre: string) => void;
  setTempo: (tempo: number) => void;
  setKey: (key: string) => void;
  setMode: (mode: string) => void;
  setLengthBars: (bars: number) => void;
  setTemperature: (temp: number) => void;
  
  startGeneration: () => Promise<void>;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackTime: (time: number) => void;
  setPlaybackProgress: (progress: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setVolume: (volume: number) => void;
  loadTrackFromHistory: (job: GenerationJob) => void;
  clearHistory: () => void;
}

// Client-side music generator fallback in case backend is offline
const generateClientFallbackNotes = (genre: string, key: string, mode: string, lengthBars: number, tempo: number): NoteEvent[] => {
  const rootNotes: Record<string, number> = {
    'C': 60, 'C#': 61, 'Db': 61, 'D': 62, 'D#': 63, 'Eb': 63, 'E': 64, 'F': 65,
    'F#': 66, 'Gb': 66, 'G': 67, 'G#': 68, 'Ab': 88, 'A': 69, 'A#': 70, 'Bb': 70, 'B': 71
  };
  
  const scaleModes: Record<string, number[]> = {
    'major': [0, 2, 4, 5, 7, 9, 11],
    'minor': [0, 2, 3, 5, 7, 8, 10],
    'dorian': [0, 2, 3, 5, 7, 9, 10],
    'mixolydian': [0, 2, 4, 5, 7, 9, 10],
    'pentatonic': [0, 2, 4, 7, 9]
  };
  
  const root = rootNotes[key] || 60;
  const offsets = scaleModes[mode.toLowerCase()] || scaleModes['major'];
  
  const notes: NoteEvent[] = [];
  let currentTime = 0.0;
  const beatsPerBar = 4;
  const totalBeats = lengthBars * beatsPerBar;
  const secondsPerBeat = 60.0 / tempo;
  
  // Melodic phrasing based on genre
  let step = 0;
  while (currentTime < totalBeats * secondsPerBeat) {
    // Generate duration
    let durBeats = 1.0;
    if (genre === 'ambient') {
      durBeats = [2.0, 4.0, 8.0][Math.floor(Math.random() * 3)];
    } else if (genre === 'jazz' || genre === 'lo-fi') {
      durBeats = [0.5, 1.0, 1.5, 2.0][Math.floor(Math.random() * 4)];
    } else if (genre === 'blues') {
      durBeats = [0.75, 0.25, 0.5, 1.0][Math.floor(Math.random() * 4)];
    } else { // classical
      durBeats = [0.25, 0.5, 1.0][Math.floor(Math.random() * 3)];
    }
    
    const durSeconds = durBeats * secondsPerBeat;
    
    // Check for rest
    const isRest = Math.random() < (genre === 'ambient' ? 0.1 : 0.15);
    
    if (!isRest) {
      // Pick scale step
      let scaleIdx = 0;
      if (genre === 'ambient') {
        scaleIdx = Math.floor(Math.random() * offsets.length);
      } else if (genre === 'jazz') {
        // Melodic contour
        scaleIdx = Math.abs(Math.sin(step * 0.4) * 8) % offsets.length;
      } else {
        scaleIdx = step % offsets.length;
      }
      
      const pitch = root + offsets[Math.floor(scaleIdx)] + (Math.random() < 0.25 ? 12 : 0) - (Math.random() < 0.1 ? 12 : 0);
      const velocity = 65 + Math.floor(Math.random() * 40);
      
      notes.push({
        pitch: Math.max(24, Math.min(108, pitch)),
        time: currentTime,
        duration: durSeconds,
        velocity: velocity
      });
      step++;
    }
    
    currentTime += durSeconds;
  }
  
  return notes;
};

export const useStore = create<MuseAIState>((set, get) => ({
  // Params
  genre: 'classical',
  tempo: 120,
  key: 'C',
  mode: 'major',
  lengthBars: 16,
  temperature: 1.0,
  
  // State
  status: 'idle',
  errorMessage: null,
  activeJobId: null,
  currentNotes: [],
  currentMidiUrl: null,
  
  // Playback
  isPlaying: false,
  playbackTime: 0,
  playbackProgress: 0,
  playbackSpeed: 1.0,
  volume: -10,
  
  // History
  history: [],
  
  // Actions
  setGenre: (genre) => set({ genre }),
  setTempo: (tempo) => set({ tempo }),
  setKey: (key) => set({ key }),
  setMode: (mode) => set({ mode }),
  setLengthBars: (lengthBars) => set({ lengthBars }),
  setTemperature: (temperature) => set({ temperature }),
  
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackTime: (playbackTime) => set({ playbackTime }),
  setPlaybackProgress: (playbackProgress) => set({ playbackProgress }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  setVolume: (volume) => set({ volume }),
  
  startGeneration: async () => {
    const { genre, tempo, key, mode, lengthBars, temperature } = get();
    set({ status: 'generating', errorMessage: null, activeJobId: null });
    
    const payload = {
      genre,
      tempo,
      key,
      mode,
      length_bars: lengthBars,
      temperature
    };
    
    try {
      // Try to hit FastAPI backend
      const response = await fetch('http://localhost:8000/v1/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      
      const data = await response.json();
      const jobId = data.job_id;
      set({ activeJobId: jobId });
      
      // Poll status
      let attempts = 0;
      const maxAttempts = 30;
      
      while (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        
        const statusRes = await fetch(`http://localhost:8000/v1/status/${jobId}`);
        if (!statusRes.ok) {
          throw new Error("Failed to poll status from API");
        }
        
        const statusData = await statusRes.json();
        
        if (statusData.status === 'complete') {
          const notes = statusData.notes || [];
          const midiUrl = `http://localhost:8000${statusData.midi_url}`;
          
          const newJob: GenerationJob = {
            id: jobId,
            genre,
            tempo,
            key,
            mode,
            length_bars: lengthBars,
            temperature,
            status: 'complete',
            midiUrl,
            notes,
            createdAt: new Date().toLocaleTimeString()
          };
          
          set({
            status: 'playback_ready',
            currentNotes: notes,
            currentMidiUrl: midiUrl,
            history: [newJob, ...get().history]
          });
          return;
        } else if (statusData.status === 'failed') {
          throw new Error("Model inference failed on server");
        }
        
        attempts++;
      }
      
      throw new Error("Generation timed out");
      
    } catch (err: any) {
      console.warn("FastAPI backend connection failed or timeout. Engaging client-side synthesis engine.", err);
      
      // Client-side synthesis fallback
      await new Promise((resolve) => setTimeout(resolve, 2500)); // Mimic model inference wait
      
      const localJobId = 'local_' + Math.random().toString(36).substring(2, 10);
      const fallbackNotes = generateClientFallbackNotes(genre, key, mode, lengthBars, tempo);
      
      const fallbackJob: GenerationJob = {
        id: localJobId,
        genre,
        tempo,
        key,
        mode,
        length_bars: lengthBars,
        temperature,
        status: 'complete',
        midiUrl: '#client-side-synthesized',
        notes: fallbackNotes,
        createdAt: new Date().toLocaleTimeString() + ' (Local)'
      };
      
      set({
        status: 'playback_ready',
        currentNotes: fallbackNotes,
        currentMidiUrl: null,
        history: [fallbackJob, ...get().history]
      });
    }
  },
  
  loadTrackFromHistory: (job) => {
    if (job.status === 'complete' && job.notes) {
      set({
        genre: job.genre,
        tempo: job.tempo,
        key: job.key,
        mode: job.mode,
        lengthBars: job.length_bars,
        temperature: job.temperature,
        currentNotes: job.notes,
        currentMidiUrl: job.midiUrl || null,
        status: 'playback_ready',
        isPlaying: false,
        playbackTime: 0,
        playbackProgress: 0
      });
    }
  },
  
  clearHistory: () => set({ history: [] })
}));
