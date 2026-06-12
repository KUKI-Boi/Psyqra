/**
 * HomePage — Phase 3
 *
 * Real-time 3D keyboard assembly boot sequence.
 * - First visit: cinematic 3-second assembly animation plays
 * - Repeat visit: skips instantly to final keyboard state
 * - Skip: integrated progress bar with skip affordance at bottom
 */
import { useRef, useState, useCallback, useEffect } from 'react'
import KeyboardScene from '../three/KeyboardScene'
import usePerformanceTier from '../three/usePerformanceTier'

// ── Inject keyframe animations once ──────────────────────────────────────────
if (typeof document !== 'undefined') {
  const styleId = 'boot-ui-styles'
  if (!document.getElementById(styleId)) {
    const s = document.createElement('style')
    s.id = styleId
    s.textContent = `
      @keyframes bootFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes bootPulseGlow {
        0%, 100% { filter: drop-shadow(0 0 4px rgba(124,110,247,0.3)); }
        50%      { filter: drop-shadow(0 0 8px rgba(124,110,247,0.6)); }
      }
      @keyframes bootProgressShimmer {
        0%   { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
      @keyframes bootScanline {
        0%   { transform: translateY(-100%); }
        100% { transform: translateY(100vh); }
      }
    `
    document.head.appendChild(s)
  }
}

const VISITED_KEY = 'typebattle_visited'
function hasVisited() {
  if (typeof window === 'undefined') return false
  try { return !!localStorage.getItem(VISITED_KEY) } catch { return false }
}

