'use client';

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Play,
  CheckCircle2,
  Clock,
  ShieldCheck,
  PlusCircle,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import { AutomationModel } from '@/lib/types';

export default function AutomationsPage() {
  const [automations, setAutomations] = useState<AutomationModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.getAutomations()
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
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Automations</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              AUTHORIZED ACTION ENGINE
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Deterministic rule engine for configured notifications, lighting toggles, and incident triage. Arbitrary code execution is strictly prohibited.
          </p>
        </div>
      </div>

      {/* Safety Boundary Banner */}
      <div className="rounded-xl border border-[#5EE6A8]/30 bg-[#5EE6A8]/5 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#5EE6A8] shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-[#F4F7FF]">Safety Integrity Guarantee</h4>
            <p className="text-[11px] text-[#929DB2]">
              Consequential external actions (unlocking doors, contacting emergency services) require explicit user authorization.
            </p>
          </div>
        </div>
        <span className="rounded bg-[#5EE6A8]/20 px-2 py-0.5 font-mono text-[10px] text-[#5EE6A8] uppercase font-bold">
          ENFORCED
        </span>
      </div>

      {/* Automations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {automations.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-6 shadow-2xl backdrop-blur-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#F4F7FF]">{a.name}</h3>
                <span className="font-mono text-[10px] text-[#54E7FF] uppercase">
                  TRIGGER: {a.trigger_type.replace('_', ' ')}
                </span>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => handleToggle(a.id, a.enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  a.enabled ? 'bg-[#54E7FF]' : 'bg-[#1C2638]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-[#080B12] transition-transform ${
                    a.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-[#929DB2] leading-relaxed">{a.description}</p>

            <div className="rounded-xl bg-[#080B12] p-3 border border-[#1C2638] space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-[#5E6A80]">ACTION TYPE:</span>
                <span className="text-[#A78BFA]">{a.action_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E6A80]">STATUS:</span>
                <span className={a.enabled ? 'text-[#5EE6A8]' : 'text-[#FF6178]'}>
                  {a.enabled ? 'ACTIVE & MONITORING' : 'DISABLED'}
                </span>
              </div>
              {a.last_executed_at && (
                <div className="flex justify-between pt-1 border-t border-[#1C2638]">
                  <span className="text-[#5E6A80]">LAST EXECUTED:</span>
                  <span className="text-[#929DB2]">{new Date(a.last_executed_at).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
