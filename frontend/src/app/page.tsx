'use client';

import React from 'react';
import { Generator } from '../components/Generator';
import { PianoRoll } from '../components/PianoRoll';
import { PlayerControls } from '../components/PlayerControls';
import { useStore } from '../store/useStore';
import { Sparkles, BarChart2 } from 'lucide-react';

export default function Playground() {
  const { currentNotes, isPlaying, playbackTime, status } = useStore();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      height: '100%',
      justifyContent: 'space-between'
    }}>
      {/* Top Header Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <h1 className="text-gradient-neon" style={{ fontSize: '32px', fontWeight: 700 }}>
          Music Composition Playground
        </h1>
        <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
          Configure generative models, select constraints, and synthesize high-fidelity MIDI compositions in real-time.
        </p>
      </div>

      {/* Main Grid Panel */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '350px 1fr',
        gap: '24px',
        flexGrow: 1,
        minHeight: 0
      }}>
        {/* Left Side: Parameters Settings */}
        <section className="glass-panel" style={{
          padding: '24px',
          overflowY: 'auto',
          background: 'rgba(20, 22, 33, 0.45)',
          display: 'flex',
          flexDirection: 'column',
          height: '100%'
        }}>
          <Generator />
        </section>

        {/* Right Side: Piano Roll Visualizer Card */}
        <section className="glass-panel" style={{
          display: 'flex',
          flexDirection: 'column',
          padding: '20px',
          background: 'rgba(20, 22, 33, 0.45)',
          height: '100%',
          minHeight: '380px',
          gap: '20px',
          justifyContent: 'space-between'
        }}>
          {/* Visualizer Container */}
          <div style={{
            flexGrow: 1,
            background: 'hsl(var(--bg-surface))',
            borderRadius: '12px',
            border: '1px solid hsl(var(--border-glass))',
            position: 'relative',
            minHeight: '260px',
            overflow: 'hidden'
          }}>
            {currentNotes.length > 0 ? (
              <PianoRoll 
                notes={currentNotes} 
                isPlaying={isPlaying} 
                currentTime={playbackTime} 
              />
            ) : (
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                padding: '24px',
                textAlign: 'center'
              }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(129, 140, 248, 0.05)',
                  border: '1px dashed hsl(var(--primary-color) / 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'hsl(var(--primary-color))'
                }}>
                  <Sparkles size={28} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: 600 }}>Ready for Synthesis</h4>
                  <p style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', maxWidth: '360px' }}>
                    Select a style genre, tempo, key, and length parameter, then press the Generate button to trigger the generative LSTM.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Player deck */}
          <PlayerControls />
        </section>
      </div>
    </div>
  );
}
