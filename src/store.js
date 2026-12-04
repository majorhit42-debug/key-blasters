// Pilot profiles, saved in this browser's localStorage.

import { keyInfo } from './keyboard.js'

const KEY = 'keyblasters.v1'

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d && Array.isArray(d.profiles)) return d
  } catch { /* storage blocked or corrupt */ }
  return { profiles: [], current: null }
}

const data = load()

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* storage blocked */ }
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
  save,
}
