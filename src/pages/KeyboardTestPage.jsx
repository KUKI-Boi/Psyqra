import { useState, useRef, useEffect } from 'react'
import KeyboardScene from '../three/KeyboardScene'
import usePerformanceTier from '../three/usePerformanceTier'
import useKeyboard from '../hooks/useKeyboard'
import { PERFORMANCE_TIERS } from '../lib/constants'
import Button from '../components/Button'

export default function KeyboardTestPage() {
  const { tier, isDetecting, setManualTier, resetTier } = usePerformanceTier()
  const [showControls, setShowControls] = useState(true)
  const [idleMotion,   setIdleMotion]   = useState(true)

  // ── FPS counter via rAF — runs outside Canvas, works for all tiers ──
  const fpsRef       = useRef(0)
  const [fpsDisplay, setFpsDisplay] = useState(0)
  const isCSSMode    = tier === PERFORMANCE_TIERS.CSS || tier === null

  useEffect(() => {
    if (isCSSMode) { setFpsDisplay(0); return }
    let frameCount = 0
    let lastTime   = performance.now()
    let animId

    const tick = () => {
      frameCount++
      const now   = performance.now()
      const delta = now - lastTime
      if (delta >= 600) {
        fpsRef.current = Math.round((frameCount / delta) * 1000)
        setFpsDisplay(fpsRef.current)
        frameCount = 0
        lastTime   = now
      }
      animId = requestAnimationFrame(tick)
    }
    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier])     // restart whenever tier changes

  // ── Centralised keyboard hook ──────────────────────────────────────────
  const { pressedKeysRef, pressedKeysDisplay } = useKeyboard()

  // ── Loading screen ──────────────────────────────────────────────────────
  if (isDetecting) {
    return (
      <div style={{
        minHeight:   '100vh',
        background:  'var(--color-void)',
        display:     'flex',
        alignItems:  'center',
        justifyContent: 'center',
        fontFamily:  'var(--font-mono)',
        fontSize:    '11px',
        color:       'var(--color-text-muted)',
        letterSpacing: '0.2em'
      }}>
        DETECTING PERFORMANCE TIER...
      </div>
    )
  }

  const tierColor = {
    [PERFORMANCE_TIERS.HIGH]: '#7C6EF7',
    [PERFORMANCE_TIERS.LOW]:  '#A78BFA',
    [PERFORMANCE_TIERS.CSS]:  '#4A5068',
  }

  return (
    <div style={{
      minHeight:     '100vh',
      background:    'var(--color-void)',
      fontFamily:    'var(--font-sans)',
      display:       'flex',
      flexDirection: 'column'
    }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{
        padding:       'var(--space-4) var(--space-6)',
        borderBottom:  '1px solid var(--color-border)',
        display:       'flex',
        alignItems:    'center',
        justifyContent: 'space-between',
        flexShrink:    0
      }}>
        <p style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      '11px',
          color:         'var(--color-text-muted)',
          letterSpacing: '0.15em'
        }}>
          TYPEBATTLE — KEYBOARD SYSTEM · PHASE 2 COMPLETE
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          {/* Live tier badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <div style={{
              width:        6,
              height:       6,
              borderRadius: '50%',
              background:   tierColor[tier]
            }} />
            <span style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      '11px',
              color:         'var(--color-text-muted)',
              letterSpacing: '0.1em'
            }}>
              {tier?.toUpperCase()} TIER
            </span>
          </div>

          {/* Manual tier switcher */}
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {Object.values(PERFORMANCE_TIERS).map(t => (
              <Button
                key={t}
                variant={tier === t ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setManualTier(t)
                  // Stop FPS tick when switching to CSS (no Canvas)
                  if (t === PERFORMANCE_TIERS.CSS) stopFpsTick()
                }}
              >
                {t.toUpperCase()}
              </Button>
            ))}
            <Button variant="ghost" size="sm" onClick={resetTier}>
              AUTO
            </Button>
          </div>

          {/* Camera toggle — hidden in CSS mode */}
          {!isCSSMode && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowControls(v => !v)}
            >
              {showControls ? 'Lock Camera' : 'Free Camera'}
            </Button>
          )}

          {/* Idle motion toggle — hidden in CSS mode */}
          {!isCSSMode && (
            <Button
              variant={idleMotion ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setIdleMotion(v => !v)}
            >
              {idleMotion ? 'Idle ON' : 'Idle OFF'}
            </Button>
          )}
        </div>
      </div>

      {/* ── Status row ─────────────────────────────────────────────────── */}
      <div style={{
        padding:       '6px var(--space-6)',
        borderBottom:  '1px solid rgba(28,32,48,0.6)',
        display:       'flex',
        gap:           'var(--space-6)',
        flexShrink:    0
      }}>
        {[
          { label: 'FPS',   value: isCSSMode ? 'N/A' : `${fpsDisplay}` },
          { label: 'KEYS',  value: pressedKeysRef.current.size },
          { label: 'TIER',  value: tier?.toUpperCase() },
          { label: 'IDLE',  value: isCSSMode ? 'N/A' : (idleMotion ? 'ON' : 'OFF') },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
            <span style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      '9px',
              color:         'var(--color-text-muted)',
              letterSpacing: '0.15em',
              opacity:       0.6
            }}>
              {label}
            </span>
            <span style={{
              fontFamily:    'var(--font-mono)',
              fontSize:      '11px',
              color:         'var(--color-text-muted)',
              letterSpacing: '0.08em'
            }}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* ── 3D Scene / CSS Fallback ─────────────────────────────────────── */}
      <div style={{
        flex:     1,
        position: 'relative',
        minHeight: 0,
        display:            isCSSMode ? 'flex'    : 'block',
        alignItems:         isCSSMode ? 'center'  : undefined,
        justifyContent:     isCSSMode ? 'center'  : undefined,
      }}>
        <KeyboardScene
          tier={tier}
          pressedKeysRef={pressedKeysRef}
          showControls={showControls}
          idleMotion={idleMotion}
          style={{ height: '100%' }}
        />
      </div>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <div style={{
        padding:       'var(--space-3) var(--space-6)',
        borderTop:     '1px solid var(--color-border)',
        display:       'flex',
        alignItems:    'center',
        justifyContent: 'space-between',
        flexShrink:    0
      }}>
        <p style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      '11px',
          color:         'var(--color-text-muted)',
          letterSpacing: '0.1em'
        }}>
          PRESS ANY KEY TO SEE IT LIGHT UP ON THE KEYBOARD
        </p>
        <p style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      '11px',
          color:         'var(--color-accent)',
          letterSpacing: '0.1em'
        }}>
          {pressedKeysDisplay}
        </p>
      </div>
    </div>
  )
}
