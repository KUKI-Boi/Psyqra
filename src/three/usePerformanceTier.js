import { useState, useEffect } from 'react'
import { PERFORMANCE_TIERS } from '../lib/constants'

const STORAGE_KEY = 'typebattle_performance_tier'
const FPS_THRESHOLD = 45
const BENCHMARK_DURATION = 2000

export default function usePerformanceTier() {
  const [tier, setTier] = useState(null)
  const [isDetecting, setIsDetecting] = useState(true)

  useEffect(() => {
    // Check for manual override first
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && Object.values(PERFORMANCE_TIERS).includes(stored)) {
      setTier(stored)
      setIsDetecting(false)
      return
    }

    // Check WebGL support
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')

    if (!gl) {
      setTier(PERFORMANCE_TIERS.CSS)
      setIsDetecting(false)
      return
    }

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
        setTier(detectedTier)
        setIsDetecting(false)
      }
    }

    animId = requestAnimationFrame(countFrames)
    return () => cancelAnimationFrame(animId)
  }, [])

  const setManualTier = (newTier) => {
    localStorage.setItem(STORAGE_KEY, newTier)
    setTier(newTier)
  }

  const resetTier = () => {
    localStorage.removeItem(STORAGE_KEY)
    window.location.reload()
  }

  return { tier, isDetecting, setManualTier, resetTier }
}
