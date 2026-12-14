import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import TypingBorder from '../components/TypingBorder'
import { useAuth } from '../context/useAuth'
import { TEXT_PACKS } from '../lib/constants'
import { makePassage, newRound, stroke } from '../lib/typingEngine'
import { recordRound } from '../lib/roundRecording'
import { saveGuestMatch } from '../lib/sessionStorage'
import './arena.css'
import './audio.css'

const audioPacks = TEXT_PACKS.filter(pack => pack.audioEnabled)
const wordCount = 12

function stopSpeech(playback) {
  if (!playback.current) return
  clearTimeout(playback.current.timer)
  playback.current = null
  window.speechSynthesis.cancel()
}

export default function AudioPage() {
  const { user } = useAuth()
  const synth = window.speechSynthesis
  const supported = Boolean(synth && window.SpeechSynthesisUtterance)
  const [pack, setPack] = useState(audioPacks[0].id)
  const [rate, setRate] = useState(1)
  const [voices, setVoices] = useState([])
  const [voiceId, setVoiceId] = useState('')
  const [round, setRound] = useState(null)
  const [speech, setSpeech] = useState('idle')
  const [saved, setSaved] = useState(null)
  const field = useRef(null)
  const playback = useRef(null)
  const words = round?.text.split(' ')
  const typed = round?.text.slice(0, round.index).split(' ')
  const wordIndex = typed ? typed.length - 1 : 0
  const prefix = typed?.at(-1) || ''
  const word = words?.[wordIndex] || ''
  const finished = Boolean(round?.outcome)

  useEffect(() => {
    if (!supported) return
    function updateVoices() {
      setVoices(synth.getVoices().filter(voice => /^en(?:[-_]|$)/i.test(voice.lang)))
    }
    function leave() {
      stopSpeech(playback)
      setSpeech('idle')
    }
    function stopWhenHidden() {
      if (document.hidden && playback.current) leave()
    }
    updateVoices()
    synth.addEventListener('voiceschanged', updateVoices)
    window.addEventListener('popstate', leave)
    document.addEventListener('visibilitychange', stopWhenHidden)
    return () => {
      stopSpeech(playback)
      synth.removeEventListener('voiceschanged', updateVoices)
      window.removeEventListener('popstate', leave)
      document.removeEventListener('visibilitychange', stopWhenHidden)
    }
  }, [supported, synth])

  function speak(prompt) {
    if (!supported || !prompt) return
    stopSpeech(playback)
    const utterance = new SpeechSynthesisUtterance(prompt)
    const voice = voices.find(voice => voice.voiceURI === voiceId) ||
      voices.find(voice => voice.localService && voice.default) ||
      voices.find(voice => voice.localService)
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang || 'en-US'
    utterance.rate = rate
    const request = { utterance, timer: null }
    playback.current = request
    setSpeech('loading')

    function finish(status) {
      if (playback.current !== request) return
      clearTimeout(request.timer)
      playback.current = null
      setSpeech(status)
    }
    utterance.onstart = () => {
      if (playback.current === request) setSpeech('playing')
    }
    utterance.onend = () => finish('idle')
    utterance.onerror = () => finish('error')
    request.timer = setTimeout(() => {
      if (playback.current === request) {
        stopSpeech(playback)
        setSpeech('error')
      }
    }, 10000)
    try { synth.speak(utterance) } catch { finish('error') }
  }

  function stop() {
    stopSpeech(playback)
    setSpeech('idle')
  }

  function start() {
    const text = makePassage(pack, wordCount)
    setRound(newRound({ text }))
    setSaved(null)
    speak(text.split(' ')[0])
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
  }

  function type(input) {
    if (!round || finished || !/^[a-z ]+$/i.test(input)) return
    const now = performance.now()
    let next = round
    for (const key of input.toLowerCase()) next = stroke(next, key, now)
    setRound(next)

    if (next.outcome) {
      stop()
      const result = {
        ...recordRound(next),
        mode: 'audio',
        outcome: 'Audio drill complete',
        format: audioPacks.find(item => item.id === pack).label + ' · ' + wordCount + ' words',
        pack,
        createdAt: Date.now(),
      }
      try { setSaved(saveGuestMatch(result, user?.uid)) } catch { setSaved(result) }
      return
    }
    const nextWord = next.text.slice(0, next.index).split(' ').length - 1
    if (nextWord !== wordIndex) speak(words[nextWord])
  }

  function repeat() {
    speak(word)
    field.current?.focus({ preventScroll: true })
  }

  function newSettings() {
    stop()
    setRound(null)
  }

  const awaitingSpace = !finished && prefix === word
  return <main className="arena audio-arena">
    <header>
      <Link to="/" onClick={stop}>← TypeBattle</Link>
      <Link to="/practice" onClick={stop}>Practice</Link>
      <Link to="/results" onClick={stop}>Results</Link>
    </header>
    <section>
      <h1>{finished ? 'Audio drill complete' : 'Audio'}</h1>
      {!supported ? <p role="status">Speech playback is unavailable in this browser. Try a browser with text-to-speech support, or open Practice.</p> : <>
        {!round && <>
          <p>Listen to each word and type what you hear. Press Space when the word is complete to hear the next one.</p>
          <div className="options">
            <label>Word pack<select value={pack} onChange={event => setPack(event.target.value)}>
              {audioPacks.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select></label>
            <label>Voice<select value={voiceId} onChange={event => setVoiceId(event.target.value)}>
              <option value="">Automatic English voice</option>
              {voices.map(voice => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}
            </select></label>
            <label>Speech speed<select value={rate} onChange={event => setRate(Number(event.target.value))}>
              <option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option>
            </select></label>
          </div>
          <button onClick={start}>Start {wordCount}-word drill</button>
          <button className="secondary" onClick={() => speak('Ready for audio practice.')}>Test voice</button>
        </>}
        {speech === 'error' && <p role="alert">The voice could not play. Check that an English speech voice is available on this device, then try playback again.</p>}
        {!round && (speech === 'playing' || speech === 'loading') &&
          <p role="status">{speech === 'playing' ? 'Playing voice sample…' : 'Starting voice…'}</p>}
        {round && !finished && <>
          <div className="audio-progress"><span>Word {wordIndex + 1} of {wordCount}</span><span>{round.errors} {round.errors === 1 ? 'error' : 'errors'}</span></div>
          <progress aria-label="Words completed" max={wordCount} value={wordIndex} />
          <TypingBorder radius={16}>
            <div className="audio-prompt">
              <div className="audio-bars" data-playing={speech === 'playing'} aria-hidden="true"><i/><i/><i/><i/><i/></div>
              <div role="status">{awaitingSpace ? 'Press Space for the next word' : speech === 'playing' ? 'Listen to the word' : speech === 'loading' ? 'Starting voice…' : 'Type the word you heard'}</div>
              <div className={'audio-masked' + (round.wrong ? ' audio-wrong' : '')} aria-label={prefix ? 'Typed correctly: ' + prefix : word.length + ' letters'}>
                <span aria-hidden="true">{prefix}<span className="audio-untyped">{'•'.repeat(word.length - prefix.length)}</span></span>
              </div>
              {round.wrong && <small role="status">Incorrect key. Try again.</small>}
            </div>
          </TypingBorder>
          <label className="audio-input-label" htmlFor="audio-answer">Your answer</label>
          <TypingBorder className="entry-border">
            <input id="audio-answer" ref={field} value="" placeholder="Type here" autoComplete="off"
              autoCapitalize="off" spellCheck={false} onPaste={event => event.preventDefault()} onDrop={event => event.preventDefault()}
              onChange={event => {
                if (!event.nativeEvent.isComposing && !['insertFromPaste','insertFromDrop','insertReplacementText'].includes(event.nativeEvent.inputType))
                  type(event.target.value)
              }} />
          </TypingBorder>
          <div className="audio-actions">
            <button onClick={repeat}>Replay word</button>
            {awaitingSpace && <button onClick={() => { type(' '); field.current?.focus({ preventScroll: true }) }}>Next word</button>}
            <button className="secondary" onClick={newSettings}>End drill</button>
          </div>
        </>}
        {finished && saved && <>
          <div className="metrics">
            <div><strong>{saved.wpm}</strong><small>WPM</small></div>
            <div><strong>{saved.accuracy}%</strong><small>Accuracy</small></div>
            <div><strong>{saved.errors}</strong><small>Errors</small></div>
          </div>
          <Link className="arena-action" to={'/results/' + (saved.id || 'current')}
            state={saved.id ? null : { result: saved }}>View results and replay →</Link>
          <button className="secondary" onClick={newSettings}>New drill</button>
        </>}
      </>}
    </section>
  </main>
}
