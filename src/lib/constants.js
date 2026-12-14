export const RANKS = [
  { name: 'INIT',    elo: 0,    accentColor: '#7C6EF7' },
  { name: 'SYNC',    elo: 200,  accentColor: '#9D8EF9' },
  { name: 'FLOW',    elo: 400,  accentColor: '#A78BFA' },
  { name: 'PULSE',   elo: 600,  accentColor: '#C084FC' },
  { name: 'SURGE',   elo: 800,  accentColor: '#E879F9' },
  { name: 'APEX',    elo: 1000, accentColor: '#FB923C' },
  { name: 'PHANTOM', elo: 1200, accentColor: '#FFFFFF' },
]

export const PERSONALITIES = [
  'Precision Typist',
  'Speed Sprinter', 
  'Reactive Thinker'
]

export const TEXT_PACKS = [
  { id: 'common',    label: 'Common',    audioEnabled: true  },
  { id: 'literary',  label: 'Literary',  audioEnabled: true  },
  { id: 'technical', label: 'Technical', audioEnabled: false },
  { id: 'speed',     label: 'Speed',     audioEnabled: true  },
  { id: 'endurance', label: 'Endurance', audioEnabled: true  },
]

export const RESULT_MODES = {
  practice: { label: 'Practice', path: '/practice', again: 'Practice again' },
  battle: { label: 'Bot duel', path: '/battle/bot', again: 'Battle the bot' },
  online: { label: 'Online duel', path: '/matchmaking', again: 'Find a new opponent' },
  reflex: { label: 'Reflex', path: '/reflex', again: 'Play Reflex again' },
  audio: { label: 'Audio', path: '/audio', again: 'Play Audio again' },
}

export const PERFORMANCE_TIERS = {
  HIGH: 'high',
  LOW:  'low',
  CSS:  'css'
}

export const HEALTH = {
  INITIAL: 100,
  ERROR_BUFFER: 2,
  STREAK_RECOVERY: 8,
  STREAK_THRESHOLD: 10,
  SUDDEN_DEATH_THRESHOLD: 5
}

export const MATCHMAKING = {
  INITIAL_SEARCH_RADIUS_MS: 8000,
  PING_WARNING_MS: 250,
  PING_MAX_MS: 400
}

export const ROUTES = {
  HOME:        '/',
  MATCHMAKING: '/matchmaking',
  BATTLE:      '/battle/:matchId',
  RESULTS:     '/results/:matchId',
  REFLEX:      '/reflex',
  AUDIO:       '/audio',
  PROFILE:     '/profile'
}
