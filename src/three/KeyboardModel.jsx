import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import KeyMesh from './KeyMesh'
import {
  KEY_POSITIONS,
  KEY_ROWS,
  KEYBOARD_WIDTH,
  KEYBOARD_DEPTH,
  BASE_HEIGHT,
} from './keyboardLayout'

export default function KeyboardModel({
  pressedKeys      = new Set(),
  accentColor      = '#7C6EF7',
  underglowColor   = '#00D4FF',
  glowMap          = {},
  idleMotion       = true,
  // Boot sequence integration
  modelRef         = null,    // receives { groupRef, underglowLightRef, underglowMeshRef }
  registerKeyRef   = null,    // (keyId, refs) => void — called per KeyMesh on mount
  onRefsReady      = null,    // (keyMeshRefs: Map) => void — fires when all keys mounted
}) {
  const groupRef          = useRef()
  const underglowLightRef = useRef()
  const underglowMeshRef  = useRef()

  // Flatten all keys once — stable across re-renders
  const allKeys = useMemo(() => KEY_ROWS.flat(), [])

  // Collect key refs into a Map for the boot sequence
  const keyMeshRefsMap = useRef(new Map())
  const registeredCount = useRef(0)

  const handleRegisterKeyRef = useMemo(() => {
    return (keyId, refs) => {
      keyMeshRefsMap.current.set(keyId, refs)
      registeredCount.current++

      // Forward to external registerKeyRef if provided
      if (typeof registerKeyRef === 'function') {
        registerKeyRef(keyId, refs)
      }

      // When all keys registered, fire onRefsReady
      if (registeredCount.current >= allKeys.length && typeof onRefsReady === 'function') {
        onRefsReady(keyMeshRefsMap.current)
      }
    }
  }, [registerKeyRef, onRefsReady, allKeys.length])

  // Expose refs to parent (boot sequence) via modelRef callback
  useEffect(() => {
    if (typeof modelRef === 'function') {
      modelRef({ groupRef, underglowLightRef, underglowMeshRef })
    }
  }, [modelRef])

  // Single useFrame for all idle animation layers
  useFrame(({ clock }) => {
    if (!idleMotion) return

    const t = clock.elapsedTime

    // Layer 1 — Keyboard body float (sine wave, ~4s cycle)
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 0.5) * 0.04

      // Layer 2 — Subtle X-axis tilt (different frequency)
      groupRef.current.rotation.x = Math.sin(t * 0.3) * 0.008
    }

    // Layer 3 — Underglow intensity pulse (breathes with the float)
    if (underglowLightRef.current) {
      underglowLightRef.current.intensity = Math.sin(t * 0.5) * 0.15 + 0.55
    }
  })

  return (
    <group ref={groupRef}>

      {/* === Base plate === */}
      <RoundedBox
        args={[KEYBOARD_WIDTH, BASE_HEIGHT, KEYBOARD_DEPTH]}
        radius={0.12}
        smoothness={6}
        position={[0, BASE_HEIGHT / 2, KEYBOARD_DEPTH / 2]}
      >
        <meshStandardMaterial
          color="#0c0e18"
          roughness={0.15}
          metalness={0.95}
          envMapIntensity={1.5}
        />
      </RoundedBox>

      {/* === Underglow strip — thin emissive plane at the base === */}
      <mesh ref={underglowMeshRef} position={[0, 0.02, KEYBOARD_DEPTH / 2]}>
        <boxGeometry args={[KEYBOARD_WIDTH - 0.4, 0.01, KEYBOARD_DEPTH - 0.4]} />
        <meshStandardMaterial
          color={underglowColor}
          emissive={underglowColor}
          emissiveIntensity={0.25}
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* === Underglow point light — ref'd for idle intensity pulsing === */}
      <pointLight
        ref={underglowLightRef}
        position={[0, -0.3, KEYBOARD_DEPTH / 2]}
        intensity={0.55}
        color={underglowColor}
        distance={8}
        decay={2}
      />

      {/* === All keys === */}
      {allKeys.map((key) => {
        const pos = KEY_POSITIONS[key.id]
        if (!pos) return null

        return (
          <KeyMesh
            key={key.id}
            keyId={key.id}
            position={pos}
            width={pos.width}
            height={pos.height}
            depth={pos.depth}
            pressedKeys={pressedKeys}
            accentColor={accentColor}
            label={key.label}
            registerKeyRef={handleRegisterKeyRef}
          />
        )
      })}

    </group>
  )
}
