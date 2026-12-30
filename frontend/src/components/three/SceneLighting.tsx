'use client';

import React from 'react';
import { LightingPreset } from '@/stores/sceneStore';

const PRESETS: Record<
  LightingPreset,
  {
    bg: string;
    ambient: number;
    ambientColor: string;
    sun: number;
    sunColor: string;
    sunPos: [number, number, number];
    fill: number;
    fillColor: string;
    interiorGlow: number;
  }
> = {
  morning: {
    bg: '#F8F2E8',
    ambient: 0.72,
    ambientColor: '#FFF3DF',
    sun: 1.5,
    sunColor: '#FFE0B5',
    sunPos: [10, 8, 6],
    fill: 0.45,
    fillColor: '#DCE6D8',
    interiorGlow: 0.35,
  },
  afternoon: {
    bg: '#FAF7F2',
    ambient: 0.8,
    ambientColor: '#FFFBF5',
    sun: 1.65,
    sunColor: '#FFF4E2',
    sunPos: [6, 12, 8],
    fill: 0.5,
    fillColor: '#E5DDD2',
    interiorGlow: 0.25,
  },
  evening: {
    bg: '#2F2924',
    ambient: 0.42,
    ambientColor: '#F1D4B4',
    sun: 0.7,
    sunColor: '#E59F6E',
    sunPos: [-9, 6, 7],
    fill: 0.35,
    fillColor: '#9FB095',
    interiorGlow: 1.15,
  },
  night: {
    bg: '#24211E',
    ambient: 0.28,
    ambientColor: '#C5B8AC',
    sun: 0.35,
    sunColor: '#9BA8B8',
    sunPos: [-6, 10, -5],
    fill: 0.22,
    fillColor: '#6D655E',
    interiorGlow: 1.35,
  },
};

export function SceneLighting({
  preset,
  shadows,
}: {
  preset: LightingPreset;
  shadows: boolean;
}) {
  const cfg = PRESETS[preset];

  return (
    <>
      <color attach="background" args={[cfg.bg]} />
      <fog attach="fog" args={[cfg.bg, 16, 36]} />

      <ambientLight intensity={cfg.ambient} color={cfg.ambientColor} />
      <hemisphereLight args={[cfg.ambientColor, cfg.fillColor, 0.5]} />

      <directionalLight
        position={cfg.sunPos}
        intensity={cfg.sun}
        color={cfg.sunColor}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0005}
      />

      <directionalLight
        position={[-7, 5, -6]}
        intensity={cfg.fill}
        color={cfg.fillColor}
      />

      {/* Warm interior illumination visible when roof lifts or in evening/night */}
      <pointLight
        position={[-0.6, 1.35, 0.3]}
        intensity={cfg.interiorGlow * 1.4}
        distance={5.5}
        color="#FFCF94"
      />
      <pointLight
        position={[1.3, 1.25, -0.4]}
        intensity={cfg.interiorGlow * 1.1}
        distance={4.5}
        color="#FFD8A8"
      />
    </>
  );
}
