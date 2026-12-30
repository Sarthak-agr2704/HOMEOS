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

    // Check API availability without permanently consuming a WebGL context slot.
    // Genuine context-creation failures are caught by WebGLErrorBoundary with details.
    const hasWebGLApi = Boolean(
      window.WebGL2RenderingContext || window.WebGLRenderingContext
    );

    const nav = window.navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency || 4;
    const mem = nav.deviceMemory || 4;
    const isNarrow = window.innerWidth < 640;
    const lowPower = cores <= 2 || mem <= 2 || isNarrow;

    return {
      webglSupported: hasWebGLApi,
      dpr: lowPower ? [1, 1.25] : [1, 1.5],
      shadows: !lowPower,
      lowPower,
    };
  });

  return profile;
}
