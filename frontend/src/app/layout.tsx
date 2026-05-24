import React from 'react';
import '../styles/globals.css';
import { Sidebar } from '../components/Sidebar';

export const metadata = {
  title: 'MuseAI — End-to-End AI Music Generation Platform',
  description: 'MuseAI learns the structure, harmony, and style of human-composed music to produce original compositions autonomously. Featuring interactive MIDI playback and visualizers.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{
        display: 'flex',
        minHeight: '100vh',
        gap: '24px',
        padding: '16px',
        backgroundColor: 'hsl(var(--bg-color))'
      }}>
        {/* Navigation Sidebar */}
        <Sidebar />
        
        {/* Main Content Area */}
        <main style={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          gap: '24px',
          height: 'calc(100vh - 32px)',
          overflowY: 'auto',
          paddingRight: '8px'
        }}>
          {children}
        </main>
      </body>
    </html>
  );
}
