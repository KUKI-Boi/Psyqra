const mean = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null
const isMeasuredTyping = round => round.mode !== 'reflex' &&
  (Array.isArray(round.events) ? round.events.length > 0 : round.wpm > 0 || round.elapsed > 0)

export function profileStats(rounds) {
  const typing = rounds.filter(isMeasuredTyping)
  const reflex = rounds.filter(round => round.mode === 'reflex')
  const battles = rounds.filter(round => round.mode === 'battle' || round.mode === 'online')
  const speeds = typing.map(round => round.wpm).filter(Number.isFinite)
  const accuracies = typing.map(round => round.accuracy).filter(Number.isFinite)
  const trials = reflex.flatMap(round => round.trials || [])
  const hits = trials.filter(trial => trial.outcome === 'hit')
  const reactions = hits.map(trial => trial.ms).filter(Number.isFinite)
  const wins = battles.filter(round => round.outcome === 'Victory').length
  const losses = battles.filter(round => round.outcome === 'Defeat').length
  const draws = battles.filter(round => round.outcome === 'Draw').length
  const decided = wins + losses + draws

  return {
    typing,
    reflex,
    averageWpm: mean(speeds),
    bestWpm: speeds.length ? Math.max(...speeds) : null,
    averageAccuracy: mean(accuracies),
    averageReaction: mean(reactions),
    fastestReaction: reactions.length ? Math.min(...reactions) : null,
    hitRate: trials.length ? Math.round(100 * hits.length / trials.length) : null,
    wins, losses, draws,
    winRate: decided ? Math.round(100 * wins / decided) : null,
  }
}
