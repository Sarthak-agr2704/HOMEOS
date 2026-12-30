'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FloatingObjectProps {
  children: React.ReactNode;
  position: [number, number, number];
  amplitude?: number;
  speed?: number;
  phase?: number;
  disabled?: boolean;
}

export function FloatingObject({
  children,
  position,
  amplitude = 0.06,
  speed = 1.1,
  phase = 0,
  disabled = false,
}: FloatingObjectProps) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    if (disabled) {
      ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, position[1], 0.1);
      return;
    }
    const t = state.clock.getElapsedTime();
    ref.current.position.y = position[1] + Math.sin(t * speed + phase) * amplitude;
    ref.current.rotation.y = Math.sin(t * (speed * 0.45) + phase) * 0.05;
  });

  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}
