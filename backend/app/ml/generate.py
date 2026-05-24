import os
import torch
import torch.nn.functional as F
import numpy as np
from typing import List, Tuple, Dict, Optional

from backend.app.core.config import settings
from backend.app.ml.model import MusicLSTM
from backend.app.ml.dataset import MIDITokenizer

# Scale offsets relative to root note (0)
SCALE_MODES = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "mixolydian": [0, 2, 4, 5, 7, 9, 10],
    "pentatonic": [0, 2, 4, 7, 9]
}

KEY_ROOTS = {
    "C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5,
    "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11
}

GENRE_IDS = {
    "classical": 0,
    "jazz": 1,
    "blues": 2,
    "ambient": 3,
    "lo-fi": 4
}

class MusicGenerator:
    def __init__(self, model_path: Optional[str] = None):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.tokenizer = MIDITokenizer()
        
        # Load model
        self.model = MusicLSTM(vocab_size=self.tokenizer.vocab_size, num_genres=5)
        
        if model_path and os.path.exists(model_path):
            try:
                state_dict = torch.load(model_path, map_location=self.device)
                # Handle checkpoint dict vs direct weights dict
                if "model_state_dict" in state_dict:
                    self.model.load_state_dict(state_dict["model_state_dict"])
                else:
                    self.model.load_state_dict(state_dict)
                print(f"Loaded trained generator weights from {model_path}")
            except Exception as e:
                print(f"Error loading weights: {e}. Using initialized weights.")
        else:
            # Look for default latest.pt checkpoint
            default_path = os.path.join(settings.CHECKPOINT_DIR, "latest.pt")
            if os.path.exists(default_path):
                try:
                    self.model.load_state_dict(torch.load(default_path, map_location=self.device))
                    print(f"Loaded default weights from {default_path}")
                except Exception as e:
                    print(f"Could not load default latest.pt: {e}")
            else:
                print("No model checkpoint found. Running with initialized weights.")
                
        self.model.to(self.device)
        self.model.eval()

    def get_scale_mask(self, key: str, mode: str) -> torch.Tensor:
        """
        Creates a mask where out-of-scale pitch logits are set to -inf.
        Mask length is vocab_size. Non-pitch tokens are not masked.
        """
        mask = torch.zeros(self.tokenizer.vocab_size)
        root_offset = KEY_ROOTS.get(key, 0)
        mode_offsets = SCALE_MODES.get(mode.lower(), SCALE_MODES["major"])
        
        # Absolute scale pitches (e.g. C Major = 0, 2, 4, 5, 7, 9, 11 modulo 12)
        valid_pc = [(pc + root_offset) % 12 for pc in mode_offsets]
        
        # Apply mask to pitch tokens (0-127)
        for pitch in range(128):
            if (pitch % 12) not in valid_pc:
                mask[pitch] = -1e9  # Set out-of-scale pitch logits to very negative value
                
        return mask.to(self.device)

    def generate(self, 
                 genre: str = "classical",
                 tempo: int = 120,
                 key: str = "C",
                 mode: str = "major",
                 length_bars: int = 16,
                 temperature: float = 1.0,
                 seed_tokens: Optional[List[int]] = None) -> List[int]:
        
        genre_id = GENRE_IDS.get(genre.lower(), 0)
        genre_tensor = torch.tensor([genre_id], dtype=torch.long).to(self.device)
        
        # Create scale mask to enforce key signature
        scale_mask = self.get_scale_mask(key, mode)
        
        # Setup initial tokens
        if seed_tokens:
            generated = list(seed_tokens)
        else:
            generated = [self.tokenizer.START_TOKEN]
            
        max_tokens = length_bars * 12 # Roughly 12 tokens per bar on average (notes + rests)
        max_tokens = min(500, max_tokens) # Safeguard
        
        states = None
        
        with torch.no_grad():
            for _ in range(max_tokens):
                # We only pass the last SEQ_LENGTH tokens to the model
                input_seq = generated[-settings.SEQ_LENGTH:]
                input_tensor = torch.tensor([input_seq], dtype=torch.long).to(self.device)
                
                # Forward pass
                # logits: [batch_size=1, seq_len, vocab_size]
                logits, states = self.model(input_tensor, genre_tensor)
                
                # Take the last timestep prediction
                next_token_logits = logits[0, -1, :]
                
                # Apply scale quantization mask (only if key signature enforcement is active)
                # We only apply it to pitch tokens (the model determines if it wants to play a note/rest/duration next)
                # Standard next-token token type: 
                # If the previous token was a pitch (0-127), the next MUST be a duration (128-255)
                # If the previous was a duration, the next can be a pitch (0-127) or REST (290) or END (289)
                # If the previous was a velocity, the next can be a pitch or REST or END
                # Let's enforce syntax rules!
                prev_token = generated[-1]
                
                # Syntax constraints masking
                syntax_mask = torch.zeros(self.tokenizer.vocab_size).to(self.device)
                
                # Pitch -> Duration
                if prev_token < 128:
                    # Next token must be a duration
                    syntax_mask[:self.tokenizer.duration_start] = -1e9
                    syntax_mask[self.tokenizer.velocity_start:] = -1e9
                # Duration -> Velocity
                elif prev_token >= 128 and prev_token < 256:
                    # Next token must be a velocity
                    syntax_mask[:self.tokenizer.velocity_start] = -1e9
                    syntax_mask[self.tokenizer.START_TOKEN:] = -1e9
                # Velocity / Start / Rest -> Pitch, Rest, or End
                else:
                    # Next token cannot be duration or velocity
                    syntax_mask[self.tokenizer.duration_start:self.tokenizer.START_TOKEN] = -1e9
                    # Apply key signature masking to pitches
                    syntax_mask = syntax_mask + scale_mask
                
                # Apply combined masks
                filtered_logits = next_token_logits + syntax_mask
                
                # Apply temperature
                scaled_logits = filtered_logits / max(0.1, temperature)
                
                # Sample
                probs = F.softmax(scaled_logits, dim=-1)
                
                # Fallback in case of nan or inf
                if torch.isnan(probs).any() or probs.sum() == 0:
                    next_token = self.tokenizer.END_TOKEN
                else:
                    next_token = torch.multinomial(probs, 1).item()
                
                generated.append(next_token)
                
                if next_token == self.tokenizer.END_TOKEN:
                    break
                    
        return generated

    def tokens_to_midi(self, tokens: List[int], tempo: int = 120) -> Tuple[bytes, List[Dict]]:
        """
        Converts list of token IDs into MIDI binary data and note event objects for frontend rendering.
        """
        import mido
        
        mid = mido.MidiFile(type=0)
        track = mido.MidiTrack()
        mid.tracks.append(track)
        
        # Set tempo: micro_seconds_per_beat = 60_000_000 / tempo
        us_per_beat = int(60_000_000 / tempo)
        track.append(mido.MetaMessage('set_tempo', tempo=us_per_beat))
        track.append(mido.MetaMessage('track_name', name='MuseAI Gen Track'))
        
        ticks_per_beat = mid.ticks_per_beat # Default is typically 480
        
        note_events = []
        i = 0
        current_time_ticks = 0
        
        while i < len(tokens):
            tok = tokens[i]
            
            # Start/End/Bar tokens
            if tok == self.tokenizer.START_TOKEN or tok == self.tokenizer.END_TOKEN or tok == self.tokenizer.BAR_TOKEN:
                i += 1
                continue
                
            # Pitch note: expect [PITCH_TOK, DUR_TOK, VEL_TOK]
            if tok < 128:
                pitch = tok
                duration_beats = 1.0
                velocity = 80
                
                # Parse duration
                if i + 1 < len(tokens) and tokens[i+1] >= 128 and tokens[i+1] < 256:
                    duration_beats = self.tokenizer.token_to_duration(tokens[i+1])
                    i += 1
                # Parse velocity
                if i + 1 < len(tokens) and tokens[i+1] >= 256 and tokens[i+1] < 288:
                    velocity = self.tokenizer.token_to_velocity(tokens[i+1])
                    i += 1
                    
                duration_ticks = int(duration_beats * ticks_per_beat)
                
                # Write note on
                track.append(mido.Message('note_on', note=pitch, velocity=velocity, time=0))
                # Write note off after duration ticks
                track.append(mido.Message('note_off', note=pitch, velocity=0, time=duration_ticks))
                
                # Save details for visualizer
                note_events.append({
                    "pitch": pitch,
                    "time": float(current_time_ticks) / ticks_per_beat,
                    "duration": duration_beats,
                    "velocity": velocity
                })
                
                current_time_ticks += duration_ticks
                
            # Rest token: expect [REST_TOK, DUR_TOK]
            elif tok == self.tokenizer.REST_TOKEN:
                duration_beats = 1.0
                if i + 1 < len(tokens) and tokens[i+1] >= 128 and tokens[i+1] < 256:
                    duration_beats = self.tokenizer.token_to_duration(tokens[i+1])
                    i += 1
                    
                duration_ticks = int(duration_beats * ticks_per_beat)
                # For rests, we just add delay time by appending a note_on with velocity 0 at the end of duration
                # In mido, time is delta time since last message.
                # Since we want a rest, we'll extend the delta time of the NEXT note.
                # To do this cleanly, we can send a note_on with velocity 0 (which does nothing) after duration_ticks.
                track.append(mido.Message('note_on', note=0, velocity=0, time=duration_ticks))
                current_time_ticks += duration_ticks
                
            else:
                i += 1
                
        # Export MIDI to memory bytes
        from io import BytesIO
        output = BytesIO()
        mid.save(file=output)
        midi_bytes = output.getvalue()
        
        return midi_bytes, note_events


if __name__ == "__main__":
    print("Testing MusicGenerator inference...")
    generator = MusicGenerator()
    
    # Generate C Major Jazz track
    tokens = generator.generate(genre="jazz", tempo=110, key="C", mode="major", length_bars=4, temperature=1.0)
    print(f"Generated {len(tokens)} tokens: {tokens[:15]}...")
    
    # Render to MIDI
    midi_data, note_list = generator.tokens_to_midi(tokens, tempo=110)
    print(f"MIDI rendered. Size: {len(midi_data)} bytes. Note events count: {len(note_list)}")
    if len(note_list) > 0:
        print(f"First note: {note_list[0]}")
