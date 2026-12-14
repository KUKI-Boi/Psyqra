import { useState, useEffect } from 'react'
import { PERFORMANCE_TIERS } from '../lib/constants'

const STORAGE_KEY = 'typebattle_performance_tier'
const FPS_THRESHOLD = 45
const BENCHMARK_DURATION = 2000

let detectedTierCache = null
function initialTier(){
  const stored = localStorage.getItem(STORAGE_KEY)
  return Object.values(PERFORMANCE_TIERS).includes(stored) ? stored : detectedTierCache
}

export default function usePerformanceTier() {
  const [tier, setTier] = useState(initialTier)

  useEffect(() => {
    if (tier) return

    // Check WebGL support
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')

    if (!gl) {
      detectedTierCache = PERFORMANCE_TIERS.CSS
      const frame = requestAnimationFrame(()=>setTier(PERFORMANCE_TIERS.CSS))
      return ()=>cancelAnimationFrame(frame)
    }

    gl.getExtension('WEBGL_lose_context')?.loseContext()

    // Run FPS benchmark
    let frameCount = 0
    let animId
    const start = performance.now()

    const countFrames = () => {
      frameCount++
      const elapsed = performance.now() - start
      if (elapsed < BENCHMARK_DURATION) {
        animId = requestAnimationFrame(countFrames)
      } else {
        const fps = (frameCount / elapsed) * 1000
        let detectedTier
        if (fps >= FPS_THRESHOLD) {
          detectedTier = PERFORMANCE_TIERS.HIGH
        } else if (fps >= 20) {
          detectedTier = PERFORMANCE_TIERS.LOW
        } else {
          detectedTier = PERFORMANCE_TIERS.CSS
        }
        detectedTierCache = detectedTier
        setTier(detectedTier)

      }
    }

    animId = requestAnimationFrame(countFrames)
    return () => cancelAnimationFrame(animId)
  }, [tier])

  const setManualTier = (newTier) => {
    localStorage.setItem(STORAGE_KEY, newTier)
    setTier(newTier)
  }

  const resetTier = () => {
    localStorage.removeItem(STORAGE_KEY)
    window.location.reload()
  }

  return { tier, isDetecting: !tier, setManualTier, resetTier }
}
