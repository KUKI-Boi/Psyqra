import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { makePassage, newRound, stroke, tick } from '../lib/typingEngine'
import { recordRound } from '../lib/roundRecording'
import { saveGuestMatch } from '../lib/sessionStorage'

const duration = 15
const openings = [
  'the quick brown fox jumps over the lazy dog',
  'a quiet river runs under the old stone bridge',
  'soft morning light fills the room by the window',
]

function createTest(opening) {
  return newRound({ seconds: duration, text: opening + ' ' + makePassage('common', 90) })
}

export default function HomeQuickTest({ active, statsHost }) {
  const { user } = useAuth()
  const playerId = user?.uid
  const [preset, setPreset] = useState(0)
  const opening = openings[preset]
  const [round, setRound] = useState(() => createTest(openings[0]))
  const [saved, setSaved] = useState(null)
  const input = useRef(null)
  const recorded = useRef(null)
  const { index, started, elapsed, correct, errors, wrong, outcome } = round

  useEffect(() => {
    if (!active || started == null || outcome) return
    const timer = setInterval(() => setRound(current => tick(current, performance.now())), 100)
    return () => clearInterval(timer)
  }, [active, started, outcome])

  useEffect(() => {
    if (!active || outcome) return
    function handleKey(event) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.target !== input.current && event.target !== document.body && event.target !== document.documentElement) return
      if (!/^[a-z ]$/i.test(event.key)) return
      event.preventDefault()
      type(event.key)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [active, outcome])

  useEffect(() => {
    if (!outcome || recorded.current === round) return
    recorded.current = round
    const result = {
      ...recordRound(round), mode: 'practice', pack: 'common',
      outcome: 'Quick test complete', format: '15-second quick test', createdAt: Date.now(),
    }
    let savedResult
    try { savedResult = saveGuestMatch(result, playerId) } catch { savedResult = result }
    setSaved(savedResult)
  }, [outcome, round, playerId])

  function type(text) {
    const now = performance.now()
    setRound(current => {
      let next = current
      for (const key of text.toLowerCase()) next = stroke(next, key, now)
      return next
    })
  }

  function reset() {
    setRound(createTest(opening))
    setSaved(null)
    input.current?.focus({ preventScroll: true })
  }

  function changePassage(step) {
    if (started != null && !outcome) return
    const next = (preset + step + openings.length) % openings.length
    setPreset(next)
    setRound(createTest(openings[next]))
    setSaved(null)
  }

  const visibleStart = Math.max(0, index - 15)
  const visibleEnd = index < opening.length ? opening.length : Math.min(round.text.length, index + 46)
  const wordEnd = round.text.indexOf(' ', index)
  const focusEnd = Math.min(visibleEnd, wordEnd > index ? wordEnd : index + 1)
  const speed = elapsed >= 1000 ? Math.round(correct * 12000 / elapsed) : '—'
  const attempts = correct + errors
  const accuracy = attempts ? Math.round(100 * correct / attempts) + '%' : '—%'

  return <section className="quick-test cut-panel" aria-labelledby="quick-test-title">
    {statsHost && createPortal(
      <div className="showcase-stats" aria-label="Quick test real-time stats" role="group">
        <span className="showcase-stats-title">Real-time stats</span>
        <dl>
          <div><dt>WPM</dt><dd>{speed}</dd></div>
          <div><dt>ACC</dt><dd>{accuracy}</dd></div>
        </dl>
      </div>,
      statsHost,
    )}
    <div className="quick-copy">
      <div className="quick-header">
        <h2 id="quick-test-title"><span className="quick-dot" aria-hidden="true" />Quick Test <span> / {duration} Sec</span></h2>
        <div className="quick-pager" role="group" aria-label="Quick test passages">
          <span aria-live="polite">{String(preset + 1).padStart(2, '0')} / 03</span>
          <button type="button" aria-label="Previous passage" disabled={started != null && !outcome} onClick={() => changePassage(-1)}>‹</button>
          <button type="button" aria-label="Next passage" disabled={started != null && !outcome} onClick={() => changePassage(1)}>›</button>
        </div>
      </div>
      <div className="quick-passage">
        <div className="quick-passage-text" id="quick-test-passage">
          <span className="quick-completed">{round.text.slice(visibleStart, index)}</span>
          <mark className={wrong ? 'wrong' : ''}>{round.text[index]}</mark>
          <span className="quick-word">{round.text.slice(index + 1, focusEnd)}</span>
          {round.text.slice(Math.max(index + 1, focusEnd), visibleEnd)}
        </div>
        <input ref={input} value="" autoComplete="off" autoCapitalize="off" spellCheck={false} readOnly={!!outcome}
          tabIndex={outcome ? -1 : 0} aria-label="Quick test typing area" aria-describedby="quick-test-passage quick-test-status"
          onPaste={event => event.preventDefault()} onDrop={event => event.preventDefault()}
          onChange={event => {
            const value = event.target.value
            if (active && !outcome && !event.nativeEvent.isComposing && /^[a-z ]+$/i.test(value) &&
              !['insertFromPaste', 'insertFromDrop', 'insertReplacementText'].includes(event.nativeEvent.inputType)) type(value)
          }} />
      </div>
      <progress className="quick-progress" max={duration * 1000} value={Math.min(elapsed, duration * 1000)} aria-label="Quick test time elapsed" />
      <div id="quick-test-status" className="quick-status">
        {outcome ? <>
          <span role="status">Test complete</span>
          <button onClick={reset}>Try again</button>
          {saved && <Link to={'/results/' + (saved.id || 'current')} state={saved.id ? null : { result: saved }}>View result ↗</Link>}
        </> : started == null ? 'Start typing to begin' : wrong ? 'Try the highlighted key again' : 'Keep typing'}
      </div>
    </div>
    <dl className="quick-metrics">
      <div><dt>Time</dt><dd>{Math.ceil(Math.max(0, duration - elapsed / 1000))}s</dd></div>
      <div><dt>WPM</dt><dd>{speed}</dd></div>
      <div><dt>Acc</dt><dd>{accuracy}</dd></div>
    </dl>
  </section>
}
