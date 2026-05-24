'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Square, Volume2, Download, RefreshCw, Zap } from 'lucide-react';
import { useStore } from '../store/useStore';

export const PlayerControls: React.FC = () => {
  const {
    currentNotes,
    currentMidiUrl,
    isPlaying,
    playbackTime,
    playbackProgress,
    playbackSpeed,
    volume,
    setIsPlaying,
    setPlaybackTime,
    setPlaybackProgress,
    setPlaybackSpeed,
    setVolume,
    tempo
  } = useStore();

  const [tone, setTone] = useState<any>(null);
  const synthRef = useRef<any>(null);
  const partRef = useRef<any>(null);
  const timerRef = useRef<number | null>(null);

  // Dynamically load Tone.js on the client side only to bypass Next.js SSR build errors
  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('tone').then((module) => {
        setTone(module);
        console.log("Tone.js successfully loaded in browser context.");
      });
    }
  }, []);

  // Compute total duration of the piece
  const totalDuration = currentNotes.length > 0 
    ? Math.max(...currentNotes.map(n => n.time + n.duration))
    : 10.0;

  // Format seconds to MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Set up Tone.js components
  const initAudio = () => {
    if (!tone || synthRef.current) return;
    
    // Create polyphonic synth with a soft warm keyboard tone
    synthRef.current = new tone.PolySynth(tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 0.8 }
    }).toDestination();
    
    // Apply initial volume
    synthRef.current.volume.value = volume;
  };

  const handlePlayPause = async () => {
    if (!tone || currentNotes.length === 0) return;
    
    // Resume Web Audio context
    await tone.start();
    initAudio();

    if (isPlaying) {
      // Pause
      tone.Transport.pause();
      setIsPlaying(false);
    } else {
      // Stop any prior scheduled part
      if (partRef.current) {
        partRef.current.dispose();
      }

      // Schedule notes
      partRef.current = new tone.Part((time, note: any) => {
        if (synthRef.current) {
          synthRef.current.triggerAttackRelease(
            tone.Frequency(note.pitch, "midi").toNote(),
            note.duration,
            time,
            note.velocity / 127
          );
        }
      }, currentNotes.map(n => ({ time: n.time, pitch: n.pitch, duration: n.duration, velocity: n.velocity })));

      partRef.current.start(0);
      
      // Sync transport speed
      tone.Transport.bpm.value = tempo;
      
      // Start transport from current position
      tone.Transport.seconds = playbackTime;
      tone.Transport.start();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    if (!tone) return;
    tone.Transport.stop();
    setIsPlaying(false);
    setPlaybackTime(0);
    setPlaybackProgress(0);
    if (partRef.current) {
      partRef.current.dispose();
      partRef.current = null;
    }
  };

  // Sync volume slider changes with Tone.js
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (synthRef.current) {
      synthRef.current.volume.value = val;
    }
  };

  // Scrub progress bar
  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!tone || currentNotes.length === 0) return;
    const progress = parseFloat(e.target.value);
    const newTime = progress * totalDuration;
    
    setPlaybackProgress(progress);
    setPlaybackTime(newTime);
    
    if (isPlaying) {
      tone.Transport.seconds = newTime;
    }
  };

  // Timer loop to track playback position
  useEffect(() => {
    if (!tone) return;
    
    if (isPlaying) {
      timerRef.current = window.setInterval(() => {
        const elapsed = tone.Transport.seconds;
        if (elapsed >= totalDuration) {
          handleStop();
        } else {
          setPlaybackTime(elapsed);
          setPlaybackProgress(elapsed / totalDuration);
        }
      }, 50);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, totalDuration, tone]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (partRef.current) partRef.current.dispose();
      if (synthRef.current) synthRef.current.dispose();
    };
  }, []);

  return (
    <div className="player-controls-container glass-panel" style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      padding: '16px 24px',
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
      boxShadow: '0 -10px 40px -15px rgba(0,0,0,0.8)'
    }}>
      {/* Timeline scrubber bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
        <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', width: '36px', textAlign: 'right' }}>
          {formatTime(playbackTime)}
        </span>
        
        <input
          type="range"
          min="0"
          max="1"
          step="0.001"
          value={playbackProgress}
          onChange={handleScrub}
          className="control-slider"
          style={{ flexGrow: 1 }}
          disabled={currentNotes.length === 0 || !tone}
        />
        
        <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', width: '36px' }}>
          {formatTime(totalDuration)}
        </span>
      </div>

      {/* Control Actions Panel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        {/* Left Side: Track Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '150px' }}>
          {currentNotes.length > 0 ? (
            <>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>MuseAI Original Composition</span>
              <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>
                Key: {useStore.getState().key} {useStore.getState().mode} • {tempo} BPM
              </span>
            </>
          ) : (
            <>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'hsl(var(--text-muted))' }}>No composition loaded</span>
              <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>Configure params & hit Generate</span>
            </>
          )}
        </div>

        {/* Center: Play/Pause/Stop Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={handleStop}
            disabled={currentNotes.length === 0 || !tone}
            style={{
              background: 'transparent',
              border: '1px solid hsl(var(--border-glass))',
              color: 'hsl(var(--text-primary))',
              cursor: (currentNotes.length === 0 || !tone) ? 'not-allowed' : 'pointer',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: (currentNotes.length === 0 || !tone) ? 0.4 : 1,
              transition: 'all 0.2s'
            }}
            title="Stop Playback"
          >
            <Square size={16} fill="currentColor" />
          </button>

          <button 
            onClick={handlePlayPause}
            disabled={currentNotes.length === 0 || !tone}
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary-color)) 0%, hsl(var(--secondary-color)) 100%)',
              border: 'none',
              color: 'white',
              cursor: (currentNotes.length === 0 || !tone) ? 'not-allowed' : 'pointer',
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: (currentNotes.length === 0 || !tone) ? 0.4 : 1,
              transition: 'transform 0.2s',
              boxShadow: '0 4px 15px hsl(var(--primary-color) / 0.4)'
            }}
            title={isPlaying ? "Pause Playback" : "Start Playback"}
          >
            {isPlaying ? (
              <Pause size={24} fill="white" />
            ) : (
              <Play size={24} fill="white" style={{ marginLeft: '4px' }} />
            )}
          </button>
        </div>

        {/* Right Side: Volume, Download, Speed */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Volume Control */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Volume2 size={16} style={{ color: 'hsl(var(--text-muted))' }} />
            <input 
              type="range"
              min="-30"
              max="0"
              step="1"
              value={volume}
              onChange={handleVolumeChange}
              className="control-slider"
              style={{ width: '80px' }}
              disabled={!tone}
            />
          </div>

          {/* Download button */}
          {currentMidiUrl && currentMidiUrl !== '#client-side-synthesized' ? (
            <a 
              href={currentMidiUrl}
              download
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid hsl(var(--border-glass))',
                color: 'hsl(var(--text-primary))',
                textDecoration: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              title="Download MIDI file"
            >
              <Download size={15} />
              <span>Export MIDI</span>
            </a>
          ) : currentNotes.length > 0 ? (
            <button
              onClick={() => {
                alert("Exporting MIDI requires a connection to the FastAPI backend. In Local Demo Mode, music is synthesized directly in-browser using Web Audio.");
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid hsl(var(--border-glass))',
                color: 'hsl(var(--text-muted))',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              <Zap size={14} style={{ color: 'hsl(var(--secondary-color))' }} />
              <span>Local Demo Mode</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
