'use client';

import React, { useState } from 'react';
import { LocationModel, DeviceModel, EventModel, IncidentModel } from '@/lib/types';
import { ShieldAlert, Cpu, Sparkles, CheckCircle2, Lock, Eye, Radio } from 'lucide-react';

interface FloorPlanProps {
  locations: LocationModel[];
  devices: DeviceModel[];
  recentEvents: EventModel[];
  incidents: IncidentModel[];
  onSelectRoom?: (loc: LocationModel) => void;
}

export function FloorPlanSVG({
  locations,
  devices,
  recentEvents,
  incidents,
  onSelectRoom
}: FloorPlanProps) {
  const [selectedLocId, setSelectedLocId] = useState<string>('loc_entrance');

  const selectedLocation = locations.find((l) => l.id === selectedLocId) || locations[0];
  const roomDevices = devices.filter((d) => d.location_id === selectedLocId);
  const roomIncidents = incidents.filter((i) => i.location_id === selectedLocId && i.status !== 'resolved');
  const roomEvents = recentEvents.filter((e) => e.location_id === selectedLocId);

  const handleRoomClick = (loc: LocationModel) => {
    setSelectedLocId(loc.id);
    if (onSelectRoom) onSelectRoom(loc);
  };

  return (
    <div className="rounded-2xl border border-[#1C2638] bg-[#0D111B]/80 backdrop-blur-xl p-5 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1C2638]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-[#54E7FF]">Interactive Floor Plan</span>
            <span className="rounded bg-[#54E7FF]/10 px-2 py-0.5 text-[10px] font-mono text-[#54E7FF]">
              HAVEN OBSIDIAN • LEVEL 1-2
            </span>
          </div>
          <p className="text-xs text-[#929DB2] mt-0.5">Physical telemetry map & active zone monitors</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#5EE6A8]"></span>
            <span className="text-[#929DB2]">Nominal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF6178] animate-pulse"></span>
            <span className="text-[#FF6178]">Alert Zone</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SVG Blueprint Canvas */}
        <div className="lg:col-span-8 relative rounded-xl border border-[#1C2638] bg-[#080B12]/90 p-4 overflow-hidden">
          {/* Subtle grid lines background inside SVG */}
          <svg
            viewBox="0 0 840 460"
            className="w-full h-auto select-none"
            style={{ filter: 'drop-shadow(0 0 20px rgba(84, 231, 255, 0.05))' }}
          >
            <defs>
              <linearGradient id="wallGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1C2638" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#0D111B" stopOpacity="0.6" />
              </linearGradient>
              <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#162032" strokeWidth="0.5" />
              </pattern>
            </defs>

            {/* Grid background */}
            <rect width="840" height="460" fill="url(#gridPattern)" />

            {/* Household Boundary Outline */}
            <rect
              x="40"
              y="30"
              width="760"
              height="400"
              rx="16"
              fill="none"
              stroke="#2C3C58"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            {/* ROOM ZONES */}
            {locations.map((loc) => {
              const coords = loc.coordinates || { x: 80, y: 80, width: 200, height: 140 };
              const isSelected = loc.id === selectedLocId;
              const hasAlert = incidents.some((i) => i.location_id === loc.id && i.status !== 'resolved');

              let fillColor = 'rgba(18, 25, 39, 0.65)';
              let strokeColor = '#1C2638';

              if (hasAlert) {
                fillColor = 'rgba(255, 97, 120, 0.15)';
                strokeColor = '#FF6178';
              } else if (isSelected) {
                fillColor = 'rgba(84, 231, 255, 0.12)';
                strokeColor = '#54E7FF';
              }

              return (
                <g
                  key={loc.id}
                  onClick={() => handleRoomClick(loc)}
                  className="cursor-pointer transition-all duration-200 group"
                >
                  {/* Zone Polygon */}
                  <rect
                    x={coords.x}
                    y={coords.y}
                    width={coords.width}
                    height={coords.height}
                    rx="8"
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isSelected || hasAlert ? '2' : '1'}
                    className="transition-colors group-hover:stroke-[#54E7FF]"
                  />

                  {/* Room Label */}
                  <text
                    x={coords.x + 14}
                    y={coords.y + 24}
                    fill={isSelected ? '#54E7FF' : '#F4F7FF'}
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="600"
                    letterSpacing="0.05em"
                  >
                    {loc.name.toUpperCase()}
                  </text>

                  {/* Floor Subtitle */}
                  <text
                    x={coords.x + 14}
                    y={coords.y + 40}
                    fill="#5E6A80"
                    fontSize="9"
                    fontFamily="sans-serif"
                  >
                    L{loc.floor} • {loc.type}
                  </text>

                  {/* Active Alert Beacon if zone has incident */}
                  {hasAlert && (
                    <g transform={`translate(${coords.x + coords.width - 24}, ${coords.y + 16})`}>
                      <circle r="8" fill="#FF6178" fillOpacity="0.3" className="animate-ping" />
                      <circle r="5" fill="#FF6178" />
                    </g>
                  )}

                  {/* Devices in this room markers */}
                  {devices
                    .filter((d) => d.location_id === loc.id)
                    .map((dev, dIdx) => (
                      <g
                        key={dev.id}
                        transform={`translate(${coords.x + 18 + dIdx * 24}, ${coords.y + coords.height - 20})`}
                      >
                        <circle
                          r="4"
                          fill={dev.connection_status === 'online' ? '#5EE6A8' : '#FFCA72'}
                          opacity="0.8"
                        />
                      </g>
                    ))}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Zone Telemetry Panel */}
        <div className="lg:col-span-4 rounded-xl border border-[#1C2638] bg-[#080B12] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1C2638] pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#929DB2]">
                Selected Zone
              </span>
              <h3 className="text-sm font-bold text-[#F4F7FF]">{selectedLocation?.name}</h3>
            </div>
            <span className="rounded bg-[#54E7FF]/15 px-2 py-0.5 text-[10px] font-mono text-[#54E7FF]">
              Level {selectedLocation?.floor}
            </span>
          </div>

          {/* Active Incidents in Zone */}
          {roomIncidents.length > 0 && (
            <div className="rounded-lg border border-[#FF6178]/40 bg-[#FF6178]/10 p-3">
              <div className="flex items-center gap-2 text-[#FF6178] mb-1">
                <ShieldAlert className="h-4 w-4" />
                <span className="text-xs font-bold uppercase">Active Incident Flagged</span>
              </div>
              <p className="text-xs text-[#F4F7FF] font-medium">{roomIncidents[0].title}</p>
              <p className="text-[11px] text-[#929DB2] mt-1">{roomIncidents[0].evidence_summary}</p>
            </div>
          )}

          {/* Connected Sensory Devices */}
          <div>
            <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2] mb-2 flex items-center justify-between">
              <span>Monitored Devices</span>
              <span className="text-[#54E7FF]">{roomDevices.length} Active</span>
            </h4>

            {roomDevices.length === 0 ? (
              <p className="text-xs text-[#5E6A80] italic">No physical devices assigned to this zone.</p>
            ) : (
              <div className="space-y-2">
                {roomDevices.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg border border-[#1C2638] bg-[#0D111B] p-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Cpu className="h-3.5 w-3.5 text-[#54E7FF]" />
                      <span className="text-[#F4F7FF] font-medium truncate">{d.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#5EE6A8]"></span>
                      <span className="text-[#5EE6A8] uppercase">{d.connection_status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Zone Events */}
          <div>
            <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#929DB2] mb-2">
              Recent Zone Activity
            </h4>
            {roomEvents.length === 0 ? (
              <p className="text-xs text-[#5E6A80] italic">No recent events logged in this zone.</p>
            ) : (
              <div className="space-y-1.5">
                {roomEvents.slice(0, 3).map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between rounded bg-[#121927]/60 px-2 py-1.5 text-[11px]"
                  >
                    <span className="text-[#F4F7FF] truncate">{e.event_type.replace('_', ' ')}</span>
                    <span className="text-[9px] font-mono text-[#5E6A80]">
                      {new Date(e.occurred_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
