'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  HelpCircle,
  ShieldCheck,
  MapPin,
  Clock,
} from 'lucide-react';
import { IncidentModel } from '@/lib/types';
import { AmbientCard, StatusPill, StatusTone } from '@/components/ui/AmbientPrimitives';

interface IncidentCardProps {
  incident: IncidentModel;
  onAction: (id: string, action: 'acknowledge' | 'resolve') => void;
}

export function IncidentCard({ incident, onAction }: IncidentCardProps) {
  const [expanded, setExpanded] = useState(incident.status === 'open');

  const severityTone: StatusTone =
    incident.severity === 'critical' || incident.severity === 'high'
      ? 'critical'
      : incident.severity === 'medium'
      ? 'caution'
      : 'neutral';

  const statusTone: StatusTone =
    incident.status === 'resolved'
      ? 'healthy'
      : incident.status === 'acknowledged'
      ? 'caution'
      : severityTone;

  return (
    <AmbientCard
      className={`p-5 sm:p-6 space-y-4 ${
        incident.status === 'open' && (incident.severity === 'critical' || incident.severity === 'high')
          ? 'border-[var(--status-critical-border)]'
          : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label={`${incident.severity} priority`} tone={severityTone} />
            <StatusPill label={incident.status} tone={statusTone} />
          </div>
          <h3 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            {incident.title}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {incident.evidence_summary}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {incident.location_name || 'Home'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {new Date(incident.created_at).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {incident.status === 'open' && (
            <button
              type="button"
              onClick={() => onAction(incident.id, 'acknowledge')}
              className="rounded-xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-caution)] hover:opacity-90 transition-opacity"
            >
              Acknowledge
            </button>
          )}
          {incident.status !== 'resolved' && (
            <button
              type="button"
              onClick={() => onAction(incident.id, 'resolve')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-secondary)] hover:opacity-90 px-3.5 py-2 text-xs font-medium text-white transition-opacity"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark resolved</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <span>{expanded ? 'Hide details' : 'Why was this flagged?'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* 4-part transparent explainability */}
      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Eye className="h-4 w-4 text-[var(--accent-secondary)]" />
              <span>Observed facts</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc list-inside">
              {incident.observed_facts.length > 0 ? (
                incident.observed_facts.map((f, i) => <li key={i}>{f}</li>)
              ) : (
                <li>No detailed observations recorded.</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <Lightbulb className="h-4 w-4 text-[var(--accent-honey-text)]" />
              <span>Possible explanations</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc list-inside">
              {incident.inferred_explanations.length > 0 ? (
                incident.inferred_explanations.map((f, i) => <li key={i}>{f}</li>)
              ) : (
                <li>No inferred interpretations available.</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
              <HelpCircle className="h-4 w-4 text-[var(--text-muted)]" />
              <span>What we do not know</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc list-inside">
              {incident.unknown_factors.length > 0 ? (
                incident.unknown_factors.map((f, i) => <li key={i}>{f}</li>)
              ) : (
                <li>Intent and identity cannot be verified by these sensors alone.</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--status-healthy-border)] bg-[var(--status-healthy-bg)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--status-healthy)]">
              <ShieldCheck className="h-4 w-4" />
              <span>Suggested next step</span>
            </div>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              {incident.recommended_action}
            </p>
          </div>
        </div>
      )}
    </AmbientCard>
  );
}
