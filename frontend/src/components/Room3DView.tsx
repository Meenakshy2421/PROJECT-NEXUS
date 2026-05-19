import React, { useMemo, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, ContactShadows, Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { useDeviceStore } from '../store/deviceStore';
import * as THREE from 'three';

// --- GENERIC WALL SCONCE ---
const WallSconce = ({ device, position, rotation }) => {
  const { controlDevice } = useDeviceStore();
  const state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState || {};
  const isPowerOn = state.switch_led || state.switch || state.power || false;
  
  const handleToggle = (e: any) => {
    e.stopPropagation();
    const command = state.switch !== undefined ? 'switch' : 'switch_led';
    controlDevice(device.id, command, !isPowerOn);
  };

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.05, 0, 0]}>
        <boxGeometry args={[0.1, 0.6, 0.2]} />
        <meshStandardMaterial color="#333" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI/2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.4]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} />
      </mesh>
      <mesh position={[0.4, 0, 0]} onClick={handleToggle} castShadow>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial 
          color={isPowerOn ? "#fff" : "#e2e8f0"} 
          emissive={isPowerOn ? "#fb923c" : "#000"}
          emissiveIntensity={isPowerOn ? 12 : 0}
          toneMapped={false}
          transparent
          opacity={0.9}
        />
      </mesh>
      {isPowerOn && (
        <group>
          <pointLight intensity={12} distance={15} color="#fb923c" castShadow />
          <mesh scale={1.2}>
            <sphereGeometry args={[0.4, 32, 32]} />
            <meshBasicMaterial color="#fb923c" transparent opacity={0.15} />
          </mesh>
        </group>
      )}
      <Text position={[0.4, 0.8, 0]} rotation={[0, Math.PI/2, 0]} fontSize={0.25} color="#cbd5e1" textAlign="center">
        {device.name}
      </Text>
    </group>
  );
};

// --- SMART SOCKET ---
const SmartSocket = ({ device, position, rotation }) => {
  const { controlDevice } = useDeviceStore();
  const state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState || {};
  const isPowerOn = state.switch_1 || state.switch || state.power || false;

  const handleToggle = (e: any) => {
    e.stopPropagation();
    controlDevice(device.id, 'switch', !isPowerOn);
  };

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow onClick={handleToggle}>
        <boxGeometry args={[0.3, 0.4, 0.1]} />
        <meshStandardMaterial color="#fff" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.051]}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 32]} rotation={[Math.PI/2, 0, 0]} />
        <meshStandardMaterial color={isPowerOn ? "#22c55e" : "#475569"} emissive={isPowerOn ? "#22c55e" : "#000"} emissiveIntensity={0.5} />
      </mesh>
      <Text position={[0, 0.45, 0]} fontSize={0.15} color="#cbd5e1" textAlign="center">
        {device.name}
      </Text>
    </group>
  );
};

// --- THERMOSTAT SENSOR ---
const ThermostatSensor = ({ device, position, rotation }) => {
  const state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState || {};
  const temp = state.va_temperature ? (state.va_temperature / 10).toFixed(1) : "22.5";
  
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.1, 32]} rotation={[Math.PI/2, 0, 0]} />
        <meshStandardMaterial color="#fff" roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0, 0.051]}>
        <circleGeometry args={[0.25, 32]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <Text position={[0, 0, 0.06]} fontSize={0.18} color="#3b82f6" anchorX="center" anchorY="middle">
        {temp}°
      </Text>
      <Text position={[0, 0.45, 0]} fontSize={0.15} color="#cbd5e1" textAlign="center">
        {device.name}
      </Text>
    </group>
  );
};

