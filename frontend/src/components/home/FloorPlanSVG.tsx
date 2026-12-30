'use client';

import React, { useState } from 'react';
import { LocationModel, IncidentModel } from '@/lib/types';

interface FloorPlanSVGProps {
  locations: LocationModel[];
  unresolvedIncidents: IncidentModel[];
  activeLocationId?: string | null;
  onSelectLocation?: (locId: string) => void;
}

const DEFAULT_ROOMS = [
  { id: 'loc_entrance', name: 'Front Entrance', x: 30, y: 170, w: 140, h: 110, type: 'entrance' },
  { id: 'loc_living', name: 'Living Room', x: 185, y: 40, w: 195, h: 140, type: 'living_room' },
  { id: 'loc_hallway', name: 'Hallway', x: 185, y: 195, w: 195, h: 85, type: 'hallway' },
  { id: 'loc_kitchen', name: 'Kitchen', x: 395, y: 40, w: 175, h: 120, type: 'kitchen' },
  { id: 'loc_bedroom', name: 'Bedroom', x: 395, y: 175, w: 175, h: 105, type: 'bedroom' },
  { id: 'loc_perimeter', name: 'Garden & Porch', x: 30, y: 40, w: 140, h: 115, type: 'perimeter' },
];

export function FloorPlanSVG({
  locations,
  unresolvedIncidents,
  activeLocationId,
  onSelectLocation,
}: FloorPlanSVGProps) {
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null);

  const incidentRoomIds = new Set(
    unresolvedIncidents.map((i) => i.location_id).filter(Boolean) as string[]
  );

  // Merge backend location names where IDs match
  const rooms = DEFAULT_ROOMS.map((r) => {
    const match = locations.find((l) => l.id === r.id);
    return match ? { ...r, name: match.name } : r;
  });

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
            Interactive Home Map
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Select a room to inspect its recent activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-sage)]" />
            Calm / nominal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
            Sensor active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-critical)]" />
            Needs review
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 600 320"
          className="w-full h-auto min-w-[320px]"
          role="img"
          aria-label="Floor plan of the household showing rooms and sensor states"
        >
          {/* Outer home blueprint frame */}
          <rect
            x="16"
            y="26"
            width="568"
            height="268"
            rx="22"
            fill="var(--bg-secondary)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />

          {rooms.map((room) => {
            const hasIncident = incidentRoomIds.has(room.id);
            const isSelected = activeLocationId === room.id;
            const isHovered = hoveredRoom === room.id;

            const fill = hasIncident
              ? 'var(--status-critical-bg)'
              : isSelected || isHovered
              ? 'var(--accent-sage-soft)'
              : 'var(--bg-card)';

            const stroke = hasIncident
              ? 'var(--status-critical)'
              : isSelected
              ? 'var(--accent-primary)'
              : isHovered
              ? 'var(--accent-sage)'
              : 'var(--border-strong)';

            return (
              <g
                key={room.id}
                role="button"
                tabIndex={0}
                aria-label={`${room.name}${hasIncident ? ', attention required' : ', nominal'}`}
                onClick={() => onSelectLocation?.(room.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLocation?.(room.id);
                  }
                }}
                onMouseEnter={() => setHoveredRoom(room.id)}
                onMouseLeave={() => setHoveredRoom(null)}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={room.x}
                  y={room.y}
                  width={room.w}
                  height={room.h}
                  rx="14"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || hasIncident ? 2 : 1.25}
                  style={{ transition: 'fill 180ms ease, stroke 180ms ease' }}
                />

                {/* Room label */}
                <text
                  x={room.x + 14}
                  y={room.y + 26}
                  fill="var(--text-primary)"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="var(--font-manrope), sans-serif"
                >
                  {room.name}
                </text>

                {/* Subtle status text */}
                <text
                  x={room.x + 14}
                  y={room.y + 44}
                  fill={hasIncident ? 'var(--status-critical)' : 'var(--text-muted)'}
                  fontSize="10"
                  fontFamily="var(--font-dm-sans), sans-serif"
                >
                  {hasIncident ? 'Review recommended' : 'All quiet'}
                </text>

                {/* Terracotta sensor marker */}
                <circle
                  cx={room.x + room.w - 18}
                  cy={room.y + room.h - 18}
                  r="5.5"
                  fill={hasIncident ? 'var(--status-critical)' : 'var(--accent-primary)'}
                />
                <circle
                  cx={room.x + room.w - 18}
                  cy={room.y + room.h - 18}
                  r="10"
                  fill="none"
                  stroke={hasIncident ? 'var(--status-critical)' : 'var(--accent-primary)'}
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
