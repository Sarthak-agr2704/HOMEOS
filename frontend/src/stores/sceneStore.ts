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

export const useSceneStore = create<SceneState>((set) => ({
  viewMode: '3d',
  roofOpen: true,
  selectedRoomId: null,
  selectedObjectId: null,
  // Always open in warm, bright architectural daylight so every room & object reads clearly.
  // Users can switch to Morning, Evening, or Night manually from the control bar.
  lightingPreset: 'afternoon',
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
