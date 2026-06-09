import { useState, useEffect, useRef } from 'react'
import KeyboardScene from '../three/KeyboardScene'
import usePerformanceTier from '../three/usePerformanceTier'
import { PERFORMANCE_TIERS } from '../lib/constants'
import Button from '../components/Button'

export default function KeyboardTestPage() {
  const { tier, isDetecting, setManualTier, resetTier } = usePerformanceTier()
  const [showControls, setShowControls] = useState(true)
  const pressedKeysRef = useRef(new Set())
  const forceUpdateRef = useRef(0)
  const [footerText, setFooterText] = useState('NO KEYS PRESSED')
  const [idleMotion, setIdleMotion] = useState(true)

  // Track real keyboard input
  useEffect(() => {
    const handleKeyDown = (e) => {
      e.preventDefault()
      pressedKeysRef.current.add(e.code)
      forceUpdateRef.current++
      setFooterText(pressedKeysRef.current.size > 0
        ? `ACTIVE: ${[...pressedKeysRef.current].join(' + ')}`
        : 'NO KEYS PRESSED')
    }
    const handleKeyUp = (e) => {
      pressedKeysRef.current.delete(e.code)
      forceUpdateRef.current++
      setFooterText(pressedKeysRef.current.size > 0
        ? `ACTIVE: ${[...pressedKeysRef.current].join(' + ')}`
        : 'NO KEYS PRESSED')
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  if (isDetecting) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-void)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: 'var(--color-text-muted)',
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
      minHeight: '100vh',
      background: 'var(--color-void)',
      fontFamily: 'var(--font-sans)',
      display: 'flex',
      flexDirection: 'column'
    }}>

      {/* ── Header ── */}
      <div style={{
        padding: 'var(--space-4) var(--space-6)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: 'var(--color-text-muted)',
          letterSpacing: '0.15em'
        }}>
          TYPEBATTLE — PHASE 2 · TASK 2 · KEYBOARD MODEL
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          {/* Live tier badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <div style={{
              width: 6, height: 6,
              borderRadius: '50%',
              background: tierColor[tier]
            }} />
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--color-text-muted)',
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
                onClick={() => setManualTier(t)}
              >
                {t.toUpperCase()}
              </Button>
            ))}
            <Button variant="ghost" size="sm" onClick={resetTier}>
              AUTO
            </Button>
          </div>

          {/* Camera toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowControls(v => !v)}
          >
            {showControls ? 'Lock Camera' : 'Free Camera'}
          </Button>

          {/* Idle motion toggle */}
          <Button
            variant={idleMotion ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setIdleMotion(v => !v)}
          >
            {idleMotion ? 'Idle ON' : 'Idle OFF'}
          </Button>
        </div>
      </div>

      {/* ── 3D Scene ── */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        {tier === PERFORMANCE_TIERS.CSS ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--color-text-muted)',
            letterSpacing: '0.15em'
          }}>
            CSS FALLBACK — TASK 5
          </div>
        ) : (
          <KeyboardScene
            tier={tier}
            pressedKeys={pressedKeysRef.current}
            showControls={showControls}
            idleMotion={idleMotion}
            style={{ height: '100%' }}
          />
        )}
      </div>

      {/* ── Footer ── */}
      <div style={{
        padding: 'var(--space-3) var(--space-6)',
        borderTop: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: 'var(--color-text-muted)',
          letterSpacing: '0.1em'
        }}>
          PRESS ANY KEY TO SEE IT LIGHT UP ON THE 3D KEYBOARD
        </p>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: 'var(--color-accent)',
          letterSpacing: '0.1em'
        }}>
          {footerText}
        </p>
      </div>
    </div>
  )
}
