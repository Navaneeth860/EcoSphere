/**
 * ============================================================================
 * FILE: src/components/ui/StatusBadge.jsx
 * MODULE: Reusable Semantic Status Badge Component
 * ============================================================================
 */

import React from 'react';

export default function StatusBadge({ variant = 'emerald', children, style = {} }) {
  return (
    <span className={`badge badge-${variant}`} style={style}>
      {children}
    </span>
  );
}

