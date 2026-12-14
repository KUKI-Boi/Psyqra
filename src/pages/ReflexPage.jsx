import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createReflexRound, REFLEX_LEVELS, REFLEX_TRIALS, reflexReducer, summarizeReflex } from '../lib/reflex'
import { saveGuestMatch } from '../lib/sessionStorage'
import { useAuth } from '../context/useAuth'
import './arena.css'
import './reflex.css'

const feedback = {
  hit: trial => trial.ms + ' ms',
  wrong: () => 'Wrong key',
  early: () => 'Too early',
  miss: () => 'Time ran out',
}

const formatMs = time => time == null ? '—' : time + ' ms'

export function ReflexSummary({ result, breakdown = false }) {
  return <>
    <div className="metrics reflex-metrics">
      <div><strong>{result.hits}/{result.trials.length}</strong><small>Correct</small></div>
      <div><strong>{formatMs(result.averageMs)}</strong><small>Average reaction</small></div>
      <div><strong>{formatMs(result.fastestMs)}</strong><small>Fastest reaction</small></div>
    </div>
    {breakdown && <>
      <h2 className="reflex-breakdown-title">Cue breakdown</h2>
      <ol className="reflex-breakdown">
        {result.trials.map((trial, index) => <li key={index} className={'reflex-' + trial.outcome}>
          <span>{index + 1}</span><kbd>{trial.key}</kbd><span>{feedback[trial.outcome](trial)}</span>
        </li>)}
      </ol>
    </>}
  </>
}

export default function ReflexPage() {
  const { user } = useAuth()
  const [level, setLevel] = useState('home')
  const [round, dispatch] = useReducer(reflexReducer, null)
  const [saved, setSaved] = useState(null)
  const [interrupted, setInterrupted] = useState(false)
  const playArea = useRef(null)
  const resultHeading = useRef(null)
  const shownAt = useRef(Infinity)
  const recorded = useRef(null)
  const phase = round?.phase
  const done = phase === 'finished'
  const active = Boolean(round && !done)
  const limit = round?.limit
  const cue = round?.cues[round.index]
  const lastTrial = round?.trials.at(-1)
  const setup = REFLEX_LEVELS[active ? round.level : level]

  useLayoutEffect(() => {
    if (phase === 'waiting') {
      const timer = setTimeout(() => dispatch({ type: 'show', cue }), cue.delay)
      return () => clearTimeout(timer)
    }
    if (phase === 'cue') {
      shownAt.current = performance.now()
      const timer = setTimeout(() => dispatch({ type: 'timeout', cue }), limit)
      return () => {
        shownAt.current = Infinity
        clearTimeout(timer)
      }
    }
    if (phase === 'feedback') {
      const timer = setTimeout(() => dispatch({ type: 'next', cue }), 450)
      return () => clearTimeout(timer)
    }
  }, [phase, cue, limit])

  useEffect(() => {
    if (!active) return
    function interrupt() {
      dispatch({ type: 'stop' })
      setInterrupted(true)
    }
    function visibilityChanged() {
      if (document.hidden) interrupt()
    }
    window.addEventListener('blur', interrupt)
    document.addEventListener('visibilitychange', visibilityChanged)
    return () => {
      window.removeEventListener('blur', interrupt)
      document.removeEventListener('visibilitychange', visibilityChanged)
    }
  }, [active])

  useEffect(() => {
    if (!done || recorded.current === round) return
    recorded.current = round
    const result = {
      ...summarizeReflex(round.trials),
      mode: 'reflex',
      outcome: 'Reflex complete',
      format: REFLEX_LEVELS[round.level].label,
      trials: round.trials,
      createdAt: Date.now(),
    }
    let savedResult
    try { savedResult = saveGuestMatch(result, user?.uid) } catch { savedResult = result }
    setSaved(savedResult)
    resultHeading.current?.focus({ preventScroll: true })
  }, [done, round, user?.uid])

  function start() {
    setInterrupted(false)
    setSaved(null)
    dispatch({ type: 'start', round: createReflexRound(level) })
    playArea.current?.focus({ preventScroll: true })
  }

  function strike(key, time) {
    if (!active) return
    dispatch({ type: 'key', cue, key, elapsed: time - shownAt.current })
  }

  const prompt = phase === 'cue' ? cue.key : phase === 'feedback' ? feedback[lastTrial.outcome](lastTrial) : 'Wait for the cue'
  return <main className="arena reflex-arena">
    <header><Link to="/">← TypeBattle</Link><Link to="/practice">Practice</Link><Link to="/results">Results</Link></header>
    <section ref={playArea} tabIndex={-1} onKeyDown={event => {
      if (!active || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
      const key = event.key.toUpperCase()
      if (/^[A-Z]$/.test(key)) strike(key, event.timeStamp)
    }}>
      <h1>Reflex</h1>
      {!active && <>
        {done && <><h2 tabIndex={-1} ref={resultHeading}>Round complete</h2>{saved && <ReflexSummary result={saved} />}</>}
        {!done && <p>Wait for a letter to appear. Press its key or tap the on-screen key as quickly as you can.</p>}
        {interrupted && <p role="status">The round stopped when you left the page. Start a new round to try again.</p>}
        <div className="options">
          <label>Key set<select value={level} onChange={event => setLevel(event.target.value)}>
            {Object.entries(REFLEX_LEVELS).map(([id, config]) => <option value={id} key={id}>{config.label}</option>)}
          </select></label>
        </div>
        <button onClick={start}>{done ? 'Play again' : 'Start drill'}</button>
        {saved && <Link className="arena-action" to={'/results/' + (saved.id || 'current')}
          state={saved.id ? null : { result: saved }}>View cue breakdown →</Link>}
      </>}
      {active && <>
        <div className="reflex-progress">
          <span>Cue {round.index + 1} of {REFLEX_TRIALS}</span>
          <span>{setup.label}</span>
        </div>
        <progress max={REFLEX_TRIALS} value={round.trials.length} aria-label="Completed cues" />
        <div className={'reflex-display reflex-' + (phase === 'feedback' ? lastTrial.outcome : phase)} role="status">
          <span className={phase === 'cue' ? 'reflex-letter' : ''}>{prompt}</span>
        </div>
        <div className="reflex-keyboard" role="group" aria-label="On-screen keyboard">
          {setup.rows.map(row => <div className="reflex-key-row" key={row}>
            {[...row].map(key => <button type="button" key={key} onPointerDown={event => {
              if (event.isPrimary && event.button === 0) strike(key, event.timeStamp)
            }} onClick={event => {
              if (event.detail === 0) strike(key, event.timeStamp)
            }}>{key}</button>)}
          </div>)}
        </div>
        <button className="secondary" onClick={() => dispatch({ type: 'stop' })}>End drill</button>
      </>}
    </section>
  </main>
}
