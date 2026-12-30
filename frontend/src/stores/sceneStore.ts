import { create } from 'zustand';

export type LightingPreset = 'morning' | 'afternoon' | 'evening' | 'night';
export type ViewMode = '3d' | '2d';

interface SceneState {
  viewMode: ViewMode;
  roofOpen: boolean;
  selectedRoomId: string | null;
  selectedObjectId: string | null;
  lightingPreset: LightingPreset;
  showRelationships: boolean;
  cinemaSkipped: boolean;
  setViewMode: (mode: ViewMode) => void;
  toggleRoof: () => void;
  setRoofOpen: (open: boolean) => void;
  selectRoom: (roomId: string | null) => void;
  selectObject: (objectId: string | null) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  toggleRelationships: () => void;
  skipCinema: () => void;
  resetCameraTrigger: number;
  triggerResetCamera: () => void;
}

function defaultLightingForHour(): LightingPreset {
  if (typeof window === 'undefined') return 'afternoon';
  const hr = new Date().getHours();
  if (hr < 11) return 'morning';
  if (hr < 17) return 'afternoon';
  if (hr < 21) return 'evening';
  return 'night';
}

export const useSceneStore = create<SceneState>((set) => ({
  viewMode: '3d',
  roofOpen: false,
  selectedRoomId: null,
  selectedObjectId: null,
  lightingPreset: defaultLightingForHour(),
  showRelationships: false,
  cinemaSkipped: false,
  resetCameraTrigger: 0,
  setViewMode: (viewMode) => set({ viewMode }),
  toggleRoof: () => set((s) => ({ roofOpen: !s.roofOpen })),
  setRoofOpen: (roofOpen) => set({ roofOpen }),
  selectRoom: (selectedRoomId) => set({ selectedRoomId, selectedObjectId: null }),
  selectObject: (selectedObjectId) => set({ selectedObjectId }),
  setLightingPreset: (lightingPreset) => set({ lightingPreset }),
  toggleRelationships: () => set((s) => ({ showRelationships: !s.showRelationships })),
  skipCinema: () => set({ cinemaSkipped: true }),
  triggerResetCamera: () =>
    set((s) => ({
      resetCameraTrigger: s.resetCameraTrigger + 1,
      selectedRoomId: null,
      selectedObjectId: null,
    })),
}));
