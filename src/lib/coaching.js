import { packs } from './typingEngine.js'

const practiceWords = [...new Set(Object.values(packs).flatMap(pack => pack.split(' ')))]
const accuracyWords = 'house light water quiet chair dream road open garden river table bridge'.split(' ')
const rhythmWords = 'go up run sun win key tap fox jet zip mix row'.split(' ')
const median = values => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const midpoint = Math.floor(sorted.length / 2)
  return Math.round((sorted[midpoint] + sorted[Math.ceil(sorted.length / 2) - 1]) / 2)
}

export function coachingDrill(kind, target) {
  if (kind === 'accuracy') return { label: 'Clean keystrokes', text: accuracyWords.join(' ') }
  if (kind === 'rhythm') return { label: 'Even rhythm', text: rhythmWords.join(' ') }
  if (kind === 'space') return { label: 'Word breaks', text: rhythmWords.join(' ') }
  if (kind !== 'key' && kind !== 'pair') return null
  if (!(kind === 'key' ? /^[a-z]$/ : /^[a-z]{2}$/).test(target ?? '')) return null
  const focus = practiceWords.filter(word => word.includes(target))
  if (!focus.length) return null
  const words = Array.from({ length: 6 }, (_, i) => [focus[i % focus.length], accuracyWords[i]])
  return { label: kind === 'key' ? target.toUpperCase() + ' key' : target.toUpperCase().split('').join(' → '), text: words.flat().join(' ') }
}

function displayKey(key) {
  return key === ' ' ? 'Space' : key.toUpperCase()
}

function plan(kind, title, note, target) {
  const path = '/practice/coach/' + kind + (target ? '/' + target : '')
  return { title, note, path, action: 'Start focused drill' }
}

function reflexAdvice(rounds) {
  const trials = rounds.flatMap(round => Array.isArray(round.trials) ? round.trials : [])
  if (!trials.length) return null
  const hits = trials.filter(trial => trial.outcome === 'hit')
  const early = trials.filter(trial => trial.outcome === 'early').length
  const misses = trials.filter(trial => trial.outcome === 'miss').length
  const wrong = trials.filter(trial => trial.outcome === 'wrong').length
  let title = 'Repeat a clean Reflex round'
  let note = 'Keep your hands relaxed. Aim for the same hit rate before trying to shorten your reaction time.'
  if (early >= Math.max(2, misses, wrong)) {
    title = 'Wait for the cue'
    note = 'Rest your fingers on the home row. Press only after the letter appears and aim for zero early presses.'
  } else if (misses > 0 || wrong > 0) {
    title = 'Find the key before speeding up'
    note = 'Use the Home row key set for one round. Aim for more correct cues, even if you take longer to respond.'
  }
  return {
    sample: rounds.length,
    evidence: {
      cues: trials.length, hits: hits.length, early, wrong, misses,
      medianReactionMs: median(hits.map(trial => trial.ms).filter(Number.isFinite)),
    },
    recommendation: { title, note, path: '/reflex', action: 'Start Reflex' },
  }
}

export function analyzeCoaching(rounds) {
  const typing = rounds.filter(round => round.mode !== 'reflex' &&
    Array.isArray(round.events) && round.events.some(event => Array.isArray(event) && typeof event[2] === 'boolean'))
  if (!typing.length) return reflexAdvice(rounds.filter(round => round.mode === 'reflex'))

  const keys = new Map()
  const gaps = new Map()
  const intervals = []
  let attempts = 0
  let mistakes = 0
  for (const round of typing) {
    let previous = null
    round.events.forEach((event, index) => {
      if (!Array.isArray(event)) { previous = null; return }
      const [time, expected, correct] = event
      if (typeof correct !== 'boolean') { previous = null; return }
      attempts++
      if (!correct) mistakes++
      // Custom practice keeps its aggregate score but contributes no letters.
      if (round.pack === 'custom') return
      const key = typeof expected === 'string' ? expected.toLowerCase() : ''
      if (!/^[a-z ]$/.test(key)) { previous = null; return }
      const count = keys.get(key) || { key, attempts: 0, misses: 0 }
      count.attempts++
      if (!correct) count.misses++
      keys.set(key, count)
      if (index === round.sudden?.firstEvent) previous = null
      if (!correct || key === ' ' || !Number.isFinite(time) || round.mode === 'audio') {
        previous = null
        return
      }
      const gap = previous ? time - previous.time : 0
      if (gap >= 25 && gap <= 1500) {
        intervals.push(gap)
        const pair = previous.key + key
        if (!gaps.has(pair)) gaps.set(pair, [])
        gaps.get(pair).push(gap)
      }
      previous = { key, time }
    })
  }

  const accuracy = Math.round(100 * (attempts - mistakes) / attempts)
  const weakestKeys = [...keys.values()]
    .filter(entry => entry.attempts >= 3 && entry.misses >= 2 && entry.misses / entry.attempts >= 0.15)
    .sort((a, b) => b.misses - a.misses || b.misses / b.attempts - a.misses / a.attempts)
    .slice(0, 3)
  const typicalGap = intervals.length >= 20 ? median(intervals) : null
  const slowPair = typicalGap == null ? null : [...gaps]
    .filter(([pair, samples]) => samples.length >= 4 && coachingDrill('pair', pair))
    .map(([pair, samples]) => ({ pair, samples: samples.length, medianMs: median(samples), typicalMs: typicalGap }))
    .filter(entry => entry.medianMs >= 1.5 * typicalGap && entry.medianMs >= typicalGap + 50)
    .sort((a, b) => b.medianMs - a.medianMs || b.samples - a.samples)[0] || null

  const focus = weakestKeys[0]?.key
  let recommendation
  if (focus === ' ') {
    recommendation = plan('space', 'Clean up word breaks', 'Finish each word, tap Space once, then begin the next. Aim to reduce missed spaces in this short drill.')
  } else if (focus && coachingDrill('key', focus)) {
    recommendation = plan('key', 'Build accuracy on ' + displayKey(focus),
      'Type the words at a comfortable pace. Slow down just before ' + displayKey(focus) + ' and try to finish with fewer misses on that key.', focus)
  } else if (accuracy < 95) {
    recommendation = plan('accuracy', 'Build accuracy first',
      'Try an untimed drill with short words. Slow down enough to finish with fewer errors, then bring your speed back up.')
  } else if (slowPair) {
    recommendation = plan('pair', 'Smooth the ' + slowPair.pair.toUpperCase().split('').join(' → ') + ' transition',
      'Type the two letters at an even pace inside whole words. Keep your accuracy steady as the pause gets shorter.', slowPair.pair)
  } else {
    recommendation = plan('rhythm', 'Keep an even rhythm',
      'Try a short drill at a pace you can hold through the final word. Compare your accuracy on the next run.')
  }

  return {
    sample: typing.length,
    evidence: { attempts, mistakes, accuracy, weakestKeys: weakestKeys.map(entry => ({ ...entry, key: displayKey(entry.key) })), slowPair },
    recommendation,
  }
}