// ─────────────────────────────────────────────────────────────────────────────
export default function HomePage() {
  const { tier, isDetecting } = usePerformanceTier()

  const [bootComplete, setBootComplete] = useState(hasVisited)
  const [canvasReady, setCanvasReady]   = useState(false)
  const [idleMotion, setIdleMotion]     = useState(hasVisited)
  const [bootProgress, setBootProgress] = useState(0)
  const [showSkip, setShowSkip]         = useState(false)

  // Empty pressed-keys set — no typing on the homepage
  const emptyKeys = useRef(new Set())

  // Skip function ref — populated by BootAssemblySequence
  const skipRef = useRef(null)

  // Clear visited state via query param (useful for testing)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('clear') === 'true') {
        localStorage.removeItem('typebattle_visited')
        window.history.replaceState({}, document.title, window.location.pathname)
        window.location.reload()
      }
    }
  }, [])

  const handleBootComplete = useCallback(() => {
    setBootComplete(true)
    setIdleMotion(true)
    setShowSkip(false)
  }, [])

  const handleBootProgress = useCallback((progress) => {
    setBootProgress(progress)
  }, [])

  const handleSkip = useCallback(() => {
    if (skipRef.current?.skip) {
      skipRef.current.skip()
    }
  }, [])

  // Show skip affordance after 1.2s (only during boot)
  useEffect(() => {
    if (bootComplete) return
    const timer = setTimeout(() => setShowSkip(true), 1200)
    return () => clearTimeout(timer)
  }, [bootComplete])

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (isDetecting) {
    return (
      <div style={{
        minHeight:      '100vh',
        background:     'var(--color-void)',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        fontFamily:     'var(--font-mono)',
        fontSize:       '11px',
        color:          'var(--color-text-muted)',
        letterSpacing:  '0.2em',
      }}>
        INITIALISING...
      </div>
    )
  }

  return (
    <div style={{
      width:      '100vw',
      height:     '100vh',
      background: 'var(--color-void)',
      position:   'relative',
      overflow:   'hidden',
    }}>

      {/* ── Full-viewport 3D scene ─────────────────────────────────────────── */}
      <KeyboardScene
        tier={tier}
        pressedKeysRef={emptyKeys}
        showControls={false}
        showEnvironment={true}
        idleMotion={idleMotion}
        bootMode={!bootComplete}
        onBootComplete={handleBootComplete}
        onBootProgress={handleBootProgress}
        onBootReady={() => setCanvasReady(true)}
        skipRef={skipRef}
        style={{
          position: 'absolute',
          inset:    0,
          height:   '100%',
        }}
      />

      {/* ── Solid black overlay during boot ──────────────────────────────── */}
      {!bootComplete && (
        <div
          id="boot-overlay"
          style={{
            position:      'fixed',
            inset:         0,
            background:    '#000000',
            zIndex:        100,
            opacity:       canvasReady ? 0 : 1,
            pointerEvents: canvasReady ? 'none' : 'auto',
            transition:    'opacity 0.8s ease-in-out',
          }}
        />
      )}

      {/* ── Subtle scanline overlay during boot ────────────────────────────── */}
      {!bootComplete && (
        <div
          aria-hidden="true"
          style={{
            position:        'absolute',
            inset:            0,
            pointerEvents:   'none',
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(124,110,247,0.02) 3px, rgba(124,110,247,0.02) 4px)',
            zIndex:           5,
            opacity:          1 - bootProgress,
            transition:       'opacity 0.3s ease',
          }}
        />
      )}

      {/* ── Homepage UI container — shown after boot ───────────────────────── */}
      <div
        style={{
          position:       'absolute',
          inset:           0,
          opacity:         bootComplete ? 1 : 0,
          pointerEvents:   bootComplete ? 'auto' : 'none',
          transition:      'opacity 0.6s ease',
          display:        'flex',
          flexDirection:  'column',
          alignItems:     'center',
          justifyContent: 'center',
          zIndex:          10,
        }}
      >
        {/* ── Placeholder — Task 3 homepage UI goes here ──────────────────── */}
        <p style={{
          fontFamily:    'var(--font-mono)',
          fontSize:      '10px',
          color:         'rgba(74,80,104,0.4)',
          letterSpacing: '0.2em',
          userSelect:    'none',
          pointerEvents: 'none',
        }}>
          PHASE 3 · TASK 3 · HOMEPAGE UI
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ── BOOT SEQUENCE HUD — progress bar + skip ──
          A minimal, integrated bottom bar that feels like part of the system.
          The progress bar fills left→right with the boot timeline.
          The skip affordance is a subtle "SKIP ›" integrated into the
          right side of the bar — like a system command embedded in the HUD.
          ══════════════════════════════════════════════════════════════════ */}
      {!bootComplete && (
        <div
          style={{
            position:       'fixed',
            bottom:          0,
            left:            0,
            right:           0,
            zIndex:          20,
            pointerEvents:  'none',
            animation:      'bootFadeIn 0.6s ease 0.3s both',
          }}
        >
          {/* ── Progress track ─────────────────────────────────────────────── */}
          <div style={{
            position:   'relative',
            height:     '2px',
            background: 'rgba(28,32,48,0.6)',
            overflow:   'hidden',
          }}>
            {/* Filled portion */}
            <div style={{
              position:   'absolute',
              top:         0,
              left:        0,
              bottom:      0,
              width:       `${bootProgress * 100}%`,
              background:  'linear-gradient(90deg, #7C6EF7, #00D4FF)',
              transition:  'width 0.1s linear',
              boxShadow:   '0 0 12px rgba(124,110,247,0.4), 0 0 4px rgba(0,212,255,0.3)',
            }} />

            {/* Shimmer overlay on the fill */}
            <div style={{
              position:   'absolute',
              top:         0,
              left:        0,
              bottom:      0,
              width:       `${bootProgress * 100}%`,
              background:  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)',
              backgroundSize: '200% 100%',
              animation:   'bootProgressShimmer 1.5s linear infinite',
            }} />
          </div>

          {/* ── Bottom info bar ────────────────────────────────────────────── */}
          <div style={{
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'space-between',
            padding:        '8px 24px 12px',
            background:     'linear-gradient(to top, rgba(8,10,15,0.9) 0%, transparent 100%)',
          }}>
            {/* Left: system status text */}
            <span style={{
              fontFamily:    'var(--font-mono, "JetBrains Mono", monospace)',
              fontSize:      '9px',
              color:         'rgba(74,80,104,0.6)',
              letterSpacing: '0.15em',
              userSelect:    'none',
            }}>
              ASSEMBLING · {Math.round(bootProgress * 100)}%
            </span>

            {/* Right: skip affordance — only visible after delay */}
            {showSkip && (
              <button
                id="boot-skip-btn"
                onClick={handleSkip}
                style={{
                  pointerEvents:   'auto',
                  background:      'none',
                  border:          '1px solid rgba(124,110,247,0.2)',
                  borderRadius:    '2px',
                  padding:         '4px 12px',
                  fontFamily:      'var(--font-mono, "JetBrains Mono", monospace)',
                  fontSize:        '9px',
                  color:           'rgba(74,80,104,0.5)',
                  letterSpacing:   '0.2em',
                  cursor:          'pointer',
                  userSelect:      'none',
                  transition:      'all 200ms ease',
                  animation:       'bootFadeIn 0.4s ease forwards',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'rgba(124,110,247,0.6)'
                  e.currentTarget.style.color       = '#E8EAF0'
                  e.currentTarget.style.background  = 'rgba(124,110,247,0.08)'
                  e.currentTarget.style.boxShadow   = '0 0 8px rgba(124,110,247,0.15)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'rgba(124,110,247,0.2)'
                  e.currentTarget.style.color       = 'rgba(74,80,104,0.5)'
                  e.currentTarget.style.background  = 'none'
                  e.currentTarget.style.boxShadow   = 'none'
                }}
              >
                SKIP ›
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