// --- WINDOW CONTACT SENSOR ---
const WindowContactSensor = ({ device, position, rotation }) => {
  const state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState || {};
  const isOpen = state.doorcontact_state || false; // true means open
  
  // Use a ref and useFrame to animate the window swing smoothly
  const groupRef = React.useRef<THREE.Group>(null);
  useFrame(() => {
    if (groupRef.current) {
      const targetAngle = isOpen ? Math.PI / 3 : 0;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetAngle, 0.1);
    }
  });
  
  return (
    <group position={position} rotation={rotation}>
       <mesh castShadow><boxGeometry args={[2.5, 4.5, 0.1]} /><meshStandardMaterial color="#fff" /></mesh>
       <group ref={groupRef} position={[-1.15, 0, 0.05]}>
         <mesh position={[1.15, 0, 0]}>
           <planeGeometry args={[2.3, 4.3]} />
           <meshStandardMaterial color="#1e293b" transparent opacity={0.6} side={THREE.DoubleSide} />
         </mesh>
         {/* Sensor Magnet on moving pane */}
         <mesh position={[2.2, -1, 0.05]}>
           <boxGeometry args={[0.05, 0.15, 0.05]} />
           <meshStandardMaterial color="#fff" />
         </mesh>
       </group>
       {/* Sensor Body on fixed frame */}
       <mesh position={[1.2, -1, 0.1]}>
         <boxGeometry args={[0.08, 0.25, 0.05]} />
         <meshStandardMaterial color="#fff" />
       </mesh>
       <Text position={[0, 2.5, 0]} fontSize={0.2} color="#cbd5e1" textAlign="center">
         {device.name}
       </Text>
    </group>
  );
};

// --- BEDSIDE LAMP DEVICE ---
const BedsideLampDevice = ({ device, position }) => {
  const { controlDevice } = useDeviceStore();
  const state = typeof device.currentState === 'string' ? JSON.parse(device.currentState) : device.currentState || {};
  const isPowerOn = state.switch_led || state.switch || state.power || false;
  
  let lightColor = "#fb923c"; // warm default
  if (!isPowerOn) lightColor = "#ffffff";

  const handleToggle = (e: any) => {
    e.stopPropagation();
    const command = state.switch !== undefined ? 'switch' : 'switch_led';
    controlDevice(device.id, command, !isPowerOn);
  };

  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 1, 1.4]} /><meshStandardMaterial color="#d4a373" /></mesh>
      <group position={[0, 1, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.05, 0.1, 0.4]} /><meshStandardMaterial color="#333" /></mesh>
        <mesh position={[0, 0.6, 0]} castShadow onClick={handleToggle} cursor="pointer">
          <cylinderGeometry args={[0.4, 0.3, 0.6]} />
          <meshStandardMaterial 
            color={isPowerOn ? "#fff" : "#e2e8f0"} 
            emissive={isPowerOn ? lightColor : "#000"} 
            emissiveIntensity={isPowerOn ? 4 : 0} 
            toneMapped={false} 
            transparent opacity={0.9} 
          />
        </mesh>
        {isPowerOn && <pointLight position={[0, 0.6, 0]} intensity={6} color={lightColor} distance={10} />}
      </group>
      <Text position={[0, 2.2, 0]} fontSize={0.25} color="#cbd5e1" textAlign="center" rotation={[0, Math.PI/2, 0]}>
         {device.name}
      </Text>
    </group>
  );
};

// --- ROOM LAYOUTS ---

