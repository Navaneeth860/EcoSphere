/**
 * ============================================================================
 * FILE: src/components/ui/KpiCard.jsx
 * MODULE: Reusable SaaS KPI Metric Card Component
 * ============================================================================
 */

import React from 'react';

const ACCENT_MAP = {
  emerald: {
    iconBg: 'var(--badge-emerald-bg)',
    iconFg: 'var(--primary)',
    valueFg: 'var(--primary)'
  },
  blue: {
    iconBg: 'var(--badge-blue-bg)',
    iconFg: 'var(--transport-color)',
    valueFg: 'var(--text-primary)'
  },
  green: {
    iconBg: 'var(--badge-emerald-bg)',
    iconFg: 'var(--accent)',
    valueFg: 'var(--accent)'
  },
  purple: {
    iconBg: 'var(--badge-purple-bg)',
    iconFg: 'var(--goods-color)',
    valueFg: 'var(--text-primary)'
  },
  amber: {
    iconBg: 'var(--badge-amber-bg)',
    iconFg: 'var(--energy-color)',
    valueFg: 'var(--text-primary)'
  }
};

export default function KpiCard({
  label,
  value,
  unit,
  supporting,
  icon: Icon,
  accent = 'emerald',
  featured = false
}) {
  const palette = ACCENT_MAP[accent] || ACCENT_MAP.emerald;

  return (
    <div
      className={`card ${featured ? 'card-featured' : ''}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '0.625rem',
        minWidth: 0
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.04em'
        }}>
          {label}
        </span>

        {Icon && (
          <div style={{
            width: '2rem',
            height: '2rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: palette.iconBg,
            color: palette.iconFg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Icon size={17} />
          </div>
        )}
      </div>

      <div className="tabular-nums" style={{
        fontSize: featured ? '1.875rem' : '1.75rem',
        fontWeight: 800,
        color: featured ? palette.valueFg : 'var(--text-primary)',
        lineHeight: 1.15,
        letterSpacing: '-0.02em'
      }}>
        {value}
        {unit && (
          <span style={{
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginLeft: '0.35rem'
          }}>
            {unit}
          </span>
        )}
      </div>

      {supporting && (
        <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
          {supporting}
        </div>
      )}
    </div>
  );
}

