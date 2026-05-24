import os
from typing import List

class Settings:
    PROJECT_NAME: str = "MuseAI - AI Music Generation Platform"
    API_V1_STR: str = "/v1"
    
    # CORS config
    CORS_ORIGINS: List[str] = ["*"]
    
    # Storage settings
    # music-ai/backend/app/core/config.py -> parent of parent of parent is music-ai/
    WORKSPACE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
    DATA_DIR: str = os.path.join(WORKSPACE_DIR, "backend", "data")
    OUTPUT_DIR: str = os.path.join(WORKSPACE_DIR, "backend", "output")
    CHECKPOINT_DIR: str = os.path.join(WORKSPACE_DIR, "backend", "checkpoints")
    
    # ML settings
    VOCAB_SIZE: int = 320  # Pitch range + duration range + velocity range + specials
    SEQ_LENGTH: int = 128
    GENRES: List[str] = ["classical", "jazz", "blues", "ambient", "lo-fi"]

settings = Settings()

# Ensure directories exist
os.makedirs(settings.DATA_DIR, exist_ok=True)
os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
os.makedirs(settings.CHECKPOINT_DIR, exist_ok=True)
