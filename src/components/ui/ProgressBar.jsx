/**
 * ============================================================================
 * FILE: src/components/ui/ProgressBar.jsx
 * MODULE: Accessible Theme-Aware Progress Bar Component
 * ============================================================================
 */

import React from 'react';

export default function ProgressBar({ value = 0, max = 100, color, label }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label || 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="progress-fill"
        style={{
          width: `${pct}%`,
          backgroundColor: color || (pct >= 100 ? 'var(--accent)' : 'var(--primary)')
        }}
      />
    </div>
  );
}

