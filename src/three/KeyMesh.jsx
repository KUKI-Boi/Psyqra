import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

// ── Material colors ──────────────────────────────────────────
const COLORS = {
  keycapBase:  '#1e1b3a',
  keycapTop:   '#2d2850',
  switchBase:  '#0d0b18',
  modifierKey: '#18162e',
  spacebarKey: '#1a1830',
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
  pressedKeys = new Set(),
  glowMap = 0,
  accentColor = '#7C6EF7',
  label = '',
  registerKeyRef = null,   // boot sequence registration callback
}) {
  const groupRef    = useRef()
  const lightRef    = useRef()
  const topFaceRef  = useRef()
  const keycapRef   = useRef()
  const textMaterialRef = useRef()

  // Mutable glow value — driven by GSAP, read in useFrame (starts at 0.25 for backlight)
  const glowVal = useRef(0.25)
  // Stable base Y position (never changes after mount)
  const baseY = position.y
  // Keep track of the pressed state from the previous frame
  const wasPressed = useRef(false)

  const isModifier = MODIFIER_KEYS.has(keyId)
  const isSpace    = keyId === 'Space'

  const keycapColor = isSpace
    ? COLORS.spacebarKey
    : isModifier
      ? COLORS.modifierKey
      : COLORS.keycapBase

  // Stable Color objects — created once, reused in useFrame (no per-frame allocations)
  const accentColorObj = useMemo(() => new THREE.Color(accentColor), [accentColor])
  const whiteColorObj  = useMemo(() => new THREE.Color(1, 1, 1), [])
  const blendColorObj  = useMemo(() => new THREE.Color(), [])  // scratch for lerp

  // Kill all GSAP tweens targeting this key's objects on unmount
  useEffect(() => {
    return () => {
      if (groupRef.current) gsap.killTweensOf(groupRef.current.position)
      gsap.killTweensOf(glowVal)
    }
  }, [])

  // Register this key's refs with the boot sequence orchestrator
  useEffect(() => {
    if (typeof registerKeyRef === 'function') {
      registerKeyRef(keyId, {
        groupRef,
        keycapRef,
        position,   // stable world position for sort order
      })
    }
  }, [keyId, registerKeyRef]) // eslint-disable-line react-hooks/exhaustive-deps

  // Dynamically generate texture to display letters offline without remote fonts
  const labelTexture = useMemo(() => {
    if (!label) return null

    // Match canvas width to key width aspect ratio to avoid stretching
    const aspect = width / depth
    const canvasWidth = Math.round(512 * aspect)
    const canvasHeight = 512

    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    const ctx = canvas.getContext('2d')

    ctx.clearRect(0, 0, canvasWidth, canvasHeight)

    // Fit font size depending on label length
    let fontSize = 160
    if (label.length > 2) {
      fontSize = 90
    }
    if (label.length > 5) {
      fontSize = 60
    }

    // Subtle glow behind text for depth
    ctx.shadowColor = 'rgba(255,255,255,0.6)'
    ctx.shadowBlur = 20

    ctx.font = `bold ${fontSize}px "JetBrains Mono", "Segoe UI", Arial, sans-serif`
    // Pure white text — always readable regardless of key color
    ctx.fillStyle = '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Render text centered
    ctx.fillText(label, canvasWidth / 2, canvasHeight / 2)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.anisotropy = 16
    texture.needsUpdate = true
    return texture
  }, [label, width, depth])

  // ── Push animated glow values to Three.js materials each frame ──
  useFrame(() => {
    // Check if key is pressed on this frame
    const isPressed = pressedKeys.has(keyId)

    if (isPressed !== wasPressed.current) {
      wasPressed.current = isPressed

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
          current: 1.0,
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
        // Glow fade out (backlight level)
        gsap.to(glowVal, {
          current: 0.25,
          duration: 0.4,
          ease: 'power2.out',
          overwrite: true,
        })
      }
    }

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
    if (textMaterialRef.current) {
      // Idle: pure white. Pressed peak: slight accent tint + brightness bloom.
      // No new allocations — mutate blendColorObj in place.
      const t = Math.max(0, Math.min(1, (g - 0.25) / 0.75))
      const brightness = Math.min(1.0 + (g - 0.25) * 0.67, 1.5)
      blendColorObj.copy(whiteColorObj).lerp(accentColorObj, t * 0.3).multiplyScalar(brightness)
      textMaterialRef.current.color.copy(blendColorObj)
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
          emissiveIntensity={0.25 * 0.15}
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
          emissiveIntensity={0.25 * 0.4}
        />
      </mesh>

      {/* Key letter/label text using CanvasTexture */}
      {label && labelTexture && (
        <mesh position={[0, height * 0.45 + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width * 0.82, depth * 0.82]} />
          <meshBasicMaterial
            ref={textMaterialRef}
            transparent
            map={labelTexture}
            color="#FFFFFF"
            depthWrite={false}
            side={2}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}

      {/* Glow point light — intensity driven by GSAP via useFrame */}
      <pointLight
        ref={lightRef}
        position={[0, height, 0]}
        intensity={0.25 * 0.8}
        color={accentColor}
        distance={1.5}
        decay={2}
      />
    </group>
  )
}
