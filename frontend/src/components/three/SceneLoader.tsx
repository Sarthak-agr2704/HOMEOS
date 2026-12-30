'use client';

import React from 'react';
import { Home } from 'lucide-react';

export function SceneLoader() {
  return (
    <div
      className="flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center p-6"
      role="status"
      aria-label="Loading 3D Living Space"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-primary)] shadow-[var(--shadow-soft)]">
        <Home className="h-5 w-5 animate-pulse" />
      </div>
      <div>
        <p className="font-heading text-sm font-semibold text-[var(--text-primary)]">
          Preparing your living space
        </p>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Loading miniature home geometry and lighting...
        </p>
      </div>
    </div>
  );
}