const LivingRoomLayout = () => (
    <group>
        <mesh position={[0, -1.05, 0]} receiveShadow><boxGeometry args={[14.5, 0.2, 14.5]} /><meshStandardMaterial color="#e7d5c0" roughness={0.8} /></mesh>
        <mesh position={[-7.2, 3, 0]} receiveShadow><boxGeometry args={[0.2, 8, 14.5]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
        <mesh position={[0, 3, -7.2]} receiveShadow><boxGeometry args={[14.5, 8, 0.2]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
        
        {/* Living Room Static Windows */}
        {[[-3.5, -7.1], [0.5, -7.1]].map((pos, i) => (
            <group key={i} position={[pos[0] - 4, 3.5, pos[1] + 0.1] as any}>
                <mesh><boxGeometry args={[2.5, 4.5, 0.1]} /><meshStandardMaterial color="#fff" /></mesh>
                <mesh position={[0, 0, -0.051]}><planeGeometry args={[2.3, 4.3]} /><meshStandardMaterial color="#fffbeb" emissive="#fff" emissiveIntensity={0.5} /></mesh>
                {Array.from({ length: 15 }).map((_, j) => (
                    <mesh key={j} position={[0, 2 - j * 0.3, 0.06]}><boxGeometry args={[2.4, 0.05, 0.1]} /><meshStandardMaterial color="#e5e7eb" /></mesh>
                ))}
            </group>
        ))}

        <group position={[1, -0.9, 0]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[7, 0.8, 2.5]} /><meshStandardMaterial color="#f8fafc" roughness={1} /></mesh>
            <mesh position={[-2.25, 0.4, 2.25]} castShadow><boxGeometry args={[2.5, 0.8, 2]} /><meshStandardMaterial color="#f8fafc" roughness={1} /></mesh>
            {[[-2.5, 0], [0, 0], [2.5, 0]].map((p, i) => <mesh key={i} position={[p[0], 1.2, -1.1]} castShadow><boxGeometry args={[2.3, 1, 0.4]} /><meshStandardMaterial color="#f8fafc" roughness={1} /></mesh>)}
            <mesh position={[-3.25, 1.2, 2.25]} rotation={[0, Math.PI/2, 0]} castShadow><boxGeometry args={[2, 1, 0.4]} /><meshStandardMaterial color="#f8fafc" roughness={1} /></mesh>
        </group>

        <group position={[3, -0.9, -6.6]}>
            <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[7, 0.82, 1.2]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
            <mesh position={[0, 0.82, 0]}><boxGeometry args={[7.1, 0.05, 1.3]} /><meshStandardMaterial color="#fff" /></mesh>
            <group position={[0, 3.2, 0]}>
                <mesh castShadow><boxGeometry args={[5.5, 3.2, 0.1]} /><meshStandardMaterial color="#111" /></mesh>
                <mesh position={[0, 0, 0.08]}><planeGeometry args={[5.3, 3.0]} /><meshStandardMaterial color="#000" emissive="#3b82f6" emissiveIntensity={0.4} toneMapped={false} /></mesh>
            </group>
        </group>

        <group position={[1.5, -0.95, -2.5]}>
          <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[2.8, 0.6, 1.6]} /><meshStandardMaterial color="#fff" roughness={0.2} /></mesh>
          <mesh position={[0, 0.4, 0]}><boxGeometry args={[2.5, 0.4, 1.7]} /><meshStandardMaterial color="#e7d5c0" /></mesh>
        </group>

        <group position={[6.3, 4.5, -7.1]}>
            {[0, 1.2, 2.4].map((y, i) => (
                <group key={i} position={[0, -y, 0]}>
                    <mesh position={[-0.4, 0, 0]}><boxGeometry args={[0.07, 0.05, 1.8]} /><meshStandardMaterial color="#d4a373" /></mesh>
                    {[[0, "#ef4444"], [0.15, "#3b82f6"], [0.3, "#10b981"]].map((b, k) => (
                        <mesh key={k} position={[-0.3, 0.3, b[0] as number - 0.5]}><boxGeometry args={[0.08, 0.5, 0.1]} /><meshStandardMaterial color={b[1] as string} /></mesh>
                    ))}
                </group>
            ))}
        </group>

        <group position={[-6, -0.95, -5.5]}>
            <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.3, 0.2, 0.8]} /><meshStandardMaterial color="#fff" /></mesh>
            <mesh position={[0, 1.1, 0]}><sphereGeometry args={[0.4]} /><meshStandardMaterial color="#166534" roughness={1} /></mesh>
        </group>

        <mesh position={[-7.15, 4.5, 5]}><boxGeometry args={[0.05, 3, 2]} /><meshStandardMaterial color="#333" emissive="#a855f7" emissiveIntensity={0.2} /></mesh>

        <group position={[-5.8, -0.95, 6]}>
            <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 4.4]} /><meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} /></mesh>
            <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.4, 0.4, 0.1]} /><meshStandardMaterial color="#111" /></mesh>
            <pointLight position={[0, 3.5, 0]} intensity={4} color="#fff" distance={15} decay={2} />
        </group>
    </group>
);

