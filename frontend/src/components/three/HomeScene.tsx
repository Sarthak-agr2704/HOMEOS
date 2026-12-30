'use client';

import React, { Component, useEffect, useRef, Suspense } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { IncidentModel, LocationModel } from '@/lib/types';
import { useSceneStore } from '@/stores/sceneStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useDevicePerformance } from '@/hooks/useDevicePerformance';
import { SceneLighting } from './SceneLighting';
import { HouseModel } from './HouseModel';
import { SceneFallback } from './SceneFallback';

interface HomeSceneProps {
  locations: LocationModel[];
  unresolvedIncidents: IncidentModel[];
  onSelectRoom?: (roomId: string) => void;
  onSelectObject?: (objectId: string) => void;
  heightClass?: string;
}

class WebGLErrorBoundary extends Component<
  { renderFallback: (errorMsg: string) => React.ReactNode; children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  state = { hasError: false, errorMsg: '' };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || 'WebGL initialization error' };
  }
  render() {
    return this.state.hasError
      ? this.props.renderFallback(this.state.errorMsg)
      : this.props.children;
  }
}

function CameraRig({ resetTrigger }: { resetTrigger: number }) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    if (resetTrigger === 0) return;
    camera.position.set(7.6, 6.2, 8.2);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.35, 0.1);
      controlsRef.current.update();
    }
  }, [resetTrigger, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={4.8}
      maxDistance={15}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2.15}
      target={[0, 0.35, 0.1]}
    />
  );
}

export function HomeScene({
  locations,
  unresolvedIncidents,
  onSelectRoom,
  onSelectObject,
  heightClass = 'h-[480px] sm:h-[560px]',
}: HomeSceneProps) {
  const {
    roofOpen,
    selectedRoomId,
    selectedObjectId,
    lightingPreset,
    showRelationships,
    resetCameraTrigger,
    selectRoom,
    selectObject,
  } = useSceneStore();

  const reducedMotion = useReducedMotion();
  const perf = useDevicePerformance();

  const isNightOrEvening = lightingPreset === 'evening' || lightingPreset === 'night';

  const makeFallback = (reason: string) => (
    <SceneFallback
      locations={locations}
      unresolvedIncidents={unresolvedIncidents}
      activeLocationId={selectedRoomId}
      onSelectLocation={onSelectRoom}
      reason={reason}
    />
  );

  if (!perf.webglSupported) {
    return makeFallback('This browser does not expose WebGL — showing the interactive 2D home map.');
  }

  return (
    <WebGLErrorBoundary
      renderFallback={(msg) =>
        makeFallback(`3D preview fell back to 2D (${msg}). Enable hardware acceleration in browser settings if disabled.`)
      }
    >
      <div
        className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-[var(--shadow-card)]`}
        role="img"
        aria-label="Interactive 3D architectural home cutaway showing living room, dining area, kitchen, bedroom, hallway, furniture, plants, and connected devices."
      >
        <Suspense fallback={null}>
          <Canvas
            shadows={perf.shadows}
            dpr={perf.dpr}
            camera={{ position: [7.6, 6.2, 8.2], fov: 32 }}
            gl={{
              antialias: true,
              powerPreference: 'default',
              failIfMajorPerformanceCaveat: false,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.04,
            }}
          >
            <SceneLighting preset={lightingPreset} shadows={perf.shadows} />
            <CameraRig resetTrigger={resetCameraTrigger} />
            <HouseModel
              roofOpen={roofOpen}
              selectedRoomId={selectedRoomId}
              selectedObjectId={selectedObjectId}
              showRelationships={showRelationships}
              unresolvedIncidents={unresolvedIncidents}
              reducedMotion={reducedMotion}
              isNightOrEvening={isNightOrEvening}
              onSelectRoom={(id) => {
                selectRoom(id);
                onSelectRoom?.(id);
              }}
              onSelectObject={(id) => {
                selectObject(id);
                onSelectObject?.(id);
              }}
            />
            <ContactShadows
              position={[0, -0.58, 0]}
              frames={1}
              opacity={isNightOrEvening ? 0.45 : 0.3}
              scale={14}
              blur={2.2}
              far={4}
              color="#39332E"
            />
          </Canvas>
        </Suspense>
      </div>
    </WebGLErrorBoundary>
  );
}
