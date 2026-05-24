'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Music, History, FileText, Database, ShieldAlert, Cpu } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const [serverStatus, setServerStatus] = useState<'online' | 'offline'>('offline');

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('http://localhost:8000/v1/health');
        if (res.ok) {
          setServerStatus('online');
        } else {
          setServerStatus('offline');
        }
      } catch (e) {
        setServerStatus('offline');
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { name: 'Playground', href: '/', icon: Music },
    { name: 'History', href: '/history', icon: History },
    { name: 'API Docs', href: '/docs', icon: FileText }
  ];

  return (
    <aside className="glass-panel" style={{
      width: '240px',
      height: 'calc(100vh - 32px)',
      position: 'sticky',
      top: '16px',
      left: '16px',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 16px',
      gap: '32px',
      zIndex: 50,
      background: 'rgba(15, 17, 26, 0.7)'
    }}>
      {/* Brand Logo Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px' }}>
        <div style={{
          background: 'linear-gradient(135deg, hsl(var(--primary-color)) 0%, hsl(var(--secondary-color)) 100%)',
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 15px hsl(var(--primary-color) / 0.4)'
        }}>
          <Cpu size={18} color="white" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.03em', fontFamily: 'var(--font-heading)' }}>
            Muse<span style={{ color: 'hsl(var(--secondary-color))' }}>AI</span>
          </span>
          <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))', fontWeight: 500 }}>v1.0.0</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '10px',
                color: isActive ? 'hsl(var(--text-primary))' : 'hsl(var(--text-secondary))',
                background: isActive ? 'hsl(var(--primary-color) / 0.15)' : 'transparent',
                border: isActive ? '1px solid hsl(var(--primary-color) / 0.25)' : '1px solid transparent',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: isActive ? 600 : 500,
                transition: 'all 0.2s ease',
              }}
              className={!isActive ? "glass-card-interactive" : ""}
            >
              <Icon size={18} style={{ color: isActive ? 'hsl(var(--secondary-color))' : 'inherit' }} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Health Indicator Status Card */}
      <div className="glass-panel" style={{
        padding: '12px 14px',
        background: 'rgba(0,0,0,0.2)',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: serverStatus === 'online' ? 'hsl(var(--accent-success))' : 'hsl(20, 90%, 55%)',
            boxShadow: serverStatus === 'online' 
              ? '0 0 10px hsl(var(--accent-success))' 
              : '0 0 10px hsl(20, 90%, 55%)',
            display: 'inline-block'
          }} />
          <span style={{ fontSize: '12px', fontWeight: 600 }}>
            {serverStatus === 'online' ? 'Server Connected' : 'Local Demo Mode'}
          </span>
        </div>
        <p style={{ fontSize: '10px', color: 'hsl(var(--text-muted))', lineHeight: '1.4' }}>
          {serverStatus === 'online' 
            ? 'API is actively processing generation requests on PyTorch GPU context.' 
            : 'FastAPI backend offline. client-side sampler logic active.'}
        </p>
      </div>
    </aside>
  );
};
