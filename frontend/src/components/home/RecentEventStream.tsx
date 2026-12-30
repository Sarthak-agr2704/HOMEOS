'use client';

import React from 'react';
import Link from 'next/link';
import {
  Package,
  DoorOpen,
  Activity,
  AlertTriangle,
  Cpu,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { EventModel } from '@/lib/types';
import { AmbientCard, EmptyState, StatusPill } from '@/components/ui/AmbientPrimitives';

export function formatHumanEvent(eventType: string, locationName?: string): string {
  const loc = locationName ? ` in ${locationName}` : '';
  switch (eventType) {
    case 'package_delivered':
    case 'delivery_arrived':
      return `A package arrived${locationName ? ` at ${locationName}` : ''}.`;
    case 'package_moved':
      return `A package was moved${locationName ? ` at ${locationName}` : ''}.`;
    case 'door_opened':
      return `${locationName || 'A door'} opened.`;
    case 'door_closed':
      return `${locationName || 'A door'} closed.`;
    case 'motion_detected':
      return `Motion was noticed${loc}.`;
    case 'person_detected':
      return `Someone was spotted${locationName ? ` at ${locationName}` : ''}.`;
    case 'sensor_fault':
    case 'hardware_offline':
    case 'battery_critical':
      return `A device needs attention${loc}.`;
    default:
      return `${eventType.replace(/_/g, ' ')}${loc}.`;
  }
}

function getEventIcon(eventType: string) {
  if (eventType.includes('package') || eventType.includes('delivery')) return Package;
  if (eventType.includes('door')) return DoorOpen;
  if (eventType.includes('fault') || eventType.includes('offline') || eventType.includes('battery')) {
    return Cpu;
  }
  if (eventType.includes('alert') || eventType.includes('breach')) return AlertTriangle;
  return Activity;
}

interface RecentEventStreamProps {
  events: EventModel[];
  filterLocationId?: string | null;
  onClearFilter?: () => void;
}

export function RecentEventStream({
  events,
  filterLocationId,
  onClearFilter,
}: RecentEventStreamProps) {
  const visible = filterLocationId
    ? events.filter((e) => e.location_id === filterLocationId)
    : events;

  return (
    <AmbientCard className="p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Little moments at home
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Recent activity in plain language, backed by sensor records.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {filterLocationId && onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Show all rooms
            </button>
          )}
          <Link
            href="/replay"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            <span>Full journal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-5 w-5" />}
          title="All quiet here"
          description="No recent activity matches this view. Events will appear here as sensors report them or when you run a scenario in Demo Studio."
        />
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {visible.slice(0, 7).map((evt) => {
            const Icon = getEventIcon(evt.event_type);
            const tone =
              evt.severity === 'critical' || evt.severity === 'high'
                ? 'critical'
                : evt.severity === 'medium'
                ? 'caution'
                : 'healthy';

            return (
              <li key={evt.id} className="py-3.5 flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--accent-primary)] mt-0.5">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {formatHumanEvent(evt.event_type, evt.location_name)}
                    </p>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                      {new Date(evt.occurred_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs text-[var(--text-secondary)]">
                      {evt.device_name || evt.source}
                    </span>
                    {evt.is_simulated && (
                      <StatusPill label="Simulated" tone="neutral" showIcon={false} className="py-0.5 text-[11px]" />
                    )}
                    {(evt.severity === 'high' || evt.severity === 'critical' || evt.severity === 'medium') && (
                      <StatusPill label={evt.severity} tone={tone} className="py-0.5 text-[11px]" />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AmbientCard>
  );
}
