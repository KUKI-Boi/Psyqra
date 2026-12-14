import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeCoaching, coachingDrill } from './coaching.js'

test('repeated key misses lead to a playable drill with the target letter', () => {
  const report = analyzeCoaching([{ mode: 'practice', events: [
    [0, 'r', false], [100, 'r', false], [180, 'r', true], [260, 'i', true],
  ] }])
  assert.equal(report.recommendation.path, '/practice/coach/key/r')
  assert.deepEqual(report.evidence.weakestKeys, [{ key: 'R', attempts: 3, misses: 2 }])
  assert.equal(coachingDrill('key', 'r').text.split(' ').length, 12)
  assert.equal(coachingDrill('key', 'bad-target'), null)
})

test('custom text supplies aggregate accuracy without contributing letters or timings', () => {
  const report = analyzeCoaching([{ mode: 'practice', pack: 'custom',
    events: [[0, 'q', false], [100, 'q', false], [200, 'q', true]],
    passage: 'private test passage',
  }])
  assert.equal(report.evidence.accuracy, 33)
  assert.deepEqual(report.evidence.weakestKeys, [])
  assert.equal(report.evidence.slowPair, null)
  assert.equal(report.recommendation.path, '/practice/coach/accuracy')
  assert.ok(!JSON.stringify(report).includes('private test passage'))
})

test('an established slow transition is measured among successful consecutive letters', () => {
  const events = []
  let time = 0
  for (const key of 'river '.repeat(8)) {
    time += key === 'i' ? 210 : 70
    events.push([time, key, true])
  }
  const report = analyzeCoaching([{ mode: 'practice', events }])
  assert.equal(report.evidence.slowPair.pair, 'ri')
  assert.equal(report.evidence.slowPair.samples, 8)
  assert.equal(report.recommendation.path, '/practice/coach/pair/ri')
  assert.equal(analyzeCoaching([{ mode: 'audio', events }]).evidence.slowPair, null)
})

test('Reflex coaching uses cue outcomes, and rounds without attempts have no report', () => {
  assert.equal(analyzeCoaching([{ mode: 'online', events: [] }]), null)
  const report = analyzeCoaching([{ mode: 'reflex', trials: [
    { outcome: 'early' }, { outcome: 'early' }, { outcome: 'hit', ms: 200 },
  ] }])
  assert.equal(report.recommendation.title, 'Wait for the cue')
  assert.equal(report.evidence.medianReactionMs, 200)
})
