'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { IncidentModel } from '@/lib/types';
import { IncidentCard } from '@/components/guardian/IncidentCard';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';
import {
  EmptyState,
  MetricTile,
  SectionHeading,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function GuardianPage() {
  const [incidents, setIncidents] = useState<IncidentModel[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  const loadIncidents = useCallback(() => {
    api
      .getIncidents()
      .then((data) => setIncidents(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    const load = () => {
      api
        .getIncidents()
        .then((data) => {
          if (active) setIncidents(data);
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

  const handleAction = async (id: string, action: 'acknowledge' | 'resolve') => {
    try {
      const updated =
        action === 'acknowledge'
          ? await api.acknowledgeIncident(id)
          : await api.resolveIncident(id);
      setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
    } catch (err) {
      console.error(err);
    }
  };

  const openCount = incidents.filter((i) => i.status === 'open').length;
  const ackCount = incidents.filter((i) => i.status === 'acknowledged').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;

  const filtered = incidents.filter((i) =>
    filterStatus === 'all' ? true : i.status === filterStatus
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Home safety center"
        title="Guardian"
        subtitle="Reassuring, transparent incident review with observed facts, possible explanations, unknowns, and suggested actions."
        action={
          <button
            type="button"
            onClick={loadIncidents}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          label="Open for review"
          value={openCount}
          hint={openCount === 0 ? 'No open incidents recorded' : 'Review details below'}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={openCount > 0 ? 'critical' : 'healthy'}
        />
        <MetricTile
          label="Acknowledged"
          value={ackCount}
          hint="Being monitored"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone={ackCount > 0 ? 'caution' : 'neutral'}
        />
        <MetricTile
          label="Resolved"
          value={resolvedCount}
          hint="Completed reviews"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="healthy"
        />
      </div>

      <ScenarioBar onEventGenerated={loadIncidents} />

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter incidents">
        {[
          { key: 'all', label: `All (${incidents.length})` },
          { key: 'open', label: `Open (${openCount})` },
          { key: 'acknowledged', label: `Acknowledged (${ackCount})` },
          { key: 'resolved', label: `Resolved (${resolvedCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={filterStatus === tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
              filterStatus === tab.key
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <LoadingSkeleton className="h-40" />
          <LoadingSkeleton className="h-40" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6 text-[var(--accent-secondary)]" />}
          title="No incidents in this view"
          description="No matching Guardian incidents are currently recorded. Note: absence of an incident only reflects what connected sensors observed."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((inc) => (
            <IncidentCard key={inc.id} incident={inc} onAction={handleAction} />
          ))}
        </div>
      )}
    </div>
  );
}
