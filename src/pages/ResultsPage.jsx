import { useEffect, useRef, useState } from 'react'
import KeyboardScene from '../three/LazyKeyboard'
import usePerformanceTier from '../three/usePerformanceTier'
import { Link, useLocation, useParams } from 'react-router-dom'
import TypingBorder from '../components/TypingBorder'
import RecentResults from '../components/RecentResults'
import ReplayAnalysis from '../components/ReplayAnalysis'
import { RESULT_MODES } from '../lib/constants'
import { replayFrame } from '../lib/roundRecording'
import { useAuth } from '../context/useAuth'
import { ReflexSummary } from './ReflexPage'
import './arena.css'
import './results.css'

const totalErrors = round => round.errors ?? (round.events || []).filter(([, , correct]) => !correct).length


function ReplayKeyboard({recording, position}) {
  const {tier} = usePerformanceTier()
  const events = recording.events || []
  let left = 0
  let right = events.length
  while (left < right) {
    const mid = Math.floor((left + right) / 2)
    if (events[mid][0] <= position) left = mid + 1
    else right = mid
  }
  const event = events[left - 1]
  const key = event?.[1]
  const pressed = new Set()
  if (event?.[2] && position - event[0] < 180 && key) {
    if (/^[a-z]$/i.test(key)) pressed.add('Key' + key.toUpperCase())
    else if (key === ' ') pressed.add('Space')
    else if (/^[0-9]$/.test(key)) pressed.add('Digit' + key)
  }
  return <div className="replay-keyboard" aria-label="Keyboard replay">
    {tier && <KeyboardScene homeView tier={tier} pressedKeys={pressed}
      idleMotion={false} showEnvironment={false}/>}
  </div>
}

function downloadCard(result) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createLinearGradient(0,0,1080,540)
  gradient.addColorStop(0,'#12101e')
  gradient.addColorStop(1,'#372251')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,1080,540)
  ctx.fillStyle = '#ba90ff'
  ctx.font = 'bold 36px sans-serif'
  ctx.fillText('TypeBattle',64,95)
  ctx.fillStyle = '#f8f5ff'
  ctx.font = 'bold 86px sans-serif'
  const reflex = result.mode === 'reflex'
  ctx.fillText(reflex ? result.hits+' / '+result.trials.length : result.wpm+' WPM',64,265)
  ctx.font = '32px sans-serif'
  ctx.fillText(reflex ? 'Correct cues' : result.accuracy+'% accuracy',67,330)
  ctx.fillStyle = '#c1b6d4'
  ctx.fillText(RESULT_MODES[result.mode]?.label || 'Typing round',67,462)
  const link = document.createElement('a')
  link.download = 'typebattle-result.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function clock(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000)
  const tenths = Math.floor(milliseconds / 100) % 10
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + '.' + tenths
}

