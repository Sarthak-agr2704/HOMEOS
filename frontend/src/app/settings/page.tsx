'use client';

import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  Shield,
  Cpu,
  Lock,
  FileText,
  Wifi,
  Volume2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { SettingsModel, AuditLogModel } from '@/lib/types';
import { useTheme } from '@/components/ui/ThemeProvider';
import {
  AmbientCard,
  SectionHeading,
  StatusPill,
} from '@/components/ui/AmbientPrimitives';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [settingsData, setSettingsData] = useState<SettingsModel | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogModel[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getSettings(), api.getAuditLogs()])
      .then(([s, logs]) => {
        if (active) {
          setSettingsData(s);
          setAuditLogs(logs);
        }
      })
      .catch((err) => console.error(err));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-8">
      <SectionHeading
        eyebrow="Preferences & trust"
        title="Settings"
        subtitle="Customize your Ambient Living theme, review AI providers, integration status, privacy safeguards, and security audit logs."
      />

      {/* Appearance */}
      <AmbientCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          {theme === 'light' ? (
            <Sun className="h-4 w-4 text-[var(--accent-primary)]" />
          ) : (
            <Moon className="h-4 w-4 text-[var(--accent-primary)]" />
          )}
          <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Appearance
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`rounded-2xl border p-4 text-left transition-all ${
              theme === 'light'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-2 font-heading text-sm font-semibold text-[var(--text-primary)]">
                <Sun className="h-4 w-4 text-[#B96F50]" />
                Ambient Light
              </span>
              {theme === 'light' && <StatusPill label="Active" tone="healthy" className="py-0.5 text-[11px]" />}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Warm linen, soft oak, and sage accents designed for daytime clarity.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('evening')}
            className={`rounded-2xl border p-4 text-left transition-all ${
              theme === 'evening'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-2 font-heading text-sm font-semibold text-[var(--text-primary)]">
                <Moon className="h-4 w-4 text-[#D89576]" />
                Warm Evening
              </span>
              {theme === 'evening' && <StatusPill label="Active" tone="healthy" className="py-0.5 text-[11px]" />}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              A calm espresso-and-terracotta palette tailored for low-light hours.
            </p>
          </button>
        </div>
      </AmbientCard>

      {/* Household & Privacy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AmbientCard className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
              Household Preferences
            </h3>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-2 py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Household</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {settingsData?.household_name || 'Haven Obsidian Residence'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 py-1.5 border-b border-[var(--border-subtle)]">
              <dt className="text-[var(--text-secondary)]">Timezone</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {settingsData?.timezone || 'America/Los_Angeles'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 py-1.5">
              <dt className="text-[var(--text-secondary)]">Demo Mode</dt>
              <dd>
                <StatusPill label="Labeled demo data" tone="neutral" showIcon={false} className="py-0.5 text-[11px]" />
              </dd>
            </div>
          </dl>
        </AmbientCard>

        <AmbientCard className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <Lock className="h-4 w-4 text-[var(--accent-secondary)]" />
            <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
              Privacy & Security
            </h3>
          </div>
          <ul className="space-y-3 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center justify-between gap-2">
              <span>No raw video retention (structured events only)</span>
              <StatusPill label="Enforced" tone="healthy" className="py-0.5 text-[11px]" />
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>Provider API keys kept strictly server-side</span>
              <StatusPill label="Enforced" tone="healthy" className="py-0.5 text-[11px]" />
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>Always-listening microphone</span>
              <StatusPill label="Disabled" tone="neutral" showIcon={false} className="py-0.5 text-[11px]" />
            </li>
          </ul>
        </AmbientCard>
      </div>

      {/* AI & Voice & Device Integrations */}
      <AmbientCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <Cpu className="h-4 w-4 text-[var(--accent-primary)]" />
          <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            AI, Voice & Device Integrations
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">AI Engine</span>
              <StatusPill label="Fallback" tone="neutral" showIcon={false} className="py-0.5 text-[10px]" />
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {settingsData?.ai_provider_status || 'Deterministic grounded provider active. Configure Bedrock or OpenAI-compatible env vars for live models.'}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <Wifi className="h-3.5 w-3.5" /> Home Assistant
              </span>
              <StatusPill label="Not configured" tone="neutral" showIcon={false} className="py-0.5 text-[10px]" />
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              REST/WebSocket adapter ready. Set HA_BASE_URL and HA_ACCESS_TOKEN on backend.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">MQTT Broker</span>
              <StatusPill label="Not configured" tone="neutral" showIcon={false} className="py-0.5 text-[10px]" />
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Topic normalization adapter ready for ESP32 and local IoT sensors.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <Volume2 className="h-3.5 w-3.5" /> Alexa+ / Ring
              </span>
              <StatusPill label="Platform access" tone="caution" showIcon={false} className="py-0.5 text-[10px]" />
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              MCP gateway foundation active; external Ring/Alexa+ hardware requires authorized developer access.
            </p>
          </div>
        </div>
      </AmbientCard>

      {/* Audit Logs */}
      <AmbientCard className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
          <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Security Audit Log
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Actor</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 font-medium">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[var(--text-muted)]">
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[var(--accent-primary)]">{log.actor}</td>
                    <td className="py-2.5 pr-4 text-[var(--text-primary)]">{log.action}</td>
                    <td className="py-2.5 text-[var(--text-muted)]">{log.target_type || 'system'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AmbientCard>
    </div>
  );
}