const KitchenLayout = () => (
  <group>
    <mesh position={[0, -1.05, 0]} receiveShadow><boxGeometry args={[14.5, 0.2, 14.5]} /><meshStandardMaterial color="#7c2d12" roughness={0.4} /></mesh>
    <gridHelper args={[14, 14, "#fff", "#fff"]} position={[0, -0.94, 0]} rotation={[0, 0, 0]} />
    <mesh position={[-7.2, 3, 0]} receiveShadow><boxGeometry args={[0.2, 8, 14.5]} /><meshStandardMaterial color="#84cc16" /></mesh>
    <mesh position={[0, 3, -7.2]} receiveShadow><boxGeometry args={[14.5, 8, 0.2]} /><meshStandardMaterial color="#84cc16" /></mesh>
    
    <group position={[-3, -0.95, -5.5]}>
      <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[8.5, 2.4, 1.8]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[3.35, 1.2, 3]} castShadow><boxGeometry args={[1.8, 2.4, 4.2]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[0, 2.45, 0]}><boxGeometry args={[8.6, 0.1, 1.9]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[3.35, 2.45, 3]}><boxGeometry args={[1.9, 0.1, 4.3]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>

    <group position={[0, -0.95, 1]}>
      <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[3, 2.4, 6]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[1.51, 1.2, 0]}><boxGeometry args={[0.01, 2.4, 6]} /><meshStandardMaterial color="#84cc16" /></mesh>
      <mesh position={[0, 2.45, 0]}><boxGeometry args={[3.2, 0.1, 6.2]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>

    <group position={[-5.8, -0.95, -2]}>
       <mesh position={[0, 2.8, 0]} castShadow><boxGeometry args={[2.2, 5.6, 2.2]} /><meshStandardMaterial color="#fff" roughness={0.2} /></mesh>
       <mesh position={[0.6, 3, 1.15]}><boxGeometry args={[0.1, 1.2, 0.1]} /><meshStandardMaterial color="#71717a" /></mesh>
    </group>
  </group>
);

