const GUEST_MATCHES_KEY = 'typebattle_guest_matches'
const MAX_GUEST_MATCHES = 3

export const saveGuestMatch = (matchData) => {
  const existing = getGuestMatches()
  const updated = [matchData, ...existing].slice(0, MAX_GUEST_MATCHES)
  localStorage.setItem(GUEST_MATCHES_KEY, JSON.stringify(updated))
}

export const getGuestMatches = () => {
  try {
    const data = localStorage.getItem(GUEST_MATCHES_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export const clearGuestMatches = () => {
  localStorage.removeItem(GUEST_MATCHES_KEY)
}

export const getGuestMatchCount = () => {
  return getGuestMatches().length
}
