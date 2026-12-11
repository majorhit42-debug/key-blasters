// Shared leaderboard. Each pilot is one private blob at crews/<crew>/<pilotId>.json,
// written only by that pilot's browser, so two players never overwrite each other.

import { put, list, get } from '@vercel/blob'

const CREW = /^[a-z0-9]{3,16}$/
const ID = /^[a-z0-9]{4,24}$/
const COLOR = /^#[0-9a-f]{6}$/i
const SKINS = ['ladybug', 'catnoir', 'bey', 'cricket']
const KINDS = ['start', 'lesson', 'practice', 'secret', 'speed', 'arcade', 'chapter', 'korok']
const MAX_BODY = 100_000

const int = (v, max = 1e9) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)))
const bad = (msg, status = 400) => Response.json({ error: msg }, { status })

function clean(b) {
  const crew = String(b.crew || '').toLowerCase()
  const p = b.pilot || {}
  const id = String(p.id || '')
  const name = String(p.name || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 10)
  if (!CREW.test(crew) || !ID.test(id) || !name) return null
  const log = (Array.isArray(p.log) ? p.log : []).slice(-400)
    .filter((e) => e && KINDS.includes(e.k))
    .map((e) => ({ at: int(e.at, 4e12), k: e.k, xp: int(e.xp, 10000), ...(e.wpm != null ? { wpm: int(e.wpm, 300) } : {}) }))
  return {
    crew,
    pilot: {
      id, name,
      color: COLOR.test(p.color) ? p.color : '#55ffff',
      skin: SKINS.includes(p.skin) ? p.skin : null,
      type: p.type === 'ace' ? 'ace' : 'cadet',
      xp: int(p.xp),
      speedBest: int(p.speedBest, 300),
      stars: int(p.stars, 1000),
      arcadeHigh: int(p.arcadeHigh),
      arcadeWave: int(p.arcadeWave, 10000),
      chapters: int(p.chapters, 100),
      koroks: int(p.koroks, 100),
      log,
      updated: Date.now(),
    },
  }
}

export async function GET(req) {
  const crew = (new URL(req.url).searchParams.get('crew') || '').toLowerCase()
  if (!CREW.test(crew)) return bad('bad crew code')
  const { blobs } = await list({ prefix: `crews/${crew}/`, limit: 200 })
  const pilots = await Promise.all(blobs.map(async (b) => {
    try {
      const r = await get(b.pathname, { access: 'private', useCache: false })
      return r ? JSON.parse(await new Response(r.stream).text()) : null
    } catch { return null }
  }))
  return Response.json({ pilots: pilots.filter(Boolean) }, { headers: { 'cache-control': 'no-store' } })
}

export async function POST(req) {
  const text = await req.text()
  if (text.length > MAX_BODY) return bad('too big', 413)
  let body
  try { body = JSON.parse(text) } catch { return bad('bad json') }
  const c = clean(body)
  if (!c) return bad('bad pilot')
  await put(`crews/${c.crew}/${c.pilot.id}.json`, JSON.stringify(c.pilot), {
    access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
  })
  return Response.json({ ok: true })
}
