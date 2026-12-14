const GUEST_MATCHES_KEY = 'typebattle_guest_matches'
const BEST_SPEED_PREFIX = 'typebattle_best_speed:'
const RESULTS_CHANGED = 'typebattle-results-changed'
export const pendingPrefix = uid => 'typebattle_pending:' + encodeURIComponent(uid) + ':'
const MAX_GUEST_MATCHES = 20

const validSpeed = value => Number.isFinite(value) && value > 0 ? value : 0
const speedKey = playerId => BEST_SPEED_PREFIX + (playerId ?? '')

function bestRecordedSpeed(matches, playerId) {
  return Math.max(0, ...matches
    .filter(match => (match.playerId ?? null) === playerId && match.mode !== 'reflex' &&
      (!Array.isArray(match.events) || match.events.length > 0))
    .map(match => validSpeed(match.wpm)))
}

export function getPersonalBest(playerId = null) {
  try {
    const keptBest = validSpeed(Number(localStorage.getItem(speedKey(playerId))))
    return Math.max(keptBest, bestRecordedSpeed(getGuestMatches(), playerId))
  } catch {
    return 0
  }
}

export function subscribeToPersonalBest(callback) {
  const onStorage = event => {
    if (!event.key || event.key === GUEST_MATCHES_KEY || event.key.startsWith(BEST_SPEED_PREFIX)) callback()
  }
  window.addEventListener(RESULTS_CHANGED, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(RESULTS_CHANGED, callback)
    window.removeEventListener('storage', onStorage)
  }
}

export const saveGuestMatch = (matchData, playerId = null) => {
  const existing = getGuestMatches()
  const id = Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(36)).join('-')
  const saved = { ...matchData, id, playerId }
  const updated = [saved, ...existing].slice(0, MAX_GUEST_MATCHES)
  const evicted = existing.slice(MAX_GUEST_MATCHES - 1)
  // Save records separately so a personal best survives the rolling replay history.
  for (const owner of new Set([playerId, ...evicted.map(match => match.playerId ?? null)])) {
    const key = speedKey(owner)
    const previous = validSpeed(Number(localStorage.getItem(key)))
    const best = Math.max(previous, bestRecordedSpeed([saved, ...existing], owner))
    if (best > previous) {
      try { localStorage.setItem(key, String(best)) } catch { /* The round can still be saved. */ }
    }
  }
  if (playerId) localStorage.setItem(pendingPrefix(playerId) + id, JSON.stringify(saved))
  localStorage.setItem(GUEST_MATCHES_KEY, JSON.stringify(updated))
  window.dispatchEvent(new Event(RESULTS_CHANGED))
  return saved
}

export const getGuestMatches = () => {
  try {
    const data = localStorage.getItem(GUEST_MATCHES_KEY)
    const matches = data ? JSON.parse(data) : []
    if (!Array.isArray(matches)) return []
    return matches.filter(match => match && typeof match === 'object').map((match, index) => ({
      ...match,
      id: match.id || 'previous-' + (match.createdAt || 0) + '-' + index,
    }))
  } catch {
    return []
  }
}

export const clearGuestMatches = () => {
  localStorage.removeItem(GUEST_MATCHES_KEY)
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(BEST_SPEED_PREFIX)) localStorage.removeItem(key)
  }
  window.dispatchEvent(new Event(RESULTS_CHANGED))
}

export const getGuestMatchCount = () => {
  return getGuestMatches().length
}
