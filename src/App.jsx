import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import HomePage from './pages/HomePage'
import BattlePage from './pages/BattlePage'
import MatchmakingPage from './pages/MatchmakingPage'
import ResultsPage from './pages/ResultsPage'
import ReflexPage from './pages/ReflexPage'
import AudioPage from './pages/AudioPage'
import ProfilePage from './pages/ProfilePage'
import KeyboardTestPage from './pages/KeyboardTestPage'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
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
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/matchmaking" element={
          <ProtectedRoute>
            <MatchmakingPage />
          </ProtectedRoute>
        } />
        <Route path="/battle/:matchId" element={
          <ProtectedRoute>
            <BattlePage />
          </ProtectedRoute>
        } />
        <Route path="/results/:matchId" element={
          <ProtectedRoute>
            <ResultsPage />
          </ProtectedRoute>
        } />
        <Route path="/reflex" element={<ReflexPage />} />
        <Route path="/audio" element={<AudioPage />} />
        <Route path="/keyboard-test" element={<KeyboardTestPage />} />
        <Route path="/profile" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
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
      </Routes>
    </BrowserRouter>
  )
}

export default App
