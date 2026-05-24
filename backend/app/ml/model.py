import torch
import torch.nn as nn

class MusicLSTM(nn.Module):
    """
    LSTM-based generative model for music token sequences.
    Conditioned on genre using concatenated embeddings.
    """
    def __init__(self, vocab_size: int = 320, num_genres: int = 5, 
                 token_embed_dim: int = 256, genre_embed_dim: int = 32,
                 hidden_dims = [512, 512, 256], dropouts = [0.3, 0.3, 0.2]):
        super().__init__()
        
        self.vocab_size = vocab_size
        self.num_genres = num_genres
        self.token_embed_dim = token_embed_dim
        self.genre_embed_dim = genre_embed_dim
        
        # Embeddings
        self.token_embedding = nn.Embedding(vocab_size, token_embed_dim)
        self.genre_embedding = nn.Embedding(num_genres, genre_embed_dim)
        
        # LSTM Layers
        # The input to LSTM Layer 1 is the concatenation of token and genre embeddings
        lstm_input_dim = token_embed_dim + genre_embed_dim
        
        self.lstm_layers = nn.ModuleList()
        current_dim = lstm_input_dim
        
        for i, hidden_dim in enumerate(hidden_dims):
            self.lstm_layers.append(
                nn.LSTM(
                    input_size=current_dim,
                    hidden_size=hidden_dim,
                    num_layers=1,
                    batch_first=True
                )
            )
            current_dim = hidden_dim
            
        # Dropouts
        self.dropouts = nn.ModuleList([nn.Dropout(d) for d in dropouts])
        
        # Output classification head
        self.fc = nn.Linear(hidden_dims[-1], vocab_size)
        
    def forward(self, x: torch.Tensor, genre_ids: torch.Tensor, 
                states=None) -> tuple[torch.Tensor, list]:
        """
        x: [batch_size, seq_len] containing token integer IDs
        genre_ids: [batch_size] or [batch_size, seq_len] containing genre IDs (0-4)
        states: Optional list of (h, c) hidden states for each LSTM layer
        """
        batch_size, seq_len = x.shape
        
        # Get token embeddings: [batch_size, seq_len, token_embed_dim]
        token_embeds = self.token_embedding(x)
        
        # Get genre embeddings
        # If genre_ids is 1D (shape: [batch_size]), unsqueeze to [batch_size, 1] and repeat for seq_len
        if len(genre_ids.shape) == 1:
            genre_embeds = self.genre_embedding(genre_ids) # [batch_size, genre_embed_dim]
            genre_embeds = genre_embeds.unsqueeze(1).repeat(1, seq_len, 1) # [batch_size, seq_len, genre_embed_dim]
        else:
            genre_embeds = self.genre_embedding(genre_ids) # [batch_size, seq_len, genre_embed_dim]
            
        # Concatenate embeddings: [batch_size, seq_len, token_embed_dim + genre_embed_dim]
        features = torch.cat([token_embeds, genre_embeds], dim=-1)
        
        # Pass through stacked LSTM layers
        new_states = []
        out = features
        
        for i, lstm in enumerate(self.lstm_layers):
            layer_state = states[i] if states is not None else None
            out, new_state = lstm(out, layer_state)
            out = self.dropouts[i](out)
            new_states.append(new_state)
            
        # Pass output through linear classifier: [batch_size, seq_len, vocab_size]
        logits = self.fc(out)
        
        return logits, new_states

if __name__ == "__main__":
    # Self-test block to verify architecture compile and forward pass
    print("Testing MusicLSTM Architecture...")
    model = MusicLSTM(vocab_size=320, num_genres=5)
    
    # Create mock batch: batch_size=4, seq_len=128
    dummy_x = torch.randint(0, 320, (4, 128))
    dummy_genre = torch.randint(0, 5, (4,))
    
    logits, states = model(dummy_x, dummy_genre)
    print(f"Input shape: {dummy_x.shape}")
    print(f"Genre input shape: {dummy_genre.shape}")
    print(f"Logits output shape: {logits.shape} (Expected: [4, 128, 320])")
    print(f"Number of layers states returned: {len(states)}")
    
    # Calculate parameter count
    total_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"Total trainable parameters: {total_params / 1e6:.2f}M")
    assert logits.shape == (4, 128, 320), "Shape mismatch on forward pass!"
    print("Model compilation & forward pass test successful!")
