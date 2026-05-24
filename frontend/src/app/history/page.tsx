'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useStore, GenerationJob } from '../../store/useStore';
import { History, Calendar, Trash2, ArrowRight, Music, Download, Zap } from 'lucide-react';

export default function HistoryPage() {
  const { history, loadTrackFromHistory, clearHistory } = useStore();
  const router = useRouter();

  const handleLoadTrack = (job: GenerationJob) => {
    loadTrackFromHistory(job);
    router.push('/');
  };

  const getGenreLabel = (id: string) => {
    const labels: Record<string, string> = {
      'classical': 'Classical',
      'jazz': 'Jazz Swing',
      'blues': 'Chicago Blues',
      'ambient': 'Ambient',
      'lo-fi': 'Lo-Fi Chill'
    };
    return labels[id.toLowerCase()] || id;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      {/* Top Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <h1 className="text-gradient-neon" style={{ fontSize: '32px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <History size={28} />
            <span>Generation History</span>
          </h1>
          <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
            Browse and load previously generated melodies, download raw MIDI logs, or review parameter histories.
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid hsl(var(--accent-error) / 0.3)',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
              color: 'rgb(248, 113, 113)',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
            }}
          >
            <Trash2 size={15} />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Main content grid */}
      <div style={{ flexGrow: 1, overflowY: 'auto' }}>
        {history.length === 0 ? (
          <div className="glass-panel" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            padding: '48px',
            textAlign: 'center',
            marginTop: '20px',
            background: 'rgba(20, 22, 33, 0.45)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.02)',
              border: '1px dashed hsl(var(--border-glass))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'hsl(var(--text-muted))'
            }}>
              <Music size={24} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600 }}>History is Empty</h4>
              <p style={{ fontSize: '13px', color: 'hsl(var(--text-muted))', maxWidth: '340px' }}>
                You haven't generated any compositions in this session. Head back to the Playground and hit Generate!
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {history.map((job) => (
              <div 
                key={job.id} 
                className="glass-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '20px 24px',
                  background: 'rgba(20, 22, 33, 0.45)',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}
              >
                {/* Left Side: Meta Description */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: '220px' }}>
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '8px',
                    backgroundColor: 'hsl(var(--primary-color) / 0.1)',
                    border: '1px solid hsl(var(--primary-color) / 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'hsl(var(--primary-color))'
                  }}>
                    <Music size={18} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '16px', fontWeight: 700 }}>
                      {getGenreLabel(job.genre)} Composition
                    </span>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} />
                      <span>{job.createdAt} • ID: {job.id}</span>
                    </span>
                  </div>
                </div>

                {/* Center: Parameter badges */}
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid hsl(var(--border-glass))',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: 'hsl(var(--text-muted))' }}>Key: </span>
                    <span style={{ fontWeight: 600 }}>{job.key} {job.mode}</span>
                  </div>

                  <div style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid hsl(var(--border-glass))',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: 'hsl(var(--text-muted))' }}>Tempo: </span>
                    <span style={{ fontWeight: 600 }}>{job.tempo} BPM</span>
                  </div>

                  <div style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid hsl(var(--border-glass))',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: 'hsl(var(--text-muted))' }}>Length: </span>
                    <span style={{ fontWeight: 600 }}>{job.length_bars} Bars</span>
                  </div>

                  <div style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid hsl(var(--border-glass))',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: 'hsl(var(--text-muted))' }}>Temp: </span>
                    <span style={{ fontWeight: 600 }}>{job.temperature.toFixed(1)}</span>
                  </div>
                </div>

                {/* Right Side: Load and Download Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {job.midiUrl && job.midiUrl !== '#client-side-synthesized' ? (
                    <a 
                      href={job.midiUrl}
                      download
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px solid hsl(var(--border-glass))',
                        color: 'hsl(var(--text-secondary))',
                        background: 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'hsl(var(--secondary-color))'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'hsl(var(--border-glass))'}
                      title="Download MIDI"
                    >
                      <Download size={16} />
                    </a>
                  ) : (
                    <span style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      color: 'hsl(var(--text-muted))',
                      backgroundColor: 'rgba(255,255,255,0.01)',
                      border: '1px solid rgba(255,255,255,0.02)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <Zap size={10} style={{ color: 'hsl(var(--secondary-color))' }} />
                      <span>Local Demo</span>
                    </span>
                  )}

                  <button
                    onClick={() => handleLoadTrack(job)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'hsl(var(--primary-color))',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 600,
                      transition: 'all 0.2s',
                      boxShadow: '0 4px 12px hsl(var(--primary-color) / 0.2)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.filter = 'brightness(1.15)'}
                    onMouseLeave={(e) => e.currentTarget.style.filter = 'brightness(1)'}
                  >
                    <span>Load Track</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