function Replay({ result }) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [position, setPosition] = useState(0)
  const [showOpponent, setShowOpponent] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const currentTime = useRef(0)
  const caret = useRef(null)
  const duration = Math.max(1, result.elapsed, result.events?.at(-1)?.[0] || 0, result.opponent?.events?.at(-1)?.[0] || 0)
  const recording = showOpponent ? result.opponent : result
  const { passage, index, errors, wrong, suddenDeath } = replayFrame(recording, position || -1)

  useEffect(() => {
    if (!playing) return
    const started = performance.now()
    const from = currentTime.current
    let frame
    function advance(now) {
      const next = Math.min(duration, from + (now - started) * speed)
      currentTime.current = next
      setPosition(next)
      if (next >= duration) setPlaying(false)
      else frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [duration, playing, speed])

  useEffect(() => {
    const mark = caret.current
    if (!mark) return
    const box = mark.parentElement
    const offset = mark.getBoundingClientRect().top - box.getBoundingClientRect().top
    if (offset < 0 || offset + mark.offsetHeight > box.clientHeight)
      box.scrollTop += offset - box.clientHeight / 2
  }, [index, passage])

  function seek(time) {
    currentTime.current = time
    setPosition(time)
  }

  function togglePlayback() {
    if (!playing && currentTime.current >= duration) seek(0)
    setPlaying(!playing)
  }

  return <div className="result-replay">
    <div className="result-replay-head">
      <h2>Replay</h2>
      {result.opponent && <div className="result-perspective" role="group" aria-label="Replay perspective">
        <button className="secondary" aria-pressed={!showOpponent} onClick={() => setShowOpponent(false)}>You</button>
        <button className="secondary" aria-pressed={showOpponent} onClick={() => setShowOpponent(true)}>Opponent</button>
      </div>}
    </div>
    <div className="result-replay-status">
      <span>{suddenDeath ? 'Sudden death' : 'Passage'}</span>
      <span>{index} / {passage.length} characters · {errors} {errors === 1 ? 'error' : 'errors'}</span>
    </div>
    <TypingBorder radius={14}>
      <div className="target result-passage" aria-label="Replay passage">
        <span>{passage.slice(0, index)}</span>{index < passage.length && <>
          <mark ref={caret} className={wrong ? 'wrong' : ''}>{passage[index]}</mark>{passage.slice(index + 1)}
        </>}
      </div>
    </TypingBorder>
    <div className="result-timeline">
      <input type="range" aria-label="Replay position" aria-valuetext={clock(position) + ' of ' + clock(duration)}
        min="0" max={duration} step="1" value={Math.round(position)} onChange={event => {
          setPlaying(false)
          seek(Number(event.target.value))
        }} />
      <span>{clock(position)} / {clock(duration)}</span>
    </div>
    <div className="result-controls">
      <button onClick={togglePlayback}>{playing ? 'Pause' : position >= duration ? 'Play again' : 'Play replay'}</button>
      <button className="secondary" onClick={() => { setPlaying(false); seek(0) }}>Restart</button>
      {result.pack !== 'custom' && <button className="secondary" aria-pressed={keyboard}
        onClick={()=>setKeyboard(!keyboard)}>{keyboard?'Hide keyboard':'Show keyboard replay'}</button>}
      <label>Speed
        <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
          <option value="0.5">0.5×</option>
          <option value="1">1×</option>
          <option value="2">2×</option>
        </select>
      </label>
    </div>
    {keyboard && <ReplayKeyboard recording={recording} position={position}/>}
    <ReplayAnalysis recording={recording}/>
    {result.pack === 'custom' && <p className="result-note">Custom text is masked in the replay.</p>}
    {result.passage === undefined && result.pack !== 'custom' &&
      <p className="result-note">This older recording shows the characters completed in the round.</p>}
  </div>
}

export default function ResultsPage() {
  const { matchId } = useParams()
  const { state } = useLocation()
  const { history } = useAuth()
  const result = matchId === 'current' ? state?.result : history.find(match => match.id === matchId)
  const mode = RESULT_MODES[result?.mode] || RESULT_MODES.practice
  const hasReplay = result && (result.events?.length || result.opponent?.events?.length)
  const reflexResult = result?.mode === 'reflex'

  return <main className="arena results">
    <header><Link to="/">← TypeBattle</Link><Link to="/practice">Practice</Link><Link to="/matchmaking">Battle</Link><Link to="/profile">Profile</Link></header>
    <section>
      {matchId && <Link className="result-back" to="/results">← Recent results</Link>}
      {result ? <>
        <p className="result-mode">{mode.label}{result.format ? ' · ' + result.format : ''}</p>
        <h1>{result.outcome}</h1>
        {result.reason && <p>{result.reason}</p>}
        {!result.id && <p>This result could not be saved to your browser.</p>}
        {reflexResult ? <ReflexSummary result={result} breakdown /> : <>
          <div className="metrics">
            <div><strong>{result.wpm}</strong><small>WPM</small></div>
            <div><strong>{result.accuracy}%</strong><small>Accuracy</small></div>
            <div><strong>{totalErrors(result)}</strong><small>Errors</small></div>
            <div><strong>{clock(result.elapsed)}</strong><small>Time</small></div>
          </div>
          {result.hp !== undefined && <div className="fighters" aria-label="Final health">
            <div><b>You</b><span>{result.hp} HP</span><progress aria-label="Your final health" max="100" value={result.hp}/></div>
            <div><b>{result.opponent ? 'Opponent' : 'Bot'}</b><span>{result.opponent?.hp ?? result.opponentHp} HP</span>
              <progress aria-label="Opponent final health" max="100" value={result.opponent?.hp ?? result.opponentHp}/></div>
          </div>}
          {hasReplay ? <Replay key={matchId} result={result} /> : <p>No keystrokes were recorded in this round.</p>}
        </>}
        <button className="secondary" onClick={()=>downloadCard(result)}>Download result card</button>
        <Link className="arena-action" to={mode.path}>{mode.again} →</Link>
        <Link className="coach-result-link" to={'/coach/' + (result.id || 'current')}
          state={result.id ? null : {result}}>Coach this round →</Link>
      </> : matchId ? <>
        <h1>Result unavailable</h1>
        <p>Check your recent results or sign in to the account you used for this round.</p>
      </> : <>
        <h1>Recent results</h1>
        <p>Review your recent rounds.</p>
        <Link className="coach-result-link" to="/coach">Open Coach →</Link>
        {history.length ? <RecentResults rounds={history} /> : <Link className="arena-action" to="/practice">Start practice →</Link>}
      </>}
    </section>
  </main>
}
