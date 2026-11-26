/**
 * ============================================================================
 * FILE: src/components/Footer.jsx
 * MODULE: Theme-Aware Application Footer
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Heart, Shield, BookOpen } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      backgroundColor: 'var(--bg-card)',
      borderTop: '1px solid var(--border-color)',
      paddingTop: '3rem',
      paddingBottom: '2rem',
      marginTop: 'auto',
      transition: 'background-color 0.2s ease, border-color 0.2s ease'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '2.25rem',
          marginBottom: '2.5rem'
        }}>
          {/* Col 1 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1rem' }}>
              <div style={{
                width: '2.25rem',
                height: '2.25rem',
                borderRadius: '0.625rem',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Globe2 size={18} strokeWidth={2.3} />
              </div>
              <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Eco<span style={{ color: 'var(--primary)' }}>Sphere</span>
              </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.125rem' }}>
              Empowering Indian university students with scientific carbon tracking based on national emission guidelines.
            </p>
            <div className="badge badge-emerald">
              <Shield size={13} /> 100% Student Privacy Preserved
            </div>
          </div>

          {/* Col 2 */}
          <div>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '0.875rem' }}>
              Platform Navigation
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              <li><Link to="/dashboard">Student Dashboard</Link></li>
              <li><Link to="/activities">Activity Ledger</Link></li>
              <li><Link to="/simulator">What-If Scenario Lab</Link></li>
              <li><Link to="/ai-assistant">AI Sustainability Coach</Link></li>
              <li><Link to="/goals">Eco Challenges & Badges</Link></li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '0.875rem' }}>
              Govt & National Standards
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <BookOpen size={14} color="var(--primary)" /> India GHG Program (WRI/TERI/CII)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <BookOpen size={14} color="var(--primary)" /> Central Electricity Authority (CEA)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <BookOpen size={14} color="var(--primary)" /> Automotive Research Assoc. (ARAI)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <BookOpen size={14} color="var(--primary)" /> BMRCL Namma Metro CDM
              </li>
            </ul>
          </div>

          {/* Col 4 */}
          <div>
            <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '0.875rem' }}>
              Campus Climate Action
            </h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '0.875rem' }}>
              Built for Indian institutions aiming for green campus ratings and net-zero student communities.
            </p>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 600 }}>
              National Mission on Sustainable Habitat
            </div>
          </div>
        </div>

        <div style={{
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.8125rem',
          color: 'var(--text-muted)'
        }}>
          <div>
            © {new Date().getFullYear()} EcoSphere Platform. Built for Indian Student Climate Action.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            Engineered with <Heart size={14} color="#ef4444" fill="#ef4444" /> for a sustainable India.
          </div>
        </div>
      </div>
    </footer>
  );
}
