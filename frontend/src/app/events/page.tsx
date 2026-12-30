'use client';

import React, { useState, useEffect } from 'react';
import { Activity, Clock, MapPin, Cpu } from 'lucide-react';
import { api } from '@/lib/api';
import { EventModel } from '@/lib/types';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';
import { formatHumanEvent } from '@/components/home/RecentEventStream';
import {
  AmbientCard,
  EmptyState,
  SectionHeading,
  StatusPill,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function LiveEventsPage() {
  const [events, setEvents] = useState<EventModel[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    try {
      const data = await api.getEvents({ limit: 40 });
      setEvents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api
        .getEvents({ limit: 40 })
        .then((data) => {
          if (active) setEvents(data);
        })
        .catch((err) => console.error(err))
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const interval = setInterval(load, 8000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const filtered = events.filter((e) =>
    filterType === 'all' ? true : e.event_type.includes(filterType) || e.severity === filterType
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Live stream"
        title="Household Events"
        subtitle="Recent physical-world events normalized from connected sensors and demo scenarios."
      />

      <ScenarioBar onEventGenerated={fetchEvents} />

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All events' },
          { key: 'package', label: 'Deliveries' },
          { key: 'door', label: 'Doors' },
          { key: 'motion', label: 'Motion' },
          { key: 'high', label: 'High priority' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilterType(f.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              filterType === f.key
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-20" />
          <LoadingSkeleton className="h-20" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="No matching events"
          description="Try another filter or run a demo scenario to watch events appear live."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((evt) => (
            <AmbientCard key={evt.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {formatHumanEvent(evt.event_type, evt.location_name)}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(evt.occurred_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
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
              <div className="flex flex-wrap gap-2 shrink-0">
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
          ))}
        </div>
      )}
    </div>
  );
}
