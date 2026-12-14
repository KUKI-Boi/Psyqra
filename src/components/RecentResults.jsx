import { Link } from 'react-router-dom'
import { RESULT_MODES } from '../lib/constants'
import '../pages/results.css'

export default function RecentResults({ rounds }) {
  return <ul className="result-history">
    {rounds.map(round => {
      const date = new Date(round.createdAt)
      const summary = round.mode === 'reflex'
        ? `${round.hits}/${round.trials.length} · ${round.averageMs == null ? '—' : round.averageMs + ' ms'}`
        : `${round.wpm} WPM · ${round.accuracy}%`
      return <li key={round.id}>
        <Link to={'/results/' + round.id}>
          <span><b>{round.outcome}</b><small>{RESULT_MODES[round.mode]?.label || 'Typing round'}</small></span>
          <span className="result-history-stats">{summary}</span>
          {Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()}>{date.toLocaleDateString()}</time>}
          <span className="result-history-arrow" aria-hidden="true">→</span>
        </Link>
      </li>
    })}
  </ul>
}
