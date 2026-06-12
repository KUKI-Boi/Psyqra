import { useRef, useState, useEffect, useCallback } from 'react'

/**
 * useKeyboard — centralised keyboard input for the TypeBattle platform.
 *
 * Returns:
 *   pressedKeysRef      — React ref wrapping a Set<string> of key codes.
 *                         Mutated directly — no re-render on change.
 *                         Pass .current into KeyboardScene for 3D use.
 *   pressedKeysDisplay  — string state for UI labels, e.g. "ACTIVE: KeyA + Space"
 *   isEnabled           — current enabled state (mirrors the `enabled` prop)
 *
 * Props:
 *   enabled    (bool)     — pause detection when false (default true)
 *   onKeyDown  (fn)       — optional callback(e, pressedSet)
 *   onKeyUp    (fn)       — optional callback(e, pressedSet)
 */
export default function useKeyboard({
  enabled = true,
  onKeyDown = null,
  onKeyUp = null,
} = {}) {
  const pressedKeysRef = useRef(new Set())
  const [pressedKeysDisplay, setPressedKeysDisplay] = useState('NO KEYS PRESSED')
  const enabledRef = useRef(enabled)

  // Keep the ref in sync with the prop without triggering re-renders
  useEffect(() => { enabledRef.current = enabled }, [enabled])

  const updateDisplay = useCallback(() => {
    const keys = pressedKeysRef.current
    setPressedKeysDisplay(
      keys.size > 0
        ? `ACTIVE: ${[...keys].join(' + ')}`
        : 'NO KEYS PRESSED'
    )
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!enabledRef.current) return
      e.preventDefault()
      pressedKeysRef.current.add(e.code)
      updateDisplay()
      onKeyDown?.(e, pressedKeysRef.current)
    }

    const handleKeyUp = (e) => {
      if (!enabledRef.current) return
      pressedKeysRef.current.delete(e.code)
      updateDisplay()
      onKeyUp?.(e, pressedKeysRef.current)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      // Clear the set on unmount so stale keys don't linger
      pressedKeysRef.current.clear()
    }
  }, [onKeyDown, onKeyUp, updateDisplay])

  return { pressedKeysRef, pressedKeysDisplay, isEnabled: enabled }
}
