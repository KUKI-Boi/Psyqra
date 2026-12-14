import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import HomeQuickTest from '../components/HomeQuickTest'
import useKeyboard from '../hooks/useKeyboard'
import KeyboardScene from '../three/LazyKeyboard'
import { homeKeyboardZoom } from '../three/homeCamera'
import usePerformanceTier from '../three/usePerformanceTier'
import { useAuth } from '../context/useAuth'
import { signInWithGoogle, signOutUser } from '../lib/authService'
import { RANKS } from '../lib/constants'
import { getPersonalBest, subscribeToPersonalBest } from '../lib/sessionStorage'
import './home.css'

const LaserFlow = lazy(() => import('../components/LaserFlow'))

const icons = {
  keyboard: 'M2 5h20v14H2z M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1M8 15h8',
  sound: 'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
  replay: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
}

function Icon({ name }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>
}

const modes = [
  { label: 'Speed Test', to: '/practice', marker: 'bolt', detail: 'Measure your raw typing speed.' },
  { label: 'Multiplayer', to: '/matchmaking', marker: 'players', detail: 'Compete with players online.' },
  { label: 'Reflex Training', to: '/reflex', marker: 'target', detail: 'Sharpen reaction time.' },
]

function skipIntro() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (!!localStorage.getItem('typebattle_visited') && !location.search.includes('clear=true'))
}

const laserViewport = matchMedia('(min-width: 821px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)')
const subscribeLaserViewport = notify => {
  laserViewport.addEventListener('change', notify)
  return () => laserViewport.removeEventListener('change', notify)
}
const allowLaser = () => laserViewport.matches

