'use client';

import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { AutomationModel } from '@/lib/types';
import {
  AmbientCard,
  EmptyState,
  SectionHeading,
  StatusPill,
  LoadingSkeleton,
} from '@/components/ui/AmbientPrimitives';

export default function AutomationsPage() {
  const [automations, setAutomations] = useState<AutomationModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getAutomations()
      .then((data) => {
        if (active) setAutomations(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (id: string, currentEnabled: boolean) => {
    try {
      const updated = await api.toggleAutomation(id, !currentEnabled);
      setAutomations((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Authorized actions"
        title="Automations"
        subtitle="Thoughtful rules that keep your home comfortable while keeping you in control of consequential actions."
      />

      <div className="rounded-2xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] p-4 flex items-start gap-3 text-xs text-[var(--status-caution)]">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold">Safety boundary:</strong> High-consequence actions (such as unlocking doors or disarming security) cannot run autonomously. Simulated device toggles are clearly labeled.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LoadingSkeleton className="h-40" />
          <LoadingSkeleton className="h-40" />
        </div>
      ) : automations.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="h-6 w-6" />}
          title="No automations configured"
          description="Create rules to send calm notifications or run authorized comfort routines when household events occur."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {automations.map((auto) => (
            <AmbientCard key={auto.id} className="p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                      {auto.name}
                    </h3>
                    {auto.description && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {auto.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={auto.enabled}
                    aria-label={`Toggle ${auto.name}`}
                    onClick={() => handleToggle(auto.id, auto.enabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      auto.enabled ? 'bg-[var(--accent-secondary)]' : 'bg-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        auto.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill
                    label={auto.enabled ? 'Active' : 'Paused'}
                    tone={auto.enabled ? 'healthy' : 'neutral'}
                    className="py-0.5 text-[11px]"
                  />
                  <StatusPill
                    label={auto.action_type.replace(/_/g, ' ')}
                    tone="accent"
                    showIcon={false}
                    className="py-0.5 text-[11px]"
                  />
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)] space-y-1">
                  <div>
                    <span className="font-medium text-[var(--text-primary)]">When: </span>
                    {auto.trigger_type.replace(/_/g, ' ')}
                  </div>
                  <div>
                    <span className="font-medium text-[var(--text-primary)]">Then: </span>
                    {auto.action_type.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {auto.last_executed_at
                    ? `Last ran ${new Date(auto.last_executed_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : 'Not triggered yet'}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--accent-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Safe action
                </span>
              </div>
            </AmbientCard>
          ))}
        </div>
      )}
    </div>
  );
}
