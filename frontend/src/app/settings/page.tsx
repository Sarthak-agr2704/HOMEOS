'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Shield,
  Lock,
  Cpu,
  Database,
  FileText,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import { SettingsModel, AuditLogModel } from '@/lib/types';

export default function SettingsPage() {
  const [settingsData, setSettingsData] = useState<SettingsModel | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getSettings(), api.getAuditLogs()])
      .then(([s, logs]) => {
        setSettingsData(s);
        setAuditLogs(logs);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-[#1C2638] pb-6">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#54E7FF]" />
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Settings, Privacy & Trust</h1>
          <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
            AUDITED INFRASTRUCTURE
          </span>
        </div>
        <p className="text-xs text-[#929DB2] mt-1">
          Household parameters, privacy guarantees, AI provider configuration, and chronological security audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Household Configuration */}
        <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-6 shadow-2xl backdrop-blur-xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#1C2638]">
            <Shield className="h-4 w-4 text-[#54E7FF]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
              Household Configuration
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-2 border-b border-[#1C2638]/50">
              <span className="text-[#929DB2]">Household Name:</span>
              <span className="font-semibold text-[#F4F7FF]">{settingsData?.household_name || 'Haven Obsidian'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-[#1C2638]/50">
              <span className="text-[#929DB2]">Timezone:</span>
              <span className="font-mono text-[#54E7FF]">{settingsData?.timezone || 'America/Los_Angeles'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-[#1C2638]/50">
              <span className="text-[#929DB2]">Monitoring Mode:</span>
              <span className="font-mono text-[#5EE6A8] font-bold">Active Intelligence (Arm Stay)</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-[#929DB2]">Security Tier:</span>
              <span className="font-mono text-[#F4F7FF]">High Integrity</span>
            </div>
          </div>
        </div>

        {/* Privacy & Trust Safeguards */}
        <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-6 shadow-2xl backdrop-blur-xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#1C2638]">
            <Lock className="h-4 w-4 text-[#5EE6A8]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
              Privacy & Retention Safeguards
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-[#1C2638]/50">
              <div>
                <p className="font-medium text-[#F4F7FF]">Raw Video Non-Retention</p>
                <p className="text-[11px] text-[#5E6A80]">Only structured event metadata and bounding coordinates are stored.</p>
              </div>
              <span className="rounded bg-[#5EE6A8]/20 px-2 py-0.5 text-[10px] font-mono text-[#5EE6A8] font-bold">
                ENFORCED
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#1C2638]/50">
              <div>
                <p className="font-medium text-[#F4F7FF]">Local Inference Grounding</p>
                <p className="text-[11px] text-[#5E6A80]">Zero private credentials or raw sensor telemetry exposed to client bundles.</p>
              </div>
              <span className="rounded bg-[#5EE6A8]/20 px-2 py-0.5 text-[10px] font-mono text-[#5EE6A8] font-bold">
                ACTIVE
              </span>
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-[#F4F7FF]">Data Retention Window</p>
                <p className="text-[11px] text-[#5E6A80]">Events retained for 30 days before automated lifecycle purging.</p>
              </div>
              <span className="font-mono text-xs text-[#54E7FF]">30 Days</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Provider & Protocol Matrix */}
      <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-6 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#1C2638]">
          <Cpu className="h-4 w-4 text-[#A78BFA]" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
            AI Provider & Protocol Integrations
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
            <span className="text-[10px] font-mono uppercase text-[#929DB2] block mb-1">INTELLIGENCE ENGINE</span>
            <span className="text-sm font-bold text-[#F4F7FF] block">
              {settingsData?.ai_provider_status || 'Deterministic Grounded Provider'}
            </span>
            <span className="text-[10px] text-[#5EE6A8] font-mono mt-1 block">Zero Hallucination Grounding</span>
          </div>

          <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
            <span className="text-[10px] font-mono uppercase text-[#929DB2] block mb-1">MCP GATEWAY SERVER</span>
            <span className="text-sm font-bold text-[#F4F7FF] block">Model Context Protocol 1.0</span>
            <span className="text-[10px] text-[#54E7FF] font-mono mt-1 block">6 Typed Tools Registered</span>
          </div>

          <div className="rounded-xl border border-[#1C2638] bg-[#080B12] p-4">
            <span className="text-[10px] font-mono uppercase text-[#929DB2] block mb-1">ALEXA+ COMPATIBILITY</span>
            <span className="text-sm font-bold text-[#F4F7FF] block">Simulation Boundary</span>
            <span className="text-[10px] text-[#FFCA72] font-mono mt-1 block">No Physical Hardware Claimed</span>
          </div>
        </div>
      </div>

      {/* Chronological Security Audit Log */}
      <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-6 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1C2638]">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#54E7FF]" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
              Security Audit Log
            </h3>
          </div>
          <span className="text-[10px] font-mono text-[#5E6A80]">IMMUTABLE CHRONOLOGICAL RECORD</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[#1C2638] text-[#5E6A80] text-[10px] uppercase">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2638]/50">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#5E6A80] font-sans text-xs italic">
                    No security actions logged yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#121927]/60 transition-colors">
                    <td className="py-2.5 px-3 text-[#929DB2]">
                      {new Date(log.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="py-2.5 px-3 text-[#54E7FF] font-semibold">{log.actor}</td>
                    <td className="py-2.5 px-3 text-[#F4F7FF]">{log.action}</td>
                    <td className="py-2.5 px-3 text-[#A78BFA]">{log.target_type || 'system'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
