// Pilot profiles, saved in this browser's localStorage.

import { keyInfo } from './keyboard.js'
import { XP } from './progress.js'

const KEY = 'keyblasters.v1'

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d && Array.isArray(d.profiles)) return d
  } catch { /* storage blocked or corrupt */ }
  return { profiles: [], current: null }
}

const data = load()
data.profiles.forEach(migrate)

// Pilots made before XP existed get XP for what they had already done,
// and their speed tests become the first points on the leaderboard chart.
function migrate(p) {
  if (p.xp != null) return
  p.log = []
  let rest = Object.values(p.lessons || {}).reduce((a, l) => a + (l.stars ? 10 + 5 * l.stars : 0), 0)
  rest += (p.koroks || []).length * XP.korok
  if (p.arcadeHigh) rest += XP.arcade(p.arcadeHigh)
  if (rest) p.log.push({ at: p.created || Date.now(), k: 'start', xp: rest })
  for (const h of p.speedHistory || []) p.log.push({ at: h.at, k: 'speed', xp: XP.speed(h.wpm), wpm: h.wpm })
  p.log.sort((a, b) => a.at - b.at)
  p.xp = p.log.reduce((a, e) => a + e.xp, 0)
}

let onSave = null

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* storage blocked */ }
  onSave?.()
}

export const store = {
  get profiles() { return data.profiles },
  current() { return data.profiles.find((p) => p.id === data.current) || null },
  select(id) { data.current = id; save() },
  create({ name, type, color }) {
    const p = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name, type, color,
      lessons: {},
      arcadeHigh: 0,
      arcadeWave: 0,
      speedBest: 0,
      speedDur: 60,
      speedHistory: [],
      keyStats: {}, // base key -> [hits, misses]
      xp: 0,
      log: [], // { at, k: kind, xp, wpm? }: the points on the leaderboard chart
      story: { done: [] },
      created: Date.now(),
    }
    data.profiles.push(p)
    data.current = p.id
    save()
    return p
  },
  remove(id) {
    data.profiles = data.profiles.filter((p) => p.id !== id)
    if (data.current === id) data.current = null
    save()
  },
  // Call store.save() once the session ends; this only updates memory.
  recordKey(p, ch, ok) {
    const b = keyInfo(ch).base
    if (b === ' ') return
    const s = p.keyStats[b] || (p.keyStats[b] = [0, 0])
    s[ok ? 0 : 1]++
  },
  // Earn XP for something the pilot did. Saves, which also syncs the leaderboard.
  earn(p, kind, xp, extra = {}) {
    xp = Math.max(0, Math.round(xp))
    if (!xp) return 0
    p.xp = (p.xp || 0) + xp
    p.log = [...(p.log || []), { at: Date.now(), k: kind, xp, ...extra }].slice(-400)
    save()
    return xp
  },
  setColor(p, color) {
    p.color = color
    p.skin = null
    save()
  },
  set onSave(fn) { onSave = fn },
  save,
}
