'use client';

import React, { useEffect, useRef } from 'react';
import { NoteEvent } from '../store/useStore';

interface PianoRollProps {
  notes: NoteEvent[];
  isPlaying: boolean;
  currentTime: number;
}

export const PianoRoll: React.FC<PianoRollProps> = ({ notes, isPlaying, currentTime }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;
    
    // Config values
    const noteHeight = 14;
    const pixelsPerSecond = 50;
    const leftPadding = 45; // space for piano keys on left
    
    // Find note boundaries
    let minPitch = 60;
    let maxPitch = 72;
    let totalDuration = 10;
    
    if (notes.length > 0) {
      minPitch = Math.min(...notes.map(n => n.pitch)) - 2;
      maxPitch = Math.max(...notes.map(n => n.pitch)) + 2;
      totalDuration = Math.max(...notes.map(n => n.time + n.duration)) + 2;
    }
    
    const pitchRange = maxPitch - minPitch + 1;
    
    // Resize handler to support crisp Retina/High-DPI displays
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    const render = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      
      // Clear
      ctx.fillStyle = '#0f111a';
      ctx.fillRect(0, 0, width, height);
      
      // Compute offsets
      // We want to scroll horizontally to keep the playhead centered
      const playheadX = leftPadding + currentTime * pixelsPerSecond;
      const viewportHalfWidth = (width - leftPadding) / 2;
      const scrollX = Math.max(0, currentTime * pixelsPerSecond - viewportHalfWidth);
      
      // Draw grid divisions (vertical beat lines)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const startSec = Math.floor(scrollX / pixelsPerSecond);
      const endSec = Math.ceil((scrollX + width) / pixelsPerSecond);
      
      for (let s = startSec; s <= endSec; s++) {
        const x = leftPadding + s * pixelsPerSecond - scrollX;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      
      // Draw horizontal note grids
      for (let p = minPitch; p <= maxPitch; p++) {
        const y = height - ((p - minPitch) * (height / pitchRange)) - (height / pitchRange);
        
        // Alternate key colors (black keys darker)
        const noteName = p % 12;
        const isBlackKey = [1, 3, 6, 8, 10].includes(noteName);
        ctx.fillStyle = isBlackKey ? 'rgba(255, 255, 255, 0.015)' : 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(leftPadding, y, width - leftPadding, height / pitchRange);
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.beginPath();
        ctx.moveTo(leftPadding, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      
      // Draw Notes
      notes.forEach(note => {
        const x = leftPadding + note.time * pixelsPerSecond - scrollX;
        const y = height - ((note.pitch - minPitch) * (height / pitchRange)) - (height / pitchRange);
        const w = note.duration * pixelsPerSecond;
        const h = height / pitchRange - 2;
        
        // Out of viewport check
        if (x + w < leftPadding || x > width) return;
        
        // Check if note is currently active (playing)
        const isActive = currentTime >= note.time && currentTime <= (note.time + note.duration);
        
        // Draw note shape
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 3);
        
        if (isActive) {
          // Neon Cyan glow
          const grad = ctx.createLinearGradient(x, y, x + w, y);
          grad.addColorStop(0, '#22d3ee');
          grad.addColorStop(1, '#a855f7');
          ctx.fillStyle = grad;
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 10;
        } else {
          // Glassy trans-purple
          ctx.fillStyle = 'rgba(129, 140, 248, 0.3)';
          ctx.shadowBlur = 0;
        }
        
        ctx.fill();
        ctx.shadowBlur = 0; // reset shadow
        
        // Border
        ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(129, 140, 248, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      
      // Draw keyboard sidebar (static on the left)
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 0, leftPadding, height);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(leftPadding, 0);
      ctx.lineTo(leftPadding, height);
      ctx.stroke();
      
      const noteLabels = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      for (let p = minPitch; p <= maxPitch; p++) {
        const y = height - ((p - minPitch) * (height / pitchRange)) - (height / pitchRange);
        const noteName = noteLabels[p % 12];
        const octave = Math.floor(p / 12) - 1;
        
        const isBlackKey = [1, 3, 6, 8, 10].includes(p % 12);
        
        // Draw key backing
        ctx.fillStyle = isBlackKey ? '#151722' : '#ffffff';
        ctx.fillRect(0, y + 1, leftPadding - 2, (height / pitchRange) - 2);
        
        // Draw label
        ctx.fillStyle = isBlackKey ? '#818cf8' : '#1e1b4b';
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${noteName}${octave}`, leftPadding - 5, y + (height / pitchRange)/2 + 3);
      }
      
      // Draw sweep Playhead line
      if (playheadX > leftPadding) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(playheadX - scrollX, 0);
        ctx.lineTo(playheadX - scrollX, height);
        ctx.stroke();
        
        // Draw top playhead anchor
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(playheadX - scrollX, 5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      
      animationFrameId = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [notes, isPlaying, currentTime]);
  
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      <canvas 
        ref={canvasRef} 
        style={{ 
          width: '100%', 
          height: '100%', 
          display: 'block' 
        }} 
      />
    </div>
  );
};
