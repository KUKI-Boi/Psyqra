import { useRef } from 'react'
import { RoundedBox } from '@react-three/drei'

// Key color constants — all aligned to design tokens
const COLORS = {
  keycapBase:   '#111318',
  keycapTop:    '#13161F',
  switchBase:   '#080A0F',
  modifierKey:  '#0E1016',
  spacebarKey:  '#10131A',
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
  glowIntensity = 0,
  accentColor = '#4F8EF7'
}) {
  const groupRef = useRef()

  const isModifier = MODIFIER_KEYS.has(keyId)
  const isSpace = keyId === 'Space'

  const keycapColor = isSpace
    ? COLORS.spacebarKey
    : isModifier
      ? COLORS.modifierKey
      : COLORS.keycapBase

  // Depress the key when pressed (no spring yet — that is Task 3)
  const pressOffset = isPressed ? -0.08 : 0

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y + pressOffset, position.z]}
    >
      {/* Switch stem — bottom housing */}
      <mesh position={[0, -(height * 0.3), 0]}>
        <boxGeometry args={[width * 0.6, height * 0.4, depth * 0.6]} />
        <meshStandardMaterial
          color={COLORS.switchBase}
          roughness={0.8}
          metalness={0.2}
        />
      </mesh>

      {/* Keycap body — rounded */}
      <RoundedBox
        args={[width, height, depth]}
        radius={0.04}
        smoothness={4}
      >
        <meshStandardMaterial
          color={keycapColor}
          roughness={0.35}
          metalness={0.15}
          emissive={accentColor}
          emissiveIntensity={glowIntensity * 0.15}
        />
      </RoundedBox>

      {/* Keycap top face — subtle lighter surface to catch light */}
      <mesh position={[0, height * 0.45, 0]}>
        <boxGeometry args={[width * 0.85, 0.01, depth * 0.85]} />
        <meshStandardMaterial
          color={COLORS.keycapTop}
          roughness={0.2}
          metalness={0.3}
          emissive={accentColor}
          emissiveIntensity={glowIntensity * 0.3}
        />
      </mesh>

      {/* Point light — only emitted when key is pressed/glowing */}
      {glowIntensity > 0.01 && (
        <pointLight
          position={[0, height, 0]}
          intensity={glowIntensity * 0.8}
          color={accentColor}
          distance={1.5}
          decay={2}
        />
      )}
    </group>
  )
}
