'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Filter,
  RefreshCw,
  PlusCircle,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { api } from '@/lib/api';
import { IncidentModel } from '@/lib/types';
import { IncidentCard } from '@/components/guardian/IncidentCard';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';

export default function GuardianPage() {
  const [incidents, setIncidents] = useState<IncidentModel[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchIncidents = async () => {
    try {
      const data = await api.getIncidents();
      setIncidents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getIncidents()
        .then((data) => {
          if (active) setIncidents(data);
        })
        .catch((err) => console.error(err))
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

  const filteredIncidents = incidents.filter((i) => {
    if (filterStatus === 'all') return true;
    return i.status === filterStatus;
  });

  const openCount = incidents.filter((i) => i.status === 'open').length;
  const ackCount = incidents.filter((i) => i.status === 'acknowledged').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Guardian Header Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#FF6178]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Guardian Safety</h1>
            <span className="rounded bg-[#FF6178]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#FF6178]">
              INTELLIGENT ANOMALY DETECTION
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Deterministic rule evaluation paired with transparent 4-part AI explainability (Observed • Inferred • Unknown • Recommended).
          </p>
        </div>

        <button
          onClick={fetchIncidents}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Incidents</span>
        </button>
      </div>

      {/* Simulator Shortcut for Triggering Guardian Scenarios */}
      <ScenarioBar onEventGenerated={fetchIncidents} />

      {/* Incident Status Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#FF6178]/30 bg-[#FF6178]/5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#FF6178]">
              Open & Active Incidents
            </span>
            <AlertTriangle className="h-4 w-4 text-[#FF6178]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#FF6178] mt-2">{openCount}</p>
          <p className="text-[10px] text-[#929DB2] mt-1">Requires user review and triage</p>
        </div>

        <div className="rounded-xl border border-[#FFCA72]/30 bg-[#FFCA72]/5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#FFCA72]">
              Acknowledged
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#FFCA72]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#FFCA72] mt-2">{ackCount}</p>
          <p className="text-[10px] text-[#929DB2] mt-1">Under homeowner observation</p>
        </div>

        <div className="rounded-xl border border-[#5EE6A8]/30 bg-[#5EE6A8]/5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#5EE6A8]">
              Resolved History
            </span>
            <ShieldCheck className="h-4 w-4 text-[#5EE6A8]" />
          </div>
          <p className="text-2xl font-bold font-mono text-[#5EE6A8] mt-2">{resolvedCount}</p>
          <p className="text-[10px] text-[#929DB2] mt-1">Archived with full audit trail</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#1C2638] pb-3 text-xs">
        <Filter className="h-4 w-4 text-[#54E7FF] mr-2" />
        {[
          { key: 'all', label: `All Incidents (${incidents.length})` },
          { key: 'open', label: `Open (${openCount})` },
          { key: 'acknowledged', label: `Acknowledged (${ackCount})` },
          { key: 'resolved', label: `Resolved (${resolvedCount})` }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              filterStatus === tab.key
                ? 'bg-[#54E7FF] text-[#080B12] font-bold'
                : 'text-[#929DB2] hover:text-[#F4F7FF] hover:bg-[#121927]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Incidents List */}
      <div className="space-y-5">
        {filteredIncidents.length === 0 ? (
          <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/60 p-12 text-center">
            <ShieldCheck className="h-10 w-10 text-[#5EE6A8] mx-auto mb-3 opacity-80" />
            <h3 className="text-sm font-bold text-[#F4F7FF]">No Incidents In This View</h3>
            <p className="text-xs text-[#929DB2] mt-1 max-w-md mx-auto">
              Guardian has verified all household zones. Run Scenario B or E above to simulate an unusual physical intrusion or hardware fault.
            </p>
          </div>
        ) : (
          filteredIncidents.map((inc) => (
            <IncidentCard
              key={inc.id}
              incident={inc}
              onStatusChange={(updated) => {
                setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}
