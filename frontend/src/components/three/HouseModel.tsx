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
  { id: 'loc_living', name: 'Living Room', pos: [-1.15, 0.24, 0.65], size: [2.2, 0.08, 1.9], color: '#F0E9DF' },
  { id: 'loc_kitchen', name: 'Kitchen', pos: [1.15, 0.24, 0.65], size: [2.1, 0.08, 1.9], color: '#EAE1D5' },
  { id: 'loc_bedroom', name: 'Bedroom', pos: [1.15, 0.24, -1.05], size: [2.1, 0.08, 1.4], color: '#E7E2D8' },
  { id: 'loc_hallway', name: 'Hallway', pos: [-0.35, 0.24, -1.05], size: [1.2, 0.08, 1.4], color: '#F3ECE2' },
  { id: 'loc_entrance', name: 'Front Entrance', pos: [-1.6, 0.24, -1.05], size: [1.2, 0.08, 1.4], color: '#E4D8C9' },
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
  const hasCritical = unresolvedIncidents.some((i) => i.severity === 'critical' || i.severity === 'high');

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // Gentle floating platform motion
    if (houseGroupRef.current && !reducedMotion) {
      houseGroupRef.current.position.y = Math.sin(t * 0.7) * 0.05;
    }

    // Smooth roof cutaway lift
    if (roofRef.current) {
      const targetY = roofOpen ? 3.55 : 1.72;
      const targetScale = roofOpen ? 0.001 : 1;
      const step = reducedMotion ? 1 : Math.min(1, delta * 5.2);
      roofRef.current.position.y = THREE.MathUtils.lerp(roofRef.current.position.y, targetY, step);
      roofRef.current.scale.setScalar(
        THREE.MathUtils.lerp(roofRef.current.scale.x, targetScale, step)
      );
      roofRef.current.visible = roofRef.current.scale.x > 0.04;
    }

    // Real household clock hands
    const now = new Date();
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z = -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;
    }
    if (minHandRef.current) {
      minHandRef.current.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2;
    }

    // Subtle smart speaker indicator pulse
    if (speakerRingRef.current && !reducedMotion) {
      const mat = speakerRingRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.55 + Math.sin(t * 2.2) * 0.2;
    }
  });

  const doorIndicatorColor = hasCritical
    ? '#B94A43'
    : hasAnyIncident
    ? '#D5A35E'
    : '#84977A';

  return (
    <group ref={houseGroupRef} position={[0, -0.35, 0]}>
      {/* Rounded Architectural Base Platform */}
      <RoundedBox args={[6.4, 0.36, 4.9]} radius={0.18} smoothness={4} position={[0, 0, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#D8C7B5" roughness={0.88} metalness={0.02} />
      </RoundedBox>

      {/* Soft Lawn / Garden Trim */}
      <RoundedBox args={[5.9, 0.08, 4.4]} radius={0.14} smoothness={4} position={[0, 0.19, 0]} receiveShadow>
        <meshStandardMaterial color="#96A88C" roughness={0.95} metalness={0} />
      </RoundedBox>

      {/* Main Foundation Slab */}
      <RoundedBox args={[4.7, 0.12, 3.65]} radius={0.05} smoothness={2} position={[0, 0.24, -0.1]} receiveShadow castShadow>
        <meshStandardMaterial color="#FAF7F2" roughness={0.85} />
      </RoundedBox>

      {/* Interactive Room Floor Tiles */}
      {ROOM_NODES.map((room) => {
        const isSelected = selectedRoomId === room.id;
        const hasIncident = incidentRoomIds.has(room.id);
        const tileColor = hasIncident
          ? '#EBC9C6'
          : isSelected
          ? '#DCE6D5'
          : room.color;
        return (
          <mesh
            key={room.id}
            position={[room.pos[0], 0.29, room.pos[2]]}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoom(room.id);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <boxGeometry args={room.size} />
            <meshStandardMaterial color={tileColor} roughness={0.9} />
          </mesh>
        );
      })}

      {/* Exterior Cream Walls (Low cutaway height when roof is open) */}
      {/* Back wall */}
      <mesh position={[0, 0.98, -1.82]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 1.38, 0.16]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.86} />
      </mesh>
      {/* Left wall */}
      <mesh position={[-2.22, 0.98, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.38, 3.5]} />
        <meshStandardMaterial color="#F5EFE6" roughness={0.86} />
      </mesh>
      {/* Right wall */}
      <mesh position={[2.22, 0.98, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 1.38, 3.5]} />
        <meshStandardMaterial color="#F5EFE6" roughness={0.86} />
      </mesh>
      {/* Front wall segments around doorway */}
      <mesh position={[0.75, 0.98, 1.62]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 1.38, 0.16]} />
        <meshStandardMaterial color="#FAF7F2" roughness={0.86} />
      </mesh>

      {/* Large Living Room Picture Window (Warm glow in evening/night) */}
      <mesh position={[0.15, 1.0, 1.71]}>
        <boxGeometry args={[1.4, 0.78, 0.04]} />
        <meshStandardMaterial
          color={isNightOrEvening ? '#FFD59E' : '#DCE4E8'}
          emissive={isNightOrEvening ? '#E5A158' : '#000000'}
          emissiveIntensity={isNightOrEvening ? 0.85 : 0}
          roughness={0.2}
          metalness={0.1}
        />
      </mesh>
      {/* Window Frame */}
      <mesh position={[0.15, 1.0, 1.72]}>
        <boxGeometry args={[1.5, 0.05, 0.05]} />
        <meshStandardMaterial color="#7C5E44" roughness={0.75} />
      </mesh>

      {/* Kitchen Window */}
      <mesh position={[1.65, 1.05, 1.71]}>
        <boxGeometry args={[0.78, 0.65, 0.04]} />
        <meshStandardMaterial
          color={isNightOrEvening ? '#FFD59E' : '#DCE4E8'}
          emissive={isNightOrEvening ? '#E5A158' : '#000000'}
          emissiveIntensity={isNightOrEvening ? 0.65 : 0}
          roughness={0.2}
        />
      </mesh>

      {/* Low Interior Divider Walls */}
      <mesh position={[0.05, 0.72, 0.4]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.85, 1.5]} />
        <meshStandardMaterial color="#EFE7DC" roughness={0.9} />
      </mesh>
      <mesh position={[0.8, 0.72, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[2.75, 0.85, 0.1]} />
        <meshStandardMaterial color="#EFE7DC" roughness={0.9} />
      </mesh>

      {/* ========== INTERACTIVE OBJECT 1: Guardian Front Door & Doorbell ========== */}
      <group
        position={[-1.48, 0.78, 1.62]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('guardian_door');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <RoundedBox args={[0.68, 1.05, 0.18]} radius={0.03} castShadow>
          <meshStandardMaterial
            color={selectedObjectId === 'guardian_door' ? '#A46A46' : '#8C6244'}
            roughness={0.7}
          />
        </RoundedBox>
        {/* Brass handle */}
        <mesh position={[0.2, 0.0, 0.11]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color="#D5A35E" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Smart doorbell with status indicator */}
        <RoundedBox args={[0.11, 0.22, 0.06]} radius={0.02} position={[0.45, 0.08, 0.1]}>
          <meshStandardMaterial color="#39332E" roughness={0.5} />
        </RoundedBox>
        <mesh position={[0.45, 0.14, 0.14]}>
          <sphereGeometry args={[0.028, 12, 12]} />
          <meshStandardMaterial
            color={doorIndicatorColor}
            emissive={doorIndicatorColor}
            emissiveIntensity={hasAnyIncident ? 1.1 : 0.45}
          />
        </mesh>
      </group>

      {/* ========== INTERACTIVE OBJECT 2: Delivery Parcel ========== */}
      <group
        position={[-2.02, 0.43, 1.98]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('delivery_parcel');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <RoundedBox args={[0.38, 0.28, 0.34]} radius={0.02} castShadow>
          <meshStandardMaterial
            color={selectedObjectId === 'delivery_parcel' ? '#D4A876' : '#C69A6B'}
            roughness={0.92}
          />
        </RoundedBox>
        <mesh position={[0, 0.145, 0]}>
          <boxGeometry args={[0.06, 0.01, 0.35]} />
          <meshStandardMaterial color="#E9D8C1" roughness={0.9} />
        </mesh>
      </group>

      {/* ========== Living Room Furniture ========== */}
      {/* Cozy Linen Sofa */}
      <group position={[-1.35, 0.45, 0.45]}>
        <RoundedBox args={[1.15, 0.26, 0.52]} radius={0.06} castShadow receiveShadow>
          <meshStandardMaterial color="#E8DFD3" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[1.15, 0.36, 0.14]} radius={0.05} position={[0, 0.22, -0.2]} castShadow>
          <meshStandardMaterial color="#DED3C4" roughness={0.95} />
        </RoundedBox>
      </group>
      {/* Oak Coffee Table */}
      <RoundedBox args={[0.68, 0.16, 0.4]} radius={0.03} position={[-1.3, 0.39, 1.08]} castShadow receiveShadow>
        <meshStandardMaterial color="#B08968" roughness={0.75} />
      </RoundedBox>

      {/* ========== INTERACTIVE OBJECT 3: AI Smart Speaker ========== */}
      <group
        position={[-1.12, 0.55, 1.08]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('assistant_speaker');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.095, 0.105, 0.17, 24]} />
          <meshStandardMaterial
            color={selectedObjectId === 'assistant_speaker' ? '#B96F50' : '#C69A8B'}
            roughness={0.92}
          />
        </mesh>
        <mesh ref={speakerRingRef} position={[0, 0.088, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.06, 0.012, 12, 24]} />
          <meshStandardMaterial color="#84977A" emissive="#84977A" emissiveIntensity={0.65} />
        </mesh>
      </group>

      {/* ========== INTERACTIVE OBJECT 4: Table Lamp (Automations) ========== */}
      <group
        position={[-0.62, 0.44, 0.25]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('automation_lamp');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.08, 0.1, 0.18, 16]} />
          <meshStandardMaterial color="#8C6244" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.18, 0.22, 20]} />
          <meshStandardMaterial
            color="#FFF3DF"
            emissive="#D5A35E"
            emissiveIntensity={isNightOrEvening || selectedObjectId === 'automation_lamp' ? 1.1 : 0.35}
            roughness={0.8}
          />
        </mesh>
      </group>

      {/* ========== INTERACTIVE OBJECT 5: Memory Clock (Life Replay) ========== */}
      <group
        position={[-0.35, 1.05, -1.72]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('replay_clock');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.05, 28]} />
          <meshStandardMaterial
            color={selectedObjectId === 'replay_clock' ? '#B96F50' : '#FAF7F2'}
            roughness={0.7}
          />
        </mesh>
        <mesh ref={hourHandRef} position={[0, 0.04, 0.035]}>
          <boxGeometry args={[0.02, 0.11, 0.015]} />
          <meshStandardMaterial color="#39332E" />
        </mesh>
        <mesh ref={minHandRef} position={[0, 0.06, 0.04]}>
          <boxGeometry args={[0.014, 0.16, 0.012]} />
          <meshStandardMaterial color="#B96F50" />
        </mesh>
      </group>

      {/* ========== Kitchen Island & INTERACTIVE OBJECT 6: Routine Calendar ========== */}
      <RoundedBox args={[1.25, 0.42, 0.62]} radius={0.04} position={[1.1, 0.5, 0.55]} castShadow receiveShadow>
        <meshStandardMaterial color="#EFE8DD" roughness={0.82} />
      </RoundedBox>
      <group
        position={[1.35, 0.82, 0.55]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('insights_calendar');
        }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <RoundedBox args={[0.26, 0.22, 0.08]} radius={0.015} castShadow>
          <meshStandardMaterial
            color={selectedObjectId === 'insights_calendar' ? '#D5A35E' : '#FFFFFF'}
            roughness={0.75}
          />
        </RoundedBox>
        <mesh position={[0, 0.08, 0.042]}>
          <boxGeometry args={[0.24, 0.055, 0.01]} />
          <meshStandardMaterial color="#B96F50" roughness={0.7} />
        </mesh>
      </group>

      {/* Bedroom Bed */}
      <group position={[1.25, 0.44, -1.05]}>
        <RoundedBox args={[1.28, 0.2, 0.96]} radius={0.05} castShadow receiveShadow>
          <meshStandardMaterial color="#C69A8B" roughness={0.95} />
        </RoundedBox>
        <RoundedBox args={[0.32, 0.12, 0.78]} radius={0.04} position={[0.42, 0.14, 0]} castShadow>
          <meshStandardMaterial color="#FAF7F2" roughness={0.95} />
        </RoundedBox>
      </group>

      {/* Potted Plants (Outdoor & Indoor Japandi Greenery) */}
      {[
        [-2.75, 0.35, 1.4],
        [2.72, 0.35, -1.45],
        [2.65, 0.35, 1.5],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.11, 0.24, 16]} />
            <meshStandardMaterial color="#B96F50" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color={idx === 1 ? '#505D46' : '#84977A'} roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Optional Spatial Intelligence Graph Relationship Lines */}
      {showRelationships && (
        <group>
          {ROOM_NODES.map((r) => (
            <Line
              key={r.id}
              points={[
                [-1.12, 0.65, 1.08],
                [r.pos[0], 0.55, r.pos[2]],
              ]}
              color="#B96F50"
              lineWidth={1.2}
              transparent
              opacity={0.55}
              dashed
              dashSize={0.14}
              gapSize={0.08}
            />
          ))}
        </group>
      )}

      {/* Liftable Terracotta Architectural Roof */}
      <group ref={roofRef} position={[0, 1.72, -0.1]}>
        {/* Left Roof Slope */}
        <RoundedBox
          args={[5.0, 0.14, 2.25]}
          radius={0.04}
          position={[0, 0.38, -0.92]}
          rotation={[0.36, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#B96F50" roughness={0.78} metalness={0.03} />
        </RoundedBox>
        {/* Right Roof Slope */}
        <RoundedBox
          args={[5.0, 0.14, 2.25]}
          radius={0.04}
          position={[0, 0.38, 0.92]}
          rotation={[-0.36, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#C69A8B" roughness={0.78} metalness={0.03} />
        </RoundedBox>
        {/* Minimal Chimney */}
        <RoundedBox args={[0.42, 0.72, 0.42]} radius={0.03} position={[1.25, 0.72, -0.65]} castShadow>
          <meshStandardMaterial color="#EFE7DC" roughness={0.85} />
        </RoundedBox>
      </group>
    </group>
  );
}
