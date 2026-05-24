'use client';

import React from 'react';
import { FileText, Code, Shield, Key, AlertCircle } from 'lucide-react';

export default function DocsPage() {
  const codeBlockGenerate = `{
  "genre": "jazz",
  "tempo": 110,
  "key": "F",
  "mode": "minor",
  "length_bars": 32,
  "temperature": 1.1
}`;

  const codeBlockGenResponse = `{
  "job_id": "abc12345",
  "status": "queued",
  "estimated_seconds": 3.0
}`;

  const codeBlockStatusResponse = `{
  "job_id": "abc12345",
  "status": "complete",
  "midi_url": "/v1/download/abc12345",
  "notes": [
    { "pitch": 60, "time": 0.0, "duration": 0.5, "velocity": 85 },
    { "pitch": 63, "time": 0.5, "duration": 0.25, "velocity": 90 }
  ]
}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', paddingBottom: '40px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <h1 className="text-gradient-neon" style={{ fontSize: '32px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FileText size={28} />
          <span>Developer API Documentation</span>
        </h1>
        <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
          Integrate the MuseAI generation engine directly into your games, websites, DAWs, or creative pipelines.
        </p>
      </div>

      {/* Overview */}
      <section className="glass-panel" style={{ padding: '24px', background: 'rgba(20, 22, 33, 0.45)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} style={{ color: 'hsl(var(--secondary-color))' }} />
          <span>Authentication & Access Limits</span>
        </h3>
        <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))', lineHeight: '1.6' }}>
          All requests to the MuseAI engine should contain a hashed bearer API key in the request headers. For testing locally, authorization verification is omitted.
        </p>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          borderRadius: '8px',
          backgroundColor: 'rgba(255,255,255,0.02)',
          border: '1px solid hsl(var(--border-glass))',
          fontSize: '13px'
        }}>
          <Key size={16} style={{ color: 'hsl(var(--primary-color))' }} />
          <code>Authorization: Bearer mus_live_your_api_key_here</code>
        </div>
        <p style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>
          Rate limits: 10 requests/minute on the free tier, 100 requests/minute on the developer pro tier.
        </p>
      </section>

      {/* Endpoint List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* POST /generate */}
        <section className="glass-panel" style={{ padding: '24px', background: 'rgba(20, 22, 33, 0.45)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{
                backgroundColor: 'hsl(var(--primary-color) / 0.2)',
                color: 'hsl(var(--primary-color))',
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid hsl(var(--primary-color) / 0.3)'
              }}>POST</span>
              <code style={{ fontSize: '15px', fontWeight: 600 }}>/v1/generate</code>
            </div>
            <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))' }}>Enqueue music generation job</span>
          </div>

          <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
            Submit a generation request specifying your desired style, key signature, tempo, and sequence length.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', flexWrap: 'wrap' }}>
            <div>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '8px' }}>Request JSON Body</span>
              <pre style={{
                backgroundColor: 'rgba(0,0,0,0.3)',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid hsl(var(--border-glass))',
                fontSize: '12px',
                overflowX: 'auto',
                color: '#e2e8f0',
                fontFamily: 'monospace'
              }}><code>{codeBlockGenerate}</code></pre>
            </div>
            <div>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '8px' }}>Response (202 Accepted)</span>
              <pre style={{
                backgroundColor: 'rgba(0,0,0,0.3)',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid hsl(var(--border-glass))',
                fontSize: '12px',
                overflowX: 'auto',
                color: '#e2e8f0',
                fontFamily: 'monospace'
              }}><code>{codeBlockGenResponse}</code></pre>
            </div>
          </div>
        </section>

        {/* GET /status/{job_id} */}
        <section className="glass-panel" style={{ padding: '24px', background: 'rgba(20, 22, 33, 0.45)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{
                backgroundColor: 'rgba(34, 211, 238, 0.15)',
                color: 'hsl(var(--secondary-color))',
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid rgba(34, 211, 238, 0.3)'
              }}>GET</span>
              <code style={{ fontSize: '15px', fontWeight: 600 }}>/v1/status/{"{job_id}"}</code>
            </div>
            <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))' }}>Poll inference job status</span>
          </div>

          <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
            Retrieve the state of a queued music model run. When the status is `complete`, it returns download links and note timelines.
          </p>

          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--text-muted))', display: 'block', marginBottom: '8px' }}>Response Body (200 OK)</span>
            <pre style={{
              backgroundColor: 'rgba(0,0,0,0.3)',
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid hsl(var(--border-glass))',
              fontSize: '12px',
              overflowX: 'auto',
              color: '#e2e8f0',
              fontFamily: 'monospace'
            }}><code>{codeBlockStatusResponse}</code></pre>
          </div>
        </section>

        {/* GET /download/{job_id} */}
        <section className="glass-panel" style={{ padding: '24px', background: 'rgba(20, 22, 33, 0.45)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{
                backgroundColor: 'rgba(34, 211, 238, 0.15)',
                color: 'hsl(var(--secondary-color))',
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid rgba(34, 211, 238, 0.3)'
              }}>GET</span>
              <code style={{ fontSize: '15px', fontWeight: 600 }}>/v1/download/{"{job_id}"}</code>
            </div>
            <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))' }}>Retrieve generated MIDI file</span>
          </div>

          <p style={{ fontSize: '14px', color: 'hsl(var(--text-secondary))' }}>
            Returns the binary MIDI file directly. Perfect for passing straight into a game engine (Unity/Unreal) or loading directly into digital audio workstations (DAWs).
          </p>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            backgroundColor: 'rgba(255,255,255,0.01)',
            padding: '12px',
            borderLeft: '4px solid hsl(var(--secondary-color))',
            borderRadius: '0 8px 8px 0',
            fontSize: '13px'
          }}>
            <AlertCircle size={16} style={{ color: 'hsl(var(--secondary-color))', flexShrink: 0 }} />
            <span style={{ color: 'hsl(var(--text-secondary))' }}>
              Response Headers: <code>Content-Type: audio/midi</code> and <code>Content-Disposition: attachment; filename="museai_abc12345.mid"</code>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
