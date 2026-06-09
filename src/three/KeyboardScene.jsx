import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Environment } from '@react-three/drei'
import { PERFORMANCE_TIERS } from '../lib/constants'
import KeyboardModel from './KeyboardModel'

function SceneLights({ tier }) {
  return (
    <>
      {/* Base ambient fill */}
      <ambientLight intensity={1.5} />

      {/* Main directional — cool white, front-above */}
      <directionalLight
        position={[0, 5, 10]}
        intensity={3.0}
        color="#E8EAF0"
        castShadow={tier === PERFORMANCE_TIERS.HIGH}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.001}
      />

      {/* Hemisphere — sky/ground soft wrap */}
      <hemisphereLight
        skyColor="#E8EAF0"
        groundColor="#7C6EF7"
        intensity={1.0}
      />

      {/* Spotlight — overhead, tight cone with soft penumbra */}
      <spotLight
        position={[0, 12, 8]}
        intensity={2.0}
        color="#ffffff"
        angle={0.3}
        penumbra={0.8}
        castShadow={tier === PERFORMANCE_TIERS.HIGH}
        target-position={[0, 0, 0]}
      />

      {/* Blue rim — from behind and below */}
      <pointLight
        position={[0, -1, -6]}
        intensity={0.4}
        color="#7C6EF7"
      />

      {/* Warm accent — from the right */}
      <pointLight
        position={[8, 2, 2]}
        intensity={0.2}
        color="#A78BFA"
      />
    </>
  )
}

function CameraController() {
  const { camera } = useThree()
  useEffect(() => {
    camera.lookAt(0, 0.25, 3)
  }, [camera])
  return null
}

export default function KeyboardScene({
  tier = PERFORMANCE_TIERS.HIGH,
  pressedKeys = new Set(),
  accentColor = '#7C6EF7',
  underglowColor = '#00D4FF',
  glowMap = {},
  showControls = false,
  idleMotion = true,
  style = {}
}) {
  const dpr = tier === PERFORMANCE_TIERS.HIGH ? [1, 2] : [1, 1]

  return (
    <div style={{
      width: '100%',
      height: '100%',
      position: 'absolute',
      top: 0,
      left: 0,
      background: 'transparent',
      ...style
    }}>
      <Canvas
        dpr={dpr}
        camera={{
          position: [0, 5, 11],
          fov: 55,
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
          {tier === PERFORMANCE_TIERS.HIGH && (
            <Environment preset="city" />
          )}
          <CameraController />
          <KeyboardModel
            pressedKeys={pressedKeys}
            accentColor={accentColor}
            underglowColor={underglowColor}
            glowMap={glowMap}
            idleMotion={idleMotion}
          />
          {showControls && (
            <OrbitControls
              target={[0, 0.25, 3]}
              minDistance={5}
              maxDistance={18}
              minPolarAngle={0.2}
              maxPolarAngle={1.3}
              enablePan={false}
              autoRotate={false}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}
