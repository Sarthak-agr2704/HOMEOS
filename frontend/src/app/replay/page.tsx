'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Clock,
  MapPin,
  Cpu,
  RotateCcw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventModel, DailySummaryModel } from '@/lib/types';
import { formatHumanEvent } from '@/components/home/RecentEventStream';
import {
  AmbientCard,
  EmptyState,
  SectionHeading,
  StatusPill,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function LifeReplayPage() {
  const [events, setEvents] = useState<EventModel[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummaryModel | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchMode, setSearchMode] = useState<string>('Timeline');

  useEffect(() => {
    let active = true;
    Promise.all([api.getDailySummary(), api.getTimeline()])
      .then(([sumData, evts]) => {
        if (active) {
          setDailySummary(sumData);
          setEvents(evts);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!searchQuery.trim()) {
        const evts = await api.getTimeline();
        setEvents(evts);
        setSearchMode('Timeline');
      } else {
        const evts = await api.searchEvents({ query: searchQuery.trim() });
        setEvents(evts);
        setSearchMode('Hybrid search');
      }
      setSelectedHour(null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setSearchQuery('');
    setSelectedSeverity('all');
    setSelectedHour(null);
    setLoading(true);
    try {
      const evts = await api.getTimeline();
      setEvents(evts);
      setSearchMode('Timeline');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter((e) => {
    if (selectedSeverity !== 'all' && e.severity !== selectedSeverity) return false;
    if (selectedHour !== null) {
      const hr = new Date(e.occurred_at).getHours();
      if (hr !== selectedHour) return false;
    }
    return true;
  });

  const maxCount = Math.max(
    1,
    ...(dailySummary?.activity_by_hour.map((h) => h.count) || [1])
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Household memory"
        title="Life Replay"
        subtitle="A calm journal of what happened at home. Search by meaning, time window, or location."
        action={<StatusPill label={searchMode} tone="accent" />}
      />

      {/* Search Bar */}
      <AmbientCard className="p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Try: 'package delivery today' or 'front door activity'"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              Search memory
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset search"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'info', 'medium', 'high', 'critical'].map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSelectedSeverity(sev)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                selectedSeverity === sev
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {sev === 'all' ? 'All severities' : sev}
            </button>
          ))}
        </div>
      </AmbientCard>

      {/* Daily Summary & 24-hour Activity Scrubber */}
      {dailySummary && (
        <AmbientCard className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                Daily rhythm — {dailySummary.date}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-3xl leading-relaxed">
                {dailySummary.briefing}
              </p>
            </div>
            {selectedHour !== null && (
              <button
                type="button"
                onClick={() => setSelectedHour(null)}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Clear hour filter ({selectedHour}:00)
              </button>
            )}
          </div>

          <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-20 pt-2">
            {dailySummary.activity_by_hour.map((bucket) => {
              const heightPct = bucket.count === 0 ? 10 : Math.max(20, (bucket.count / maxCount) * 100);
              const isSelected = selectedHour === bucket.hour;
              return (
                <button
                  key={bucket.hour}
                  type="button"
                  onClick={() =>
                    setSelectedHour((prev) => (prev === bucket.hour ? null : bucket.hour))
                  }
                  title={`${bucket.label}: ${bucket.count} event(s)`}
                  aria-label={`Filter by ${bucket.label}, ${bucket.count} events`}
                  className="flex flex-col items-center justify-end h-full group"
                >
                  <span
                    className={`w-full rounded-t-md transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-primary)]'
                        : bucket.count > 0
                        ? 'bg-[var(--accent-sage)] group-hover:bg-[var(--accent-primary)]'
                        : 'bg-[var(--bg-secondary)]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
          </div>
        </AmbientCard>
      )}

      {/* Journal Timeline */}
      <div className="space-y-3">
        {loading ? (
          <>
            <LoadingSkeleton className="h-20" />
            <LoadingSkeleton className="h-20" />
            <LoadingSkeleton className="h-20" />
          </>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No moments match this filter"
            description="Try a different search phrase, clear the hour filter, or reset filters to see your full household journal."
          />
        ) : (
          filteredEvents.map((evt) => (
            <AmbientCard key={evt.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {formatHumanEvent(evt.event_type, evt.location_name)}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(evt.occurred_at).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {evt.location_name || 'Home'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5" />
                    {evt.device_name || evt.source}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {evt.is_simulated && (
                  <StatusPill label="Simulated" tone="neutral" showIcon={false} className="py-0.5 text-[11px]" />
                )}
                <StatusPill
                  label={evt.severity}
                  tone={
                    evt.severity === 'critical' || evt.severity === 'high'
                      ? 'critical'
                      : evt.severity === 'medium'
                      ? 'caution'
                      : 'healthy'
                  }
                  className="py-0.5 text-[11px]"
                />
              </div>
            </AmbientCard>
          ))
        )}
      </div>
    </div>
  );
}
