import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PERFORMANCE_TIERS } from '../lib/constants'

// ── Deterministic seeded RNG — identical layout every mount ──────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// ── Build one smooth curved path as a Float32Array of xyz values ─────────────
function buildCurvedPath(rng, segments = 20) {
  const startX = (rng() - 0.5) * 30
  const startY = (rng() - 0.5) * 15
  const startZ = -(rng() * 10 + 2)        // always behind the keyboard

  const dx = (rng() - 0.5) * 16
  const dy = (rng() - 0.3) * 6            // slight upward bias
  const dz = rng() * 12 + 4               // always some forward motion

  // Mid control point — organic deviation from straight line
  const mx = startX + dx * 0.5 + (rng() - 0.5) * 6
  const my = startY + dy * 0.5 + (rng() - 0.5) * 4
  const mz = startZ + dz * 0.5

  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(startX, startY, startZ),
    new THREE.Vector3(mx, my, mz),
    new THREE.Vector3(startX + dx, startY + dy, startZ + dz)
  )

  const points = curve.getPoints(segments)   // returns segments + 1 points
  const arr = new Float32Array(points.length * 3)
  points.forEach((p, i) => {
    arr[i * 3]     = p.x
    arr[i * 3 + 1] = p.y
    arr[i * 3 + 2] = p.z
  })
  return { arr, pathLength: curve.getLength() }
}

// ── Public component — CSS tier guard lives here so StreamSystem always has hooks ──
export default function DataStreamEnvironment({ tier = PERFORMANCE_TIERS.HIGH, opacityRef }) {
  if (tier === PERFORMANCE_TIERS.CSS) return null
  return <StreamSystem tier={tier} opacityRef={opacityRef} />
}