const BedroomLayout = ({ bulbs, contactSensors }) => {
  const lampSlots = [[-3.4, -2.8], [3.4, -2.8]];
  const windowPos = [5.5, 3.5, -7.1];

  return (
  <group>
      <mesh position={[0, -1.05, 0]} receiveShadow><boxGeometry args={[14.5, 0.2, 14.5]} /><meshStandardMaterial color="#d4a373" /></mesh>
      <mesh position={[-7.2, 3, 0]} receiveShadow><boxGeometry args={[0.2, 8, 14.5]} /><meshStandardMaterial color="#e5e5e5" /></mesh>
      <mesh position={[0, 3, -7.2]} receiveShadow><boxGeometry args={[14.5, 8, 0.2]} /><meshStandardMaterial color="#e5e5e5" /></mesh>
      <group position={[0, -0.94, 1.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 11]} /><meshStandardMaterial color="#334155" /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[9.4, 10.4]} /><meshStandardMaterial color="#475569" /></mesh>
      </group>

      <group position={[-4, -0.95, -4]}>
          {/* Desk Top */}
          <mesh position={[0, 1.5, 0]} castShadow receiveShadow><boxGeometry args={[4.0, 0.1, 2.2]} /><meshStandardMaterial color="#8b5a2b" roughness={0.7} /></mesh>
          {/* Desk Legs */}
          {[[-1.9, 1.0], [1.9, 1.0], [-1.9, -1.0], [1.9, -1.0]].map((p, i) => (
            <mesh key={i} position={[p[0], 0.75, p[1]] as [number, number, number]} castShadow><boxGeometry args={[0.1, 1.5, 0.1]} /><meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} /></mesh>
          ))}
          {/* Monitor */}
          <group position={[0, 2.2, -0.7]}>
              <mesh castShadow><boxGeometry args={[2.6, 1.5, 0.1]} /><meshStandardMaterial color="#111" /></mesh>
              <mesh position={[0, 0, 0.06]}><boxGeometry args={[2.5, 1.4, 0.01]} /><meshStandardMaterial color="#000" emissive="#3b82f6" emissiveIntensity={0.8} toneMapped={false} /></mesh>
          </group>
          {/* Keyboard */}
          <mesh position={[0, 1.58, 0.1]} castShadow><boxGeometry args={[1.4, 0.05, 0.5]} /><meshStandardMaterial color="#111" /></mesh>
          {/* Chair */}
          <group position={[0.5, 0.8, 2.2]} rotation={[0, -Math.PI / 8, 0]}>
              {/* Seat */}
              <mesh castShadow><boxGeometry args={[1.2, 0.1, 1.2]} /><meshStandardMaterial color="#333" roughness={0.9} /></mesh>
              {/* Leg / Base */}
              <mesh position={[0, -0.4, 0]}><cylinderGeometry args={[0.08, 0.08, 0.8]} /><meshStandardMaterial color="#111" metalness={0.8} /></mesh>
              {/* Wheels Base */}
              <mesh position={[0, -0.75, 0]}><boxGeometry args={[1.0, 0.1, 1.0]} /><meshStandardMaterial color="#222" /></mesh>
              {/* Backrest */}
              <mesh position={[0, 0.6, -0.55]} castShadow><boxGeometry args={[1.2, 1.2, 0.1]} /><meshStandardMaterial color="#333" roughness={0.9} /></mesh>
          </group>
      </group>

      {/* Bed */}
      <group position={[2.5, -0.95, -1]}>
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow><boxGeometry args={[5.2, 0.4, 7.2]} /><meshStandardMaterial color="#8b5a2b" roughness={0.8} /></mesh>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow><boxGeometry args={[5.0, 0.6, 7.0]} /><meshStandardMaterial color="#f1f5f9" roughness={0.9} /></mesh>
          <mesh position={[0, 1.6, -3.4]} castShadow><boxGeometry args={[5.2, 2.8, 0.3]} /><meshStandardMaterial color="#334155" roughness={0.8} /></mesh>
          
          {/* Pillows */}
          <mesh position={[-1.2, 1.05, -2.4]} castShadow rotation={[0.2, 0, 0]}><boxGeometry args={[1.8, 0.3, 1.2]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
          <mesh position={[1.2, 1.05, -2.4]} castShadow rotation={[0.2, 0, 0]}><boxGeometry args={[1.8, 0.3, 1.2]} /><meshStandardMaterial color="#e2e8f0" /></mesh>

          {/* Dynamic Bedside Lamps */}
          {lampSlots.map((pos, i) => {
            if (bulbs[i]) {
              return <BedsideLampDevice key={i} device={bulbs[i]} position={[pos[0], 0, pos[1]]} />;
            }
            return (
              <group key={i} position={[pos[0], 0, pos[1]] as any}>
                <mesh position={[0, 0.5, 0]} castShadow receiveShadow><boxGeometry args={[1.6, 1, 1.6]} /><meshStandardMaterial color="#8b5a2b" /></mesh>
                <group position={[0, 1, 0]}>
                  <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.05, 0.1, 0.4]} /><meshStandardMaterial color="#333" metalness={0.6} /></mesh>
                  <mesh position={[0, 0.6, 0]} castShadow><cylinderGeometry args={[0.4, 0.3, 0.6]} /><meshStandardMaterial color="#fff" emissive="#fb923c" emissiveIntensity={4} toneMapped={false} transparent opacity={0.9} /></mesh>
                  <pointLight position={[0, 0.6, 0]} intensity={6} color="#fb923c" />
                </group>
              </group>
            );
          })}
      </group>

      {/* Shelves */}
      <group position={[-6.8, -0.95, -4]}>
        {[0.5, 2.5, 4.5, 6.5].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[0.8, 0.15, 2.8]} /><meshStandardMaterial color="#8b5a2b" roughness={0.7} /></mesh>
        ))}
        {/* Books/Decor on Shelves */}
        <mesh position={[0, 2.8, -0.5]} castShadow><boxGeometry args={[0.4, 0.6, 0.2]} /><meshStandardMaterial color="#3b82f6" /></mesh>
        <mesh position={[0, 2.8, 0.5]} castShadow rotation={[0, 0.2, 0]}><boxGeometry args={[0.4, 0.7, 0.2]} /><meshStandardMaterial color="#ef4444" /></mesh>
        <mesh position={[0, 4.8, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.4]} /><meshStandardMaterial color="#10b981" /></mesh>

        <mesh position={[0, 3.5, -1.35]} castShadow receiveShadow><boxGeometry args={[0.8, 7, 0.1]} /><meshStandardMaterial color="#8b5a2b" /></mesh>
        <mesh position={[0, 3.5, 1.35]} castShadow receiveShadow><boxGeometry args={[0.8, 7, 0.1]} /><meshStandardMaterial color="#8b5a2b" /></mesh>
      </group>

      {/* Dynamic Window / Contact Sensor */}
      {contactSensors[0] ? (
         <WindowContactSensor device={contactSensors[0]} position={windowPos} rotation={[0, 0, 0]} />
      ) : (
         <group position={windowPos as any}>
            <mesh castShadow><boxGeometry args={[2.5, 4.5, 0.1]} /><meshStandardMaterial color="#fff" /></mesh>
            <mesh position={[0, 0, 0.02]}><planeGeometry args={[2.3, 4.3]} /><meshStandardMaterial color="#1e293b" transparent opacity={0.6} /></mesh>
            <mesh position={[-1.4, 0, 0.2]} castShadow><boxGeometry args={[0.8, 4.8, 0.05]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
            <mesh position={[1.4, 0, 0.2]} castShadow><boxGeometry args={[0.8, 4.8, 0.05]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
         </group>
      )}
  </group>
  );
};

