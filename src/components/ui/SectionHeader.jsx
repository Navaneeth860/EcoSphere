/**
 * ============================================================================
 * FILE: src/components/ui/SectionHeader.jsx
 * MODULE: Reusable Page & Section Header Component
 * ============================================================================
 */

import React from 'react';

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  compact = false
}) {
  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '1rem',
      marginBottom: compact ? '1.25rem' : '1.75rem'
    }}>
      <div style={{ minWidth: 0 }}>
        {eyebrow && (
          <div style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            marginBottom: '0.25rem'
          }}>
            {eyebrow}
          </div>
        )}
        <h1 style={{
          fontSize: compact ? '1.625rem' : '1.875rem',
          color: 'var(--text-primary)',
          lineHeight: 1.2
        }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            marginTop: '0.25rem'
          }}>
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem', alignItems: 'center' }}>
          {actions}
        </div>
      )}
    </div>
  );
}

