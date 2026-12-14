import { useState } from 'react'
import { Link } from 'react-router-dom'
import RecentResults from '../components/RecentResults'
import { useAuth } from '../context/useAuth'
import useKeyboard from '../hooks/useKeyboard'
import { signInWithGoogle, signOutUser } from '../lib/authService'
import { RANKS, RESULT_MODES } from '../lib/constants'
import { profileStats } from '../lib/profileStats'

import KeyboardScene from '../three/LazyKeyboard'
import usePerformanceTier from '../three/usePerformanceTier'
import './arena.css'
import './profile.css'

const measures = {
  wpm: { label: 'Typing speed', unit: ' WPM', step: 20, group: 'typing' },
  accuracy: { label: 'Accuracy', unit: '%', ceiling: 100, group: 'typing' },
  averageMs: { label: 'Average reaction time', unit: ' ms', step: 100, group: 'reflex' },
}

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const metricValue = (value, unit = '') => value == null ? '—' : value + unit

function PerformanceChart({ stats }) {
  const [measure, setMeasure] = useState(() => stats.typing.length ? 'wpm' : 'averageMs')
  const [selectedId, setSelectedId] = useState(null)
  const options = Object.keys(measures).filter(key =>
    stats[measures[key].group].some(round => Number.isFinite(round[key])))
  if (!options.length) return null
  const metric = options.includes(measure) ? measure : options[0]
  const { label, unit, step, ceiling, group } = measures[metric]
  const points = stats[group].filter(round => Number.isFinite(round[metric])).slice(0, 12).reverse()
  const selected = points.find(round => round.id === selectedId) || points.at(-1)
  const max = ceiling || Math.max(step * 2, Math.ceil(Math.max(...points.map(round => round[metric])) / (step * 2)) * step * 2)

  function dateLabel(round) {
    const date = new Date(round.createdAt)
    return Number.isFinite(date.getTime()) ? shortDate.format(date) : 'Date unavailable'
  }

  return <div className="profile-card profile-chart">
    <div className="profile-chart-header">
      <div>
        <h2>Performance trend</h2>
        <small>Up to 12 measured rounds, oldest first</small>
      </div>
      <label>Measure<select value={metric} onChange={event => { setMeasure(event.target.value); setSelectedId(null) }}>
        {options.map(key => <option key={key} value={key}>{measures[key].label}</option>)}
      </select></label>
    </div>
    <div className="profile-plot" role="group" aria-label={label + ' by round'}>
      <div className="profile-axis" aria-hidden="true"><span>{max}</span><span>{max / 2}</span><span>0</span></div>
      <div className="profile-bars">
        {points.map((round, index) => <button key={round.id} type="button"
          aria-label={'Round ' + (index + 1) + ' · ' + dateLabel(round) + ' · ' + (RESULT_MODES[round.mode]?.label || 'Typing') + ' · ' + metricValue(round[metric], unit)}
          aria-pressed={round === selected} onClick={() => setSelectedId(round.id)}>
          <i aria-hidden="true" style={{ '--bar-height': Math.min(100, 100 * round[metric] / max) + '%' }} />
        </button>)}
      </div>
    </div>
    <div className="profile-chart-selection">
      <div>
        <span>{dateLabel(selected)} · {RESULT_MODES[selected.mode]?.label || 'Typing round'}</span>
        <strong>{metricValue(selected[metric], unit)}</strong>
      </div>
      <Link to={'/results/' + selected.id}>View result →</Link>
    </div>
  </div>
}

function ProfileKeyboard({ rank }) {
  const { tier } = usePerformanceTier()
  const { pressedKeysRef } = useKeyboard({ enabled: !!tier })
  return <div className="profile-keyboard" aria-hidden="true">
    {tier && <KeyboardScene className="profile-keyboard-scene" tier={tier} homeView pressedKeysRef={pressedKeysRef}
      accentColor={rank?.accentColor} showEnvironment={false}
      idleMotion={!window.matchMedia('(prefers-reduced-motion: reduce)').matches} />}
  </div>
}

