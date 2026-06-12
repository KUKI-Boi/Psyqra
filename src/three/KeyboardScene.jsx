import { Suspense, useEffect, useRef, useCallback, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Environment } from '@react-three/drei'
import { PERFORMANCE_TIERS } from '../lib/constants'
import KeyboardModel from './KeyboardModel'
import KeyboardFallback from './KeyboardFallback'
import DataStreamEnvironment from './DataStreamEnvironment'
import BootAssemblySequence from './BootAssemblySequence'

// ── Scene lights ─────────────────────────────────────────────────────────────
function SceneLights({ tier, ambientLightRef }) {
  return (
    <>
      {/* Base ambient fill */}
      <ambientLight ref={ambientLightRef} intensity={1.5} />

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

// CameraController — sets lookAt once on mount (skipped during boot)
function CameraController({ cameraPosition, bootMode }) {
  const { camera } = useThree()
  useEffect(() => {
    // During boot, camera is GSAP-driven — don't override
    if (bootMode) return
    camera.lookAt(0, 0.25, 3)
  }, [camera, cameraPosition, bootMode])
  return null
}

export default function KeyboardScene({
  // Tier drives renderer selection
  tier            = PERFORMANCE_TIERS.HIGH,
  // Accept either a ref object {current: Set} OR a bare Set for backwards compatibility
  pressedKeysRef  = null,
  pressedKeys     = null,
  // Visual config
  accentColor     = '#7C6EF7',
  underglowColor  = '#00D4FF',
  glowMap         = {},
  idleMotion      = true,
  showEnvironment = true,
  // Boot sequence
  bootMode        = false,
  onBootComplete  = null,
  onBootProgress  = null,
  onBootReady     = null,
  skipRef         = null,
  // Camera / controls
  showControls    = false,
  cameraPosition  = [0, 5, 11],
  // DOM
  style           = {},
  className       = '',
}) {
  // Resolve the live key Set from either source (ref takes priority)
  const liveKeys = pressedKeysRef?.current ?? pressedKeys ?? new Set()

  // Ambient light ref — forwarded into SceneLights
  const ambientLightRef = useRef()

  // Stream opacity ref — boot sequence writes 0→1
  const streamOpacityRef = useRef(bootMode ? 0 : 1)

  // Keyboard model refs — populated by modelRef callback
  const modelRefsStore = useRef(null)

  // Key mesh refs — populated by onRefsReady callback
  const keyMeshRefsStore = useRef(null)

  // Boot refs assembled object — built when all refs are ready
  const [bootRefs, setBootRefs] = useState(null)

  // modelRef callback — KeyboardModel calls this on mount with its refs
  const handleModelRef = useCallback((refs) => {
    modelRefsStore.current = refs
    // If key refs are also ready, assemble bootRefs
    if (keyMeshRefsStore.current) {
      assembleBootRefs()
    }
  }, [])

  // onRefsReady callback — KeyboardModel calls this when all keys are mounted
  const handleRefsReady = useCallback((keyMeshRefs) => {
    keyMeshRefsStore.current = keyMeshRefs
    // If model refs are also ready, assemble bootRefs
    if (modelRefsStore.current) {
      assembleBootRefs()
    }
  }, [])

  // Assemble all refs into the bootRefs object for BootAssemblySequence
  function assembleBootRefs() {
    const { groupRef, underglowLightRef, underglowMeshRef } = modelRefsStore.current
    setBootRefs({
      groupRef,
      underglowLightRef,
      underglowMeshRef,
      ambientLightRef,
      keyMeshRefs: keyMeshRefsStore.current,
      streamOpacityRef,
    })
  }

  const dpr = tier === PERFORMANCE_TIERS.HIGH ? [1, 2] : [1, 1]

  // CSS tier — render flat 2D fallback, no Canvas at all
  if (tier === PERFORMANCE_TIERS.CSS) {
    return (
      <div
        className={className}
        style={{
          width:          '100%',
          height:         '100%',
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          ...style
        }}
      >
        <KeyboardFallback pressedKeys={liveKeys} />
      </div>
    )
  }

  return (
    <div
      className={className}
      style={{
        width:      '100%',
        height:     '100%',
        position:   'absolute',
        top:        0,
        left:       0,
        background: 'transparent',
        ...style
      }}
    >
      <Canvas
        dpr={dpr}
        camera={{
          position: bootMode ? [-2, 7, 9] : cameraPosition,
          fov:      55,
          near:     0.1,
          far:      100
        }}
        shadows={tier === PERFORMANCE_TIERS.HIGH}
        gl={{
          antialias:       true,
          alpha:           true,
          powerPreference: 'high-performance'
        }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <SceneLights tier={tier} ambientLightRef={ambientLightRef} />
          {tier === PERFORMANCE_TIERS.HIGH && (
            <Environment preset="city" />
          )}
          {/* Camera snaps to its final display position on mount (skipped during boot) */}
          <CameraController cameraPosition={cameraPosition} bootMode={bootMode} />
          {/* Data stream environment — renders behind keyboard */}
          {showEnvironment && (
            <DataStreamEnvironment
              tier={tier}
              opacityRef={streamOpacityRef}
            />
          )}
          <KeyboardModel
            pressedKeys={liveKeys}
            accentColor={accentColor}
            underglowColor={underglowColor}
            glowMap={glowMap}
            idleMotion={idleMotion}
            modelRef={handleModelRef}
            onRefsReady={handleRefsReady}
          />
          {/* Boot assembly sequence — only mounted during boot */}
          {bootMode && bootRefs && (
            <BootAssemblySequence
              bootRefs={bootRefs}
              onComplete={onBootComplete}
              onProgress={onBootProgress}
              onReady={onBootReady}
              skipRef={skipRef}
            />
          )}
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
