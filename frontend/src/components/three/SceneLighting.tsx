'use client';

import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';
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
    rim: number;
    rimColor: string;
    interiorGlow: number;
    envIntensity: number;
  }
> = {
  morning: {
    bg: '#F7EFE4',
    ambient: 0.65,
    ambientColor: '#FFF5E6',
    sun: 2.2,
    sunColor: '#FFE4B8',
    sunPos: [11, 9, 7],
    fill: 0.55,
    fillColor: '#E3ECE0',
    rim: 0.45,
    rimColor: '#FFF3DC',
    interiorGlow: 0.5,
    envIntensity: 0.55,
  },
  afternoon: {
    bg: '#F5EFE6',
    ambient: 0.72,
    ambientColor: '#FFFFFF',
    sun: 2.4,
    sunColor: '#FFF7E8',
    sunPos: [8, 13, 9],
    fill: 0.65,
    fillColor: '#E8E2D8',
    rim: 0.5,
    rimColor: '#F6E8D5',
    interiorGlow: 0.45,
    envIntensity: 0.65,
  },
  evening: {
    bg: '#3B332D',
    ambient: 0.45,
    ambientColor: '#F5D6B2',
    sun: 1.05,
    sunColor: '#EE9E64',
    sunPos: [-10, 7, 8],
    fill: 0.35,
    fillColor: '#A9B89F',
    rim: 0.35,
    rimColor: '#F2B880',
    interiorGlow: 1.45,
    envIntensity: 0.32,
  },
  night: {
    bg: '#26221F',
    ambient: 0.3,
    ambientColor: '#C8C0B8',
    sun: 0.45,
    sunColor: '#9AAEC2',
    sunPos: [-7, 11, -6],
    fill: 0.25,
    fillColor: '#766E66',
    rim: 0.3,
    rimColor: '#B5C4D4',
    interiorGlow: 1.7,
    envIntensity: 0.2,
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
      <fog attach="fog" args={[cfg.bg, 18, 40]} />

      {/* Zero-CDN procedural softbox IBL for crisp ceramic, wood, brass & steel highlights */}
      <Environment resolution={128} frames={1} environmentIntensity={cfg.envIntensity}>
        <Lightformer form="rect" intensity={1.8} color="#FFF8EC" scale={[10, 6, 1]} position={[6, 8, 6]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#E6ECE2" scale={[8, 5, 1]} position={[-7, 5, -4]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={0.9} color="#FFE5C2" scale={6} position={[0, 9, 0]} rotation={[Math.PI / 2, 0, 0]} />
      </Environment>

      <ambientLight intensity={cfg.ambient} color={cfg.ambientColor} />
      <hemisphereLight args={[cfg.ambientColor, '#C8B9A6', 0.55]} />

      {/* Primary sunlit key light */}
      <directionalLight
        position={cfg.sunPos}
        intensity={cfg.sun}
        color={cfg.sunColor}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-8.5}
        shadow-camera-right={8.5}
        shadow-camera-top={8.5}
        shadow-camera-bottom={-8.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Soft cool-linen fill light */}
      <directionalLight position={[-8, 6, -5]} intensity={cfg.fill} color={cfg.fillColor} />

      {/* Rim light for crisp architectural silhouettes */}
      <directionalLight position={[-4, 5, 10]} intensity={cfg.rim} color={cfg.rimColor} />

      {/* Warm interior practical lights */}
      <pointLight
        position={[-1.4, 1.35, 0.7]}
        intensity={cfg.interiorGlow * 1.35}
        distance={5.5}
        decay={2}
        color="#FFD29B"
      />
      <pointLight
        position={[1.45, 1.35, 0.7]}
        intensity={cfg.interiorGlow * 1.15}
        distance={5.0}
        decay={2}
        color="#FFE0B5"
      />
      <pointLight
        position={[1.35, 1.25, -1.1]}
        intensity={cfg.interiorGlow * 1.0}
        distance={4.5}
        decay={2}
        color="#FFD4A3"
      />
    </>
  );
}
