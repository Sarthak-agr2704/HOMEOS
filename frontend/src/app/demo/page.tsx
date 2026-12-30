'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Package,
  ShieldAlert,
  BookOpen,
  Sparkles,
  Cpu,
  HeartHandshake,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { api } from '@/lib/api';
import {
  AmbientCard,
  SectionHeading,
  StatusPill,
} from '@/components/ui/AmbientPrimitives';

const SCENARIOS = [
  {
    id: 'scenario_a',
    title: 'Normal Package Delivery',
    description: 'Walk through motion detection, doorbell chime, and parcel arrival at the front entrance.',
    icon: Package,
    link: '/replay',
  },
  {
    id: 'scenario_b',
    title: 'Unusual Entrance Activity',
    description: 'Simulate repeated entrance activity to trigger Guardian’s 4-part explainable incident review.',
    icon: ShieldAlert,
    link: '/guardian',
  },
  {
    id: 'scenario_c',
    title: 'Daily Timeline Replay',
    description: 'Populate a calm 24-hour household timeline across multiple rooms for Life Replay.',
    icon: BookOpen,
    link: '/replay',
  },
  {
    id: 'scenario_d',
    title: 'Adaptive Routine Learning',
    description: 'Generate repeated observations so Insights moves past the cold-start threshold (N≥5).',
    icon: Sparkles,
    link: '/predictions',
  },
  {
    id: 'scenario_e',
    title: 'Device Telemetry Degradation',
    description: 'Trigger repeated sensor faults to test device health alerts and diagnostics.',
    icon: Cpu,
    link: '/devices',
  },
  {
    id: 'scenario_f',
    title: 'Care & Wellbeing Check',
    description: 'Simulate prolonged quiet periods to demonstrate thoughtful check-in alerts.',
    icon: HeartHandshake,
    link: '/guardian',
  },
];

export default function DemoStudioPage() {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<string | null>(null);

  const handleRun = async (id: string, title: string) => {
    setRunningId(id);
    setMessage(null);
    try {
      await api.controlSimulator('start', id, 1.0);
      setCompleted((prev) => ({ ...prev, [id]: true }));
      setMessage(`Started simulated scenario: ${title}.`);
    } catch {
      setMessage('Could not start scenario — check that the backend is awake.');
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Interactive walkthrough"
        title="Demo Studio"
        subtitle="Explore HOME//OS without paid AI keys or physical sensors. Every scenario below generates clearly labeled simulated events."
        action={<StatusPill label="Simulated mode" tone="neutral" showIcon={false} />}
      />

      {message && (
        <div className="rounded-2xl border border-[var(--status-healthy-border)] bg-[var(--status-healthy-bg)] p-4 text-sm text-[var(--status-healthy)] flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {SCENARIOS.map((sc) => {
          const Icon = sc.icon;
          const isDone = Boolean(completed[sc.id]);
          const isBusy = runningId === sc.id;
          return (
            <AmbientCard key={sc.id} className="p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  {isDone && <StatusPill label="Started" tone="healthy" className="py-0.5 text-[11px]" />}
                </div>
                <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                  {sc.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {sc.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleRun(sc.id, sc.title)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-60 transition-colors"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{isBusy ? 'Starting...' : 'Run scenario'}</span>
                </button>
                <Link
                  href={sc.link}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  <span>View</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </AmbientCard>
          );
        })}
      </div>
    </div>
  );
}
