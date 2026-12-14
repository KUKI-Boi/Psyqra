import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import CoachingTip from '../components/CoachingTip'
import { analyzeCoaching } from '../lib/coaching'
import { RESULT_MODES } from '../lib/constants'
import { useAuth } from '../context/useAuth'
import './arena.css'
import './coach.css'

const recentLimit = 8

function CoachReport({ analysis }) {
  const { evidence, recommendation } = analysis
  const typing = 'attempts' in evidence
  const highlights = typing ? [
    ['Accuracy', evidence.accuracy + '%'], ['Key attempts', evidence.attempts], ['Mistakes', evidence.mistakes],
  ] : [
    ['Correct cues', evidence.hits + '/' + evidence.cues], ['Early presses', evidence.early],
    ['Median reaction', evidence.medianReactionMs == null ? '—' : evidence.medianReactionMs + ' ms'],
  ]
  const pair = evidence.slowPair
  return <>
    <div className="coach-plan">
      <small>Training focus</small>
      <h2>{recommendation.title}</h2>
      <p>{recommendation.note}</p>
      <Link className="arena-action" to={recommendation.path}>{recommendation.action} →</Link>
    </div>
    <div className="metrics" aria-label="Measured performance">
      {highlights.map(([label, value]) => <div key={label}><strong>{value}</strong><small>{label}</small></div>)}
    </div>
    {evidence.weakestKeys?.length > 0 && <div className="coach-patterns">
      <h2>Repeated misses</h2>
      <ul>
        {evidence.weakestKeys.map(key => <li key={key.key}>
          <kbd>{key.key}</kbd><span>{key.misses} mistakes in {key.attempts} attempts</span>
        </li>)}
      </ul>
    </div>}
    {pair && <div className="coach-patterns">
      <h2>Slow transition</h2>
      <p><kbd>{pair.pair.toUpperCase().split('').join(' → ')}</kbd> took a median of {pair.medianMs} ms over {pair.samples} transitions. Your usual gap was {pair.typicalMs} ms.</p>
    </div>}
    <CoachingTip analysis={analysis} />
  </>
}

export default function CoachPage() {
  const [mode, setMode] = useState('all')
  const { matchId } = useParams()
  const { state } = useLocation()
  const { history } = useAuth()
  const round = matchId === 'current' ? state?.result : history.find(item => item.id === matchId)
  const rounds = matchId ? (round ? [round] : []) :
    history.filter(item => mode === 'all' || item.mode === mode).slice(0, recentLimit)
  const analysis = analyzeCoaching(rounds)
  const openMode = RESULT_MODES[round?.mode || mode] || RESULT_MODES.practice

  return <main className="arena coach">
    <header><Link to="/">← TypeBattle</Link><Link to="/results">Results</Link><Link to="/profile">Profile</Link></header>
    <section>
      {matchId && <Link className="coach-back" to="/coach">← Recent coaching</Link>}
      <h1>Coach</h1>
      <div className="coach-scope">
        {matchId ? <div>
          {round && <p>{openMode.label} · {round.outcome}{analysis ? ' · 1 round analyzed' : ''}</p>}
        </div> : <>
          <p>{analysis ? analysis.sample + (analysis.sample === 1 ? ' round analyzed' : ' rounds analyzed') + ' from your recent browser history.' :
            'The coach builds a drill from your saved rounds.'}</p>
          <label>Game mode<select value={mode} onChange={event => setMode(event.target.value)}>
            <option value="all">All modes</option>
            {Object.entries(RESULT_MODES).map(([id, config]) => <option key={id} value={id}>{config.label}</option>)}
          </select></label>
        </>}
      </div>
      {analysis ? <CoachReport analysis={analysis} key={matchId || mode} /> : <div className="coach-plan">
        <h2>{matchId && !round ? 'Round unavailable' : 'No recorded attempts yet'}</h2>
        <p>Finish a {openMode.label === 'Practice' ? 'practice' : openMode.label} round to get a training focus.</p>
        <Link className="arena-action" to={openMode.path}>{openMode.again} →</Link>
      </div>}
    </section>
  </main>
}
