'use client';

import React from 'react';
import { Info } from 'lucide-react';
import { LocationModel, IncidentModel } from '@/lib/types';
import { FloorPlanSVG } from '@/components/home/FloorPlanSVG';

export function SceneFallback({
  locations,
  unresolvedIncidents,
  activeLocationId,
  onSelectLocation,
  reason = 'Showing the accessible 2D home map.',
}: {
  locations: LocationModel[];
  unresolvedIncidents: IncidentModel[];
  activeLocationId?: string | null;
  onSelectLocation?: (id: string) => void;
  reason?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
        <span>{reason}</span>
      </div>
      <FloorPlanSVG
        locations={locations}
        unresolvedIncidents={unresolvedIncidents}
        activeLocationId={activeLocationId}
        onSelectLocation={onSelectLocation}
      />
    </div>
  );
}