const CinemaLayout = () => (
    <group>
        <mesh position={[0, -1.05, 0]} receiveShadow><boxGeometry args={[14.5, 0.2, 14.5]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[-7.2, 3, 0]} receiveShadow><boxGeometry args={[0.2, 8, 14.5]} /><meshStandardMaterial color="#1e1b4b" /></mesh>
        <mesh position={[0, 3, -7.2]} receiveShadow><boxGeometry args={[14.5, 8, 0.2]} /><meshStandardMaterial color="#1e1b4b" /></mesh>
        <mesh position={[0, 3.5, -7.1]}><boxGeometry args={[12, 6, 0.05]} /><meshStandardMaterial color="#000" emissive="#fff" emissiveIntensity={2} toneMapped={false} /></mesh>
        {[[-3.5, -2], [3.5, -2], [-3.5, 2], [3.5, 2]].map((pos, i) => (
            <group key={i} position={[pos[0], -0.9, pos[1]]}>
                <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[2.5, 1, 2.5]} /><meshStandardMaterial color="#b91c1c" /></mesh>
                <mesh position={[0, 1.4, -1]}><boxGeometry args={[2.5, 2, 0.5]} /><meshStandardMaterial color="#b91c1c" /></mesh>
            </group>
        ))}
    </group>
);

