// Online leaderboard: syncs pilots to /api/board under a shared crew code.
// Everyone in the family types the same crew code once per browser.

import { store } from './store.js'
import { totalStars } from './progress.js'

const CREW_KEY = 'keyblasters.crew'
const THROTTLE = 45_000 // at most one upload per pilot this often (Blob ops are limited)

let crew = null
try { crew = localStorage.getItem(CREW_KEY) } catch { /* storage blocked */ }

const lastSent = {} // pilot id -> JSON last uploaded
const lastTime = {}
const timers = {}

export function summary(p) {
  return {
    id: p.id, name: p.name, color: p.color, skin: p.skin || null, type: p.type,
    xp: p.xp || 0,
    speedBest: p.speedBest || 0,
    stars: totalStars(p),
    arcadeHigh: p.arcadeHigh || 0,
    arcadeWave: p.arcadeWave || 0,
    chapters: (p.story?.done || []).length,
    koroks: (p.koroks || []).length,
    log: p.log || [],
  }
}

async function send(p, { keepalive = false } = {}) {
  if (!crew) return false
  const body = JSON.stringify({ crew, pilot: summary(p) })
  if (lastSent[p.id] === body) return true
  try {
    const r = await fetch('/api/board', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive })
    if (r.ok) { lastSent[p.id] = body; lastTime[p.id] = Date.now() }
    return r.ok
  } catch { return false }
}

// Called on every save. Uploads the current pilot, throttled.
function schedule() {
  const p = store.current()
  if (!crew || !p || timers[p.id]) return
  const wait = Math.max(2000, THROTTLE - (Date.now() - (lastTime[p.id] || 0)))
  timers[p.id] = setTimeout(() => { delete timers[p.id]; send(p) }, wait)
}

function flushAll(opts) {
  for (const id of Object.keys(timers)) {
    clearTimeout(timers[id])
    delete timers[id]
    const p = store.profiles.find((q) => q.id === id)
    if (p) send(p, opts)
  }
}

store.onSave = schedule
addEventListener('pagehide', () => flushAll({ keepalive: true }))
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll({ keepalive: true }) })

export const board = {
  get crew() { return crew },
  setCrew(c) {
    crew = c ? c.toLowerCase() : null
    try { c ? localStorage.setItem(CREW_KEY, crew) : localStorage.removeItem(CREW_KEY) } catch { /* storage blocked */ }
    for (const k of Object.keys(lastSent)) delete lastSent[k]
  },
  // Upload every pilot in this browser, then download the whole crew.
  async load() {
    for (const id of Object.keys(timers)) { clearTimeout(timers[id]); delete timers[id] }
    await Promise.all(store.profiles.map((p) => send(p)))
    const r = await fetch(`/api/board?crew=${encodeURIComponent(crew)}`)
    if (!r.ok) throw new Error('board ' + r.status)
    return (await r.json()).pilots || []
  },
}

// One pilot can play on several computers: same name in the same crew counts as one person.
export function mergeByName(pilots) {
  const by = {}
  for (const p of pilots) {
    const m = by[p.name]
    if (!m) { by[p.name] = { ...p, log: [...(p.log || [])] }; continue }
    const newer = (p.updated || 0) > (m.updated || 0)
    if (newer) Object.assign(m, { color: p.color, skin: p.skin, type: p.type, updated: p.updated })
    m.xp += p.xp
    m.log.push(...(p.log || []))
    for (const k of ['speedBest', 'stars', 'arcadeHigh', 'arcadeWave', 'chapters', 'koroks']) m[k] = Math.max(m[k], p[k])
  }
  const out = Object.values(by)
  for (const m of out) m.log.sort((a, b) => a.at - b.at)
  return out.sort((a, b) => b.xp - a.xp)
}
