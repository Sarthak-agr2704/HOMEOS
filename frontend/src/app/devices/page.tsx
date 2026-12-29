'use client';

import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Battery,
  Wifi,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Sliders,
  Radio
} from 'lucide-react';
import { api } from '@/lib/api';
import { DeviceModel } from '@/lib/types';

export default function DevicesPage() {
  const [devices, setDevices] = useState<DeviceModel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDevices = async () => {
    try {
      const data = await api.getDevices();
      setDevices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.getDevices()
      .then((data) => {
        if (active) setDevices(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const onlineCount = devices.filter((d) => d.connection_status === 'online').length;
  const degradedCount = devices.filter((d) => d.connection_status !== 'online').length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1C2638] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#54E7FF]" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F4F7FF]">Hardware & Devices</h1>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#54E7FF]">
              SENSORY MATRIX
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-1">
            Physical edge sensors, smart locks, camera feeds, and environmental monitors.
          </p>
        </div>

        <button
          onClick={fetchDevices}
          className="flex items-center gap-2 rounded-xl border border-[#1C2638] bg-[#0D111B] px-3.5 py-2 text-xs font-mono text-[#929DB2] hover:text-[#F4F7FF] hover:border-[#2C3C58] transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#1C2638] bg-[#0D111B] p-4">
          <span className="text-[11px] font-mono text-[#929DB2]">TOTAL HARDWARE</span>
          <p className="text-2xl font-bold font-mono text-[#F4F7FF] mt-1">{devices.length}</p>
        </div>
        <div className="rounded-xl border border-[#5EE6A8]/30 bg-[#5EE6A8]/5 p-4">
          <span className="text-[11px] font-mono text-[#5EE6A8]">ONLINE TELEMETRY</span>
          <p className="text-2xl font-bold font-mono text-[#5EE6A8] mt-1">{onlineCount}</p>
        </div>
        <div className="rounded-xl border border-[#FFCA72]/30 bg-[#FFCA72]/5 p-4">
          <span className="text-[11px] font-mono text-[#FFCA72]">DEGRADED / ATTENTION</span>
          <p className="text-2xl font-bold font-mono text-[#FFCA72] mt-1">{degradedCount}</p>
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 p-5 shadow-2xl backdrop-blur-xl space-y-4 hover:border-[#2C3C58] transition-all"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#F4F7FF]">{d.name}</h3>
                <span className="text-[10px] font-mono text-[#54E7FF] uppercase">
                  {d.type.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    d.connection_status === 'online' ? 'bg-[#5EE6A8]' : 'bg-[#FFCA72] animate-pulse'
                  }`}
                />
                <span className={d.connection_status === 'online' ? 'text-[#5EE6A8]' : 'text-[#FFCA72]'}>
                  {d.connection_status.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-xl bg-[#080B12] p-3 border border-[#1C2638] text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-[#5E6A80]">ZONE:</span>
                <span className="text-[#F4F7FF] font-sans">{d.location_name || 'Unassigned'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E6A80]">BATTERY:</span>
                <span className="text-[#54E7FF]">
                  {d.battery_level !== undefined && d.battery_level !== null ? `${d.battery_level}%` : 'Mains Powered'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E6A80]">SOURCE:</span>
                <span className="text-[#929DB2] uppercase">{d.integration_source}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[#5E6A80] pt-1">
              <span>LAST TELEMETRY:</span>
              <span>{new Date(d.last_seen_at).toLocaleTimeString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