export default function HomePage({ active = true }) {
  useEffect(() => {
    if (new URLSearchParams(location.search).get('clear') === 'true') {
      localStorage.removeItem('typebattle_visited')
      history.replaceState(history.state, '', location.pathname)
    }
  }, [])

  const { tier, isDetecting } = usePerformanceTier()
  const { user, userData, cloudBest } = useAuth()
  const localBest = useSyncExternalStore(subscribeToPersonalBest, () => getPersonalBest(user?.uid))
  const accountBest = user && userData?.stats?.bestWPM
  const topSpeed = Math.max(localBest, cloudBest || 0, Number.isFinite(accountBest) ? accountBest : 0)
  const [intro, setIntro] = useState(() => skipIntro() ? 'skipped' : 'boot')
  const [introSettled, setIntroSettled] = useState(false)
  const [statsHost, setStatsHost] = useState(null)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('Base')
  const [sound, setSound] = useState(false)
  const [error, setError] = useState('')
  const skip = useRef(null)
  const audio = useRef(null)
  const product = useRef(null)
  const showcaseGlide = useRef(null)
  const introBounds = useRef(null)
  const ready = intro !== 'boot' || tier === 'css'
  const laserAllowed = useSyncExternalStore(subscribeLaserViewport, allowLaser)
  const showLaser = ready && !!tier && tier !== 'css' && laserAllowed && (intro !== 'complete' || introSettled)
  const { pressedKeysRef, press } = useKeyboard({ enabled: ready && active })
  const rank = RANKS.find(item => item.name === userData?.rank?.name)

  const finishIntro = useCallback(() => {
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches &&
        product.current?.querySelector('canvas[data-frame-ready]')) {
      introBounds.current = product.current.getBoundingClientRect()
      setIntro('complete')
    } else {
      setIntro('skipped')
    }
  }, [])

  useLayoutEffect(() => {
    if (intro !== 'complete') return
    const start = introBounds.current
    introBounds.current = null
    if (!start || !active) return

    const element = product.current
    const page = element.closest('.launch')
    const canvas = element.querySelector('canvas')
    const end = element.getBoundingClientRect()
    const x = start.left + start.width / 2 - (end.left + end.width / 2)
    const y = start.top + start.height / 2 - (end.top + end.height / 2)
    // Match the intro's projected size and let the browser animate the canvas
    // without reallocating its WebGL drawing buffer on every frame.
    const scale = (start.height * homeKeyboardZoom(start)) / (end.height * homeKeyboardZoom(end))
    const glide = element.animate([
      { scale, translate: `calc(-50% + ${x}px) calc(-50% + ${y}px)` },
      { scale: 1, translate: '-50% -50%' },
    ], { duration: 720, easing: 'ease-in-out' })
    showcaseGlide.current = glide
    glide.pause()
    glide.currentTime = 0
    page.dataset.introWaiting = ''

    // Let the canvas resize and draw its first homepage frame before moving it.
    const deadline = performance.now() + 1200
    let frame = requestAnimationFrame(function waitForCanvas(now) {
      const canvasAspect = canvas?.width / canvas?.height
      const viewportAspect = element.clientWidth / element.clientHeight
      if (canvas?.isConnected && Math.abs(canvasAspect - viewportAspect) > .015 && now < deadline) {
        frame = requestAnimationFrame(waitForCanvas)
        return
      }
      frame = requestAnimationFrame(() => {
        delete page.dataset.introWaiting
        glide.play()
      })
    })

    return () => {
      cancelAnimationFrame(frame)
      delete page.dataset.introWaiting
      glide.cancel()
      showcaseGlide.current = null
    }
  }, [intro, active])

  function click() {
    const ctx = audio.current
    if (!ctx) return
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(1150, ctx.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + .026)
    gain.gain.setValueAtTime(.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .045)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + .05)
  }

  const skipAssembly = useCallback(() => {
    if (skip.current) skip.current.skip()
    else {
      localStorage.setItem('typebattle_visited', '1')
      finishIntro()
    }
  }, [finishIntro])

  useEffect(() => {
    if (!active) return
    function keyDown(event) {
      if (!ready && event.key === 'Escape') skipAssembly()
      if (ready && sound && !event.repeat) click()
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [ready, sound, active, skipAssembly])
  useEffect(() => () => { audio.current?.close() }, [])

  async function account() {
    setError('')
    const result = await (user ? signOutUser() : signInWithGoogle())
    if (result.error) setError('Could not update sign-in. Please try again.')
  }

  function toggleSounds() {
    if (!sound) {
      audio.current ??= new AudioContext()
      audio.current.resume()
      click()
    }
    setSound(!sound)
  }

  return <main className={'launch ' + (ready ? 'ready' : 'boot') + (intro === 'complete' ? ' intro-complete' : '')}>
    <div className="home-masthead">
      <header>
        <Link className="brand" to="/">
          <svg width="42" height="34" viewBox="0 0 34 28" fill="currentColor" aria-hidden="true">
            <path d="M7 3h26l-3 6H4zm-4 9h10L7 25H0zm14 0h12l-3 6H14zm-4 9h11l-2 4H11z"/>
          </svg>
          <span>TypeBattle</span>
        </Link>
        <nav aria-label="Game modes">
          <Link to="/" aria-current="page">Home</Link>
          <Link to="/practice">Practice</Link>
          <Link to="/matchmaking">Battle</Link>
          <Link to="/reflex">Reflex</Link>
          <Link to="/audio">Audio</Link>
          <Link to="/results">Results</Link>
        </nav>
        <div className="account">
          <button className="home-sound" aria-label="Key sounds" title="Key sounds" aria-pressed={sound} onClick={toggleSounds}>
            <Icon name={sound ? 'sound' : 'mute'} />
          </button>
          <Link className="home-profile" to="/profile" aria-label="Profile" title="Profile"><i/><i/><i/></Link>
          <button className="home-signin" onClick={account} title={user?.displayName}>
            <Icon name="user"/>{user ? 'Sign out' : 'Sign in'}
          </button>
        </div>
      </header>
    </div>
    {error && <button className="notice" onClick={() => setError('')}>{error} ×</button>}

    <div className="home-shell">
      <div className="home-hero">
        <div className="intro">
          <div className="eyebrow"><span aria-hidden="true">//</span> Competitive typing game</div>
          <h1><span>Type Faster.</span><span>Climb Higher.</span></h1>
          <p>Sharpen your skills. Beat real players.<br/>Track your progress.</p>
          <div className="home-controls">
            <div className="actions" inert={!ready}>
              <Link className="home-play home-play-primary" to="/matchmaking">Enter Arena <span aria-hidden="true">↗</span></Link>
              <Link className="home-play home-play-secondary" to="/practice">Practice First</Link>
            </div>
          </div>
        </div>

        <div className="showcase" onPointerMove={event => {
          if (event.pointerType === 'mouse' && ready && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const bounds = event.currentTarget.getBoundingClientRect()
            event.currentTarget.style.setProperty('--tilt', ((event.clientX - bounds.left) / bounds.width - .5) * 5 + 'deg')
          }
        }} onPointerLeave={event => event.currentTarget.style.setProperty('--tilt', '0deg')}>
          <div className="showcase-art" aria-hidden="true" onAnimationEnd={event => {
            if (event.target === event.currentTarget && event.animationName === 'reveal-home') setIntroSettled(true)
          }}>
            <div className="showcase-grid"/>
            {ready && <>
              <div className="showcase-stripes"/>
              <span className="showcase-wordmark">TypeBattle</span>
              <div className="showcase-checkers"/>
            </>}
            {ready && <div className="showcase-light">
              {showLaser && <Suspense fallback={null}>
                <LaserFlow color="#a46bff" beamPosition={0.48} surfaceLevel={0.47}
                  intensity={0.45} beamWidth={0.52} flare={0.8} spread={0.95} spill={0}
                  fog={0} dust={0.22} streaks={0.55} dots={0} pulse={0.45} speed={0.42}
                  intro={false} mouseInteraction={false} dpr={0.75} paused={!active || tier === 'low'}/>
              </Suspense>}
            </div>}
            <div className="showcase-orbit"><i/></div>
          </div>
          <Link to="/profile" className="home-top-speed" inert={!ready}
            aria-label={topSpeed ? 'Your top speed, ' + topSpeed + ' WPM' : 'Your top speed, no score yet'}>
            <strong>{topSpeed || '—'} <span>WPM</span></strong>
            <span>Your top speed</span>
          </Link>
          <div ref={product} className={'product' + (tier === 'css' ? ' flat' : '')}>
            {!isDetecting && <KeyboardScene paused={!active} homeView showcaseGlide={showcaseGlide} tier={tier} accentColor={rank?.accentColor || '#9850f4'}
              showEnvironment={false} idleMotion={ready && !matchMedia('(prefers-reduced-motion: reduce)').matches}
              bootMode={!ready} onBootComplete={finishIntro}
              onBootProgress={(value, label) => { setProgress(value); setStage(label || 'Base') }} skipRef={skip}
              pressedKeysRef={pressedKeysRef} onPress={ready ? (code, id) => { press(code, id); if (sound) click() } : undefined}/>}
          </div>
          {ready && <div ref={setStatsHost} className="showcase-stats-slot"/>}
          {!ready && <section className="assembly-status" aria-label="Keyboard intro">
            <span>{isDetecting ? 'Preparing keyboard' : stage}</span>
            <strong>{Math.round(progress * 100)}%</strong>
            <progress aria-label="Keyboard assembly" value={progress} max="1"/>
            <button onClick={skipAssembly}>Skip intro →</button>
          </section>}
        </div>
      </div>

      <div className="home-modes" inert={!ready}>
        <HomeQuickTest active={ready && active} statsHost={statsHost}/>
        <section className="mode-cards" aria-label="Choose a game mode">
          {modes.map(mode => <Link className="mode-card cut-panel" to={mode.to} key={mode.marker}>
            <span className={'mode-icon mode-icon-' + mode.marker} aria-hidden="true"><i/></span>
            <div>
              <h2>{mode.label}</h2>
              <p>{mode.detail}</p>
            </div>
            <span className="mode-arrow" aria-hidden="true">→</span>
          </Link>)}
        </section>
      </div>
      <footer inert={!ready}>
        <Link to="/keyboard-test"><Icon name="keyboard"/>Keyboard lab ↗</Link>
        <div className="home-preferences">
          {tier !== 'css' && <button onClick={() => {
            localStorage.removeItem('typebattle_visited')
            location.reload()
          }}><Icon name="replay"/>Replay intro</button>}
        </div>
      </footer>
    </div>
  </main>
}
