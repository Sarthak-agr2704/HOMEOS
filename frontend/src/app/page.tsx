'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  AlertTriangle,
  Cpu,
  Activity,
  Sparkles,
  MessageCircle,
  ArrowRight,
  Thermometer,
  CalendarClock,
  PlayCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { HomeOverviewModel } from '@/lib/types';
import { RoomExplorer } from '@/components/living-space/RoomExplorer';
import { IntelligenceBriefing } from '@/components/home/IntelligenceBriefing';
import { RecentEventStream } from '@/components/home/RecentEventStream';
import {
  AmbientCard,
  MetricTile,
  SectionHeading,
  StatusPill,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning. Your home is ready for the day.';
  if (hr < 17) return "Good afternoon. Here's what's happening at home.";
  return 'Good evening. Your home is winding down.';
}

export default function HomeOverviewPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<HomeOverviewModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    let active = true;
    const load = () => {
      api
        .getHomeOverview()
        .then((data) => {
          if (active) {
            setOverview(data);
            setError(null);
          }
        })
        .catch(() => {
          if (active) setError('Unable to reach the HOME//OS backend right now.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const interval = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) {
      router.push('/assistant');
      return;
    }
    router.push(`/assistant?q=${encodeURIComponent(q)}`);
  };

  if (loading && !overview) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <LoadingSkeleton className="h-44" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
        </div>
        <LoadingSkeleton className="h-80" />
      </div>
    );
  }

  const hasIncidents = (overview?.incidents_requiring_review ?? 0) > 0;
  const safetyTone = hasIncidents ? 'caution' : 'healthy';

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      {/* Section A: Personalized Welcome Hero */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] p-6 sm:p-8 lg:p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[var(--accent-sage-soft)] blur-3xl opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[var(--accent-primary-soft)] blur-3xl opacity-80"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label={hasIncidents ? 'Attention suggested' : 'In harmony'}
                tone={safetyTone}
              />
              {overview?.household_name && (
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {overview.household_name}
                </span>
              )}
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-semibold text-[var(--text-primary)] tracking-tight leading-tight">
              {getGreeting()}
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {overview?.briefing?.summary ||
                'Your home, in harmony. A home that understands you.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/assistant"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Ask your home</span>
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors"
            >
              <PlayCircle className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>Demo Studio</span>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] p-4 text-sm text-[var(--status-caution)] flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Section B: Home at a Glance */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="At a glance"
          title="Home status"
          subtitle="Live summary drawn strictly from connected sensors and recorded events."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricTile
            label="Guardian safety"
            value={hasIncidents ? `${overview?.incidents_requiring_review} to review` : 'Calm'}
            hint={
              hasIncidents
                ? 'Unresolved incidents need your attention'
                : 'No open incidents recorded'
            }
            icon={hasIncidents ? <AlertTriangle className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            tone={hasIncidents ? 'caution' : 'healthy'}
          />
          <MetricTile
            label="Connected devices"
            value={overview?.connected_devices_count ?? 0}
            hint="Reporting online telemetry"
            icon={<Cpu className="h-4 w-4" />}
            tone="healthy"
          />
          <MetricTile
            label="Activity today"
            value={overview?.events_recorded_today ?? 0}
            hint="Events recorded since midnight"
            icon={<Activity className="h-4 w-4" />}
            tone="accent"
          />
          <MetricTile
            label="Environmental comfort"
            value="Not paired"
            hint="Connect a temperature sensor to view readings"
            icon={<Thermometer className="h-4 w-4" />}
            tone="neutral"
          />
        </div>
      </section>

      {/* Interactive 3D Living Space Hero */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Living Space"
          title="Enter your home"
          subtitle="Orbit the miniature home, open the roof to inspect rooms, or select any household object to jump to its intelligence module."
        />
        <RoomExplorer
          locations={overview?.locations ?? []}
          unresolvedIncidents={overview?.unresolved_incidents ?? []}
          onSelectLocation={(id) => setSelectedRoom((prev) => (prev === id ? null : id))}
        />
      </section>

      {/* Section C: Intelligent Home Briefing */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          {overview?.briefing && (
            <IntelligenceBriefing
              briefing={overview.briefing}
              hasIncidents={hasIncidents}
            />
          )}
        </div>
        <div className="lg:col-span-7">
          <RecentEventStream
            events={overview?.recent_events ?? []}
            filterLocationId={selectedRoom}
            onClearFilter={() => setSelectedRoom(null)}
          />
        </div>
      </section>

      {/* Section F + G: Ask Your Home & Upcoming Moments */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          {/* Ask your home */}
          <AmbientCard className="p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                  Ask your home
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Grounded answers from your real household history.
                </p>
              </div>
            </div>

            <form onSubmit={handleAskSubmit} className="flex gap-2">
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="What happened while I was away?"
                className="flex-1 min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 py-2.5 text-sm font-medium text-white shrink-0 transition-colors"
              >
                Ask
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {[
                'When was my last delivery?',
                'Is anything unusual?',
                'Check sensor health',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => router.push(`/assistant?q=${encodeURIComponent(prompt)}`)}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </AmbientCard>
        </div>

        <div className="lg:col-span-5">
          {/* Upcoming moments / Latest prediction */}
          <AmbientCard className="p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-sage-soft)] text-[var(--accent-secondary)]">
                  <CalendarClock className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                    Upcoming moments
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Patterns learned from your household.
                  </p>
                </div>
              </div>
              <Link
                href="/predictions"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <span>Insights</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {overview?.latest_prediction ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {overview.latest_prediction.title}
                  </span>
                  <StatusPill
                    label={`N=${overview.latest_prediction.sample_size}`}
                    tone={overview.latest_prediction.sample_size >= 5 ? 'healthy' : 'neutral'}
                    showIcon={false}
                    className="py-0.5 text-[11px]"
                  />
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {overview.latest_prediction.description}
                </p>
                {overview.latest_prediction.time_window && (
                  <p className="text-xs font-medium text-[var(--accent-secondary)]">
                    Window: {overview.latest_prediction.time_window}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-secondary)] mt-0.5" />
                <span>
                  Still learning your household rhythms. Patterns appear once enough distinct observations are recorded.
                </span>
              </div>
            )}
          </AmbientCard>
        </div>
      </section>
    </div>
  );
}
