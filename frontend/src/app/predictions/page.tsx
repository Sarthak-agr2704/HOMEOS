'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  X,
  CalendarClock,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PredictionModel } from '@/lib/types';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';
import {
  AmbientCard,
  EmptyState,
  SectionHeading,
  StatusPill,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function PredictionsPage() {
  const [predictions, setPredictions] = useState<PredictionModel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPredictions = useCallback(async () => {
    try {
      const data = await api.getPredictions();
      setPredictions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getPredictions()
      .then((data) => {
        if (active) setPredictions(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFeedback = async (id: string, feedback: 'useful' | 'incorrect' | 'dismissed') => {
    try {
      const updated = await api.submitPredictionFeedback(id, feedback);
      setPredictions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Adaptive intelligence"
        title="Insights & Routines"
        subtitle="Evidence-based patterns calculated from your household's actual event history, with sample sizes and honest uncertainty."
        action={
          <button
            type="button"
            onClick={fetchPredictions}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Re-evaluate</span>
          </button>
        }
      />

      <ScenarioBar onEventGenerated={fetchPredictions} />

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
        <Info className="h-4 w-4 shrink-0 text-[var(--accent-primary)] mt-0.5" />
        <p className="leading-relaxed">
          Patterns require at least <strong className="text-[var(--text-primary)]">5 observations</strong> before being marked active. Cold-start patterns clearly show how many observations are still needed.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <LoadingSkeleton className="h-48" />
          <LoadingSkeleton className="h-48" />
        </div>
      ) : predictions.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="Still learning your home"
          description="No insights have been generated yet. Run Scenario D in Demo Studio or collect real household events to begin discovering routines."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {predictions.map((p) => {
            const isInsufficient = p.status === 'insufficient_data' || p.status === 'learning';
            const tone =
              p.status === 'active' || p.status === 'established'
                ? 'healthy'
                : p.status === 'pattern_changed'
                ? 'caution'
                : 'neutral';

            return (
              <AmbientCard key={p.id} className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusPill
                      label={p.status.replace(/_/g, ' ')}
                      tone={tone}
                      className="py-0.5 text-[11px] capitalize"
                    />
                    <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      N={p.sample_size} observations
                    </span>
                  </div>

                  <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                    {p.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {p.description}
                  </p>

                  {p.time_window && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-sage-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-secondary)]">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>{p.time_window}</span>
                    </div>
                  )}

                  {/* Confidence bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs text-[var(--text-muted)]">
                      <span>{isInsufficient ? 'Observation progress' : 'Pattern consistency'}</span>
                      <span className="tabular-nums font-medium text-[var(--text-primary)]">
                        {isInsufficient
                          ? `${Math.min(p.sample_size, 5)}/5`
                          : `${Math.round(p.confidence * 100)}%`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isInsufficient ? 'bg-[var(--accent-honey)]' : 'bg-[var(--accent-sage)]'
                        }`}
                        style={{
                          width: `${
                            isInsufficient
                              ? Math.min(100, (p.sample_size / 5) * 100)
                              : Math.round(p.confidence * 100)
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-3">
                    {p.evidence}
                  </p>
                </div>

                {/* Feedback buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {p.feedback ? `Feedback saved: ${p.feedback}` : 'Is this helpful?'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleFeedback(p.id, 'useful')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        p.feedback === 'useful'
                          ? 'border-[var(--status-healthy-border)] bg-[var(--status-healthy-bg)] text-[var(--status-healthy)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span>Confirm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeedback(p.id, 'incorrect')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        p.feedback === 'incorrect'
                          ? 'border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] text-[var(--status-caution)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" />
                      <span>Incorrect</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss insight"
                      onClick={() => handleFeedback(p.id, 'dismissed')}
                      className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </AmbientCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
