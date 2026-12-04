// Chiptune sound effects and music, all synthesized with WebAudio (no sound files).

const MUTE_KEY = 'keyblasters.muted'
let ctx = null
let master = null
let muted = false
try { muted = localStorage.getItem(MUTE_KEY) === '1' } catch { /* storage blocked */ }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.22
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, dur, type = 'square', vol = 0.3, when = 0, slideTo = null) {
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + Math.max(0, when)
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

let noiseBuf = null
function noise(dur, vol = 0.4, when = 0) {
  const c = ac()
  if (!c || muted) return
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = c.currentTime + when
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.setValueAtTime(3000, t)
  f.frequency.exponentialRampToValueAtTime(100, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  src.connect(f)
  f.connect(g)
  g.connect(master)
  src.start(t)
  src.stop(t + dur)
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)

export const sfx = {
  key() { tone(1200, 0.03, 'square', 0.08) },
  error() { tone(110, 0.18, 'sawtooth', 0.22) },
  move() { tone(520, 0.03, 'square', 0.1) },
  select() { tone(660, 0.06, 'square', 0.18); tone(990, 0.1, 'square', 0.18, 0.06) },
  back() { tone(500, 0.06, 'square', 0.15); tone(330, 0.1, 'square', 0.15, 0.06) },
  blip() { tone(1800, 0.015, 'square', 0.03) },
  laser() { tone(1600, 0.12, 'square', 0.12, 0, 300) },
  zap() { tone(2400, 0.04, 'square', 0.06, 0, 1200) },
  boom() { noise(0.45, 0.45) },
  bigBoom() { noise(0.9, 0.6); tone(90, 0.6, 'triangle', 0.4, 0, 30) },
  hurt() { tone(220, 0.35, 'sawtooth', 0.3, 0, 50); noise(0.3, 0.3) },
  star(i = 0) { const base = [72, 76, 79][i] || 79; tone(midi(base), 0.12, 'square', 0.2); tone(midi(base + 12), 0.2, 'square', 0.15, 0.1) },
  levelUp() { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(midi(n), 0.1, 'square', 0.16, i * 0.07)) },
  fanfare() { [[67, 0], [67, 0.12], [67, 0.24], [72, 0.36], [76, 0.6], [79, 0.84]].forEach(([n, t]) => tone(midi(n), 0.22, 'square', 0.18, t)) },
  fail() { [67, 63, 60, 55].forEach((n, i) => tone(midi(n), 0.2, 'triangle', 0.3, i * 0.18)) },
  korok() { [84, 88, 91, 96].forEach((n, i) => tone(midi(n), 0.09, 'triangle', 0.3, i * 0.06)); tone(midi(103), 0.4, 'square', 0.06, 0.3) },
  launch() {
    ;[0, 0.45, 0.9].forEach((t) => tone(880, 0.12, 'square', 0.2, t))
    tone(1760, 0.5, 'square', 0.2, 1.35, 220)
    noise(0.6, 0.3, 1.35)
  },
}

// Fluorescent-light buzz for the Backrooms.
let hum = null
export function startHum() {
  const c = ac()
  if (!c || hum) return
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = 500
  const g = c.createGain()
  g.gain.value = 0.06
  f.connect(g)
  g.connect(master)
  hum = [60, 120].map((hz, i) => {
    const o = c.createOscillator()
    o.type = i ? 'square' : 'sawtooth'
    o.frequency.value = hz
    o.connect(f)
    o.start()
    return o
  })
}
export function stopHum() {
  hum?.forEach((o) => o.stop())
  hum = null
}

// ─── MUSIC ────────────────────────────────────────────────────────────────────
// Tiny step sequencer. Each voice loops its own note list; 0 = rest.

const SONGS = {
  title: {
    bpm: 112,
    voices: [
      { type: 'triangle', vol: 0.32, dur: 1.8, notes: [36, 0, 48, 0, 36, 0, 48, 0, 41, 0, 53, 0, 41, 0, 53, 0, 43, 0, 55, 0, 43, 0, 55, 0, 39, 0, 51, 0, 43, 0, 55, 0] },
      { type: 'square', vol: 0.045, dur: 0.9, notes: [60, 63, 67, 72, 67, 63, 60, 63, 65, 68, 72, 77, 72, 68, 65, 68, 67, 71, 74, 79, 74, 71, 67, 71, 63, 67, 70, 75, 74, 71, 67, 71] },
    ],
  },
  arcade: {
    bpm: 150,
    voices: [
      { type: 'triangle', vol: 0.35, dur: 0.9, notes: [33, 33, 45, 33, 33, 45, 33, 45, 31, 31, 43, 31, 36, 36, 48, 36, 29, 29, 41, 29, 29, 41, 29, 41, 31, 31, 43, 31, 28, 28, 40, 40] },
      { type: 'square', vol: 0.04, dur: 1.6, notes: [69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 72, 0, 71, 0, 67, 0, 65, 0, 0, 69, 0, 0, 72, 0, 71, 0, 67, 0, 68, 0, 71, 0] },
    ],
  },
}

let musicTimer = null
let currentSong = null

export function playMusic(name) {
  if (currentSong === name && musicTimer) return
  stopMusic()
  currentSong = name
  const song = SONGS[name]
  const c = ac()
  if (!c) return
  const stepLen = 60 / song.bpm / 4
  let step = 0
  let next = c.currentTime + 0.1
  musicTimer = setInterval(() => {
    while (next < c.currentTime + 0.25) {
      if (!muted) {
        for (const v of song.voices) {
          const n = v.notes[step % v.notes.length]
          if (n) tone(midi(n), stepLen * v.dur, v.type, v.vol, next - c.currentTime)
        }
      }
      next += stepLen
      step++
    }
  }, 60)
}

export function stopMusic() {
  clearInterval(musicTimer)
  musicTimer = null
  currentSong = null
}

export const audio = {
  get muted() { return muted },
  unlock() { ac() },
  toggle() {
    muted = !muted
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0') } catch { /* storage blocked */ }
    if (master) master.gain.value = muted ? 0 : 0.22
  },
}
