# MuseAI — AI Music Generation Platform

MuseAI is an end-to-end AI-powered music generation platform that learns the structure, harmony, and style of human-composed music to produce original compositions autonomously. 

The system operates on **MIDI-native event sequences**, training deep learning LSTM networks on rich genre-conditioned vocabularies, and rendering outcomes in real-time in-browser using a scroll-based Canvas piano roll and Tone.js sound synthesis.

---

## 🚀 Repository Structure

This project is organized as a monorepo:
* **`backend/`**: PyTorch LSTM model, MIDI tokenization pipeline, data augmentation modules, and FastAPI web server.
* **`frontend/`**: Next.js 14 Web Application featuring a glassmorphic music player aesthetic, Tone.js synthesizers, and canvas-based note visualizer.

---

## 🛠️ Quick Start

### 1. Run the Backend (FastAPI + PyTorch)

Make sure you have Python 3.8+ installed.

```bash
# Navigate to the backend directory
cd backend

# Install dependencies
pip install -r requirements.txt

# Run a quick bootstrap training script to build models and checkpoints
# (Creates an initial checkpoint and saves weights in 'checkpoints/latest.pt')
python app/ml/train.py

# Start the API server
python app/main.py
```
The backend server will launch at `http://localhost:8000`. You can explore the Swagger API endpoints at `http://localhost:8000/docs`.

### 2. Run the Frontend (Next.js 14)

Make sure you have Node.js 18+ installed.

```bash
# Navigate to the frontend directory
cd frontend

# Install package dependencies
npm install

# Start the local development server
npm run dev
```
Open `http://localhost:3000` in your web browser.

*Note: If the FastAPI backend is offline, the frontend will automatically engage a **client-side synthesis engine** to mock model generations locally, keeping the interface fully interactive!*

---

## 🎹 System Architecture

```
User Browser
    │
    ▼
Next.js Frontend  ──►  FastAPI Backend (8000) ──► PyTorch LSTM Inference Engine
  (Tone.js Synth)                                      (Key Masking & Quantization)
```

### Key Generation Parameters
* **Style Genre**: Classical, Jazz, Blues, Ambient, Lo-Fi.
* **Tempo**: 60 - 180 BPM.
* **Scale Constraints**: Enforce specific scale notes (Major, Minor, Dorian, Mixolydian, Pentatonic) by masking logits during sampling.
* **Temperature**: 0.5 (rigid/predictable) to 1.5 (creative/chaotic).
* **Length**: 8 - 64 musical bars.

---

## 📜 Licensing
All generated musical content is licensed under **CC0 (Public Domain)**. Feel free to use outputs in commercial games, films, or creative projects without royalty fees!
