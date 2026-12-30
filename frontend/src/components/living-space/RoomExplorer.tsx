'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Box,
  Map,
  Sun,
  Sunset,
  Moon,
  Sunrise,
  RotateCcw,
  Layers,
  Network,
  ArrowRight,
  ShieldCheck,
  MessageCircle,
  Lamp,
  Clock,
  CalendarClock,
  Package,
} from 'lucide-react';
import { LocationModel, IncidentModel } from '@/lib/types';
import { useSceneStore, LightingPreset } from '@/stores/sceneStore';
import { INTELLIGENCE_OBJECTS } from '@/components/three/HouseModel';
import { SceneLoader } from '@/components/three/SceneLoader';
import { FloorPlanSVG } from '@/components/home/FloorPlanSVG';
import { AmbientCard, StatusPill } from '@/components/ui/AmbientPrimitives';

const HomeScene = dynamic(
  () => import('@/components/three/HomeScene').then((m) => m.HomeScene),
  { ssr: false, loading: () => <SceneLoader /> }
);

const OBJECT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  guardian_door: ShieldCheck,
  assistant_speaker: MessageCircle,
  automation_lamp: Lamp,
  replay_clock: Clock,
  insights_calendar: CalendarClock,
  delivery_parcel: Package,
};

const LIGHTING_OPTIONS: Array<{
  id: LightingPreset;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'afternoon', label: 'Day', Icon: Sun },
  { id: 'evening', label: 'Evening', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

interface RoomExplorerProps {
  locations: LocationModel[];
  unresolvedIncidents: IncidentModel[];
  onSelectLocation?: (id: string) => void;
}

export function RoomExplorer({
  locations,
  unresolvedIncidents,
  onSelectLocation,
}: RoomExplorerProps) {
  const {
    viewMode,
    roofOpen,
    selectedRoomId,
    selectedObjectId,
    lightingPreset,
    showRelationships,
    setViewMode,
    toggleRoof,
    setRoofOpen,
    selectRoom,
    selectObject,
    setLightingPreset,
    toggleRelationships,
    triggerResetCamera,
  } = useSceneStore();

  const selectedObj = INTELLIGENCE_OBJECTS.find((o) => o.id === selectedObjectId) || null;
  const selectedRoom = locations.find((l) => l.id === selectedRoomId) || null;

  return (
    <div className="space-y-4">
      {/* Explorer Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* 3D / 2D Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                viewMode === '3d'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>3D Home</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                viewMode === '2d'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Map className="h-3.5 w-3.5" />
              <span>2D Map</span>
            </button>
          </div>

          {viewMode === '3d' && (
            <>
              <button
                type="button"
                onClick={toggleRoof}
                aria-pressed={roofOpen}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  roofOpen
                    ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{roofOpen ? 'Close roof' : 'Open roof'}</span>
              </button>

              <button
                type="button"
                onClick={toggleRelationships}
                aria-pressed={showRelationships}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showRelationships
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-secondary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Network className="h-3.5 w-3.5" />
                <span>Connections</span>
              </button>

              <button
                type="button"
                onClick={triggerResetCamera}
                aria-label="Reset camera view"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </>
          )}
        </div>

        {/* Time-of-day Ambient Lighting Presets */}
        {viewMode === '3d' && (
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5 text-xs" role="group" aria-label="Ambient lighting time of day">
            {LIGHTING_OPTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLightingPreset(id)}
                title={`${label} lighting`}
                aria-pressed={lightingPreset === id}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                  lightingPreset === id
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main 3D / 2D Stage */}
      {viewMode === '3d' ? (
        <HomeScene
          locations={locations}
          unresolvedIncidents={unresolvedIncidents}
          onSelectRoom={(id) => onSelectLocation?.(id)}
          onSelectObject={(id) => {
            const obj = INTELLIGENCE_OBJECTS.find((o) => o.id === id);
            if (obj?.roomId) onSelectLocation?.(obj.roomId);
          }}
        />
      ) : (
        <FloorPlanSVG
          locations={locations}
          unresolvedIncidents={unresolvedIncidents}
          activeLocationId={selectedRoomId}
          onSelectLocation={(id) => {
            selectRoom(id);
            onSelectLocation?.(id);
          }}
        />
      )}

      {/* Contextual Selection Banner */}
      {(selectedObj || selectedRoom) && (
        <AmbientCard className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label={selectedObj ? 'Interactive object' : 'Selected room'}
                tone="accent"
                showIcon={false}
                className="py-0.5 text-[11px]"
              />
              <h3 className="font-heading text-sm font-semibold text-[var(--text-primary)]">
                {selectedObj ? selectedObj.label : selectedRoom?.name}
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {selectedObj
                ? selectedObj.description
                : 'Showing recent moments recorded in this room below.'}
            </p>
          </div>
          {selectedObj && (
            <Link
              href={selectedObj.route}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-3.5 py-2 text-xs font-medium text-white shrink-0 transition-colors"
            >
              <span>Open module</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </AmbientCard>
      )}

      {/* Accessible Keyboard Shortcuts mirroring the 3D Household Objects */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {INTELLIGENCE_OBJECTS.map((obj) => {
          const Icon = OBJECT_ICONS[obj.id] || Box;
          const isSelected = selectedObjectId === obj.id;
          return (
            <button
              key={obj.id}
              type="button"
              onClick={() => {
                selectObject(obj.id);
                if (obj.roomId) {
                  onSelectLocation?.(obj.roomId);
                }
                if (obj.id !== 'guardian_door' && obj.id !== 'delivery_parcel') {
                  setRoofOpen(true);
                }
              }}
              className={`group flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-secondary)] text-[var(--accent-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-[var(--text-primary)] leading-tight">
                {obj.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
