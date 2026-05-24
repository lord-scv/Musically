'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Music, Sliders, Dribbble, CheckCircle2, RotateCw } from 'lucide-react';
import { useStore } from '../store/useStore';

export const Generator: React.FC = () => {
  const {
    genre, setGenre,
    tempo, setTempo,
    key, setKey,
    mode, setMode,
    lengthBars, setLengthBars,
    temperature, setTemperature,
    status, startGeneration, currentNotes
  } = useStore();

  const [loadingStep, setLoadingStep] = useState(0);

  const genres = [
    { id: 'classical', label: 'Classical', desc: 'Bach & Mozart style' },
    { id: 'jazz', label: 'Jazz Swing', desc: 'Jazzy 7th/9th harmonies' },
    { id: 'blues', label: 'Blues Loop', desc: '12-bar pentatonic grooves' },
    { id: 'ambient', label: 'Ambient', desc: 'Slow spacious soundscapes' },
    { id: 'lo-fi', label: 'Lo-Fi Chill', desc: 'Laid-back soft melodies' }
  ];

  const keys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const modes = ['major', 'minor', 'dorian', 'mixolydian', 'pentatonic'];

  const loadingMessages = [
    "Contacting AI model worker...",
    "Sampling initial seed motifs...",
    "Running autoregressive LSTM inference...",
    "Enforcing scale constraints...",
    "Assembling MIDI tracks & quantizing notes...",
    "Finalizing composition data..."
  ];

  const handleGenerate = async () => {
    if (status === 'generating') return;
    
    // Cycle through mock loading text steps
    setLoadingStep(0);
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < loadingMessages.length - 1 ? prev + 1 : prev));
    }, 600);

    await startGeneration();
    clearInterval(interval);
    
    // Trigger confetti on completion
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#818cf8', '#22d3ee', '#c084fc']
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '100%' }}>
      {/* 1. Genre selection */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Music size={16} style={{ color: 'hsl(var(--secondary-color))' }} />
          <span>1. Select Style Genre</span>
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '12px',
          width: '100%'
        }}>
          {genres.map((g) => {
            const isSelected = genre === g.id;
            return (
              <div
                key={g.id}
                onClick={() => setGenre(g.id)}
                className={`glass-panel ${!isSelected ? 'glass-card-interactive' : ''}`}
                style={{
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  borderRadius: '12px',
                  border: isSelected ? '2px solid hsl(var(--primary-color))' : '1px solid hsl(var(--border-glass))',
                  background: isSelected ? 'hsl(var(--primary-color) / 0.1)' : 'rgba(255,255,255,0.02)',
                  boxShadow: isSelected ? '0 0 15px hsl(var(--primary-color) / 0.25)' : 'none',
                  transition: 'all 0.2s ease',
                  userSelect: 'none'
                }}
              >
                <span style={{ fontSize: '14px', fontWeight: 700, color: isSelected ? 'hsl(var(--text-primary))' : 'hsl(var(--text-secondary))' }}>
                  {g.label}
                </span>
                <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))', lineHeight: '1.3' }}>
                  {g.desc}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Key & Mode selectors */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>Root Key</label>
          <select 
            value={key} 
            onChange={(e) => setKey(e.target.value)}
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border-glass))',
              color: 'white',
              fontSize: '14px',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {keys.map(k => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>Scale Mode</label>
          <select 
            value={mode} 
            onChange={(e) => setMode(e.target.value)}
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border-glass))',
              color: 'white',
              fontSize: '14px',
              outline: 'none',
              cursor: 'pointer',
              textTransform: 'capitalize'
            }}
          >
            {modes.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 3. Slider parameters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={16} style={{ color: 'hsl(var(--secondary-color))' }} />
          <span>2. Generation Constraints</span>
        </h3>

        {/* Tempo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'hsl(var(--text-secondary))' }}>Tempo (Speed)</span>
            <span style={{ fontWeight: 600, color: 'hsl(var(--secondary-color))' }}>{tempo} BPM</span>
          </div>
          <input 
            type="range" 
            min="60" 
            max="180" 
            value={tempo} 
            onChange={(e) => setTempo(parseInt(e.target.value))}
            className="control-slider" 
          />
        </div>

        {/* Temperature */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'hsl(var(--text-secondary))' }}>Creativity (Temperature)</span>
            <span style={{ fontWeight: 600, color: 'hsl(var(--secondary-color))' }}>
              {temperature.toFixed(1)} {temperature < 0.8 ? '(Structured)' : temperature > 1.2 ? '(Experimental)' : '(Balanced)'}
            </span>
          </div>
          <input 
            type="range" 
            min="0.5" 
            max="1.5" 
            step="0.1"
            value={temperature} 
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="control-slider" 
          />
        </div>

        {/* Length */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'hsl(var(--text-secondary))' }}>Duration (Bars)</span>
            <span style={{ fontWeight: 600, color: 'hsl(var(--secondary-color))' }}>{lengthBars} Bars (~{lengthBars * 2} seconds)</span>
          </div>
          <input 
            type="range" 
            min="8" 
            max="64" 
            step="4"
            value={lengthBars} 
            onChange={(e) => setLengthBars(parseInt(e.target.value))}
            className="control-slider" 
          />
        </div>
      </div>

      {/* 4. Generation Button & State Tracker */}
      <div style={{ marginTop: '10px' }}>
        {status === 'generating' ? (
          <div className="glass-panel shimmer-bg" style={{
            padding: '18px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            boxShadow: '0 0 25px hsl(var(--primary-color) / 0.15)'
          }}>
            <RotateCw className="animate-spin" style={{
              animation: 'spin 1.5s linear infinite',
              color: 'hsl(var(--secondary-color))'
            }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>Composing Music Sequence...</span>
              <span style={{ fontSize: '12px', color: 'hsl(var(--text-secondary))' }}>
                {loadingMessages[loadingStep]}
              </span>
            </div>
          </div>
        ) : (
          <button
            onClick={handleGenerate}
            className="glow-btn"
            style={{
              width: '100%',
              padding: '16px 24px',
              borderRadius: '12px',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            <Dribbble size={18} />
            <span>Generate Music Composition</span>
          </button>
        )}
      </div>

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1.2s linear infinite;
        }
      `}</style>
    </div>
  );
};
