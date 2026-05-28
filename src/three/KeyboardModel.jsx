import { useRef, useMemo } from 'react'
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
  pressedKeys = new Set(),
  accentColor = '#4F8EF7',
  glowMap = {},
}) {
  const baseRef = useRef()

  // Flatten all keys once — stable across re-renders
  const allKeys = useMemo(() => KEY_ROWS.flat(), [])

  return (
    <group ref={baseRef}>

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
      <mesh position={[0, 0.02, KEYBOARD_DEPTH / 2]}>
        <boxGeometry args={[KEYBOARD_WIDTH - 0.4, 0.01, KEYBOARD_DEPTH - 0.4]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.2}
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* === Underglow point light === */}
      <pointLight
        position={[0, -0.3, KEYBOARD_DEPTH / 2]}
        intensity={0.6}
        color={accentColor}
        distance={8}
        decay={2}
      />

      {/* === All keys === */}
      {allKeys.map((key) => {
        const pos = KEY_POSITIONS[key.id]
        if (!pos) return null

        const isPressed = pressedKeys.has(key.id)
        const glowIntensity = isPressed ? 1 : (glowMap[key.id] ?? 0)

        return (
          <KeyMesh
            key={key.id}
            keyId={key.id}
            position={pos}
            width={pos.width}
            height={pos.height}
            depth={pos.depth}
            isPressed={isPressed}
            glowIntensity={glowIntensity}
            accentColor={accentColor}
          />
        )
      })}

    </group>
  )
}
