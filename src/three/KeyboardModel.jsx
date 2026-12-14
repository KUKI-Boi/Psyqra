import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import KeyboardLayers from './KeyboardLayers'
import KeyMesh from './KeyMesh'
import {
  KEY_POSITIONS,
  KEY_ROWS,
  KEYBOARD_WIDTH,
  KEYBOARD_DEPTH,

} from './keyboardLayout'

export default function KeyboardModel({
  pressedKeys      = new Set(),
  accentColor      = '#7C6EF7',
  underglowColor   = '#00D4FF',
  onPress,
  bootMode,
  idleMotion       = true,
  // Boot sequence integration
  modelRef         = null,    // receives { groupRef, underglowLightRef, underglowMeshRef }
  registerKeyRef   = null,    // (keyId, refs) => void — called per KeyMesh on mount
  onRefsReady      = null,    // (keyMeshRefs: Map) => void — fires when all keys mounted
}) {
  const layers = useRef({})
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
      modelRef({ layers, groupRef, underglowLightRef, underglowMeshRef })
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
    <group ref={groupRef} visible={!bootMode}>

      <KeyboardLayers layers={layers} bootMode={bootMode}/>
      {/* === Underglow strip — thin emissive plane at the base === */}
      <mesh ref={underglowMeshRef} position={[0, -.015, KEYBOARD_DEPTH / 2]}>
        <boxGeometry args={[KEYBOARD_WIDTH - .15, .055, KEYBOARD_DEPTH - .15]} />
        <meshStandardMaterial
          color={underglowColor}
          emissive={underglowColor}
          emissiveIntensity={0.25}
          transparent
          opacity={.85}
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
            onPress={onPress}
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
