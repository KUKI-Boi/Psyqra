/**
 * BootAssemblySequence.jsx
 *
 * Real-time GSAP-driven cinematic keyboard assembly animation.
 * Lives inside the Canvas (uses useThree for camera access).
 *
 * Architecture:
 *   - A solid black DOM overlay (rendered by HomePage) hides the Canvas
 *     until this component signals that initial states are set.
 *   - This avoids flash-of-fully-assembled-keyboard on mount.
 *   - The overlay fades out during Phase 2 to reveal the animation.
 *
 * Props:
 *   bootRefs      — refs to animatable Three.js objects
 *   onComplete    — fires when timeline finishes or is skipped
 *   onProgress    — (progress: 0–1) fires every frame
 *   onReady       — fires once when initial states are set (overlay can fade)
 *   skipRef       — { current: { skip() } } — exposed for skip button
 */
import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'

const VISITED_KEY = 'typebattle_visited'

function hasVisited() {
  try { return !!localStorage.getItem(VISITED_KEY) } catch { return false }
}
function markVisited() {
  try { localStorage.setItem(VISITED_KEY, '1') } catch {}
}

// ── Camera positions ─────────────────────────────────────────────────────────
const CAM_START  = { x: -3, y: 8, z: 8 }     // elevated, closer, left
const CAM_END    = { x: 0,  y: 5, z: 11 }    // final cinematic position
const CAM_TARGET = { x: 0,  y: 0.25, z: 3 }  // lookAt target (constant)

