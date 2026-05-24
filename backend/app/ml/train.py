import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import TensorDataset, DataLoader
import numpy as np

from backend.app.core.config import settings
from backend.app.ml.model import MusicLSTM
from backend.app.ml.dataset import MIDITokenizer, generate_mock_midi_notes, create_training_dataset

def train_model(epochs: int = 5, batch_size: int = 16, lr: float = 1e-3):
    print("Initializing Training Configuration...")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")
    
    tokenizer = MIDITokenizer()
    vocab_size = tokenizer.vocab_size
    
    # 1. Generate/Load Training Data
    # For a real pipeline, we would scan a directory of MIDI files.
    # Here, we generate high-quality mock compositions to bootstrap training.
    print("Generating bootstrap music dataset...")
    raw_dataset = []
    # 5 genres, let's create 10 tracks per genre
    genres_mapping = {
        "classical": 0,
        "jazz": 1,
        "blues": 2,
        "ambient": 3,
        "lo-fi": 4
    }
    
    X_list = []
    y_list = []
    genre_ids_list = []
    
    for genre_name, genre_id in genres_mapping.items():
        for _ in range(15):  # 15 mock compositions per genre
            notes = generate_mock_midi_notes(length=150)
            X_temp, y_temp = create_training_dataset([notes], tokenizer, seq_len=settings.SEQ_LENGTH, stride=16)
            
            X_list.append(X_temp)
            y_list.append(y_temp)
            genre_ids_list.append(np.full((X_temp.shape[0],), genre_id))
            
    X = np.concatenate(X_list, axis=0)
    y = np.concatenate(y_list, axis=0)
    genres = np.concatenate(genre_ids_list, axis=0)
    
    print(f"Dataset generated. Total sequence windows: {X.shape[0]}")
    
    # Convert to Tensors
    X_tensor = torch.tensor(X, dtype=torch.long)
    y_tensor = torch.tensor(y, dtype=torch.long)
    genre_tensor = torch.tensor(genres, dtype=torch.long)
    
    dataset = TensorDataset(X_tensor, genre_tensor, y_tensor)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
    
    # 2. Build Model
    model = MusicLSTM(vocab_size=vocab_size, num_genres=5)
    model.to(device)
    
    # 3. Optimizer & Loss Function
    optimizer = optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    criterion = nn.CrossEntropyLoss()
    
    # 4. Training Loop
    model.train()
    print("Starting Training Loop...")
    for epoch in range(1, epochs + 1):
        total_loss = 0
        for batch_idx, (batch_x, batch_genre, batch_y) in enumerate(dataloader):
            batch_x = batch_x.to(device)
            batch_genre = batch_genre.to(device)
            batch_y = batch_y.to(device)
            
            optimizer.zero_grad()
            
            # Forward pass
            # logits shape: [batch_size, seq_len, vocab_size]
            logits, _ = model(batch_x, batch_genre)
            
            # Reshape for cross entropy loss
            # logits: [batch * seq_len, vocab_size], target: [batch * seq_len]
            loss = criterion(logits.view(-1, vocab_size), batch_y.view(-1))
            
            loss.backward()
            
            # Gradient clipping
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            
            optimizer.step()
            
            total_loss += loss.item()
            
        scheduler.step()
        avg_loss = total_loss / len(dataloader)
        print(f"Epoch {epoch}/{epochs} | Average Loss: {avg_loss:.4f} | LR: {scheduler.get_last_lr()[0]:.6f}")
        
        # Save checkpoints
        if epoch % 5 == 0 or epoch == epochs:
            checkpoint_path = os.path.join(settings.CHECKPOINT_DIR, f"checkpoint_epoch_{epoch}.pt")
            torch.save({
                'epoch': epoch,
                'model_state_dict': model.state_dict(),
                'optimizer_state_dict': optimizer.state_dict(),
                'loss': avg_loss,
            }, checkpoint_path)
            print(f"Saved checkpoint to {checkpoint_path}")
            
            # Save a general 'latest.pt' copy
            latest_path = os.path.join(settings.CHECKPOINT_DIR, "latest.pt")
            torch.save(model.state_dict(), latest_path)
            print(f"Saved latest weights to {latest_path}")

    print("Training Completed Successfully!")

if __name__ == "__main__":
    train_model(epochs=5, batch_size=16)
