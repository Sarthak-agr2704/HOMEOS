'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Home,
  ShieldAlert,
  History,
  Network,
  BrainCircuit,
  Sparkles,
  Sliders,
  Cpu,
  Settings,
  X,
  PlayCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventModel, DeviceModel, IncidentModel } from '@/lib/types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [events, setEvents] = useState<EventModel[]>([]);
  const [devices, setDevices] = useState<DeviceModel[]>([]);
  const [incidents, setIncidents] = useState<IncidentModel[]>([]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Load search index when palette opens
  useEffect(() => {
    if (isOpen) {
      Promise.all([
        api.getEvents({ limit: 10 }),
        api.getDevices(),
        api.getIncidents()
      ]).then(([evts, devs, incs]) => {
        setEvents(evts);
        setDevices(devs);
        setIncidents(incs);
      }).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.toLowerCase();

  // Navigation targets
  const navTargets = [
    { label: 'Home Overview', path: '/', icon: Home },
    { label: 'Live Intelligence Feed', path: '/events', icon: History },
    { label: 'Guardian Incident Triage', path: '/guardian', icon: ShieldAlert },
    { label: 'Life Replay Memory', path: '/replay', icon: History },
    { label: 'Home Intelligence Graph', path: '/graph', icon: Network },
    { label: 'Predictive Intelligence', path: '/predictions', icon: BrainCircuit },
    { label: 'Ask HOME//OS Assistant', path: '/assistant', icon: Sparkles },
    { label: 'Automation Rules', path: '/automations', icon: Sliders },
    { label: 'Device Management', path: '/devices', icon: Cpu },
    { label: 'System Settings & Audit Log', path: '/settings', icon: Settings },
    { label: 'Hackathon 3-Minute Demo Tour', path: '/demo', icon: PlayCircle },
  ].filter((item) => item.label.toLowerCase().includes(q));

  const filteredDevices = devices.filter((d) => d.name.toLowerCase().includes(q) || d.type.toLowerCase().includes(q));
  const filteredEvents = events.filter((e) => e.event_type.toLowerCase().includes(q) || (e.location_name && e.location_name.toLowerCase().includes(q)));
  const filteredIncidents = incidents.filter((i) => i.title.toLowerCase().includes(q) || i.detection_rule.toLowerCase().includes(q));

  const navigateTo = (path: string) => {
    router.push(path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-20 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl border border-[#1C2638] bg-[#0D111B] shadow-2xl overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center border-b border-[#1C2638] px-4 py-3">
          <Search className="h-4 w-4 text-[#54E7FF] mr-3" />
          <input
            autoFocus
            type="text"
            placeholder="Search events, devices, locations, safety rules..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-[#F4F7FF] placeholder-[#5E6A80] outline-none"
          />
          <button onClick={onClose} className="rounded p-1 text-[#929DB2] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {/* Navigation */}
          {navTargets.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#929DB2] mb-1">
                Navigation
              </p>
              <div className="space-y-1">
                {navTargets.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      onClick={() => navigateTo(item.path)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-xs text-[#F4F7FF] hover:bg-[#121927] hover:text-[#54E7FF] transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#929DB2]" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Incidents */}
          {filteredIncidents.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#FF6178] mb-1">
                Guardian Incidents
              </p>
              <div className="space-y-1">
                {filteredIncidents.map((inc) => (
                  <button
                    key={inc.id}
                    onClick={() => navigateTo('/guardian')}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#F4F7FF] hover:bg-[#121927] transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#FF6178]" />
                      <span className="font-medium">{inc.title}</span>
                    </div>
                    <span className="rounded bg-[#FF6178]/20 px-1.5 py-0.5 text-[9px] uppercase font-mono text-[#FF6178]">
                      {inc.severity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Devices */}
          {filteredDevices.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#54E7FF] mb-1">
                Hardware & Devices
              </p>
              <div className="space-y-1">
                {filteredDevices.slice(0, 4).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => navigateTo('/devices')}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#F4F7FF] hover:bg-[#121927] transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Cpu className="h-3.5 w-3.5 text-[#54E7FF]" />
                      <span>{d.name}</span>
                    </div>
                    <span className="text-[10px] text-[#5EE6A8] font-mono">{d.connection_status}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Events */}
          {filteredEvents.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#929DB2] mb-1">
                Recent Physical Events
              </p>
              <div className="space-y-1">
                {filteredEvents.slice(0, 4).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => navigateTo('/replay')}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[#F4F7FF] hover:bg-[#121927] transition-colors"
                  >
                    <span className="truncate">{e.event_type.replace('_', ' ')} • {e.location_name}</span>
                    <span className="text-[9px] font-mono text-[#5E6A80]">
                      {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Shortcut Helper */}
        <div className="flex items-center justify-between border-t border-[#1C2638] bg-[#080B12]/60 px-4 py-2 text-[10px] text-[#5E6A80] font-mono">
          <span>Navigation: Arrow Keys</span>
          <span>Select: Enter</span>
          <span>Close: Esc</span>
        </div>
      </div>
    </div>
  );
}
