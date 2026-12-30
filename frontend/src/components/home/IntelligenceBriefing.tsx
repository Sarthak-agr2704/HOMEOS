'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { IntelligenceBriefingModel } from '@/lib/types';
import { AmbientCard, StatusPill } from '@/components/ui/AmbientPrimitives';

interface IntelligenceBriefingProps {
  briefing: IntelligenceBriefingModel;
  hasIncidents?: boolean;
}

export function IntelligenceBriefing({ briefing, hasIncidents = false }: IntelligenceBriefingProps) {
  return (
    <AmbientCard className="p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Home Briefing</p>
            <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
              {briefing.headline}
            </h3>
          </div>
        </div>
        <StatusPill
          label={hasIncidents ? 'Needs review' : briefing.confidence_level || 'Grounded'}
          tone={hasIncidents ? 'caution' : 'healthy'}
        />
      </div>

      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
        {briefing.summary}
      </p>

      {briefing.key_observations && briefing.key_observations.length > 0 && (
        <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          {briefing.key_observations.map((obs, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-secondary)] mt-0.5" />
              <span>{obs}</span>
            </li>
          ))}
        </ul>
      )}

      {briefing.active_concerns && briefing.active_concerns.length > 0 && (
        <div className="rounded-xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] p-3.5 space-y-1.5">
          {briefing.active_concerns.map((concern, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-[var(--status-caution)] font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{concern}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)]">
        <span>
          Grounded in {briefing.supporting_event_ids.length} recent record
          {briefing.supporting_event_ids.length === 1 ? '' : 's'}
        </span>
        <Link
          href={hasIncidents ? '/guardian' : '/replay'}
          className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
        >
          <span>{hasIncidents ? 'Review in Guardian' : 'Open Life Replay'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </AmbientCard>
  );
}