export default function ProfilePage() {
  const { user, userData } = useAuth()
  const [mode, setMode] = useState('all')
  const [accountError, setAccountError] = useState('')
  const [accountPending, setAccountPending] = useState(false)
  const { history, syncStatus } = useAuth()
  const rounds = mode === 'all' ? history : history.filter(round => round.mode === mode)
  const stats = profileStats(rounds)
  const rank = RANKS.find(item => item.name === userData?.rank?.name)
  const name = user?.displayName || (user ? 'TypeBattle player' : 'Guest player')
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  const roundMode = RESULT_MODES[mode] || RESULT_MODES.practice

  async function changeAccount() {
    setAccountError('')
    setAccountPending(true)
    try {
      const response = await (user ? signOutUser() : signInWithGoogle())
      if (response.error) setAccountError(user ? 'Could not sign out. Try again.' : 'Could not sign in with Google. Try again.')
    } finally {
      setAccountPending(false)
    }
  }

  const showReflexHighlights = mode === 'reflex' || (!stats.typing.length && stats.reflex.length > 0)
  const showReflexSummary = stats.hitRate != null && !showReflexHighlights
  const highlights = showReflexHighlights
    ? [['Average reaction', metricValue(stats.averageReaction, ' ms')], ['Fastest reaction', metricValue(stats.fastestReaction, ' ms')], ['Hit rate', metricValue(stats.hitRate, '%')]]
    : [['Average speed', metricValue(stats.averageWpm, ' WPM')], ['Best speed', metricValue(stats.bestWpm, ' WPM')], ['Average accuracy', metricValue(stats.averageAccuracy, '%')]]

  return <main className="arena profile">
    <header>
      <Link to="/">← TypeBattle</Link>
      <Link to="/practice">Practice</Link>
      <Link to="/results">Results</Link>
      <Link to="/coach">Coach</Link>
    </header>
    <section>
      <h1>Profile</h1>
      <div className="profile-card profile-identity" style={{ '--profile-accent': rank?.accentColor || '#9984ff' }}>
        <div className="profile-account">
          <div className="profile-person">
            <div className="profile-avatar" aria-hidden="true">{initials}</div>
            <div className="profile-person-copy">
              <h2>{name}</h2>
              {user?.email && <small>{user.email}</small>}
              {user && rank && <small className="profile-rank">Rank {rank.name} · {userData.rank.elo} Elo</small>}
            </div>
          </div>
          <button className="secondary" disabled={accountPending} onClick={changeAccount}>
            {accountPending ? 'Please wait…' : user ? 'Sign out' : 'Sign in with Google'}
          </button>
          {accountError && <p role="alert">{accountError}</p>}
        </div>
        <ProfileKeyboard rank={user ? rank : undefined} />
      </div>

      <div className="profile-overview">
        <div><h2>Progress</h2><small>{user ? syncStatus : 'Based on your last 20 rounds on this device.'}</small></div>
        <label>Game mode<select value={mode} onChange={event => setMode(event.target.value)}>
          <option value="all">All modes</option>
          {Object.entries(RESULT_MODES).map(([value, config]) => <option key={value} value={value}>{config.label}</option>)}
        </select></label>
      </div>
      {rounds.length ? <>
        <div className="profile-metrics">
          {[['Rounds', rounds.length], ...highlights].map(([label, value]) => <div key={label} className="profile-card">
            <small>{label}</small><strong>{value}</strong>
          </div>)}
        </div>
        <PerformanceChart key={mode} stats={stats} />
        {(stats.winRate != null || showReflexSummary) && <div className="profile-summaries">
          {stats.winRate != null && <div className="profile-card">
            <h2>Duel record</h2>
            <dl>
              <div><dt>Wins</dt><dd>{stats.wins}</dd></div>
              <div><dt>Losses</dt><dd>{stats.losses}</dd></div>
              <div><dt>Draws</dt><dd>{stats.draws}</dd></div>
              <div><dt>Win rate</dt><dd>{metricValue(stats.winRate, '%')}</dd></div>
            </dl>
          </div>}
          {showReflexSummary && <div className="profile-card">
            <h2>Reflex</h2>
            <dl>
              <div><dt>Average</dt><dd>{metricValue(stats.averageReaction, ' ms')}</dd></div>
              <div><dt>Fastest</dt><dd>{metricValue(stats.fastestReaction, ' ms')}</dd></div>
              <div><dt>Hit rate</dt><dd>{metricValue(stats.hitRate, '%')}</dd></div>
            </dl>
          </div>}
        </div>}
        <div className="profile-recent">
          <h2>Recent rounds</h2>
          <RecentResults rounds={rounds} />
        </div>
      </> : <div className="profile-card profile-empty">
        <h2>{mode === 'all' ? 'No rounds yet' : 'No saved rounds in this mode'}</h2>
        <p>Finish a round to see it here.</p>
        <Link className="arena-action" to={roundMode.path}>{mode === 'all' ? 'Start practice' : 'Open ' + roundMode.label} →</Link>
      </div>}
    </section>
  </main>
}
