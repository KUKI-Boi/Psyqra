import { frameHomeKeyboard } from './homeCamera'
import { Suspense, useLayoutEffect, useRef, useCallback, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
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

// Publish readiness after the assembled scene has had a frame to draw.
function FrameReady({onReady}){
  const frames = useRef(0)
  useFrame(({gl})=>{
    if (++frames.current === 2) {
      gl.domElement.dataset.frameReady = 'true'
      onReady?.()
    }
  })
  return null
}

// CameraController — sets lookAt once on mount (skipped during boot)
function CameraController({ cameraPosition, bootMode, homeView, showcaseGlide }) {
  const { camera, size } = useThree()
  const showcasePose = useRef(null)
  useFrame(({ camera, size }) => {
    if (bootMode || !showcaseGlide) return
    const glide = showcaseGlide.current
    const angle = !glide || glide.playState === 'finished' ? 1 : glide.effect.getComputedTiming().progress ?? 0
    if (angle === showcasePose.current) return
    showcasePose.current = angle
    frameHomeKeyboard(camera, size, 1, angle)
  })
  useLayoutEffect(() => {
    // During boot, camera is GSAP-driven — don't override
    if (bootMode) return
    if (homeView) return frameHomeKeyboard(camera, size, 1, showcasePose.current ?? 0)
    camera.position.set(...cameraPosition)
    camera.lookAt(0, 0.25, 3)
    const distance = Math.hypot(cameraPosition[0],cameraPosition[1]-.25,cameraPosition[2]-3)
    camera.zoom = Math.min(distance/8.6, (distance-2.4)*size.width/size.height/16.5)
    camera.updateProjectionMatrix()
  }, [camera, cameraPosition, bootMode, size, homeView])
  return null
}

export default function KeyboardScene(props) {
  const [lost, setLost] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const host = useRef(null)
  useLayoutEffect(() => {
    const element = host.current
    function handleLoss(event) {
      event.preventDefault()
      setLost(true)
      setRecovering(true)
      if (props.bootMode) props.onBootComplete?.()
    }
    element.addEventListener('webglcontextlost', handleLoss, true)
    element.addEventListener('webglcontextcreationerror', handleLoss, true)
    return () => {
      element.removeEventListener('webglcontextlost', handleLoss, true)
      element.removeEventListener('webglcontextcreationerror', handleLoss, true)
    }
  }, [props.bootMode, props.onBootComplete])

  useLayoutEffect(() => {
    if (!lost || props.paused || attempt >= 2) return
    const retry = setTimeout(() => {
      setAttempt(value => value + 1)
      setLost(false)
    }, 800 * (attempt + 1))
    return () => clearTimeout(retry)
  }, [lost, props.paused, attempt])

  return <div ref={host} style={{display:'contents'}}>
    {!lost && <KeyboardRenderer key={attempt} {...props}
      onFrameReady={recovering ? ()=>setRecovering(false) : undefined}/>}
    {recovering && <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',
      transform:'scale(min(1, calc(92vw / 640px)))'}}>
      <KeyboardRenderer {...props} tier={PERFORMANCE_TIERS.CSS}/>
    </div>}
  </div>
}

function KeyboardRenderer({
  onFrameReady,
  // Tier drives renderer selection
  tier            = PERFORMANCE_TIERS.HIGH,
  // Accept either a ref object {current: Set} OR a bare Set for backwards compatibility
  pressedKeysRef  = null,
  pressedKeys     = null,
  // Visual config
  accentColor     = '#7C6EF7',
  underglowColor  = '#00D4FF',
  onPress,
  idleMotion      = true,
  showEnvironment = true,
  // Boot sequence
  bootMode        = false,
  homeView        = false,
  showcaseGlide   = null,
  paused          = false,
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
    const { layers, groupRef, underglowLightRef, underglowMeshRef } = modelRefsStore.current
    setBootRefs({
      layers,
      groupRef,
      underglowLightRef,
      underglowMeshRef,
      ambientLightRef,
      keyMeshRefs: keyMeshRefsStore.current,
      streamOpacityRef,
    })
  }

  const viewportRef = useRef(null)
  const [dpr, setDpr] = useState(() => window.devicePixelRatio || 1)
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const visual = window.visualViewport
    let resolutionQuery
    function updateResolution() {
      const density = window.devicePixelRatio || 1
      const pinch = visual?.scale || 1
      const pixelBudget = tier === PERFORMANCE_TIERS.HIGH ? 10000000 : 5000000
      const area = Math.max(1, viewport.clientWidth * viewport.clientHeight)
      setDpr(Math.min(Math.max(1, density * pinch), Math.sqrt(pixelBudget / area)))
      resolutionQuery?.removeEventListener('change', updateResolution)
      resolutionQuery = window.matchMedia('(resolution: ' + density + 'dppx)')
      resolutionQuery.addEventListener('change', updateResolution)
    }
    const observer = new ResizeObserver(updateResolution)
    observer.observe(viewport)
    visual?.addEventListener('resize', updateResolution)
    updateResolution()
    return () => {
      observer.disconnect()
      visual?.removeEventListener('resize', updateResolution)
      resolutionQuery?.removeEventListener('change', updateResolution)
    }
  }, [tier])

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
        <KeyboardFallback onPress={onPress} pressedKeys={liveKeys} />
      </div>
    )
  }

  return (
    <div
      ref={viewportRef}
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
      <Canvas frameloop={paused ? 'never' : 'always'} resize={{offsetSize:true}}
        dpr={dpr}
        camera={{
          position: cameraPosition,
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
          <FrameReady onReady={onFrameReady}/>
          <SceneLights tier={tier} ambientLightRef={ambientLightRef} />

          {/* Camera snaps to its final display position on mount (skipped during boot) */}
          <CameraController homeView={homeView} cameraPosition={cameraPosition} bootMode={bootMode} showcaseGlide={showcaseGlide} />
          {/* Data stream environment — renders behind keyboard */}
          {showEnvironment && (
            <DataStreamEnvironment
              tier={tier}
              opacityRef={streamOpacityRef}
            />
          )}
          {bootMode && <mesh rotation-x={-Math.PI/2} position={[0,-.24,3]} receiveShadow>
            <planeGeometry args={[100,100]}/>
            <shadowMaterial opacity={.19}/>
          </mesh>}
          <KeyboardModel bootMode={bootMode}
            pressedKeys={liveKeys}
            accentColor={accentColor}
            underglowColor={underglowColor}
            onPress={onPress}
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
              maxDistance={36}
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
