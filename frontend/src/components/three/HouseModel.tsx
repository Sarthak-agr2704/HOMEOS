'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Line } from '@react-three/drei';
import * as THREE from 'three';
import { IncidentModel } from '@/lib/types';

export interface IntelligenceObjectMeta {
  id: string;
  label: string;
  description: string;
  route: string;
  roomId?: string;
}

export const INTELLIGENCE_OBJECTS: IntelligenceObjectMeta[] = [
  {
    id: 'guardian_door',
    label: 'Front Door & Doorbell',
    description: 'Guardian safety reviews, entrance activity, and alerts.',
    route: '/guardian',
    roomId: 'loc_entrance',
  },
  {
    id: 'assistant_speaker',
    label: 'Smart Speaker',
    description: 'Ask your home questions with grounded evidence and voice.',
    route: '/assistant',
    roomId: 'loc_living',
  },
  {
    id: 'automation_lamp',
    label: 'Table Lamp',
    description: 'Authorized automations and warm lighting routines.',
    route: '/automations',
    roomId: 'loc_living',
  },
  {
    id: 'replay_clock',
    label: 'Memory Clock',
    description: 'Life Replay journal, date navigation, and hybrid search.',
    route: '/replay',
    roomId: 'loc_hallway',
  },
  {
    id: 'insights_calendar',
    label: 'Routine Calendar',
    description: 'Adaptive insights learned from household observations.',
    route: '/predictions',
    roomId: 'loc_kitchen',
  },
  {
    id: 'delivery_parcel',
    label: 'Entrance Parcel',
    description: 'Package arrival records and delivery patterns (demo visual).',
    route: '/replay',
    roomId: 'loc_entrance',
  },
];

/* ---------------------------------------------------------------------------
   Reusable Realistic Furniture & Plant Sub-Components
--------------------------------------------------------------------------- */

