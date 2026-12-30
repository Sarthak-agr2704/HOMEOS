'use client';

import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Battery,
  Wifi,
  WifiOff,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Clock,
} from 'lucide-react';
import { api } from '@/lib/api';
import { DeviceModel } from '@/lib/types';
import {
  AmbientCard,
  MetricTile,
  SectionHeading,
  StatusPill,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function DevicesPage() {
  const [devices, setDevices] = useState<DeviceModel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDevices = async () => {
    try {
      const data = await api.getDevices();
      setDevices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getDevices()
      .then((data) => {
        if (active) setDevices(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const onlineCount = devices.filter((d) => d.connection_status === 'online').length;
  const attentionCount = devices.filter((d) => d.connection_status !== 'online').length;

  // Group devices by room
  const grouped = devices.reduce<Record<string, DeviceModel[]>>((acc, d) => {
    const room = d.location_name || 'Unassigned';
    if (!acc[room]) acc[room] = [];
    acc[room].push(d);
    return acc;
  }, {});

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Connected home"
        title="Devices"
        subtitle="Room-by-room device health, battery levels, connection sources, and last-seen timestamps."
        action={
          <button
            type="button"
            onClick={fetchDevices}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          label="Total devices"
          value={devices.length}
          hint="Paired or simulated sensors"
          icon={<Cpu className="h-4 w-4" />}
          tone="neutral"
        />
        <MetricTile
          label="Online"
          value={onlineCount}
          hint="Reporting normally"
          icon={<Wifi className="h-4 w-4" />}
          tone="healthy"
        />
        <MetricTile
          label="Needs attention"
          value={attentionCount}
          hint={attentionCount === 0 ? 'All devices healthy' : 'Offline or degraded'}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={attentionCount > 0 ? 'caution' : 'healthy'}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <LoadingSkeleton className="h-36" />
          <LoadingSkeleton className="h-36" />
          <LoadingSkeleton className="h-36" />
        </div>
      ) : devices.length === 0 ? (
        <EmptyState
          icon={<Cpu className="h-6 w-6" />}
          title="No devices connected yet"
          description="Configure Home Assistant or MQTT in Settings, or start Demo Studio to explore simulated sensors."
        />
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([room, list]) => (
            <section key={room} className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                  {room}
                </h3>
                <span className="text-xs text-[var(--text-muted)]">({list.length})</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((d) => {
                  const isOnline = d.connection_status === 'online';
                  const isDegraded = d.connection_status === 'degraded';
                  const tone = isOnline ? 'healthy' : isDegraded ? 'caution' : 'critical';

                  return (
                    <AmbientCard key={d.id} className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-heading text-sm font-semibold text-[var(--text-primary)] truncate">
                            {d.name}
                          </h4>
                          <p className="text-xs text-[var(--text-muted)] capitalize">
                            {d.type.replace(/_/g, ' ')}
                          </p>
                        </div>
                        <StatusPill
                          label={d.connection_status}
                          tone={tone}
                          className="py-0.5 text-[11px]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          {isOnline ? (
                            <Wifi className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                          ) : (
                            <WifiOff className="h-3.5 w-3.5 text-[var(--status-caution)]" />
                          )}
                          <span className="capitalize">{d.integration_source}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Battery className="h-3.5 w-3.5" />
                          {d.battery_level !== undefined && d.battery_level !== null
                            ? `${d.battery_level}%`
                            : 'Wired'}
                        </span>
                      </div>

                      <p className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Clock className="h-3 w-3" />
                        Last seen{' '}
                        {new Date(d.last_seen_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </AmbientCard>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