export default function BootAssemblySequence({
  bootRefs,
  onComplete,
  onProgress,
  onReady,
  skipRef,
}) {
  const { camera } = useThree()
  const tlRef = useRef(null)

  useEffect(() => {
    if (!bootRefs) return

    const {
      groupRef,
      underglowLightRef,
      underglowMeshRef,
      ambientLightRef,
      keyMeshRefs,
      streamOpacityRef,
    } = bootRefs

    // ── Repeat visit — snap to final state immediately ───────────────────────
    if (hasVisited()) {
      if (groupRef?.current) {
        groupRef.current.position.y = 0
        groupRef.current.visible = true
      }
      if (ambientLightRef?.current) ambientLightRef.current.intensity = 1.5
      if (underglowLightRef?.current) underglowLightRef.current.intensity = 0.55
      if (underglowMeshRef?.current) {
        underglowMeshRef.current.material.opacity = 0.3
        underglowMeshRef.current.material.emissiveIntensity = 0.25
      }
      if (streamOpacityRef) streamOpacityRef.current = 1.0

      if (keyMeshRefs?.size > 0) {
        keyMeshRefs.forEach(({ groupRef: kRef }) => {
          if (kRef?.current) {
            kRef.current.scale.set(1, 1, 1)
            kRef.current.visible = true
          }
        })
      }

      camera.position.set(CAM_END.x, CAM_END.y, CAM_END.z)
      camera.lookAt(CAM_TARGET.x, CAM_TARGET.y, CAM_TARGET.z)

      onReady?.()
      onProgress?.(1)
      onComplete?.()
      return
    }

    // ── First visit — set initial hidden states ──────────────────────────────
    console.log('[BootAssembly] First visit — starting animation')

    // Camera at elevated start
    camera.position.set(CAM_START.x, CAM_START.y, CAM_START.z)
    camera.lookAt(CAM_TARGET.x, CAM_TARGET.y, CAM_TARGET.z)

    // Keyboard chassis far below view
    if (groupRef?.current) {
      groupRef.current.position.y = -5
      groupRef.current.visible = true
    }

    // All lights off
    if (ambientLightRef?.current) ambientLightRef.current.intensity = 0
    if (underglowLightRef?.current) underglowLightRef.current.intensity = 0
    if (underglowMeshRef?.current) {
      underglowMeshRef.current.material.opacity = 0
      underglowMeshRef.current.material.emissiveIntensity = 0
    }

    // Data streams invisible
    if (streamOpacityRef) streamOpacityRef.current = 0

    // All keys collapsed to invisible
    if (keyMeshRefs?.size > 0) {
      keyMeshRefs.forEach(({ groupRef: kRef }) => {
        if (kRef?.current) {
          kRef.current.scale.set(1, 0.001, 1)
          kRef.current.visible = true
        }
      })
    }

    // Signal that initial states are set — safe to reveal the canvas
    onReady?.()

    // ── Sort keys for left→right wave ────────────────────────────────────────
    let sortedKeys = []
    if (keyMeshRefs?.size > 0) {
      sortedKeys = [...keyMeshRefs.entries()]
      sortedKeys.sort((a, b) => {
        const aPos = a[1].position
        const bPos = b[1].position
        const xDiff = (aPos?.x ?? 0) - (bPos?.x ?? 0)
        return xDiff !== 0 ? xDiff : (aPos?.z ?? 0) - (bPos?.z ?? 0)
      })
    }

    // ── Build master GSAP timeline ───────────────────────────────────────────
    const tl = gsap.timeline({
      onUpdate: () => {
        onProgress?.(tl.progress())
      },
      onComplete: () => {
        console.log('[BootAssembly] Animation complete')
        markVisited()
        onProgress?.(1)
        onComplete?.()
      },
    })
    tlRef.current = tl

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 1: 0.0s – 0.8s — Environment powers on
    // ═══════════════════════════════════════════════════════════════════════════

    // Data streams fade in slowly
    if (streamOpacityRef) {
      tl.to(streamOpacityRef, {
        current: 1.0,
        duration: 0.8,
        ease: 'power2.out',
      }, 0)
    }

    // Ambient light: pulse surge then settle
    if (ambientLightRef?.current) {
      tl.to(ambientLightRef.current, {
        intensity: 2.5,
        duration: 0.3,
        ease: 'power3.out',
      }, 0.2)
      tl.to(ambientLightRef.current, {
        intensity: 1.5,
        duration: 0.5,
        ease: 'power2.inOut',
      }, 0.5)
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 2: 0.6s – 1.4s — Base plate rises from the void
    // ═══════════════════════════════════════════════════════════════════════════

    if (groupRef?.current) {
      tl.to(groupRef.current.position, {
        y: 0,
        duration: 0.8,
        ease: 'power3.out',
      }, 0.6)
    }

    // Underglow: flicker sequence as base locks into position
    if (underglowLightRef?.current) {
      tl.to(underglowLightRef.current, {
        intensity: 0.35,
        duration: 0.06,
        ease: 'none',
      }, 1.1)
      tl.to(underglowLightRef.current, {
        intensity: 0.02,
        duration: 0.05,
        ease: 'none',
      }, 1.16)
      tl.to(underglowLightRef.current, {
        intensity: 0.25,
        duration: 0.06,
        ease: 'none',
      }, 1.21)
      tl.to(underglowLightRef.current, {
        intensity: 0.08,
        duration: 0.04,
        ease: 'none',
      }, 1.27)
      tl.to(underglowLightRef.current, {
        intensity: 0.15,
        duration: 0.1,
        ease: 'power2.out',
      }, 1.31)
    }

    // Underglow mesh: faint glow appears
    if (underglowMeshRef?.current) {
      tl.to(underglowMeshRef.current.material, {
        opacity: 0.1,
        emissiveIntensity: 0.08,
        duration: 0.2,
        ease: 'power2.out',
      }, 1.1)
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 3: 1.4s – 2.0s — Switch stems rise in a wave
    // ═══════════════════════════════════════════════════════════════════════════

    const totalKeys = sortedKeys.length
    sortedKeys.forEach(([, refs], idx) => {
      const { groupRef: kRef } = refs
      if (!kRef?.current) return

      const staggerDelay = (idx / totalKeys) * 0.5  // spread across 0.5s
      tl.to(kRef.current.scale, {
        y: 0.4,
        duration: 0.15,
        ease: 'power2.out',
      }, 1.4 + staggerDelay)
    })

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 4: 1.8s – 2.6s — Keycaps drop into place
    // ═══════════════════════════════════════════════════════════════════════════

    sortedKeys.forEach(([, refs], idx) => {
      const { groupRef: kRef, keycapRef } = refs
      if (!kRef?.current) return

      const staggerDelay = (idx / totalKeys) * 0.6  // spread across 0.6s

      // Scale Y to full with bounce
      tl.to(kRef.current.scale, {
        y: 1,
        duration: 0.25,
        ease: 'back.out(2.5)',
      }, 1.8 + staggerDelay)

      // Key drops from above
      tl.from(kRef.current.position, {
        y: `+=${0.35}`,
        duration: 0.25,
        ease: 'bounce.out',
      }, 1.8 + staggerDelay)

      // Violet flash on keycap material
      if (keycapRef?.current) {
        tl.to(keycapRef.current, {
          emissiveIntensity: 0.8,
          duration: 0.08,
          ease: 'power3.out',
        }, 1.8 + staggerDelay + 0.1)
        tl.to(keycapRef.current, {
          emissiveIntensity: 0.25 * 0.15,
          duration: 0.4,
          ease: 'power2.out',
        }, 1.8 + staggerDelay + 0.18)
      }
    })

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 5: 2.4s – 3.0s — Lighting fully activates
    // ═══════════════════════════════════════════════════════════════════════════

    if (underglowLightRef?.current) {
      tl.to(underglowLightRef.current, {
        intensity: 0.9,
        duration: 0.3,
        ease: 'power3.out',
      }, 2.4)
      tl.to(underglowLightRef.current, {
        intensity: 0.55,
        duration: 0.3,
        ease: 'power2.inOut',
      }, 2.7)
    }

    if (underglowMeshRef?.current) {
      tl.to(underglowMeshRef.current.material, {
        opacity: 0.3,
        emissiveIntensity: 0.25,
        duration: 0.6,
        ease: 'power2.inOut',
      }, 2.4)
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 6: 2.8s – 3.8s — Camera settles to final angle
    // ═══════════════════════════════════════════════════════════════════════════

    tl.to(camera.position, {
      x: CAM_END.x,
      y: CAM_END.y,
      z: CAM_END.z,
      duration: 1.0,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.lookAt(CAM_TARGET.x, CAM_TARGET.y, CAM_TARGET.z)
      },
    }, 2.8)

    // ═══════════════════════════════════════════════════════════════════════════
    // Phase 7: 3.8s – 4.5s — Hold final frame
    // ═══════════════════════════════════════════════════════════════════════════

    tl.to({}, { duration: 0.7 }, 3.8)

    // ── Expose skip function ─────────────────────────────────────────────────
    if (skipRef) {
      skipRef.current = {
        skip: () => {
          if (tlRef.current) {
            tlRef.current.progress(1)
          }
        },
      }
    }

    return () => {
      tl.kill()
      if (skipRef) skipRef.current = null
    }
  }, [bootRefs]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
