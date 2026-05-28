import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { PERFORMANCE_TIERS } from '../lib/constants'
import KeyboardModel from './KeyboardModel'

function SceneLights({ tier }) {
  return (
    <>
      {/* Dim ambient — just enough to see everything */}
      <ambientLight intensity={0.5} />

      {/* Main key light — cool white from above-front */}
      <directionalLight
        position={[2, 4, 8]}
        intensity={2.0}
        color="#E8EAF0"
        castShadow={tier === PERFORMANCE_TIERS.HIGH}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.001}
      />

      {/* Accent fill — left side, accent blue */}
      <pointLight
        position={[-4, 3, 4]}
        intensity={0.8}
        color="#4F8EF7"
      />

      {/* Rim light — right-back, warm purple */}
      <pointLight
        position={[4, 2, -3]}
        intensity={0.2}
        color="#A78BFA"
      />
    </>
  )
}

export default function KeyboardScene({
  tier = PERFORMANCE_TIERS.HIGH,
  pressedKeys = new Set(),
  accentColor = '#4F8EF7',
  glowMap = {},
  showControls = false,
  style = {}
}) {
  const dpr = tier === PERFORMANCE_TIERS.HIGH ? [1, 2] : [1, 1]

  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: 'transparent',
      ...style
    }}>
      <Canvas
        dpr={dpr}
        camera={{
          position: [0, 5, 16],
          fov: 32,
          near: 0.1,
          far: 100
        }}
        shadows={tier === PERFORMANCE_TIERS.HIGH}
        gl={{
          antialias: tier !== PERFORMANCE_TIERS.CSS,
          alpha: true,
          powerPreference: 'high-performance'
        }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <SceneLights tier={tier} />
          <KeyboardModel
            pressedKeys={pressedKeys}
            accentColor={accentColor}
            glowMap={glowMap}
          />
          {showControls && (
            <OrbitControls
              enablePan={false}
              minDistance={8}
              maxDistance={24}
              maxPolarAngle={Math.PI / 2.2}
              target={[0, 0, 0]}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}
