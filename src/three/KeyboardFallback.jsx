import { useMemo } from 'react'
import { KEY_ROWS } from './keyboardLayout'

// ── Constants ─────────────────────────────────────────────────
const BASE_UNIT = 36      // px — 1u key width
const KEY_HEIGHT = 36     // px — all keys same height
const KEY_GAP = 4         // px — gap between keys

const MODIFIER_IDS = new Set([
  'Escape', 'Tab', 'CapsLock', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
  'MetaLeft', 'MetaRight', 'Backspace', 'Enter', 'Delete',
  'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'
])

function getKeyBg(keyId) {
  if (keyId === 'Space')           return '#1a1830'
  if (MODIFIER_IDS.has(keyId))     return '#18162e'
  return '#1e1b3a'
}

function getKeyFontSize(label) {
  if (!label || label.length === 0) return '10px'
  if (label.length >= 4)            return '8px'
  return '10px'
}

// ── Keyframe injection (once) ─────────────────────────────────
const STYLE_ID = 'kb-fallback-styles'
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    @keyframes keyboardGlow {
      0%, 100% {
        box-shadow:
          0 0 40px rgba(0,212,255,0.08),
          0 0 80px rgba(0,212,255,0.04),
          inset 0 1px 0 rgba(124,110,247,0.06);
      }
      50% {
        box-shadow:
          0 0 40px rgba(0,212,255,0.14),
          0 0 80px rgba(0,212,255,0.08),
          inset 0 1px 0 rgba(124,110,247,0.10);
      }
    }
    @keyframes kbFadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `
  document.head.appendChild(style)
}

// ── Individual Key ─────────────────────────────────────────────
function FlatKey({ keyId, label, width, onPress, isPressed }) {
  const keyWidth = width * BASE_UNIT + (width - 1) * KEY_GAP

  const baseStyle = {
    width:           keyWidth,
    minWidth:        keyWidth,
    height:          KEY_HEIGHT,
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'center',
    borderRadius:    6,
    border:          '1px solid rgba(124,110,247,0.2)',
    background:      getKeyBg(keyId),
    fontFamily:      'var(--font-mono)',
    fontSize:        getKeyFontSize(label),
    fontWeight:      600,
    color:           'rgba(232,234,240,0.5)',
    userSelect:      'none',
    cursor:          'default',
    transition:      'all 80ms ease',
    letterSpacing:   '0.05em',
    flexShrink:      0,
    position:        'relative',
    // Subtle top-face shine to simulate keycap depth
    backgroundImage: `linear-gradient(
      180deg,
      rgba(255,255,255,0.04) 0%,
      rgba(255,255,255,0) 60%
    )`,
  }

  const pressedStyle = isPressed ? {
    background:      'rgba(124,110,247,0.28)',
    backgroundImage: 'linear-gradient(180deg,rgba(124,110,247,0.15) 0%,rgba(124,110,247,0) 60%)',
    border:          '1px solid rgba(124,110,247,0.8)',
    boxShadow:       '0 0 12px rgba(124,110,247,0.4), inset 0 0 8px rgba(124,110,247,0.08)',
    transform:       'translateY(2px)',
    color:           '#E8EAF0',
  } : {}

  return (
    <div onPointerDown={e=>onPress?.(keyId,e.pointerId)} style={{ ...baseStyle, ...pressedStyle }}>
      {label}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────
export default function KeyboardFallback({ onPress, pressedKeys = new Set() }) {
  // Memoize so we don't re-calculate layout on every render
  const rows = useMemo(() => KEY_ROWS, [])

  return (
    <div style={{
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      gap:            12,
      animation:      'kbFadeIn 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
    }}>

      {/* Keyboard plate */}
      <div style={{
        background:    '#0c0e18',
        borderRadius:  12,
        padding:       16,
        border:        '1px solid rgba(124,110,247,0.15)',
        animation:     'keyboardGlow 3s ease-in-out infinite',
        // Top-edge highlight to suggest a raised surface
        boxShadow:     `
          0 0 40px rgba(0,212,255,0.08),
          0 0 80px rgba(0,212,255,0.04),
          inset 0 1px 0 rgba(255,255,255,0.04)
        `,
      }}>
        {/* Row scan-line overlay for depth */}
        <div style={{
          position:      'absolute',
          inset:         0,
          borderRadius:  12,
          background:    'repeating-linear-gradient(0deg,rgba(0,0,0,0.03) 0px,rgba(0,0,0,0.03) 1px,transparent 1px,transparent 3px)',
          pointerEvents: 'none',
        }} />

        {/* Key rows */}
        <div style={{
          display:       'flex',
          flexDirection: 'column',
          gap:           KEY_GAP,
          position:      'relative',
        }}>
          {rows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              style={{
                display:  'flex',
                flexDirection: 'row',
                gap:      KEY_GAP,
                // Slight row indent to simulate isometric stagger for top two rows
                ...(rowIndex === 0 ? { marginBottom: 4 } : {}),
              }}
            >
              {row.map((key) => (
                <FlatKey onPress={onPress}
                  key={key.id}
                  keyId={key.id}
                  label={key.label}
                  width={key.width}
                  isPressed={pressedKeys.has(key.id)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Mode label */}
      <p style={{
        fontFamily:    'var(--font-mono)',
        fontSize:      '10px',
        color:         'var(--color-text-muted)',
        letterSpacing: '0.2em',
        margin:        0,
        opacity:       0.6,
      }}>
        2D MODE — CSS RENDERING
      </p>

    </div>
  )
}
