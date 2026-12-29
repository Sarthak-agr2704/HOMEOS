'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Activity,
  Cpu,
  BrainCircuit,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  PlayCircle,
  HelpCircle,
  Clock
} from 'lucide-react';
import { api } from '@/lib/api';
import { HomeOverviewModel } from '@/lib/types';
import { FloorPlanSVG } from '@/components/home/FloorPlanSVG';
import { IntelligenceBriefing } from '@/components/home/IntelligenceBriefing';
import { RecentEventStream } from '@/components/home/RecentEventStream';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';

export default function HomeOverviewPage() {
  const [overview, setOverview] = useState<HomeOverviewModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickQuery, setQuickQuery] = useState('');

  const loadData = async () => {
    try {
      const data = await api.getHomeOverview();
      setOverview(data);
    } catch (err) {
      console.error('Failed to load overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getHomeOverview()
        .then((data) => {
          if (active) setOverview(data);
        })
        .catch((err) => console.error('Failed to load overview:', err))
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const interval = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Cinematic Hero Section */}
      <div className="relative overflow-hidden rounded-3xl border border-[#1C2638] bg-gradient-to-r from-[#0D111B] via-[#121927] to-[#0A0E18] p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 h-80 w-80 rounded-full bg-[#54E7FF]/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-xs uppercase tracking-widest text-[#54E7FF]">
                Physical Intelligence Core
              </span>
              <span className="rounded-full bg-[#54E7FF]/15 px-2.5 py-0.5 text-[10px] font-mono text-[#54E7FF]">
                HAVEN OBSIDIAN
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F7FF]">
              Your home, understood.
            </h1>
            <p className="text-sm text-[#929DB2] mt-2 max-w-2xl leading-relaxed">
              Translating physical events into contextual awareness, persistent memory, and predictive intelligence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/demo"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#54E7FF] to-[#A78BFA] px-4 py-2.5 text-xs font-bold text-[#080B12] shadow-[0_0_20px_rgba(84,231,255,0.3)] hover:opacity-95 transition-all"
            >
              <PlayCircle className="h-4 w-4" />
              <span>Hackathon 3-Min Demo</span>
            </Link>

            <Link
              href="/assistant"
              className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-4 py-2.5 text-xs font-semibold text-[#F4F7FF] hover:border-[#54E7FF]/40 hover:bg-[#121927] transition-all"
            >
              <Sparkles className="h-4 w-4 text-[#A78BFA]" />
              <span>Ask Assistant</span>
            </Link>
          </div>
        </div>

        {/* Primary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-[#1C2638]/70">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2]">Household State</span>
            <div className="flex items-center gap-2 mt-1">
              <span className={`h-2 w-2 rounded-full ${overview?.incidents_requiring_review ? 'bg-[#FF6178] animate-pulse' : 'bg-[#5EE6A8]'}`} />
              <span className="text-sm font-bold text-[#F4F7FF] truncate">
                {overview?.household_state || 'Nominal'}
              </span>
            </div>
          </div>

          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2]">Events Today</span>
            <p className="text-sm font-bold font-mono text-[#54E7FF] mt-1">
              {overview?.events_recorded_today || 0} Recorded
            </p>
          </div>

          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2]">Guardian Review</span>
            <p className={`text-sm font-bold font-mono mt-1 ${overview?.incidents_requiring_review ? 'text-[#FF6178]' : 'text-[#5EE6A8]'}`}>
              {overview?.incidents_requiring_review || 0} Open Incidents
            </p>
          </div>

          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2]">Sensors Online</span>
            <p className="text-sm font-bold font-mono text-[#F4F7FF] mt-1">
              {overview?.connected_devices_count || 10} / 10 Connected
            </p>
          </div>
        </div>
      </div>

      {/* Simulator Scenario Controller */}
      <ScenarioBar onEventGenerated={loadData} />

      {/* Intelligence Briefing Banner */}
      {overview?.briefing && (
        <IntelligenceBriefing briefing={overview.briefing} />
      )}

      {/* Interactive Floor Plan Blueprint */}
      {overview && (
        <FloorPlanSVG
          locations={overview.locations}
          devices={[]}
          recentEvents={overview.recent_events}
          incidents={overview.unresolved_incidents}
        />
      )}

      {/* Split Grid: Live Event Feed & Predictive Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Recent Events Feed */}
        <div className="lg:col-span-7">
          <RecentEventStream events={overview?.recent_events || []} />
        </div>

        {/* Predictive Intelligence & Quick Query */}
        <div className="lg:col-span-5 space-y-6">
          {/* Predictive Insight Card */}
          <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-[#1C2638] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-[#A78BFA]" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
                  Predictive Intelligence
                </h3>
              </div>
              <Link href="/predictions" className="text-[11px] text-[#A78BFA] hover:underline">
                View All
              </Link>
            </div>

            {overview?.latest_prediction ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#F4F7FF]">
                    {overview.latest_prediction.title}
                  </h4>
                  <span className="rounded bg-[#5EE6A8]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#5EE6A8]">
                    {Math.round(overview.latest_prediction.confidence * 100)}% CONFIDENCE
                  </span>
                </div>

                <p className="text-xs text-[#929DB2] leading-relaxed">
                  {overview.latest_prediction.description}
                </p>

                <div className="rounded-lg bg-[#080B12] p-2.5 border border-[#1C2638] text-[11px] text-[#54E7FF] font-mono">
                  Evidence: {overview.latest_prediction.evidence}
                </div>
              </div>
            ) : (
              <div className="py-4 text-xs text-[#5E6A80] italic">
                Accumulating physical event history to establish qualified predictive patterns.
              </div>
            )}
          </div>

          {/* Quick Ask HOME//OS Panel */}
          <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-[#54E7FF]" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
                Ask HOME//OS
              </h3>
            </div>

            <p className="text-xs text-[#929DB2] mb-4">
              Ask natural-language inquiries grounded in verified physical event history.
            </p>

            <div className="space-y-2 mb-4">
              {[
                'What happened while I was away?',
                'When was the last delivery?',
                'Is anything unusual happening?'
              ].map((q) => (
                <Link
                  key={q}
                  href={`/assistant?q=${encodeURIComponent(q)}`}
                  className="flex items-center justify-between rounded-xl border border-[#1C2638] bg-[#080B12] p-2.5 text-xs text-[#929DB2] hover:border-[#54E7FF]/40 hover:text-[#54E7FF] transition-all"
                >
                  <span>{q}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ))}
            </div>

            <Link
              href="/assistant"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#121927] border border-[#1C2638] p-2.5 text-xs font-semibold text-[#F4F7FF] hover:bg-[#192236] transition-all"
            >
              <span>Open Full Conversational Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
