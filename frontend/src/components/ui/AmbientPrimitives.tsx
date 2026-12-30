'use client';

import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
  Sparkles,
} from 'lucide-react';

export function AmbientCard({
  children,
  className = '',
  elevated = false,
}: {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-subtle)] ${
        elevated
          ? 'bg-[var(--bg-elevated)] shadow-[var(--shadow-elevated)]'
          : 'bg-[var(--bg-card)] shadow-[var(--shadow-card)]'
      } transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  action,
  className = '',
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${className}`}>
      <div>
        {eyebrow && (
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">
            {eyebrow}
          </p>
        )}
        <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export type StatusTone = 'healthy' | 'caution' | 'critical' | 'neutral' | 'accent';

const TONE_MAP: Record<
  StatusTone,
  { bg: string; text: string; border: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  healthy: {
    bg: 'bg-[var(--status-healthy-bg)]',
    text: 'text-[var(--status-healthy)]',
    border: 'border-[var(--status-healthy-border)]',
    Icon: CheckCircle2,
  },
  caution: {
    bg: 'bg-[var(--status-caution-bg)]',
    text: 'text-[var(--status-caution)]',
    border: 'border-[var(--status-caution-border)]',
    Icon: AlertTriangle,
  },
  critical: {
    bg: 'bg-[var(--status-critical-bg)]',
    text: 'text-[var(--status-critical)]',
    border: 'border-[var(--status-critical-border)]',
    Icon: ShieldAlert,
  },
  neutral: {
    bg: 'bg-[var(--status-neutral-bg)]',
    text: 'text-[var(--status-neutral)]',
    border: 'border-[var(--status-neutral-border)]',
    Icon: Info,
  },
  accent: {
    bg: 'bg-[var(--accent-primary-soft)]',
    text: 'text-[var(--accent-primary)]',
    border: 'border-[var(--accent-primary)]/30',
    Icon: Sparkles,
  },
};

export function StatusPill({
  label,
  tone = 'neutral',
  className = '',
  showIcon = true,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
  showIcon?: boolean;
}) {
  const cfg = TONE_MAP[tone];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${cfg.bg} ${cfg.text} ${cfg.border} ${className}`}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

export function MetricTile({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone?: StatusTone;
}) {
  const iconToneClass =
    tone === 'healthy'
      ? 'bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]'
      : tone === 'caution'
      ? 'bg-[var(--status-caution-bg)] text-[var(--status-caution)]'
      : tone === 'critical'
      ? 'bg-[var(--status-critical-bg)] text-[var(--status-critical)]'
      : tone === 'accent'
      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]';

  return (
    <AmbientCard className="p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconToneClass}`}>
          {icon}
        </span>
      </div>
      <div>
        <div className="font-heading text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
          {value}
        </div>
        {hint && (
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-snug">{hint}</p>
        )}
      </div>
    </AmbientCard>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
        {icon}
      </div>
      <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ className = 'h-24 w-full' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] ${className}`}
      aria-busy="true"
      aria-label="Loading"
    />
  );
}