function PottedFlowerPlant({
  position,
  scale = 1,
  potColor = '#B96F50',
  flowerColor = '#F4D4C3',
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
  flowerColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Tapered ceramic pot */}
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.145, 0.105, 0.26, 20]} />
        <meshStandardMaterial color={potColor} roughness={0.62} />
      </mesh>
      {/* Pot rim */}
      <mesh position={[0, 0.255, 0]} castShadow>
        <torusGeometry args={[0.142, 0.018, 12, 24]} />
        <meshStandardMaterial color={potColor} roughness={0.58} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.245, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.02, 16]} />
        <meshStandardMaterial color="#4A3B31" roughness={0.98} />
      </mesh>
      {/* Stems & layered leaves */}
      {[
        { x: 0, z: 0, h: 0.24, r: 0.09, c: '#6E8562' },
        { x: 0.07, z: 0.04, h: 0.2, r: 0.075, c: '#84977A' },
        { x: -0.07, z: 0.03, h: 0.19, r: 0.07, c: '#5B6E52' },
        { x: 0.02, z: -0.07, h: 0.21, r: 0.07, c: '#7D9272' },
        { x: -0.04, z: -0.05, h: 0.17, r: 0.065, c: '#687B5E' },
      ].map((leaf, i) => (
        <group key={i} position={[leaf.x, 0.25, leaf.z]}>
          <mesh position={[0, leaf.h * 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.011, leaf.h, 8]} />
            <meshStandardMaterial color="#546A4A" roughness={0.9} />
          </mesh>
          <mesh position={[0, leaf.h, 0]} scale={[1.15, 0.82, 1.0]} castShadow>
            <sphereGeometry args={[leaf.r, 14, 12]} />
            <meshStandardMaterial color={leaf.c} roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Subtle blooms */}
      {[
        [0.05, 0.52, 0.03],
        [-0.06, 0.47, 0.04],
        [0.01, 0.5, -0.06],
      ].map((fp, i) => (
        <mesh key={i} position={fp as [number, number, number]} castShadow>
          <sphereGeometry args={[0.038, 12, 12]} />
          <meshStandardMaterial color={flowerColor} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function GardenTree({
  position,
  scale = 1,
  hue = 'sage',
}: {
  position: [number, number, number];
  scale?: number;
  hue?: 'sage' | 'olive';
}) {
  const c1 = hue === 'olive' ? '#505D46' : '#738867';
  const c2 = hue === 'olive' ? '#627056' : '#84977A';
  const c3 = hue === 'olive' ? '#6F7E62' : '#96A98B';
  return (
    <group position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.085, 0.84, 12]} />
        <meshStandardMaterial color="#7C5E44" roughness={0.88} />
      </mesh>
      {/* Layered natural canopy */}
      <mesh position={[0, 0.92, 0]} castShadow>
        <sphereGeometry args={[0.42, 18, 16]} />
        <meshStandardMaterial color={c1} roughness={0.92} />
      </mesh>
      <mesh position={[0.24, 0.82, 0.14]} castShadow>
        <sphereGeometry args={[0.28, 16, 14]} />
        <meshStandardMaterial color={c2} roughness={0.92} />
      </mesh>
      <mesh position={[-0.22, 0.84, -0.1]} castShadow>
        <sphereGeometry args={[0.26, 16, 14]} />
        <meshStandardMaterial color={c3} roughness={0.92} />
      </mesh>
      <mesh position={[0.05, 1.16, -0.04]} castShadow>
        <sphereGeometry args={[0.25, 16, 14]} />
        <meshStandardMaterial color={c3} roughness={0.92} />
      </mesh>
    </group>
  );
}

function WoodenChair({
  position,
  rotationY = 0,
  cushionColor = '#EDE5D9',
}: {
  position: [number, number, number];
  rotationY?: number;
  cushionColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 tapered wooden legs */}
      {[
        [-0.12, 0.13, -0.12],
        [0.12, 0.13, -0.12],
        [-0.12, 0.13, 0.12],
        [0.12, 0.13, 0.12],
      ].map((lp, i) => (
        <mesh key={i} position={lp as [number, number, number]} castShadow>
          <cylinderGeometry args={[0.015, 0.011, 0.26, 8]} />
          <meshStandardMaterial color="#8E6848" roughness={0.7} />
        </mesh>
      ))}
      {/* Seat */}
      <RoundedBox args={[0.31, 0.045, 0.31]} radius={0.015} position={[0, 0.27, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={cushionColor} roughness={0.9} />
      </RoundedBox>
      {/* Backrest posts */}
      <mesh position={[-0.12, 0.43, -0.13]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.32, 8]} />
        <meshStandardMaterial color="#8E6848" roughness={0.7} />
      </mesh>
      <mesh position={[0.12, 0.43, -0.13]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.32, 8]} />
        <meshStandardMaterial color="#8E6848" roughness={0.7} />
      </mesh>
      {/* Curved backrest rail */}
      <RoundedBox args={[0.31, 0.11, 0.04]} radius={0.015} position={[0, 0.54, -0.13]} castShadow>
        <meshStandardMaterial color="#A07754" roughness={0.72} />
      </RoundedBox>
    </group>
  );
}

function FramedArt({
  position,
  rotationY = 0,
  artColor = '#84977A',
}: {
  position: [number, number, number];
  rotationY?: number;
  artColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RoundedBox args={[0.42, 0.32, 0.03]} radius={0.008}>
        <meshStandardMaterial color="#8E6848" roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0, 0.018]}>
        <boxGeometry args={[0.36, 0.26, 0.008]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.01, 0.023]}>
        <circleGeometry args={[0.085, 20]} />
        <meshStandardMaterial color={artColor} roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------------------
   Main Architectural Miniature House
--------------------------------------------------------------------------- */

interface HouseModelProps {
  roofOpen: boolean;
  selectedRoomId: string | null;
  selectedObjectId: string | null;
  showRelationships: boolean;
  unresolvedIncidents: IncidentModel[];
  reducedMotion: boolean;
  isNightOrEvening: boolean;
  onSelectRoom: (roomId: string) => void;
  onSelectObject: (objectId: string) => void;
}

const ROOM_NODES: Array<{
  id: string;
  name: string;
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
}> = [
  { id: 'loc_living', name: 'Living Room', pos: [-1.25, 0.27, 0.72], size: [2.4, 0.06, 2.05], color: '#DFC9AE' },
  { id: 'loc_kitchen', name: 'Kitchen & Dining', pos: [1.22, 0.27, 0.72], size: [2.4, 0.06, 2.05], color: '#EDE7DE' },
  { id: 'loc_bedroom', name: 'Bedroom', pos: [1.22, 0.27, -1.08], size: [2.4, 0.06, 1.48], color: '#D9C3A8' },
  { id: 'loc_hallway', name: 'Hallway', pos: [-0.4, 0.27, -1.08], size: [1.0, 0.06, 1.48], color: '#E8DFD3' },
  { id: 'loc_entrance', name: 'Front Entrance', pos: [-1.68, 0.27, -1.08], size: [1.5, 0.06, 1.48], color: '#DDD1C2' },
];

export function HouseModel({
  roofOpen,
  selectedRoomId,
  selectedObjectId,
  showRelationships,
  unresolvedIncidents,
  reducedMotion,
  isNightOrEvening,
  onSelectRoom,
  onSelectObject,
}: HouseModelProps) {
  const houseGroupRef = useRef<THREE.Group>(null);
  const roofRef = useRef<THREE.Group>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);
  const minHandRef = useRef<THREE.Mesh>(null);
  const speakerRingRef = useRef<THREE.Mesh>(null);

  const incidentRoomIds = new Set(
    unresolvedIncidents.map((i) => i.location_id).filter(Boolean) as string[]
  );
  const hasAnyIncident = unresolvedIncidents.length > 0;
  const hasCritical = unresolvedIncidents.some(
    (i) => i.severity === 'critical' || i.severity === 'high'
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // Very gentle ambient float on the plinth
    if (houseGroupRef.current && !reducedMotion) {
      houseGroupRef.current.position.y = -0.35 + Math.sin(t * 0.65) * 0.03;
    }

    // Smoothly lift and hide roof completely when open
    if (roofRef.current) {
      if (roofOpen) {
        const step = reducedMotion ? 1 : Math.min(1, delta * 7);
        roofRef.current.position.y = THREE.MathUtils.lerp(roofRef.current.position.y, 4.4, step);
        roofRef.current.scale.setScalar(
          THREE.MathUtils.lerp(roofRef.current.scale.x, 0.001, step)
        );
        roofRef.current.visible = roofRef.current.scale.x > 0.05;
      } else {
        roofRef.current.visible = true;
        const step = reducedMotion ? 1 : Math.min(1, delta * 6);
        roofRef.current.position.y = THREE.MathUtils.lerp(roofRef.current.position.y, 1.72, step);
        roofRef.current.scale.setScalar(
          THREE.MathUtils.lerp(roofRef.current.scale.x, 1, step)
        );
      }
    }

    // Real household clock hands
    const now = new Date();
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z =
        -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;
    }
    if (minHandRef.current) {
      minHandRef.current.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2;
    }

    // Subtle smart speaker ring breathing
    if (speakerRingRef.current && !reducedMotion) {
      const mat = speakerRingRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.55 + Math.sin(t * 2.0) * 0.2;
    }
  });

  const doorIndicatorColor = hasCritical
    ? '#B94A43'
    : hasAnyIncident
    ? '#D5A35E'
    : '#6E8F63';

  return (
    <group ref={houseGroupRef} position={[0, -0.35, 0]}>
      {/* ========== ARCHITECTURAL PLINTH & LANDSCAPING ========== */}
      <RoundedBox args={[7.4, 0.34, 5.7]} radius={0.2} smoothness={4} position={[0, -0.02, 0.1]} receiveShadow castShadow>
        <meshStandardMaterial color="#C8B6A0" roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[6.95, 0.1, 5.25]} radius={0.14} smoothness={4} position={[0, 0.18, 0.1]} receiveShadow>
        <meshStandardMaterial color="#8FA383" roughness={0.96} />
      </RoundedBox>

      {/* Stone stepping path to front door */}
      {[2.15, 2.52].map((z, i) => (
        <RoundedBox key={i} args={[0.68, 0.04, 0.26]} radius={0.02} position={[-1.65, 0.24, z]} receiveShadow>
          <meshStandardMaterial color="#E6DED2" roughness={0.92} />
        </RoundedBox>
      ))}
      {/* Front wooden porch deck */}
      <RoundedBox args={[1.45, 0.08, 0.72]} radius={0.02} position={[-1.65, 0.26, 1.98]} receiveShadow castShadow>
        <meshStandardMaterial color="#B58E68" roughness={0.8} />
      </RoundedBox>

      {/* Main Foundation Slab */}
      <RoundedBox args={[5.05, 0.12, 3.85]} radius={0.04} smoothness={2} position={[0, 0.23, -0.05]} receiveShadow castShadow>
        <meshStandardMaterial color="#FAF7F2" roughness={0.82} />
      </RoundedBox>

      {/* ========== INTERACTIVE ROOM FLOOR TILES ========== */}
      {ROOM_NODES.map((room) => {
        const isSelected = selectedRoomId === room.id;
        const hasIncident = incidentRoomIds.has(room.id);
        const tileColor = hasIncident ? '#EBC5C2' : isSelected ? '#D2E2C9' : room.color;
        return (
          <mesh
            key={room.id}
            position={[room.pos[0], 0.29, room.pos[2]]}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoom(room.id);
            }}
            onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
          >
            <boxGeometry args={room.size} />
            <meshStandardMaterial color={tileColor} roughness={0.86} />
          </mesh>
        );
      })}

      {/* ========== EXTERIOR WALLS (Warm Plaster + Baseboard Trim) ========== */}
      {/* Back Wall */}
      <mesh position={[0, 1.0, -1.88]} castShadow receiveShadow>
        <boxGeometry args={[5.02, 1.4, 0.16]} />
        <meshStandardMaterial color="#FBF8F3" roughness={0.85} />
      </mesh>
      {/* Left Wall */}
      <mesh position={[-2.43, 1.0, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.4, 3.8]} />
        <meshStandardMaterial color="#F4EEE5" roughness={0.85} />
      </mesh>
      {/* Right Wall */}
      <mesh position={[2.43, 1.0, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.4, 3.8]} />
        <meshStandardMaterial color="#F4EEE5" roughness={0.85} />
      </mesh>
      {/* Front Low Cutaway Wall (keeps interior clearly visible even from front!) */}
      <mesh position={[0.72, 0.56, 1.76]} castShadow receiveShadow>
        <boxGeometry args={[3.55, 0.52, 0.16]} />
        <meshStandardMaterial color="#FBF8F3" roughness={0.85} />
      </mesh>

      {/* Low Interior Divider Walls */}
      <mesh position={[0.02, 0.72, 0.7]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.84, 1.6]} />
        <meshStandardMaterial color="#EEE6DA" roughness={0.9} />
      </mesh>
      <mesh position={[0.85, 0.72, -0.34]} castShadow receiveShadow>
        <boxGeometry args={[3.05, 0.84, 0.09]} />
        <meshStandardMaterial color="#EEE6DA" roughness={0.9} />
      </mesh>

      {/* Subtle Wall Artwork */}
      <FramedArt position={[-1.4, 1.15, -1.78]} artColor="#B96F50" />
      <FramedArt position={[1.35, 1.12, -1.78]} artColor="#84977A" />

      {/* =====================================================================
          LIVING ROOM (Left Front): Rug, Sofa + Pillows, Armchair,
          Coffee Table + Vase + Books, Smart Speaker, Table Lamp, TV Console
      ===================================================================== */}
      {/* Plush Woven Area Rug */}
      <RoundedBox args={[1.95, 0.02, 1.38]} radius={0.01} position={[-1.25, 0.33, 0.82]} receiveShadow>
        <meshStandardMaterial color="#F2EAE0" roughness={0.98} />
      </RoundedBox>

      {/* Detailed Sectional Linen Sofa */}
      <group position={[-1.28, 0.35, 0.2]}>
        {/* Wooden base frame */}
        <RoundedBox args={[1.42, 0.07, 0.62]} radius={0.02} position={[0, 0.07, 0]} castShadow>
          <meshStandardMaterial color="#9C7452" roughness={0.72} />
        </RoundedBox>
        {/* 2 individual seat cushions */}
        <RoundedBox args={[0.62, 0.14, 0.56]} radius={0.04} position={[-0.32, 0.17, 0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#EAE1D4" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.62, 0.14, 0.56]} radius={0.04} position={[0.32, 0.17, 0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#EAE1D4" roughness={0.95} />
        </RoundedBox>
        {/* Backrest + armrests */}
        <RoundedBox args={[1.42, 0.36, 0.14]} radius={0.04} position={[0, 0.28, -0.24]} castShadow>
          <meshStandardMaterial color="#E0D6C7" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.14, 0.26, 0.62]} radius={0.04} position={[-0.66, 0.23, 0]} castShadow>
          <meshStandardMaterial color="#E0D6C7" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.14, 0.26, 0.62]} radius={0.04} position={[0.66, 0.23, 0]} castShadow>
          <meshStandardMaterial color="#E0D6C7" roughness={0.95} />
        </RoundedBox>
        {/* Terracotta & Sage throw pillows */}
        <RoundedBox args={[0.22, 0.2, 0.08]} radius={0.03} position={[-0.44, 0.3, -0.1]} rotation={[-0.2, 0.2, 0.1]} castShadow>
          <meshStandardMaterial color="#B96F50" roughness={0.92} />
        </RoundedBox>
        <RoundedBox args={[0.22, 0.2, 0.08]} radius={0.03} position={[0.45, 0.3, -0.1]} rotation={[-0.2, -0.2, -0.1]} castShadow>
          <meshStandardMaterial color="#84977A" roughness={0.92} />
        </RoundedBox>
      </group>

      {/* Cozy Accent Armchair */}
      <WoodenChair position={[-2.05, 0.32, 0.96]} rotationY={1.35} cushionColor="#C69A8B" />

      {/* Oak Coffee Table with Legs, Books, Ceramic Vase & Smart Speaker */}
      <group position={[-1.25, 0.32, 0.96]}>
        {[
          [-0.36, 0.09, -0.18],
          [0.36, 0.09, -0.18],
          [-0.36, 0.09, 0.18],
          [0.36, 0.09, 0.18],
        ].map((lp, i) => (
          <mesh key={i} position={lp as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.02, 0.014, 0.18, 10]} />
            <meshStandardMaterial color="#8E6848" roughness={0.7} />
          </mesh>
        ))}
        <RoundedBox args={[0.88, 0.055, 0.48]} radius={0.025} position={[0, 0.2, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#B98E66" roughness={0.68} />
        </RoundedBox>
        {/* Small stack of books */}
        <RoundedBox args={[0.2, 0.03, 0.14]} radius={0.006} position={[-0.24, 0.245, 0.06]} castShadow>
          <meshStandardMaterial color="#84977A" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.17, 0.025, 0.12]} radius={0.006} position={[-0.24, 0.272, 0.06]} rotation={[0, 0.18, 0]} castShadow>
          <meshStandardMaterial color="#FAF7F2" roughness={0.85} />
        </RoundedBox>
        {/* Tiny ceramic flower vase */}
        <mesh position={[0.02, 0.285, -0.06]} castShadow>
          <cylinderGeometry args={[0.038, 0.05, 0.12, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
        <mesh position={[0.02, 0.36, -0.06]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#D5A35E" roughness={0.7} />
        </mesh>

        {/* INTERACTIVE: AI Smart Speaker */}
        <group
          position={[0.24, 0.31, 0.02]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObject('assistant_speaker');
          }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.088, 0.098, 0.16, 24]} />
            <meshStandardMaterial
              color={selectedObjectId === 'assistant_speaker' ? '#B96F50' : '#C69A8B'}
              roughness={0.88}
            />
          </mesh>
          <mesh ref={speakerRingRef} position={[0, 0.084, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.055, 0.012, 12, 24]} />
            <meshStandardMaterial color="#84977A" emissive="#84977A" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </group>

      {/* Side Table + INTERACTIVE Table Lamp (Automations) */}
      <group position={[-0.36, 0.32, 0.22]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.13, 0.28, 16]} />
          <meshStandardMaterial color="#A87E58" roughness={0.72} />
        </mesh>
        <group
          position={[0, 0.28, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObject('automation_lamp');
          }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 0.18, 16]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.165, 0.22, 20]} />
            <meshStandardMaterial
              color="#FFF5E4"
              emissive="#E5AA5C"
              emissiveIntensity={isNightOrEvening || selectedObjectId === 'automation_lamp' ? 1.25 : 0.45}
              roughness={0.85}
            />
          </mesh>
        </group>
      </group>

      {/* Indoor Corner Flower Pot */}
      <PottedFlowerPlant position={[-2.15, 0.3, 0.12]} scale={0.95} potColor="#C69A8B" flowerColor="#F7D8C9" />

      {/* Low Walnut TV Console & Flat-Screen TV */}
      <group position={[-1.22, 0.32, 1.56]}>
        <RoundedBox args={[1.25, 0.24, 0.24]} radius={0.02} position={[0, 0.12, 0]} castShadow>
          <meshStandardMaterial color="#7C5E44" roughness={0.68} />
        </RoundedBox>
        <RoundedBox args={[0.92, 0.48, 0.035]} radius={0.015} position={[0, 0.49, 0]} castShadow>
          <meshStandardMaterial color="#2C2723" roughness={0.3} metalness={0.4} />
        </RoundedBox>
      </group>

      {/* =====================================================================
          DINING & KITCHEN (Right Front):
          Dining Table + 4 Chairs, L-Shaped Counter, Sink, Stove, Fridge,
          and Interactive Routine Calendar
      ===================================================================== */}
      {/* Dining Table with 4 Chairs */}
      <group position={[0.72, 0.32, 0.88]}>
        {[
          [-0.42, 0.19, -0.26],
          [0.42, 0.19, -0.26],
          [-0.42, 0.19, 0.26],
          [0.42, 0.19, 0.26],
        ].map((lp, i) => (
          <mesh key={i} position={lp as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.025, 0.018, 0.38, 10]} />
            <meshStandardMaterial color="#8E6848" roughness={0.72} />
          </mesh>
        ))}
        <RoundedBox args={[1.05, 0.06, 0.68]} radius={0.025} position={[0, 0.4, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#C69D73" roughness={0.65} />
        </RoundedBox>
        {/* Centerpiece fruit bowl */}
        <mesh position={[0, 0.455, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.06, 0.055, 18]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
        <mesh position={[-0.025, 0.485, 0.01]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshStandardMaterial color="#B96F50" roughness={0.6} />
        </mesh>
        <mesh position={[0.025, 0.485, -0.01]}>
          <sphereGeometry args={[0.026, 10, 10]} />
          <meshStandardMaterial color="#D5A35E" roughness={0.6} />
        </mesh>
      </group>
      {/* 4 Dining Chairs */}
      <WoodenChair position={[0.45, 0.32, 0.36]} rotationY={0.12} />
      <WoodenChair position={[0.98, 0.32, 0.36]} rotationY={-0.08} />
      <WoodenChair position={[0.45, 0.32, 1.4]} rotationY={Math.PI - 0.1} />
      <WoodenChair position={[0.98, 0.32, 1.4]} rotationY={Math.PI + 0.08} />

      {/* Kitchen Counter, Sink, Stovetop & Fridge */}
      <group position={[2.06, 0.32, 0.68]}>
        {/* Lower cabinets */}
        <RoundedBox args={[0.56, 0.48, 1.85]} radius={0.02} position={[0, 0.24, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#EFE8DD" roughness={0.78} />
        </RoundedBox>
        {/* Cream marble countertop */}
        <RoundedBox args={[0.6, 0.045, 1.9]} radius={0.015} position={[0, 0.5, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0.05} />
        </RoundedBox>
        {/* Stainless Sink */}
        <mesh position={[0, 0.525, -0.45]}>
          <boxGeometry args={[0.32, 0.02, 0.4]} />
          <meshStandardMaterial color="#9CA3A8" metalness={0.7} roughness={0.28} />
        </mesh>
        {/* Stovetop Burners */}
        {[
          [-0.08, 0.18],
          [0.08, 0.18],
          [-0.08, 0.38],
          [0.08, 0.38],
        ].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.528, bz]}>
            <cylinderGeometry args={[0.055, 0.055, 0.01, 16]} />
            <meshStandardMaterial color="#39332E" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}

        {/* Tall Minimalist Refrigerator */}
        <RoundedBox args={[0.56, 1.05, 0.54]} radius={0.03} position={[0, 0.525, -0.78]} castShadow receiveShadow>
          <meshStandardMaterial color="#D8D2C9" roughness={0.35} metalness={0.2} />
        </RoundedBox>

        {/* INTERACTIVE: Routine Calendar on Kitchen Counter */}
        <group
          position={[-0.08, 0.63, 0.72]}
          rotation={[0, -0.5, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObject('insights_calendar');
          }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
          <RoundedBox args={[0.26, 0.21, 0.07]} radius={0.015} castShadow>
            <meshStandardMaterial
              color={selectedObjectId === 'insights_calendar' ? '#D5A35E' : '#FFFFFF'}
              roughness={0.7}
            />
          </RoundedBox>
          <mesh position={[0, 0.075, 0.038]}>
            <boxGeometry args={[0.24, 0.055, 0.01]} />
            <meshStandardMaterial color="#B96F50" roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* =====================================================================
          BEDROOM (Right Back): Rug, Bed + Headboard + Pillows, Nightstands
      ===================================================================== */}
      <RoundedBox args={[1.65, 0.02, 1.1]} radius={0.01} position={[1.26, 0.31, -1.06]} receiveShadow>
        <meshStandardMaterial color="#DCE3D6" roughness={0.98} />
      </RoundedBox>
      <group position={[1.26, 0.32, -1.16]}>
        {/* Oak bed frame & headboard */}
        <RoundedBox args={[1.26, 0.16, 1.02]} radius={0.03} position={[0, 0.08, 0]} castShadow>
          <meshStandardMaterial color="#9C7452" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[1.3, 0.62, 0.09]} radius={0.03} position={[0, 0.34, -0.51]} castShadow>
          <meshStandardMaterial color="#8E6848" roughness={0.75} />
        </RoundedBox>
        {/* Mattress & terracotta folded duvet */}
        <RoundedBox args={[1.18, 0.14, 0.94]} radius={0.04} position={[0, 0.22, 0.01]} castShadow>
          <meshStandardMaterial color="#FAF7F2" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[1.2, 0.155, 0.62]} radius={0.04} position={[0, 0.228, 0.18]} castShadow>
          <meshStandardMaterial color="#C69A8B" roughness={0.95} />
        </RoundedBox>
        {/* 2 Crisp Ivory Pillows */}
        <RoundedBox args={[0.45, 0.11, 0.26]} radius={0.04} position={[-0.27, 0.33, -0.28]} castShadow>
          <meshStandardMaterial color="#FFFFFF" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.45, 0.11, 0.26]} radius={0.04} position={[0.27, 0.33, -0.28]} castShadow>
          <meshStandardMaterial color="#FFFFFF" roughness={0.95} />
        </RoundedBox>
      </group>
      {/* Matching Nightstands with tiny bedside lamps */}
      {[0.44, 2.08].map((nx, i) => (
        <group key={i} position={[nx, 0.32, -1.52]}>
          <RoundedBox args={[0.3, 0.28, 0.3]} radius={0.02} position={[0, 0.14, 0]} castShadow>
            <meshStandardMaterial color="#A87E58" roughness={0.75} />
          </RoundedBox>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.07, 0.12, 14]} />
            <meshStandardMaterial
              color="#FFF3DF"
              emissive="#E5AA5C"
              emissiveIntensity={isNightOrEvening ? 1.1 : 0.3}
            />
          </mesh>
        </group>
      ))}
      <PottedFlowerPlant position={[2.16, 0.3, -0.68]} scale={0.78} potColor="#EAE1D4" flowerColor="#E5C09A" />

      {/* =====================================================================
          HALLWAY & ENTRANCE:
          Interactive Front Door + Doorbell, Parcel, Console, Wall Clock
      ===================================================================== */}
      {/* INTERACTIVE: Guardian Front Door & Doorbell */}
      <group
        position={[-1.65, 0.82, 1.76]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('guardian_door');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <RoundedBox args={[0.78, 1.1, 0.16]} radius={0.03} castShadow>
          <meshStandardMaterial
            color={selectedObjectId === 'guardian_door' ? '#B96F50' : '#8C6244'}
            roughness={0.68}
          />
        </RoundedBox>
        {/* Brass door handle */}
        <mesh position={[0.24, 0.0, 0.1]}>
          <sphereGeometry args={[0.036, 12, 12]} />
          <meshStandardMaterial color="#D5A35E" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Smart doorbell + status LED */}
        <RoundedBox args={[0.11, 0.22, 0.06]} radius={0.02} position={[0.5, 0.08, 0.09]}>
          <meshStandardMaterial color="#39332E" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0.5, 0.14, 0.13]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshStandardMaterial
            color={doorIndicatorColor}
            emissive={doorIndicatorColor}
            emissiveIntensity={hasAnyIncident ? 1.2 : 0.65}
          />
        </mesh>
      </group>

      {/* INTERACTIVE: Entrance Delivery Parcel */}
      <group
        position={[-2.14, 0.44, 2.02]}
        rotation={[0, 0.2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('delivery_parcel');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <RoundedBox args={[0.38, 0.28, 0.34]} radius={0.02} castShadow>
          <meshStandardMaterial
            color={selectedObjectId === 'delivery_parcel' ? '#D9AC7C' : '#C69A6B'}
            roughness={0.9}
          />
        </RoundedBox>
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.065, 0.01, 0.345]} />
          <meshStandardMaterial color="#EFE3CE" roughness={0.9} />
        </mesh>
        <mesh position={[0.09, 0.05, 0.172]}>
          <boxGeometry args={[0.11, 0.08, 0.008]} />
          <meshStandardMaterial color="#FAF7F2" roughness={0.9} />
        </mesh>
      </group>

      {/* INTERACTIVE: Memory Wall Clock */}
      <group
        position={[-0.4, 1.15, -1.78]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('replay_clock');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.05, 32]} />
          <meshStandardMaterial color="#B96F50" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.01, 32]} />
          <meshStandardMaterial color="#FAF7F2" roughness={0.85} />
        </mesh>
        <mesh ref={hourHandRef} position={[0, 0.04, 0.04]}>
          <boxGeometry args={[0.022, 0.11, 0.014]} />
          <meshStandardMaterial color="#39332E" />
        </mesh>
        <mesh ref={minHandRef} position={[0, 0.055, 0.044]}>
          <boxGeometry args={[0.015, 0.155, 0.012]} />
          <meshStandardMaterial color="#B96F50" />
        </mesh>
      </group>

      {/* ========== OUTDOOR TREES & FLOWER POTS ========== */}
      <GardenTree position={[-3.08, 0.22, -1.8]} scale={1.05} hue="olive" />
      <GardenTree position={[3.05, 0.22, -1.75]} scale={0.95} hue="sage" />
      <GardenTree position={[3.05, 0.22, 1.9]} scale={0.72} hue="olive" />
      <PottedFlowerPlant position={[-0.78, 0.3, 2.02]} scale={0.88} potColor="#B96F50" flowerColor="#F5C9A8" />
      <PottedFlowerPlant position={[-2.95, 0.22, 1.95]} scale={1.05} potColor="#D8C7B5" flowerColor="#F2B9A1" />
      <PottedFlowerPlant position={[2.88, 0.22, 0.2]} scale={0.9} potColor="#B96F50" flowerColor="#F5E1A4" />

      {/* ========== Optional Spatial Relationship Lines ========== */}
      {showRelationships && (
        <group>
          {ROOM_NODES.map((r) => (
            <Line
              key={r.id}
              points={[
                [-1.01, 0.72, 0.98],
                [r.pos[0], 0.58, r.pos[2]],
              ]}
              color="#B96F50"
              lineWidth={1.5}
              transparent
              opacity={0.7}
              dashed
              dashSize={0.14}
              gapSize={0.08}
            />
          ))}
        </group>
      )}

      {/* ========== Liftable Terracotta Architectural Roof (cleanly hidden when open) ========== */}
      <group ref={roofRef} position={[0, 1.72, -0.05]} visible={!roofOpen}>
        <RoundedBox
          args={[5.45, 0.14, 2.4]}
          radius={0.04}
          position={[0, 0.42, -0.96]}
          rotation={[0.36, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#B96F50" roughness={0.76} />
        </RoundedBox>
        <RoundedBox
          args={[5.45, 0.14, 2.4]}
          radius={0.04}
          position={[0, 0.42, 0.96]}
          rotation={[-0.36, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#C69A8B" roughness={0.76} />
        </RoundedBox>
        <RoundedBox args={[0.46, 0.76, 0.46]} radius={0.03} position={[1.35, 0.76, -0.7]} castShadow>
          <meshStandardMaterial color="#F2EAE0" roughness={0.85} />
        </RoundedBox>
      </group>
    </group>
  );
}
