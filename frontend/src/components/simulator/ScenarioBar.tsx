'use client';

import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { api } from '@/lib/api';
import { SimulatorStateModel, ScenarioInfoModel } from '@/lib/types';

interface ScenarioBarProps {
  onEventGenerated?: () => void;
}

export function ScenarioBar({ onEventGenerated }: ScenarioBarProps) {
  const [state, setState] = useState<SimulatorStateModel | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<string>('scenario_a');
  const [speed, setSpeed] = useState<number>(1.0);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchState = async () => {
    try {
      const s = await api.getSimulatorState();
      setState(s);
      if (s.is_running && onEventGenerated) {
        onEventGenerated();
      }
    } catch {
      // Fail silently during startup
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getSimulatorState()
        .then((s) => {
          if (active) {
            setState(s);
            if (s.is_running && onEventGenerated) {
              onEventGenerated();
            }
          }
        })
        .catch(() => {
          // Fail silently during startup
        });
    };
    load();
    const interval = setInterval(load, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [onEventGenerated]);

  const handleStart = async () => {
    setLoading(true);
    try {
      const updated = await api.controlSimulator('start', selectedScenario, speed);
      setState(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePauseResume = async () => {
    if (!state) return;
    const action = state.is_paused ? 'resume' : 'pause';
    try {
      const updated = await api.controlSimulator(action);
      setState(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = async () => {
    try {
      const updated = await api.controlSimulator('reset');
      setState(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSpeedChange = async (newSpeed: number) => {
    setSpeed(newSpeed);
    try {
      await api.controlSimulator('set_speed', undefined, newSpeed);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReSeed = async () => {
    try {
      await api.controlSimulator('seed');
      await fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const progressPercent = state && state.total_steps > 0
    ? (state.current_step / state.total_steps) * 100
    : 0;

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/95 p-5 shadow-2xl backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between border-b border-[#1C2638] pb-4 mb-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#54E7FF]/15 text-[#54E7FF]">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
                Scenario Event Engine
              </h3>
              <span className="rounded bg-[#5EE6A8]/15 px-2 py-0.5 text-[9px] font-mono text-[#5EE6A8]">
                CONNECTED TO LIVE PIPELINE
              </span>
            </div>
            <p className="text-xs text-[#929DB2]">
              Execute realistic multi-device physical sequences to trigger Guardian detection, correlation, and memory
            </p>
          </div>
        </div>

        {/* Speed & Re-Seed Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-[#1C2638] bg-[#080B12] p-1 text-[10px] font-mono">
            <span className="text-[#5E6A80] px-2">SPEED:</span>
            {[1.0, 2.0, 5.0].map((s) => (
              <button
                key={s}
                onClick={() => handleSpeedChange(s)}
                className={`rounded px-2 py-0.5 transition-all ${
                  speed === s ? 'bg-[#54E7FF] text-[#080B12] font-bold' : 'text-[#929DB2] hover:text-[#F4F7FF]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <button
            onClick={handleReSeed}
            className="rounded-lg border border-[#1C2638] bg-[#121927] px-3 py-1.5 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
            title="Reset database to initial seed data"
          >
            Re-seed Clean State
          </button>
        </div>
      </div>

      {/* Selector & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-4">
        {/* Scenario Select Dropdown */}
        <div className="md:col-span-8">
          <select
            value={selectedScenario}
            onChange={(e) => setSelectedScenario(e.target.value)}
            disabled={state?.is_running}
            className="w-full rounded-xl border border-[#1C2638] bg-[#080B12] px-4 py-2.5 text-xs text-[#F4F7FF] font-medium outline-none focus:border-[#54E7FF]/50 disabled:opacity-50"
          >
            {state?.available_scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.total_steps} steps) — {s.expected_outcome}
              </option>
            ))}
          </select>
        </div>

        {/* Primary Playback Triggers */}
        <div className="md:col-span-4 flex items-center gap-2">
          {!state?.is_running ? (
            <button
              onClick={handleStart}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] px-4 py-2.5 text-xs font-bold text-[#080B12] hover:opacity-90 shadow-[0_0_15px_rgba(84,231,255,0.3)] transition-all disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Scenario</span>
            </button>
          ) : (
            <button
              onClick={handlePauseResume}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all ${
                state.is_paused
                  ? 'border-[#5EE6A8] bg-[#5EE6A8]/20 text-[#5EE6A8]'
                  : 'border-[#FFCA72] bg-[#FFCA72]/20 text-[#FFCA72]'
              }`}
            >
              {state.is_paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span>{state.is_paused ? 'Resume Playback' : 'Pause Playback'}</span>
            </button>
          )}

          <button
            onClick={handleReset}
            className="flex items-center justify-center rounded-xl border border-[#1C2638] bg-[#121927] p-2.5 text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
            title="Reset Simulator"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar & Telemetry Status */}
      <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#929DB2]">
            STATUS:{' '}
            <strong className={state?.is_running ? 'text-[#54E7FF]' : 'text-[#5E6A80]'}>
              {state?.is_running ? (state?.is_paused ? 'PAUSED' : 'EXECUTING') : 'IDLE / READY'}
            </strong>
          </span>
          <span className="text-[#54E7FF]">
            Step {state?.current_step || 0} of {state?.total_steps || 0} ({Math.round(progressPercent)}%)
          </span>
        </div>

        {/* Bar */}
        <div className="h-1.5 w-full rounded-full bg-[#1C2638] overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className="h-full bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] transition-all duration-300"
          />
        </div>

        {/* Last Emitted Event Feed */}
        {state?.last_event_summary && (
          <div className="flex items-center gap-2 text-[11px] text-[#929DB2] pt-1">
            <Activity className="h-3 w-3 text-[#5EE6A8] shrink-0" />
            <span className="truncate">{state.last_event_summary}</span>
          </div>
        )}
      </div>
    </div>
  );
}
