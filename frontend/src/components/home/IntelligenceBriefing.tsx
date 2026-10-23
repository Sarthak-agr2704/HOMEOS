'use client';

import React from 'react';
import Link from 'next/link';
import { IntelligenceBriefingModel } from '@/lib/types';
import { Sparkles, ShieldCheck, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';

interface IntelligenceBriefingProps {
  briefing: IntelligenceBriefingModel;
  onInspectSupporting?: () => void;
}

export function IntelligenceBriefing({ briefing, onInspectSupporting }: IntelligenceBriefingProps) {
  const hasConcerns = briefing.active_concerns && briefing.active_concerns.length > 0;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#1C2638] bg-gradient-to-br from-[#0D111B] via-[#121927] to-[#0A0E18] p-6 shadow-2xl backdrop-blur-xl">
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-[#54E7FF]/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-10 h-48 w-48 rounded-full bg-[#A78BFA]/5 blur-3xl pointer-events-none" />

      {/* Top Header Badge */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#54E7FF]/15 text-[#54E7FF]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#54E7FF]">
              Intelligence Briefing
            </span>
            <span className="ml-2 text-[10px] text-[#5E6A80] font-mono">
              GENERATED {new Date(briefing.generated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-[#1C2638] bg-[#080B12]/60 px-2.5 py-1 text-[10px] font-mono text-[#929DB2]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#5EE6A8]" />
          <span>{briefing.confidence_level}</span>
        </div>
      </div>

      {/* Headline & Summary */}
      <h2 className="text-xl font-bold tracking-tight text-[#F4F7FF] mb-2">
        {briefing.headline}
      </h2>
      <p className="text-sm text-[#929DB2] leading-relaxed mb-5 max-w-3xl">
        {briefing.summary}
      </p>

      {/* Key Observations and Concerns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#1C2638]/60 pt-4 mb-4">
        {/* Observations */}
        <div>
          <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2] mb-2 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#5EE6A8]" />
            <span>Key Observations</span>
          </h4>
          <ul className="space-y-1.5 text-xs text-[#F4F7FF]">
            {briefing.key_observations.map((obs, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#54E7FF] font-mono text-sm leading-none">•</span>
                <span className="text-[#929DB2] leading-snug">{obs}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Concerns or Status */}
        <div>
          <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2] mb-2 flex items-center gap-1.5">
            <AlertCircle className={`h-3.5 w-3.5 ${hasConcerns ? 'text-[#FFCA72]' : 'text-[#5EE6A8]'}`} />
            <span>{hasConcerns ? 'Active Recommendations' : 'Integrity Status'}</span>
          </h4>
          {hasConcerns ? (
            <ul className="space-y-1.5 text-xs text-[#F4F7FF]">
              {briefing.active_concerns.map((con, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#FFCA72] font-mono text-sm leading-none">•</span>
                  <span className="text-[#FFCA72] leading-snug">{con}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#5EE6A8] leading-snug">
              All zones verified nominal. Zero unauthorized physical transitions recorded.
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between border-t border-[#1C2638]/60 pt-4">
        <div className="text-[11px] text-[#5E6A80] font-mono">
          Linked to {briefing.supporting_event_ids.length} verified physical events
        </div>

        <Link
          href="/replay"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#54E7FF] hover:text-[#54E7FF]/80 transition-colors"
        >
          <span>Inspect Supporting Event Records</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
