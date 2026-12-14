// Complete keyboard layout data
// Each key has: id, label, row, col, width (in units), x, y position

export const KEY_ROWS = [
  // Row 0 — Function row
  [
    { id: 'Escape', label: 'ESC', width: 1 },
    { id: 'F1', label: 'F1', width: 1 },
    { id: 'F2', label: 'F2', width: 1 },
    { id: 'F3', label: 'F3', width: 1 },
    { id: 'F4', label: 'F4', width: 1 },
    { id: 'F5', label: 'F5', width: 1 },
    { id: 'F6', label: 'F6', width: 1 },
    { id: 'F7', label: 'F7', width: 1 },
    { id: 'F8', label: 'F8', width: 1 },
    { id: 'F9', label: 'F9', width: 1 },
    { id: 'F10', label: 'F10', width: 1 },
    { id: 'F11', label: 'F11', width: 1 },
    { id: 'F12', label: 'F12', width: 1 },
    { id: 'Delete', label: 'DEL', width: 1 },
  ],
  // Row 1 — Number row
  [
    { id: 'Backquote', label: '`', width: 1 },
    { id: 'Digit1', label: '1', width: 1 },
    { id: 'Digit2', label: '2', width: 1 },
    { id: 'Digit3', label: '3', width: 1 },
    { id: 'Digit4', label: '4', width: 1 },
    { id: 'Digit5', label: '5', width: 1 },
    { id: 'Digit6', label: '6', width: 1 },
    { id: 'Digit7', label: '7', width: 1 },
    { id: 'Digit8', label: '8', width: 1 },
    { id: 'Digit9', label: '9', width: 1 },
    { id: 'Digit0', label: '0', width: 1 },
    { id: 'Minus', label: '-', width: 1 },
    { id: 'Equal', label: '=', width: 1 },
    { id: 'Backspace', label: '⌫', width: 2 },
  ],
  // Row 2 — QWERTY row
  [
    { id: 'Tab', label: 'TAB', width: 1.5 },
    { id: 'KeyQ', label: 'Q', width: 1 },
    { id: 'KeyW', label: 'W', width: 1 },
    { id: 'KeyE', label: 'E', width: 1 },
    { id: 'KeyR', label: 'R', width: 1 },
    { id: 'KeyT', label: 'T', width: 1 },
    { id: 'KeyY', label: 'Y', width: 1 },
    { id: 'KeyU', label: 'U', width: 1 },
    { id: 'KeyI', label: 'I', width: 1 },
    { id: 'KeyO', label: 'O', width: 1 },
    { id: 'KeyP', label: 'P', width: 1 },
    { id: 'BracketLeft', label: '[', width: 1 },
    { id: 'BracketRight', label: ']', width: 1 },
    { id: 'Backslash', label: '\\', width: 1.5 },
  ],
  // Row 3 — Home row
  [
    { id: 'CapsLock', label: 'CAPS', width: 1.75 },
    { id: 'KeyA', label: 'A', width: 1 },
    { id: 'KeyS', label: 'S', width: 1 },
    { id: 'KeyD', label: 'D', width: 1 },
    { id: 'KeyF', label: 'F', width: 1 },
    { id: 'KeyG', label: 'G', width: 1 },
    { id: 'KeyH', label: 'H', width: 1 },
    { id: 'KeyJ', label: 'J', width: 1 },
    { id: 'KeyK', label: 'K', width: 1 },
    { id: 'KeyL', label: 'L', width: 1 },
    { id: 'Semicolon', label: ';', width: 1 },
    { id: 'Quote', label: "'", width: 1 },
    { id: 'Enter', label: 'ENTER', width: 2.25 },
  ],
  // Row 4 — Shift row
  [
    { id: 'ShiftLeft', label: 'SHIFT', width: 2.25 },
    { id: 'KeyZ', label: 'Z', width: 1 },
    { id: 'KeyX', label: 'X', width: 1 },
    { id: 'KeyC', label: 'C', width: 1 },
    { id: 'KeyV', label: 'V', width: 1 },
    { id: 'KeyB', label: 'B', width: 1 },
    { id: 'KeyN', label: 'N', width: 1 },
    { id: 'KeyM', label: 'M', width: 1 },
    { id: 'Comma', label: ',', width: 1 },
    { id: 'Period', label: '.', width: 1 },
    { id: 'Slash', label: '/', width: 1 },
    { id: 'ShiftRight', label: 'SHIFT', width: 2.75 },
  ],
  // Row 5 — Bottom row
  [
    { id: 'ControlLeft', label: 'CTRL', width: 1.25 },
    { id: 'MetaLeft', label: '⌘', width: 1.25 },
    { id: 'AltLeft', label: 'ALT', width: 1.25 },
    { id: 'Space', label: '', width: 6.25 },
    { id: 'AltRight', label: 'ALT', width: 1.25 },
    { id: 'MetaRight', label: '⌘', width: 1.25 },
    { id: 'ContextMenu', label: 'MENU', width: 1.25 },
    { id: 'ControlRight', label: 'CTRL', width: 1.25 },
  ],
]

// Unit size in 3D world units
export const KEY_UNIT = 0.85
export const KEY_GAP = 0.08
export const KEY_HEIGHT = 0.39
export const KEY_TRAVEL = 0.17
export const BASE_HEIGHT = 0.38
export const BASE_PADDING = 0.32

// Calculate total keyboard width
export const KEYBOARD_WIDTH = 15 * KEY_UNIT + 14 * KEY_GAP + BASE_PADDING * 2
export const KEYBOARD_DEPTH = 6 * KEY_UNIT + 5 * KEY_GAP + BASE_PADDING * 2

// Pre-calculate all key positions
export function calculateKeyPositions() {
  const positions = {}

  KEY_ROWS.forEach((row, rowIndex) => {
    let xOffset = 0
    const zOffset = (rowIndex * (KEY_UNIT + KEY_GAP))

    row.forEach((key) => {
      if (!rowIndex && ['F1','F5','F9','Delete'].includes(key.id)) xOffset += (KEY_UNIT+KEY_GAP)/4
      const keyWidth = key.width * KEY_UNIT + (key.width - 1) * KEY_GAP
      positions[key.id] = {
        x: xOffset + keyWidth / 2 - KEYBOARD_WIDTH / 2 + BASE_PADDING,
        y: KEY_HEIGHT / 2 + BASE_HEIGHT + .14,
        z: zOffset + KEY_UNIT / 2 + BASE_PADDING,
        width: keyWidth,
        height: KEY_HEIGHT,
        depth: KEY_UNIT,
        label: key.label,
        row: rowIndex
      }
      xOffset += keyWidth + KEY_GAP
    })
  })

  return positions
}

export const KEY_POSITIONS = calculateKeyPositions()
