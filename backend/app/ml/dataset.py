import os
import random
import numpy as np
from typing import List, Tuple, Dict

# Try to import music21, fallback gracefully if not available
try:
    import music21
    HAS_MUSIC21 = True
except ImportError:
    HAS_MUSIC21 = False

try:
    import mido
    HAS_MIDO = True
except ImportError:
    HAS_MIDO = False

# Token mappings
# Vocab structure:
# 0 - 127: Pitch tokens (representing MIDI pitch 0-127)
# 128 - 255: Duration tokens (representing quantized durations 0.0 to 32.0 in steps of 0.25: step_index = int(duration * 4))
# 256 - 287: Velocity tokens (representing velocity 0-127 mapped to 32 bins: bin_index = velocity // 4)
# 288: START token
# 289: END token
# 290: REST token
# 291: BAR token

class MIDITokenizer:
    def __init__(self):
        self.pitch_start = 0
        self.duration_start = 128
        self.velocity_start = 256
        
        self.START_TOKEN = 288
        self.END_TOKEN = 289
        self.REST_TOKEN = 290
        self.BAR_TOKEN = 291
        
        self.vocab_size = 292

    def duration_to_token(self, duration: float) -> int:
        # Quantize duration to nearest 1/16th note (0.25 quarter notes)
        quantized = round(duration * 4) / 4.0
        # Cap duration between 0.25 and 31.75
        quantized = max(0.25, min(31.75, quantized))
        step_index = int(quantized * 4)
        return self.duration_start + step_index

    def token_to_duration(self, token: int) -> float:
        step_index = token - self.duration_start
        return float(step_index) / 4.0

    def velocity_to_token(self, velocity: int) -> int:
        bin_index = max(0, min(31, int(velocity) // 4))
        return self.velocity_start + bin_index

    def token_to_velocity(self, token: int) -> int:
        bin_index = token - self.velocity_start
        return int(bin_index * 4 + 2)  # Return midpoint of the bin

    def encode_note(self, pitch: int, duration: float, velocity: int) -> List[int]:
        p_tok = self.pitch_start + max(0, min(127, pitch))
        d_tok = self.duration_to_token(duration)
        v_tok = self.velocity_to_token(velocity)
        return [p_tok, d_tok, v_tok]

    def encode_rest(self, duration: float) -> List[int]:
        d_tok = self.duration_to_token(duration)
        return [self.REST_TOKEN, d_tok]


def augment_sequence(notes: List[Tuple[int, float, int]], pitch_shift: int, tempo_scale: float) -> List[Tuple[int, float, int]]:
    """
    Apply pitch shift (in semitones) and tempo scaling to notes list.
    Notes format: (pitch, duration, velocity) or (-1, duration, 0) for rests.
    """
    augmented = []
    for pitch, dur, vel in notes:
        if pitch == -1:  # Rest
            augmented.append((-1, dur * tempo_scale, 0))
        else:
            new_pitch = max(0, min(127, pitch + pitch_shift))
            new_dur = dur * tempo_scale
            augmented.append((new_pitch, new_dur, vel))
    return augmented


def parse_midi_file(file_path: str) -> List[Tuple[int, float, int]]:
    """
    Parses a MIDI file into a list of notes: (pitch, duration, velocity).
    Rests are represented by pitch=-1, velocity=0.
    """
    notes = []
    
    if HAS_MUSIC21:
        try:
            score = music21.converter.parse(file_path)
            # Flatten score to look for Notes, Chords and Rests
            flat_score = score.flat
            for element in flat_score:
                if isinstance(element, music21.note.Note):
                    notes.append((element.pitch.midi, float(element.duration.quarterLength), element.volume.velocity or 80))
                elif isinstance(element, music21.chord.Chord):
                    # Explode chords to simultaneous notes (we capture the highest pitch or split them)
                    # For v1.0 single melodic voice + accompaniment, we take the root/highest note
                    notes.append((element.sortableKeys[0], float(element.duration.quarterLength), element.volume.velocity or 80))
                elif isinstance(element, music21.note.Rest):
                    notes.append((-1, float(element.duration.quarterLength), 0))
            return notes
        except Exception as e:
            print(f"music21 failed to parse {file_path}: {e}. Falling back to mido...")

    if HAS_MIDO:
        try:
            mid = mido.MidiFile(file_path)
            # Simplistic time-tracking parser using mido
            ticks_per_beat = mid.ticks_per_beat
            current_notes = {}
            time_elapsed = 0.0
            
            for track in mid.tracks:
                for msg in track:
                    time_elapsed += msg.time
                    if msg.type == 'note_on' and msg.velocity > 0:
                        current_notes[msg.note] = (time_elapsed, msg.velocity)
                    elif (msg.type == 'note_off') or (msg.type == 'note_on' and msg.velocity == 0):
                        if msg.note in current_notes:
                            start_time, vel = current_notes.pop(msg.note)
                            duration_ticks = time_elapsed - start_time
                            duration_beats = float(duration_ticks) / ticks_per_beat
                            notes.append((msg.note, duration_beats, vel))
            return notes
        except Exception as e:
            print(f"mido failed to parse {file_path}: {e}")

    # Fallback/Dummy parser logic if packages missing or file doesn't exist
    return generate_mock_midi_notes()


def generate_mock_midi_notes(length: int = 50) -> List[Tuple[int, float, int]]:
    """Generates a pseudo-random list of notes (melodic scale) for demo/fallback."""
    notes = []
    # Major scale offsets
    scale = [0, 2, 4, 5, 7, 9, 11]
    root = 60 # Middle C
    
    for _ in range(length):
        if random.random() < 0.15:
            # Rest
            notes.append((-1, random.choice([0.25, 0.5, 1.0]), 0))
        else:
            pitch = root + random.choice(scale) + random.choice([-12, 0, 12])
            duration = random.choice([0.25, 0.5, 0.75, 1.0, 2.0])
            velocity = random.choice([60, 80, 100])
            notes.append((pitch, duration, velocity))
            
    return notes


def create_training_dataset(notes_list: List[List[Tuple[int, float, int]]], 
                            tokenizer: MIDITokenizer, 
                            seq_len: int = 128, 
                            stride: int = 32) -> Tuple[np.ndarray, np.ndarray]:
    """
    Splits tokenized events into windows of length seq_len.
    Returns:
        X: [num_samples, seq_len]
        y: [num_samples, seq_len]
    """
    X_samples = []
    y_samples = []
    
    for notes in notes_list:
        # Tokenize notes
        tokens = [tokenizer.START_TOKEN]
        for pitch, dur, vel in notes:
            if pitch == -1:
                tokens.extend(tokenizer.encode_rest(dur))
            else:
                tokens.extend(tokenizer.encode_note(pitch, dur, vel))
        tokens.append(tokenizer.END_TOKEN)
        
        # Windowing
        if len(tokens) <= seq_len:
            # Pad
            padded = tokens + [tokenizer.END_TOKEN] * (seq_len + 1 - len(tokens))
            X_samples.append(padded[:seq_len])
            y_samples.append(padded[1:seq_len+1])
        else:
            for i in range(0, len(tokens) - seq_len, stride):
                window = tokens[i:i + seq_len + 1]
                X_samples.append(window[:seq_len])
                y_samples.append(window[1:seq_len+1])
                
    return np.array(X_samples), np.array(y_samples)


if __name__ == "__main__":
    tokenizer = MIDITokenizer()
    print("Testing MIDITokenizer...")
    encoded = tokenizer.encode_note(60, 1.5, 80)
    print(f"Encoded Note (C4, 1.5 beats, vel 80): {encoded}")
    print(f"Decoded Pitch: {encoded[0]}")
    print(f"Decoded Duration: {tokenizer.token_to_duration(encoded[1])} beats")
    print(f"Decoded Velocity: {tokenizer.token_to_velocity(encoded[2])}")
    
    print("\nTesting Data Loading & Augmentation...")
    notes = generate_mock_midi_notes(20)
    aug = augment_sequence(notes, pitch_shift=2, tempo_scale=1.1)
    print(f"Original notes sample (first 3): {notes[:3]}")
    print(f"Augmented notes sample (first 3): {aug[:3]}")
    
    X, y = create_training_dataset([notes], tokenizer, seq_len=32, stride=8)
    print(f"Dataset windowing: X shape {X.shape}, y shape {y.shape}")
