export function recordRound(round, { elapsed = round.elapsed, mask = false } = {}) {
  return {
    elapsed: Math.round(elapsed),
    wpm: elapsed > 0 ? Math.round(round.correct * 12000 / elapsed) : 0,
    accuracy: round.events.length ? Math.round(100 * round.correct / round.events.length) : 100,
    errors: round.errors,
    hp: round.battle ? round.hp : undefined,
    opponentHp: round.battle ? round.botHp : undefined,
    passage: mask ? '•'.repeat(round.initialText.length) : round.initialText,
    events: mask ? round.events.map(([time, , correct]) => [time, '', correct]) : round.events,
    sudden: round.sudden ? {
      time: Math.round(round.suddenStart),
      firstEvent: round.suddenEventIndex,
    } : undefined,
  }
}

export function replayFrame(recording, time) {
  const { events = [], sudden } = recording
  const suddenDeath = Boolean(sudden && time >= sudden.time)
  const passage = suddenDeath ? 'strike' : recording.passage ??
    events.filter(([, , correct]) => correct).map(([, expected]) => expected || '•').join('')
  let index = 0
  let errors = 0
  let wrong = false

  for (let i = 0; i < events.length && events[i][0] <= time; i++) {
    const [, , correct] = events[i]
    if (!correct) errors++
    if (suddenDeath && i < sudden.firstEvent) continue
    if (correct) index++
    wrong = !correct
  }
  return { passage, index, errors, wrong, suddenDeath }
}
