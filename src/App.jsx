import PixelSwap from './components/PixelSwap'
import SplashCursor from './components/SplashCursor'
import { useSyncExternalStore } from 'react'
import { BrowserRouter, Link, Route } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import HomePage from './pages/HomePage'
import BattlePage from './pages/BattlePage'
import MatchmakingPage from './pages/MatchmakingPage'
import LeaderboardPage from './pages/LeaderboardPage'
import ResultsPage from './pages/ResultsPage'
import ReflexPage from './pages/ReflexPage'
import AudioPage from './pages/AudioPage'
import ProfilePage from './pages/ProfilePage'
import CoachPage from './pages/CoachPage'
import KeyboardTestPage from './pages/KeyboardTestPage'
import ProtectedRoute from './components/ProtectedRoute'
import './pages/section-backgrounds.css'

const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
const subscribeMotion = notify => {
  motion.addEventListener('change', notify)
  return () => motion.removeEventListener('change', notify)
}
const allowsMotion = () => motion.matches
const cursorColors = ['#8874ff', '#a38afb', '#638cca']

function App() {
  const showCursor = useSyncExternalStore(subscribeMotion, allowsMotion)
  const { loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-void)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          color: 'var(--color-text-muted)',
          letterSpacing: '0.2em'
        }}>
          INITIALIZING...
        </p>
      </div>
    )
  }

  return (
    <BrowserRouter>
      {showCursor && <SplashCursor colors={cursorColors} rainbow={false} quality="low"
        intro={false} size={0.6} intensity={0.42} force={0.55} swirl={1.5}
        trail={0.55} momentum={0.65} style={{opacity:0.55}} />}
      <PixelSwap renderHome={active => <HomePage active={active}/>}>
        <Route path="/matchmaking" element={<MatchmakingPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/practice" element={<BattlePage key="practice" battle={false}/>} />
        <Route path="/practice/coach/:kind/:target?" element={<BattlePage key="coach-practice" battle={false}/>} />
        <Route path="/battle/bot" element={<BattlePage key="bot"/>} />
        <Route path="/battle/:matchId" element={
          <ProtectedRoute>
            <p>This match is unavailable. <Link to="/battle/bot">Play a bot duel</Link></p>
          </ProtectedRoute>
        } />
        <Route path="/results/:matchId?" element={<ResultsPage />} />
        <Route path="/coach/:matchId?" element={<CoachPage />} />
        <Route path="/reflex" element={<ReflexPage />} />
        <Route path="/audio" element={<AudioPage />} />
        <Route path="/keyboard-test" element={<KeyboardTestPage />} />
        <Route path="/profile" element={
          <ProfilePage />
        } />
        <Route path="*" element={
          <div style={{
            minHeight: '100vh',
            background: 'var(--color-void)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--color-text-muted)',
            letterSpacing: '0.15em'
          }}>
            404 — PAGE NOT FOUND
          </div>
        } />
      </PixelSwap>
    </BrowserRouter>
  )
}

export default App
