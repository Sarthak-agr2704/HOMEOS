'use client';

import { useState } from 'react';

export interface DevicePerfProfile {
  webglSupported: boolean;
  dpr: [number, number];
  shadows: boolean;
  lowPower: boolean;
}

export function useDevicePerformance(): DevicePerfProfile {
  const [profile] = useState<DevicePerfProfile>(() => {
    if (typeof window === 'undefined') {
      return { webglSupported: true, dpr: [1, 1.5], shadows: true, lowPower: false };
    }

    let webglSupported = false;
    try {
      const canvas = document.createElement('canvas');
      webglSupported = Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl2') || canvas.getContext('webgl'))
      );
    } catch {
      webglSupported = false;
    }

    const nav = window.navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency || 4;
    const mem = nav.deviceMemory || 4;
    const isNarrow = window.innerWidth < 640;
    const lowPower = cores <= 2 || mem <= 2 || isNarrow;

    return {
      webglSupported,
      dpr: lowPower ? [1, 1.25] : [1, 1.75],
      shadows: !lowPower,
      lowPower,
    };
  });

  return profile;
}