const Room3DView: React.FC<{ devices: any[], roomName: string }> = ({ devices = [], roomName }) => {
  const detectRoomType = (name: string) => {
    const low = (name || "").toLowerCase();
    if (low.includes("kitchen")) return "KITCHEN";
    if (low.includes("living") || low.includes("lounge")) return "LIVING";
    if (low.includes("cinema") || low.includes("theater") || low.includes("movie")) return "CINEMA";
    if (low.includes("dining")) return "DINING";
    return "BEDROOM";
  };

  const roomType = detectRoomType(roomName);

  // Classify devices for special rendering
  const bulbs = devices.filter(d => d.type === 'light' || d.category === 'dj' || d.name.toLowerCase().includes('light') || d.name.toLowerCase().includes('bulb') || d.name.toLowerCase().includes('rgb'));
  const contactSensors = devices.filter(d => d.type === 'contact' || d.category === 'mcs' || d.name.toLowerCase().includes('contact') || d.name.toLowerCase().includes('door'));
  const tempSensors = devices.filter(d => d.type === 'sensor' || d.category === 'wsdcg' || d.name.toLowerCase().includes('temp') || d.name.toLowerCase().includes('terp') || d.name.toLowerCase().includes('climate') || d.name.toLowerCase().includes('humid'));
  const genericDevices = devices.filter(d => !bulbs.includes(d) && !contactSensors.includes(d) && !tempSensors.includes(d));

  return (
    <div className="w-full h-[700px] bg-[#020617] rounded-[3rem] overflow-hidden border border-white/5 relative shadow-2xl">
      <div className="absolute top-10 left-10 z-10 flex flex-col gap-2">
          <div className="px-6 py-2.5 bg-black/60 backdrop-blur-3xl border border-white/10 text-white rounded-3xl text-[12px] font-black uppercase tracking-[0.4em]">
             Nexus Diorama • {roomName}
          </div>
          <div className="px-4 py-1.5 bg-cyan-500/10 backdrop-blur-3xl border border-cyan-500/20 text-cyan-400 rounded-2xl text-[10px] font-bold">
             Automatic Layout Detected: {roomType}
          </div>
      </div>

      <Canvas camera={{ position: [20, 20, 20], fov: 32 }} shadows>
        <color attach="background" args={['#0f172a']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 20, 10]} intensity={1.2} color="#fff" castShadow />
        <directionalLight position={[-15, 30, 2]} intensity={1.0} castShadow shadow-mapSize={[2048, 2048]} />
        
        <Suspense fallback={null}>
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            
            {roomType === "KITCHEN" && <KitchenLayout />}
            {roomType === "LIVING" && <LivingRoomLayout />}
            {roomType === "CINEMA" && <CinemaLayout />}
            {roomType === "BEDROOM" && <BedroomLayout bulbs={bulbs} contactSensors={contactSensors} />}

            {/* Render Temperature Sensors */}
            {tempSensors.map((device, idx) => {
                const pos = [-7.1, 4.5, -2 + idx * 2]; // Mount on left wall
                return <ThermostatSensor key={device.id} device={device} position={pos as any} rotation={[0, Math.PI/2, 0]} />;
            })}

            {/* Render Generic Devices (Sockets, unknown devices) on the back wall */}
            {genericDevices.map((device, idx) => {
                const wallPositions = [
                  { pos: [-1.2, 5.2, -7.1], rot: [0, 0, 0] },
                  { pos: [2.0, 5.2, -7.1], rot: [0, 0, 0] },
                  { pos: [-4.0, 5.2, -7.1], rot: [0, 0, 0] },
                ];
                const config = wallPositions[idx % wallPositions.length];
                const isSocket = device.category === 'cz' || device.name.toLowerCase().includes('socket');
                
                return isSocket ? (
                  <SmartSocket key={device.id} device={device} position={config.pos as any} rotation={config.rot as any} />
                ) : (
                  <WallSconce key={device.id} device={device} position={config.pos as any} rotation={config.rot as any} />
                );
            })}

            <EffectComposer>
                <Bloom luminanceThreshold={1} intensity={2.5} mipmapBlur luminanceSmoothing={0.9} radius={0.7} />
            </EffectComposer>
        </Suspense>

        <ContactShadows position={[0, -1.1, 0]} opacity={0.5} scale={20} blur={3} far={4} color="#000" />
        <OrbitControls makeDefault enableDamping minPolarAngle={Math.PI / 8} maxPolarAngle={Math.PI / 2.2} />
      </Canvas>
    </div>
  );
};

export default Room3DView;
