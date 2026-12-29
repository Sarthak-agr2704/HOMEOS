'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  Filter,
  PlusCircle,
  RefreshCw,
  Search,
  Package,
  DoorClosed,
  ShieldAlert,
  AlertTriangle
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventModel } from '@/lib/types';
import { ScenarioBar } from '@/components/simulator/ScenarioBar';

export default function LiveEventsPage() {
  const [events, setEvents] = useState<EventModel[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    try {
      const data = await api.getEvents({ limit: 40 });
      setEvents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = () => {
      api.getEvents({ limit: 40 })
        .then((data) => {
          if (active) setEvents(data);
        })
        .catch((err) => console.error(err))
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const interval = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const filtered = events.filter((e) => {
    if (filterType === 'all') return true;
    return e.event_type.includes(filterType) || e.severity === filterType;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Live Intelligence</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              REAL-TIME EVENT STREAM
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Incoming physical event stream ingested, normalized, correlated, and evaluated by Guardian in milliseconds.
          </p>
        </div>

        <button
          onClick={fetchEvents}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Simulator Shortcut */}
      <ScenarioBar onEventGenerated={fetchEvents} />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1C2638] pb-3 text-xs">
        <Filter className="h-4 w-4 text-[#54E7FF] mr-2" />
        {[
          { key: 'all', label: `All Events (${events.length})` },
          { key: 'motion', label: 'Motion' },
          { key: 'door', label: 'Door Access' },
          { key: 'package', label: 'Deliveries' },
          { key: 'high', label: 'High Severity' },
          { key: 'critical', label: 'Critical' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterType(tab.key)}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              filterType === tab.key
                ? 'bg-[#54E7FF] text-[#080B12] font-bold'
                : 'text-[#929DB2] hover:text-[#F4F7FF] hover:bg-[#121927]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Event List Feed */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#5E6A80] italic">No matching events in feed.</p>
        ) : (
          filtered.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between rounded-xl border border-[#1C2638] bg-[#0D111B]/80 p-4 hover:border-[#2C3C58] hover:bg-[#121927] transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#121927] border border-[#1C2638]">
                  {e.severity === 'critical' ? (
                    <ShieldAlert className="h-4 w-4 text-[#FF6178]" />
                  ) : e.event_type.includes('package') ? (
                    <Package className="h-4 w-4 text-[#54E7FF]" />
                  ) : e.event_type.includes('door') ? (
                    <DoorClosed className="h-4 w-4 text-[#A78BFA]" />
                  ) : (
                    <Activity className="h-4 w-4 text-[#5EE6A8]" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#F4F7FF] capitalize">
                      {e.event_type.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-[9px] rounded bg-[#1C2638] px-1.5 py-0.5 text-[#929DB2]">
                      {e.id}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#929DB2]">
                    {e.location_name || 'Home'} • Device: {e.device_name || 'Sensor Array'}
                  </p>
                </div>
              </div>

              <div className="text-right font-mono">
                <span className="text-xs text-[#54E7FF]">
                  {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className={`block text-[9px] uppercase font-bold ${
                  e.severity === 'critical' ? 'text-[#FF6178]' : 'text-[#5E6A80]'
                }`}>
                  {e.severity}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
