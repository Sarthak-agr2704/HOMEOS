'use client';

import React from 'react';
import Link from 'next/link';
import { EventModel } from '@/lib/types';
import { Activity, ArrowRight, ShieldAlert, Package, DoorClosed, AlertTriangle } from 'lucide-react';

interface RecentEventStreamProps {
  events: EventModel[];
}

export function RecentEventStream({ events }: RecentEventStreamProps) {
  const getEventIcon = (type: string, severity: string) => {
    if (type.includes('package') || type.includes('delivery')) {
      return <Package className="h-3.5 w-3.5 text-[#54E7FF]" />;
    }
    if (type.includes('door') || type.includes('lock')) {
      return <DoorClosed className="h-3.5 w-3.5 text-[#A78BFA]" />;
    }
    if (severity === 'critical' || severity === 'high') {
      return <ShieldAlert className="h-3.5 w-3.5 text-[#FF6178]" />;
    }
    if (type.includes('sensor') || type.includes('fault')) {
      return <AlertTriangle className="h-3.5 w-3.5 text-[#FFCA72]" />;
    }
    return <Activity className="h-3.5 w-3.5 text-[#5EE6A8]" />;
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'critical':
        return <span className="rounded bg-[#FF6178]/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#FF6178]">CRITICAL</span>;
      case 'high':
        return <span className="rounded bg-[#FF6178]/15 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#FF6178]">HIGH</span>;
      case 'medium':
        return <span className="rounded bg-[#FFCA72]/15 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#FFCA72]">MED</span>;
      default:
        return <span className="rounded bg-[#1C2638] px-1.5 py-0.5 text-[9px] font-mono text-[#929DB2]">INFO</span>;
    }
  };

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-[#1C2638] pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#54E7FF]" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4F7FF]">
            Live Event Feed
          </h3>
        </div>

        <Link
          href="/replay"
          className="flex items-center gap-1 text-[11px] text-[#54E7FF] hover:underline"
        >
          <span>View All in Replay</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {events.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#5E6A80]">No events logged in current stream.</p>
        ) : (
          events.slice(0, 6).map((e) => (
            <div
              key={e.id}
              className="group flex items-center justify-between rounded-xl border border-[#1C2638]/70 bg-[#080B12]/80 p-3 hover:border-[#2C3C58] hover:bg-[#121927] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#121927] border border-[#1C2638] group-hover:border-[#54E7FF]/30 transition-colors">
                  {getEventIcon(e.event_type, e.severity)}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#F4F7FF] capitalize">
                      {e.event_type.replace('_', ' ')}
                    </span>
                    {getSeverityBadge(e.severity)}
                  </div>
                  <p className="text-[11px] text-[#929DB2]">
                    {e.location_name || 'Home'} {e.device_name ? `• ${e.device_name}` : ''}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-mono text-[#929DB2]">
                  {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                {e.incident_id && (
                  <div className="text-[9px] font-mono text-[#FF6178] uppercase">Linked Incident</div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
