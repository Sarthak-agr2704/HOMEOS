'use client';

import React, { useState } from 'react';
import { IncidentModel } from '@/lib/types';
import {
  ShieldAlert,
  CheckCircle,
  Eye,
  HelpCircle,
  AlertTriangle,
  Lightbulb,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { api } from '@/lib/api';

interface IncidentCardProps {
  incident: IncidentModel;
  onStatusChange?: (updated: IncidentModel) => void;
}

export function IncidentCard({ incident, onStatusChange }: IncidentCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);

  const handleAction = async (action: 'acknowledge' | 'resolve') => {
    setLoadingAction(true);
    try {
      let updated: IncidentModel;
      if (action === 'acknowledge') {
        updated = await api.acknowledgeIncident(incident.id);
      } else {
        updated = await api.resolveIncident(incident.id);
      }
      if (onStatusChange) onStatusChange(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAction(false);
    }
  };

  const getSeverityStyle = (sev: string) => {
    switch (sev) {
      case 'critical':
        return 'border-[#FF6178]/50 bg-[#FF6178]/10 text-[#FF6178]';
      case 'high':
        return 'border-[#FF6178]/40 bg-[#FF6178]/10 text-[#FF6178]';
      case 'medium':
        return 'border-[#FFCA72]/40 bg-[#FFCA72]/10 text-[#FFCA72]';
      default:
        return 'border-[#54E7FF]/30 bg-[#54E7FF]/10 text-[#54E7FF]';
    }
  };

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/90 shadow-2xl backdrop-blur-xl overflow-hidden transition-all">
      {/* Top Header */}
      <div className="p-5 border-b border-[#1C2638]/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${getSeverityStyle(incident.severity)}`}>
            <ShieldAlert className="h-5 w-5" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#F4F7FF]">{incident.title}</h3>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${getSeverityStyle(incident.severity)}`}>
                {incident.severity}
              </span>
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-mono font-semibold uppercase ${
                incident.status === 'resolved'
                  ? 'bg-[#5EE6A8]/20 text-[#5EE6A8]'
                  : incident.status === 'acknowledged'
                  ? 'bg-[#FFCA72]/20 text-[#FFCA72]'
                  : 'bg-[#FF6178]/20 text-[#FF6178]'
              }`}>
                {incident.status}
              </span>
            </div>
            <p className="text-xs text-[#929DB2] mt-0.5">
              Flagged at {incident.location_name || 'Home'} • Rule: <span className="font-mono text-[#54E7FF]">{incident.detection_rule}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {incident.status === 'open' && (
            <button
              disabled={loadingAction}
              onClick={() => handleAction('acknowledge')}
              className="rounded-lg border border-[#FFCA72]/40 bg-[#FFCA72]/10 px-3 py-1.5 text-xs font-medium text-[#FFCA72] hover:bg-[#FFCA72]/20 transition-all disabled:opacity-50"
            >
              Acknowledge
            </button>
          )}

          {incident.status !== 'resolved' && (
            <button
              disabled={loadingAction}
              onClick={() => handleAction('resolve')}
              className="rounded-lg bg-[#5EE6A8]/20 border border-[#5EE6A8]/40 px-3 py-1.5 text-xs font-semibold text-[#5EE6A8] hover:bg-[#5EE6A8]/30 transition-all disabled:opacity-50"
            >
              Mark Resolved
            </button>
          )}

          <button
            onClick={() => setExpanded(!expanded)}
            className="rounded-lg p-1.5 text-[#929DB2] hover:bg-[#121927] hover:text-[#F4F7FF]"
            title={expanded ? 'Collapse Details' : 'Expand Details'}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="bg-[#121927]/60 px-5 py-3 border-b border-[#1C2638]/50 flex items-center justify-between">
        <p className="text-xs text-[#F4F7FF] font-medium leading-relaxed">
          {incident.evidence_summary}
        </p>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#5E6A80] shrink-0 ml-4">
          <Clock className="h-3 w-3" />
          <span>{new Date(incident.created_at).toLocaleString()}</span>
        </div>
      </div>

      {/* 4-Part Transparent AI Explainability Section */}
      {expanded && (
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. OBSERVED */}
            <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#54E7FF] mb-2.5">
                <Eye className="h-4 w-4" />
                <span>1. Observed Facts (Telemetry)</span>
              </div>
              <ul className="space-y-1.5 text-xs text-[#929DB2]">
                {incident.observed_facts.map((fact, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#54E7FF] font-mono text-sm leading-none">•</span>
                    <span className="leading-snug">{fact}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 2. INFERRED */}
            <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#A78BFA] mb-2.5">
                <AlertTriangle className="h-4 w-4" />
                <span>2. Inferred Scenarios (Deduction)</span>
              </div>
              <ul className="space-y-1.5 text-xs text-[#929DB2]">
                {incident.inferred_explanations.map((inf, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#A78BFA] font-mono text-sm leading-none">•</span>
                    <span className="leading-snug">{inf}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. UNKNOWN */}
            <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#5E6A80] mb-2.5">
                <HelpCircle className="h-4 w-4" />
                <span>3. Critical Unknowns</span>
              </div>
              <ul className="space-y-1.5 text-xs text-[#929DB2]">
                {incident.unknown_factors.map((unk, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#5E6A80] font-mono text-sm leading-none">•</span>
                    <span className="leading-snug">{unk}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 4. RECOMMENDED */}
            <div className="rounded-xl border border-[#5EE6A8]/30 bg-[#5EE6A8]/5 p-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#5EE6A8] mb-2.5">
                <Lightbulb className="h-4 w-4" />
                <span>4. Recommended Safe Action</span>
              </div>
              <p className="text-xs text-[#F4F7FF] font-medium leading-relaxed">
                {incident.recommended_action}
              </p>
              <p className="text-[10px] text-[#5E6A80] mt-2 font-mono">
                System rule: Physical actions require explicit human authorization.
              </p>
            </div>
          </div>

          {/* Triggering Event Sequence */}
          {incident.triggering_events && incident.triggering_events.length > 0 && (
            <div className="border-t border-[#1C2638] pt-4">
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#929DB2] mb-3">
                Chronological Contributing Events ({incident.triggering_events.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {incident.triggering_events.map((e, idx) => (
                  <div
                    key={e.id || idx}
                    className="flex items-center gap-2 rounded-lg border border-[#1C2638] bg-[#080B12] px-3 py-1.5 text-xs font-mono"
                  >
                    <span className="text-[#54E7FF]">#{idx + 1}</span>
                    <span className="text-[#F4F7FF] font-sans">{e.event_type.replace('_', ' ')}</span>
                    <span className="text-[10px] text-[#5E6A80]">
                      {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
