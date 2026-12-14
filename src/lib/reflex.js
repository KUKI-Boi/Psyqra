export const REFLEX_TRIALS = 10
export const REFLEX_KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
export const REFLEX_LEVELS = {
  home: { label: 'Home row', rows: [REFLEX_KEYS[1]], limit: 1500 },
  full: { label: 'Full keyboard', rows: REFLEX_KEYS, limit: 1100 },
}

export function createReflexRound(level) {
  const { rows, limit } = REFLEX_LEVELS[level]
  const keys = rows.join('')
  const cues = []
  for (let index = 0; index < REFLEX_TRIALS; index++) {
    const previous = cues.at(-1)
    const available = previous ? keys.replace(previous.key, '') : keys
    cues.push({
      key: available[Math.floor(Math.random() * available.length)],
      delay: 650 + Math.floor(Math.random() * 1001),
    })
  }
  return { level, limit, cues, index: 0, phase: 'waiting', trials: [] }
}

export function reflexReducer(round, action) {
  if (action.type === 'start') return action.round
  if (action.type === 'stop') return null
  if (!round || action.cue !== round.cues[round.index]) return round

  if (action.type === 'show' && round.phase === 'waiting') {
    return { ...round, phase: 'cue' }
  }
  if (action.type === 'next' && round.phase === 'feedback') {
    if (round.trials.length === round.cues.length) return { ...round, phase: 'finished' }
    return { ...round, phase: 'waiting', index: round.index + 1 }
  }
  if (round.phase !== 'waiting' && round.phase !== 'cue') return round
  if (action.type !== 'key' && action.type !== 'timeout') return round

  const { key } = action.cue
  let trial
  if (action.type === 'timeout' || action.elapsed >= round.limit) {
    trial = { key, outcome: 'miss' }
  } else if (round.phase === 'waiting' || action.elapsed < 0) {
    trial = { key, outcome: 'early' }
  } else {
    trial = { key, outcome: action.key === key ? 'hit' : 'wrong', ms: Math.round(action.elapsed) }
  }
  return { ...round, phase: 'feedback', trials: [...round.trials, trial] }
}

export function summarizeReflex(trials) {
  const hits = trials.filter(trial => trial.outcome === 'hit').map(trial => trial.ms)
  return {
    hits: hits.length,
    averageMs: hits.length ? Math.round(hits.reduce((sum, ms) => sum + ms, 0) / hits.length) : null,
    fastestMs: hits.length ? Math.min(...hits) : null,
  }
}
