/**
 * ============================================================================
 * FILE: src/components/Footer.jsx
 * MODULE: Theme-Aware Application Footer
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, BookOpen } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      backgroundColor: 'var(--bg-card)',
      borderTop: '1px solid var(--border-color)',
      paddingTop: '2.5rem',
      paddingBottom: '2rem',
      marginTop: 'auto'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '2rem',
          marginBottom: '2rem'
        }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.875rem' }}>
              <div style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '0.5rem',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Globe2 size={17} strokeWidth={2.2} />
              </div>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Eco<span style={{ color: 'var(--primary)' }}>Sphere</span>
              </span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '280px' }}>
              Made by students, for Bengaluru campuses. Track daily commutes, hostel power, and food emissions in one place.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
              Pages
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <li><Link to="/dashboard">Dashboard</Link></li>
              <li><Link to="/activities">Activities</Link></li>
              <li><Link to="/simulator">Simulator</Link></li>
              <li><Link to="/ai-assistant">AI Coach</Link></li>
              <li><Link to="/goals">Goals</Link></li>
              <li><Link to="/colleges">Colleges</Link></li>
            </ul>
          </div>

          {/* Data Sources */}
          <div>
            <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
              Emission Data Sources
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={14} color="var(--primary)" /> India GHG Program (WRI / TERI)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={14} color="var(--primary)" /> Central Electricity Authority (CEA)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={14} color="var(--primary)" /> BMRCL Namma Metro &amp; BMTC
              </li>
            </ul>
          </div>
        </div>

        <div style={{
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          fontSize: '0.8rem',
          color: 'var(--text-muted)'
        }}>
          <span>© {new Date().getFullYear()} EcoSphere — Student Carbon Tracker</span>
          <span>Bengaluru Top 5 Engineering Campuses</span>
        </div>
      </div>
    </footer>
  );
}
