import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import gsap from 'gsap'

// ── Material colors ──────────────────────────────────────────
const COLORS = {
  keycapBase:  '#1e2130',
  keycapTop:   '#252838',
  switchBase:  '#0d0f18',
  modifierKey: '#181b28',
  spacebarKey: '#1a1e2e',
}

const MODIFIER_KEYS = new Set([
  'Escape', 'Tab', 'CapsLock', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
  'MetaLeft', 'MetaRight', 'Backspace', 'Enter', 'Delete',
  'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'
])

export default function KeyMesh({
  keyId,
  position,
  width,
  height,
  depth,
  isPressed = false,
  glowMap = 0,
  accentColor = '#4F8EF7'
}) {
  const groupRef    = useRef()
  const lightRef    = useRef()
  const topFaceRef  = useRef()
  const keycapRef   = useRef()

  // Mutable glow value — driven by GSAP, read in useFrame
  const glowVal = useRef(0)
  // Stable base Y position (never changes after mount)
  const baseY = position.y

  const isModifier = MODIFIER_KEYS.has(keyId)
  const isSpace    = keyId === 'Space'

  const keycapColor = isSpace
    ? COLORS.spacebarKey
    : isModifier
      ? COLORS.modifierKey
      : COLORS.keycapBase

  // ── Press / release GSAP animations ──────────────────────
  useEffect(() => {
    if (!groupRef.current) return

    if (isPressed) {
      // Fast snap down
      gsap.to(groupRef.current.position, {
        y: baseY - 0.1,
        duration: 0.06,
        ease: 'power2.out',
        overwrite: true,
      })
      // Glow bloom in
      gsap.to(glowVal, {
        current: 1,
        duration: 0.08,
        ease: 'power2.out',
        overwrite: true,
      })
    } else {
      // Elastic spring return
      gsap.to(groupRef.current.position, {
        y: baseY,
        duration: 0.5,
        ease: 'elastic.out(1, 0.4)',
        overwrite: true,
      })
      // Glow fade out
      gsap.to(glowVal, {
        current: 0,
        duration: 0.4,
        ease: 'power2.out',
        overwrite: true,
      })
    }
  }, [isPressed, baseY])

  // ── Push animated glow values to Three.js materials each frame ──
  useFrame(() => {
    const g = glowVal.current

    if (topFaceRef.current) {
      topFaceRef.current.emissiveIntensity = g * 0.4
    }
    if (keycapRef.current) {
      keycapRef.current.emissiveIntensity = g * 0.15
    }
    if (lightRef.current) {
      lightRef.current.intensity = g * 0.8
    }
  })

  return (
    <group
      ref={groupRef}
      position={[position.x, baseY, position.z]}
    >
      {/* Switch stem — bottom housing */}
      <mesh position={[0, -(height * 0.3), 0]}>
        <boxGeometry args={[width * 0.6, height * 0.4, depth * 0.6]} />
        <meshStandardMaterial
          color={COLORS.switchBase}
          roughness={0.9}
          metalness={0.0}
        />
      </mesh>

      {/* Keycap body */}
      <RoundedBox
        args={[width, height, depth]}
        radius={0.04}
        smoothness={4}
      >
        <meshStandardMaterial
          ref={keycapRef}
          color={keycapColor}
          roughness={isModifier ? 0.65 : 0.6}
          metalness={isModifier ? 0.08 : 0.1}
          emissive={accentColor}
          emissiveIntensity={0}
          envMapIntensity={0.8}
        />
      </RoundedBox>

      {/* Keycap top face — lighter surface, catches key light */}
      <mesh position={[0, height * 0.45, 0]}>
        <boxGeometry args={[width * 0.85, 0.01, depth * 0.85]} />
        <meshStandardMaterial
          ref={topFaceRef}
          color={COLORS.keycapTop}
          roughness={0.3}
          metalness={0.4}
          emissive={accentColor}
          emissiveIntensity={0}
        />
      </mesh>

      {/* Glow point light — intensity driven by GSAP via useFrame */}
      <pointLight
        ref={lightRef}
        position={[0, height, 0]}
        intensity={0}
        color={accentColor}
        distance={1.5}
        decay={2}
      />
    </group>
  )
}
