import { LESSONS, ALL_KEYS } from './lessons.js'

export const RANKS = [
  { wpm: 0, name: 'CADET' },
  { wpm: 10, name: 'ENSIGN' },
  { wpm: 20, name: 'LIEUTENANT' },
  { wpm: 30, name: 'COMMANDER' },
  { wpm: 40, name: 'CAPTAIN' },
  { wpm: 55, name: 'ADMIRAL' },
  { wpm: 75, name: 'STAR LEGEND' },
]

export const SHIP_COLORS = [
  '#55ffff', '#ff55ff', '#55ff55', '#ffff55', '#ff5555',
  '#5555ff', '#ff8800', '#ffffff', '#00aaaa', '#aa55ff',
]

// XP for everything a pilot does. It drives the leaderboard.
export const XP = {
  lesson: (stars) => (stars ? 10 + 5 * stars : 2),
  practice: 5,
  speed: (wpm) => Math.max(1, wpm),
  arcade: (score) => 5 + Math.floor(score / 100),
  chapter: (first) => (first ? 40 : 10),
  korok: 25,
}

// Rank comes from the Warp Speed Test only; lesson drills like "fff jjj" run fast and would inflate it.
export function bestWpm(p) {
  return p.speedBest || 0
}

export function rankOf(p) {
  const wpm = bestWpm(p)
  let i = 0
  RANKS.forEach((r, j) => { if (wpm >= r.wpm) i = j })
  return { ...RANKS[i], index: i, next: RANKS[i + 1] || null, wpm }
}

export function isUnlocked(p, i) {
  return p.type === 'ace' || i === 0 || (p.lessons[i - 1]?.stars || 0) > 0
}

export function totalStars(p) {
  return Object.values(p.lessons).reduce((a, l) => a + (l.stars || 0), 0)
}

export function nextMission(p) {
  for (let i = 0; i < LESSONS.length; i++) {
    if (!(p.lessons[i]?.stars > 0)) return isUnlocked(p, i) ? i : -1
  }
  return -1
}

export function knownKeys(p) {
  if (p.type === 'ace') return new Set(ALL_KEYS)
  const s = new Set('asdfjkl;')
  LESSONS.forEach((L, i) => {
    if (p.lessons[i]?.stars > 0) for (const c of L.keys) s.add(c)
  })
  return s
}

export function weakKeys(p, n = 5) {
  return Object.entries(p.keyStats)
    .filter(([, [h, m]]) => h + m >= 8 && m / (h + m) > 0.04)
    .map(([k, [h, m]]) => ({ k, rate: m / (h + m) }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, n)
}

export function starsFor(acc, wpm, type) {
  if (acc < 90) return 0
  if (acc >= 97 && wpm >= (type === 'ace' ? 30 : 12)) return 3
  return acc >= 94 ? 2 : 1
}