// ── All Three.js work lives here — hooks always called unconditionally ────────
function StreamSystem({ tier, opacityRef }) {
  const isLow = tier === PERFORMANCE_TIERS.LOW

  // Stream counts — derived from tier (used in JSX + useMemo)
  const LINE_COUNT  = isLow ? 20 : 40
  const PULSE_COUNT = isLow ? 30 : 60
  const PATH_SEGS   = 20   // points sampled per curve

  // ── Build all geometry once per tier change ────────────────────────────────
  const data = useMemo(() => {
    const rng = mulberry32(0xDEADBEEF)   // same seed → same paths every mount

    // ── Long flowing lines ──────────────────────────────────────────────────
    const lineObjects = []   // THREE.Line instances added imperatively to scene
    const streamMeta  = []   // animation metadata per line

    for (let i = 0; i < LINE_COUNT; i++) {
      const { arr, pathLength } = buildCurvedPath(rng, PATH_SEGS)

      const geo = new THREE.BufferGeometry()
      // Use a copy — meta.path holds the original for animation reference
      geo.setAttribute('position', new THREE.BufferAttribute(arr.slice(), 3))

      const baseOpacity = 0.15 + rng() * 0.25   // 15–40%
      const mat = new THREE.LineBasicMaterial({
        color:       0x7C6EF7,
        transparent: true,
        opacity:     baseOpacity,
        depthWrite:  false,
        blending:    THREE.AdditiveBlending,
      })

      lineObjects.push(new THREE.Line(geo, mat))
      streamMeta.push({
        path:        arr,
        pathLength,
        speed:       0.3 + rng() * 0.5,   // 0.3–0.8 u/s
        offset:      rng(),               // random phase 0–1
        baseOpacity,
      })
    }

    // ── Energy pulses — metadata only (mesh created declaratively in JSX) ───
    const pulseMeta = []
    for (let i = 0; i < PULSE_COUNT; i++) {
      const { arr } = buildCurvedPath(rng, PATH_SEGS)
      pulseMeta.push({
        path:    arr,
        speed:   1.0 + rng() * 1.0,     // 1.0–2.0 u/s
        offset:  rng(),
        size:    0.03 + rng() * 0.05,   // 0.03–0.08
      })
    }

    return {
      lineObjects,
      streamMeta,
      pulseMeta,
      dummy: new THREE.Object3D(),   // scratch object for instanced matrix
    }
  }, [tier]) // eslint-disable-line react-hooks/exhaustive-deps
  // ↑ tier change = full rebuild; LINE_COUNT & PULSE_COUNT are derived from tier

  const lineGroupRef     = useRef()
  const instancedMeshRef = useRef()

  // ── Single useFrame — zero React state, direct buffer writes ──────────────
  useFrame(({ clock }) => {
    const t      = clock.elapsedTime
    const count  = PATH_SEGS + 1   // getPoints(n) returns n+1 points

    // ── Animate long lines ─────────────────────────────────────────────────
    data.lineObjects.forEach((line, i) => {
      const meta    = data.streamMeta[i]
      const src     = meta.path
      const posAttr = line.geometry.attributes.position

      // Phase 0→1 loops seamlessly
      const phase  = ((meta.offset + t * meta.speed * 0.05) % 1 + 1) % 1
      const shiftZ = phase * meta.pathLength * 0.5   // Z drift amplitude

      for (let j = 0; j < count; j++) {
        posAttr.setXYZ(
          j,
          src[j * 3],
          src[j * 3 + 1],
          src[j * 3 + 2] + shiftZ
        )
      }
      posAttr.needsUpdate = true

      // Depth-based opacity: streams far behind are brighter
      const midZ       = src[Math.floor(count / 2) * 3 + 2]
      const depthFade  = THREE.MathUtils.clamp(
        THREE.MathUtils.mapLinear(midZ + shiftZ, -20, 5, 1.0, 0.25),
        0.08, 1.0
      )
      const masterOpacity = opacityRef?.current ?? 1.0
      line.material.opacity = meta.baseOpacity * depthFade * masterOpacity
    })

    // ── Animate pulse instances ────────────────────────────────────────────
    const mesh = instancedMeshRef.current
    if (!mesh) return

    data.pulseMeta.forEach((meta, i) => {
      const phase  = ((meta.offset + t * meta.speed * 0.08) % 1 + 1) % 1
      const fIdx   = phase * (count - 1)
      const idx    = Math.floor(fIdx)
      const localT = fIdx - idx
      const next   = Math.min(idx + 1, count - 1)
      const src    = meta.path

      const px = src[idx*3]   + (src[next*3]   - src[idx*3])   * localT
      const py = src[idx*3+1] + (src[next*3+1] - src[idx*3+1]) * localT
      const pz = src[idx*3+2] + (src[next*3+2] - src[idx*3+2]) * localT

      data.dummy.position.set(px, py, pz)
      data.dummy.scale.setScalar(meta.size)
      data.dummy.updateMatrix()
      mesh.setMatrixAt(i, data.dummy.matrix)
    })

    mesh.instanceMatrix.needsUpdate = true

    // Apply master opacity to pulse material per frame (for boot fade)
    const pulseOpacity = (opacityRef?.current ?? 1.0) * 0.75
    if (mesh.material.opacity !== pulseOpacity) {
      mesh.material.opacity = pulseOpacity
    }
  })

  // ── Imperatively add Line objects into scene group ─────────────────────────
  useEffect(() => {
    const group = lineGroupRef.current
    if (!group) return
    data.lineObjects.forEach(line => group.add(line))
    return () => {
      data.lineObjects.forEach(line => {
        line.geometry.dispose()
        line.material.dispose()
        group.remove(line)
      })
    }
  }, [data.lineObjects])

  // ── Dispose instanced mesh on unmount ──────────────────────────────────────
  useEffect(() => {
    return () => {
      const mesh = instancedMeshRef.current
      if (mesh) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }, [])

  return (
    <>
      {/* Line stream container — populated imperatively via useEffect */}
      <group ref={lineGroupRef} />

      {/* Pulse dots — single instanced mesh, 4-vertex sphere for perf */}
      <instancedMesh
        ref={instancedMeshRef}
        args={[null, null, PULSE_COUNT]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 4, 4]} />
        <meshBasicMaterial
          color={0x00D4FF}
          transparent
          opacity={(opacityRef?.current ?? 1.0) * 0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </>
  )
}
