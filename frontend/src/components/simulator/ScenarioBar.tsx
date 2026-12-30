'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { SimulatorStateModel } from '@/lib/types';
import { StatusPill } from '@/components/ui/AmbientPrimitives';

interface ScenarioBarProps {
  onEventGenerated?: () => void;
}

export function ScenarioBar({ onEventGenerated }: ScenarioBarProps) {
  const [state, setState] = useState<SimulatorStateModel | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<string>('scenario_a');
  const [loading, setLoading] = useState<boolean>(false);

  const fetchState = async () => {
    try {
      const s = await api.getSimulatorState();
      setState(s);
      if (s.is_running && onEventGenerated) {
        onEventGenerated();
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api
        .getSimulatorState()
        .then((s) => {
          if (active) {
            setState(s);
            if (s.is_running && onEventGenerated) {
              onEventGenerated();
            }
          }
        })
        .catch(() => {});
    };
    load();
    const interval = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [onEventGenerated]);

  const handleAction = async (action: string) => {
    setLoading(true);
    try {
      const updated = await api.controlSimulator(action, action === 'start' ? selectedScenario : undefined, 1.0);
      setState(updated);
      if (onEventGenerated) onEventGenerated();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const progress =
    state && state.total_steps > 0 ? Math.min(100, (state.current_step / state.total_steps) * 100) : 0;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Demo Scenario Runner
            </span>
            <StatusPill label="Simulated" tone="neutral" showIcon={false} className="py-0.5 text-[11px]" />
          </div>
          <p className="text-xs text-[var(--text-muted)] truncate">
            {state?.last_event_summary || 'Run guided household events without physical hardware.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={selectedScenario}
          onChange={(e) => setSelectedScenario(e.target.value)}
          aria-label="Choose a demo scenario"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
        >
          {(state?.available_scenarios || [
            { id: 'scenario_a', name: 'A: Normal Package Delivery' },
            { id: 'scenario_b', name: 'B: Unusual Entrance Activity' },
            { id: 'scenario_c', name: 'C: Daily Timeline Replay' },
            { id: 'scenario_d', name: 'D: Recurring Routine Learning' },
            { id: 'scenario_e', name: 'E: Device Sensor Degradation' },
            { id: 'scenario_f', name: 'F: Care & Wellbeing Check' },
          ]).map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.name}
            </option>
          ))}
        </select>

        {!state?.is_running ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => handleAction('start')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-60 transition-colors"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={() => handleAction(state.is_paused ? 'resume' : 'pause')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-primary)] transition-colors"
          >
            {state.is_paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{state.is_paused ? 'Resume' : 'Pause'}</span>
          </button>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            handleAction('reset').then(fetchState);
          }}
          aria-label="Reset scenario"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>

        {state?.is_running && (
          <div className="hidden sm:flex items-center gap-2 ml-1">
            <div className="h-1.5 w-20 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {state.current_step}/{state.total_steps}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
