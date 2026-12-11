import { go } from '../router.js'
import { makeMenu } from '../ui.js'
import { store } from '../store.js'
import { WORDS } from '../words.js'
import { knownKeys, XP } from '../progress.js'
import { shipCanvas, meteorCanvas, spriteCanvas } from '../sprites.js'
import { findKorok } from '../secrets.js'
import { sfx, playMusic, stopMusic } from '../audio.js'

const W = 960
const H = 600
const GROUND = 556
const SHIP_X = 480
const SHIP_Y = 512
const FONT = '"Press Start 2P", monospace'
const COLORS = ['#ffff55', '#ff8800', '#ff5555', '#ffffff', '#aaaaaa']

// Easter-egg meteors and the words they carry.
const THEME_WORDS = {
  bread: ['bread', 'toast', 'bagel', 'muffin', 'haircut', 'barber', 'donut', 'waffle', 'croissant', 'baguette', 'pretzel'],
  bey: ['dran', 'sword', 'scythe', 'arrow', 'shield', 'launch', 'xtreme', 'burst', 'spin', 'rail', 'dash', 'beyblade'],
  leaf: ['yahaha', 'korok', 'leaf', 'seed'],
  hydra: ['hydra', 'hercules', 'serpent', 'monster', 'heads'],
}
// Wave banners. Every 5th wave is the Hydra instead.
const GODS = [
  'HERMES SPEEDS THEM UP!', 'ZEUS IS WATCHING...', 'POSEIDON STIRS THE STARS',
  'ATHENA GUIDES YOUR AIM', 'APOLLO LIGHTS THE SKY', 'ARES WANTS A BATTLE',
  'ARTEMIS TAKES AIM', 'HEPHAESTUS FORGES METEORS',
]

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[Math.floor(Math.random() * a.length)]

export default {
  enter(root) {
    const p = store.current()
    if (!p) return go('profiles')
    this.p = p
    this.ace = p.type === 'ace'
    this.root = root
    root.innerHTML = '<canvas class="arcade" width="960" height="600"></canvas><div class="overlay hidden"></div>'
    this.cv = root.querySelector('canvas')
    this.ctx = this.cv.getContext('2d')
    this.ctx.imageSmoothingEnabled = false
    this.ship = shipCanvas(p.color, 4, p.skin)
    this.known = knownKeys(p)
    this.letters = [...this.known].filter((c) => /[a-z]/.test(c))
    this.wordCache = {}
    this.buildings = Array.from({ length: 14 }, (_, i) => ({
      x: i * 70 + rand(0, 20), w: rand(30, 50), h: rand(14, 34),
      lights: Array.from({ length: 6 }, () => Math.random() < 0.5),
    }))
    this.reset()
    this.last = performance.now()
    this._frame = (t) => this.frame(t)
    this.raf = requestAnimationFrame(this._frame)
    this.onBlur = () => { if (this.phase === 'play' || this.phase === 'banner') this.pause() }
    addEventListener('blur', this.onBlur)
    playMusic('arcade')
  },
  exit() {
    cancelAnimationFrame(this.raf)
    removeEventListener('blur', this.onBlur)
    stopMusic()
  },

  reset() {
    Object.assign(this, {
      score: 0, wave: 1, shields: 3, combo: 0, bestCombo: 0,
      meteors: [], lasers: [], parts: [], texts: [],
      target: null, spawned: 0, killed: 0, spawnT: 0.5,
      phase: 'banner', bannerT: 2.2, banner: 'WAVE 1', bannerSub: 'TYPE THE WORDS TO BLAST THE METEORS!', bannerSub2: '',
      hydraPending: false, hydraHeads: 0,
      correctKeys: 0, totalKeys: 0, playTime: 0, shake: 0, missFlash: 0, hitFlash: 0,
    })
    this.root.querySelector('.overlay').classList.add('hidden')
  },

  quota() { return 6 + this.wave * 2 },
  maxOnScreen() { return Math.min(this.ace ? 4 + this.wave : 2 + Math.ceil(this.wave / 2), 9) },
  interval() { return this.ace ? Math.max(0.7, 2.4 - this.wave * 0.15) : Math.max(1.4, 3.4 - this.wave * 0.2) },
  speed() { return this.ace ? 34 + this.wave * 7 : 20 + this.wave * 4 },

  wordList(minL, maxL) {
    const key = minL + '-' + maxL
    if (!this.wordCache[key]) {
      this.wordCache[key] = WORDS.filter((w) => w.length >= minL && w.length <= maxL && [...w].every((c) => this.known.has(c)))
    }
    return this.wordCache[key]
  },

  // Cadets start on single letters they've learned; aces get longer words each wave.
  makeWord() {
    if (this.ace) {
      const list = this.wordList(Math.min(3 + Math.floor(this.wave / 3), 7), Math.min(4 + this.wave, 12))
      return pick(list.length ? list : WORDS)
    }
    if (this.wave <= 2) return pick(this.letters)
    const maxL = this.wave <= 4 ? 3 : Math.min(7, 2 + Math.floor(this.wave / 2))
    const list = this.wordList(2, maxL)
    if (list.length >= 6) return pick(list)
    let w = ''
    const len = 2 + Math.floor(Math.random() * 2)
    while (w.length < len) w += pick(this.letters)
    return w
  },

  fits(w) { return this.ace || [...w].every((c) => this.known.has(c)) },

  // A themed word whose first letter isn't already on screen, or null.
  themeWord(kind, used) {
    const list = THEME_WORDS[kind].filter((w) => this.fits(w) && !used.has(w[0]))
    return list.length ? pick(list) : null
  },

  freshWord(used, make = () => this.makeWord()) {
    for (let i = 0; i < 25; i++) {
      const w = make()
      if (!used.has(w[0])) return w
    }
    return null
  },

  spawn() {
    const used = new Set(this.meteors.map((m) => m.word[0]))
    if (this.hydraPending) return this.spawnHydra(used)
    let kind = 'rock'
    const roll = Math.random()
    if (this.wave >= 2) {
      if (roll < 0.05) kind = 'bread'
      else if (roll < 0.1) kind = 'bey'
      else if (roll < 0.13 && !(this.p.koroks || []).includes('leaf')) kind = 'leaf'
      else if (this.wave >= 3 && roll < 0.2) kind = 'golden'
    }
    let word = kind in THEME_WORDS ? this.themeWord(kind, used) : null
    if (!word) {
      if (kind !== 'golden') kind = 'rock'
      word = this.freshWord(used)
    }
    if (!word) return
    const golden = kind === 'golden'
    const r = 7 + Math.min(word.length, 8)
    // Keep new meteors from spawning on top of ones still near the top.
    let x = rand(90, W - 90)
    for (let i = 0; i < 10 && this.meteors.some((m) => m.y < 160 && Math.abs(m.x - x) < 150); i++) x = rand(90, W - 90)
    const vy = this.speed() * rand(0.85, 1.15) * (kind === 'leaf' ? 0.6 : 1)
    const timeToGround = (GROUND - 0) / vy
    this.meteors.push({
      word, typed: 0, x, y: -r * 4, vy,
      vx: ((rand(120, W - 120) - x) / timeToGround) * 0.5,
      img: kind === 'rock' || golden ? meteorCanvas(r, 4, kind) : spriteCanvas(kind === 'leaf' ? 'korok' : kind, kind === 'leaf' ? 3 : 4),
      kind, golden,
      rot: 0, spin: kind === 'bey' ? 14 : kind === 'rock' || golden ? rand(-1, 1) : 0,
    })
    this.spawned++
  },

  spawnHydra(used) {
    this.hydraPending = false
    const word = this.themeWord('hydra', used) || this.freshWord(used)
    if (!word) return
    this.meteors.push({
      word, typed: 0, x: W / 2, y: -80, vy: this.speed() * 0.7, vx: rand(-20, 20),
      img: meteorCanvas(18, 4, 'hydra'), kind: 'hydra', rot: 0, spin: 0.3,
    })
    this.spawned++
  },

  // When the Hydra falls, two heads take its place.
  spawnHeads(m) {
    this.hydraHeads = 2
    for (const dir of [-1, 1]) {
      const used = new Set(this.meteors.map((o) => o.word[0]))
      const word = this.freshWord(used, () => (this.ace ? pick(this.wordList(3, 4)) : this.wave <= 2 ? pick(this.letters) : pick(this.letters) + pick(this.letters)))
      if (!word) { this.hydraHeads--; continue }
      this.meteors.push({
        word, typed: 0, x: m.x + dir * 50, y: m.y, vy: this.speed() * 0.9, vx: dir * 60,
        img: meteorCanvas(9, 4, 'hydra'), kind: 'head', rot: 0, spin: dir * 2,
      })
    }
  },

  frame(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000)
    this.last = t
    if (this.phase === 'play' || this.phase === 'banner') this.update(dt)
    else if (this.phase === 'over') this.updateFx(dt)
    this.draw()
    this.raf = requestAnimationFrame(this._frame)
  },

  update(dt) {
    this.updateFx(dt)
    if (this.phase === 'banner') {
      this.bannerT -= dt
      if (this.bannerT <= 0) this.phase = 'play'
      return
    }
    this.playTime += dt
    this.spawnT -= dt
    if (this.spawnT <= 0 && this.spawned < this.quota() && this.meteors.length < this.maxOnScreen()) {
      this.spawn()
      this.spawnT = this.interval()
    }
    for (const m of [...this.meteors]) {
      m.y += m.vy * dt
      m.x += m.vx * dt
      m.rot += m.spin * dt
      if (m.kind === 'bey') m.x += Math.sin(m.y / 25) * 140 * dt
      if (m.kind === 'leaf') { m.x += Math.sin(m.y / 40) * 60 * dt; m.rot = Math.sin(m.y / 30) * 0.4 }
      m.x = Math.max(40, Math.min(W - 40, m.x))
      if (m.y + m.img.height / 2 > GROUND) this.hit(m)
    }
    if (this.phase === 'play' && this.spawned >= this.quota() && this.meteors.length === 0) {
      this.wave++
      this.spawned = 0
      this.spawnT = 1
      this.phase = 'banner'
      this.bannerT = 2.2
      this.banner = `WAVE ${this.wave}`
      this.hydraPending = this.wave % 5 === 0
      this.bannerSub = this.hydraPending ? 'THE HYDRA RISES!' : GODS[(this.wave - 2) % GODS.length]
      this.bannerSub2 = ''
      if (this.wave % 3 === 1 && this.shields < 5) {
        this.shields++
        this.bannerSub2 = 'BONUS: +1 SHIELD!'
      }
      sfx.levelUp()
    }
  },

  updateFx(dt) {
    this.shake = Math.max(0, this.shake - dt)
    this.missFlash = Math.max(0, this.missFlash - dt)
    this.hitFlash = Math.max(0, this.hitFlash - dt)
    for (const l of this.lasers) l.t -= dt
    this.lasers = this.lasers.filter((l) => l.t > 0)
    for (const q of this.parts) {
      q.x += q.vx * dt
      q.y += q.vy * dt
      q.vy += 120 * dt
      q.t -= dt
    }
    this.parts = this.parts.filter((q) => q.t > 0)
    for (const tx of this.texts) { tx.y -= 30 * dt; tx.t -= dt }
    this.texts = this.texts.filter((tx) => tx.t > 0)
  },

  explode(x, y, n = 24, colors = COLORS) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const s = rand(60, 260)
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: rand(0.4, 0.9), c: pick(colors), size: pick([4, 4, 8]) })
    }
  },

  type(k) {
    this.totalKeys++
    if (!this.target) {
      const cands = this.meteors.filter((m) => m.word[0] === k)
      if (!cands.length) return this.miss()
      this.target = cands.reduce((a, b) => (b.y > a.y ? b : a))
    }
    const m = this.target
    if (m.word[m.typed] !== k) return this.miss()
    m.typed++
    this.correctKeys++
    this.lasers.push({ x: m.x + rand(-10, 10), y: m.y + rand(-10, 10), t: 0.08, big: false })
    if (m.typed >= m.word.length) this.destroy(m)
    else sfx.zap()
  },

  miss() {
    this.combo = 0
    this.missFlash = 0.15
    sfx.error()
  },

  destroy(m) {
    this.meteors = this.meteors.filter((o) => o !== m)
    this.target = null
    this.killed++
    this.combo++
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    const mult = 1 + Math.floor(this.combo / 5)
    const pts = m.word.length * 10 * mult * (m.golden || m.kind === 'hydra' ? 3 : m.kind === 'bey' ? 2 : 1)
    this.score += pts
    this.lasers.push({ x: m.x, y: m.y, t: 0.18, big: true })
    this.explode(m.x, m.y, 26, m.golden ? ['#ffff55', '#ffffff', '#ff8800'] : COLORS)
    this.texts.push({ x: m.x, y: m.y, t: 1, s: `+${pts}`, c: '#ffff55' })
    if (this.combo > 0 && this.combo % 5 === 0) this.texts.push({ x: m.x, y: m.y - 26, t: 1.2, s: `COMBO x${mult}!`, c: '#55ffff' })
    sfx.boom()
    sfx.laser()
    const shout = (s, c = '#55ff55') => this.texts.push({ x: m.x, y: m.y - 52, t: 1.4, s, c })
    if (m.kind === 'bread') { shout('FRESH CUT!', '#ff8800'); findKorok('bread') }
    if (m.kind === 'bey') shout('XTREME FINISH!', '#55ffff')
    if (m.kind === 'leaf') { shout('YAHAHA!'); findKorok('leaf') }
    if (m.kind === 'hydra') {
      shout('THE HYDRA SPLITS!', '#ff55ff')
      this.spawnHeads(m)
    }
    if (m.kind === 'head' && --this.hydraHeads === 0) {
      this.texts.push({ x: W / 2, y: 260, t: 1.8, s: 'HYDRA DEFEATED!', c: '#55ff55', big: true })
      sfx.fanfare()
      findKorok('hydra')
    }
    if (m.golden) {
      // Nova: a golden meteor clears the whole sky. Skins from secret codes rename it.
      sfx.bigBoom()
      this.hitFlash = 0.3
      const nova = { ladybug: 'LUCKY CHARM!', catnoir: 'CATACLYSM!', bey: 'LET IT RIP!' }[this.p.skin] || 'NOVA BLAST!'
      this.texts.push({ x: W / 2, y: 260, t: 1.6, s: nova, c: '#ffff55', big: true })
      for (const o of this.meteors) {
        this.score += o.word.length * 10
        this.explode(o.x, o.y, 20)
      }
      this.meteors = []
    }
  },

  hit(m) {
    this.meteors = this.meteors.filter((o) => o !== m)
    if (this.target === m) this.target = null
    if (m.kind === 'head') this.hydraHeads = -99
    this.shields--
    this.combo = 0
    this.shake = 0.5
    this.hitFlash = 0.2
    this.explode(m.x, GROUND, 34, ['#ff5555', '#ff8800', '#ffff55'])
    sfx.hurt()
    if (this.shields <= 0) this.gameOver()
  },

  gameOver() {
    this.phase = 'over'
    sfx.bigBoom()
    sfx.fail()
    const p = this.p
    const wpm = this.playTime > 5 ? Math.round(this.correctKeys / 5 / (this.playTime / 60)) : 0
    const acc = this.totalKeys ? Math.round((this.correctKeys / this.totalKeys) * 100) : 100
    const newHigh = this.score > (p.arcadeHigh || 0)
    if (newHigh) p.arcadeHigh = this.score
    p.arcadeWave = Math.max(p.arcadeWave || 0, this.wave)
    const xp = this.score ? store.earn(p, 'arcade', XP.arcade(this.score), { wpm }) : (store.save(), 0)
    const ov = this.root.querySelector('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel results">
        <h2 class="red">STATION DOWN!</h2>
        ${newHigh ? '<div class="res-unlock blink">NEW HIGH SCORE!</div>' : ''}
        <div class="res-stats">
          <div><span>SCORE</span><b>${this.score}</b></div>
          <div><span>WAVE</span><b>${this.wave}</b></div>
          <div><span>SPEED</span><b>${wpm} WPM</b></div>
          <div><span>ACCURACY</span><b>${acc}%</b></div>
        </div>
        ${xp ? `<div class="res-xp">+${xp} XP</div>` : ''}
        <div class="res-note">BEST COMBO: ${this.bestCombo} &nbsp;&middot;&nbsp; HIGH SCORE: ${p.arcadeHigh}</div>
        <div class="res-menu"></div>
      </div>`
    this.menu = makeMenu(ov.querySelector('.res-menu'), [
      { label: 'PLAY AGAIN', act: () => { this.reset(); playMusic('arcade') } },
      { label: 'MAIN MENU', act: () => go('menu') },
    ], { onSelect: (it) => it.act() })
    stopMusic()
  },

  pause() {
    this.prevPhase = this.phase
    this.phase = 'paused'
    stopMusic()
  },
  resume() {
    this.phase = this.prevPhase || 'play'
    this.last = performance.now()
    playMusic('arcade')
  },

  key(e) {
    if (this.phase === 'over') { this.menu.key(e); return }
    if (this.phase === 'paused') {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { sfx.select(); this.resume() }
      else if (e.key === 'q' || e.key === 'Q') { sfx.back(); go('menu') }
      return
    }
    if (e.key === 'Escape') { sfx.back(); return this.pause() }
    if (this.phase !== 'play') return
    if (e.key.length === 1 && e.key !== ' ') this.type(e.key.toLowerCase())
  },

  // ─── DRAWING ────────────────────────────────────────────────────────────────

  draw() {
    const x = this.ctx
    x.save()
    x.clearRect(0, 0, W, H)
    if (this.shake > 0) x.translate(rand(-8, 8) * this.shake * 2, rand(-8, 8) * this.shake * 2)
    this.drawStation(x)
    for (const m of this.meteors) this.drawMeteor(x, m)
    this.drawShip(x)
    for (const l of this.lasers) {
      x.strokeStyle = l.big ? '#ffffff' : '#55ffff'
      x.lineWidth = l.big ? 8 : 3
      x.beginPath()
      x.moveTo(SHIP_X, SHIP_Y - 20)
      x.lineTo(l.x, l.y)
      x.stroke()
      if (l.big) {
        x.strokeStyle = '#55ffff'
        x.lineWidth = 3
        x.stroke()
      }
    }
    for (const q of this.parts) {
      x.fillStyle = q.c
      x.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size)
    }
    x.textAlign = 'center'
    for (const tx of this.texts) {
      x.font = `${tx.big ? 32 : 16}px ${FONT}`
      x.fillStyle = '#000'
      x.fillText(tx.s, tx.x + 3, tx.y + 3)
      x.fillStyle = tx.c
      x.fillText(tx.s, tx.x, tx.y)
    }
    x.restore()
    this.drawHud(x)
    if (this.hitFlash > 0) {
      x.fillStyle = `rgba(255,85,85,${this.hitFlash})`
      x.fillRect(0, 0, W, H)
    }
    if (this.missFlash > 0) {
      x.strokeStyle = '#ff5555'
      x.lineWidth = 8
      x.strokeRect(4, 4, W - 8, H - 8)
    }
    if (this.phase === 'banner') this.drawBanner(x, this.banner, this.bannerSub, this.bannerSub2)
    if (this.phase === 'paused') this.drawBanner(x, 'PAUSED', 'ESC TO RESUME - Q TO QUIT')
  },

  drawStation(x) {
    // Shield dome over the station.
    if (this.shields > 0) {
      x.fillStyle = `rgba(85,255,255,${0.05 + this.shields * 0.03})`
      x.fillRect(0, GROUND - 6, W, 6)
      x.fillStyle = '#55ffff'
      for (let i = 0; i < W; i += 16) if ((i / 16 + Math.floor(performance.now() / 150)) % 3 === 0) x.fillRect(i, GROUND - 6, 8, 2)
    }
    x.fillStyle = '#1a1a3a'
    x.fillRect(0, GROUND + 14, W, H - GROUND)
    for (const b of this.buildings) {
      x.fillStyle = '#2a2a5a'
      x.fillRect(b.x, GROUND + 14 - b.h, b.w, b.h + 30)
      x.fillStyle = '#ffff55'
      b.lights.forEach((on, i) => {
        if (on) x.fillRect(b.x + 6 + (i % 3) * 10, GROUND + 20 - b.h + Math.floor(i / 3) * 10, 4, 4)
      })
    }
    x.fillStyle = '#555577'
    x.fillRect(0, GROUND + 40, W, 4)
  },

  drawMeteor(x, m) {
    const w = m.img.width
    const h = m.img.height
    x.save()
    x.translate(Math.round(m.x), Math.round(m.y))
    x.rotate(m.rot)
    x.drawImage(m.img, -w / 2, -h / 2)
    x.restore()
    // Word label
    x.font = `16px ${FONT}`
    x.textAlign = 'left'
    x.textBaseline = 'top'
    const len = m.word.length
    const lw = len * 16 + 12
    const lx = Math.round(m.x - lw / 2)
    const ly = Math.round(m.y + h / 2 - 4)
    const isTarget = this.target === m
    x.fillStyle = '#000'
    x.fillRect(lx, ly, lw, 26)
    x.strokeStyle = isTarget ? '#ffff55' : m.golden ? '#ff8800' : m.kind === 'hydra' || m.kind === 'head' ? '#ff55ff' : '#5555ff'
    x.lineWidth = 2
    x.strokeRect(lx + 1, ly + 1, lw - 2, 24)
    for (let i = 0; i < len; i++) {
      x.fillStyle = i < m.typed ? '#ffff55' : m.golden ? '#ffaa00' : '#ffffff'
      x.fillText(m.word[i], lx + 6 + i * 16, ly + 5)
    }
  },

  drawShip(x) {
    let ang = 0
    if (this.target) ang = Math.atan2(this.target.x - SHIP_X, SHIP_Y - this.target.y)
    if (this.p.skin === 'bey') ang = performance.now() / 60 // let it rip
    x.save()
    x.translate(SHIP_X, SHIP_Y)
    x.rotate(ang)
    x.drawImage(this.ship, -this.ship.width / 2, -this.ship.height / 2)
    x.restore()
  },

  drawHud(x) {
    x.font = `16px ${FONT}`
    x.textBaseline = 'top'
    x.textAlign = 'left'
    x.fillStyle = '#fff'
    x.fillText(`SCORE ${this.score}`, 16, 16)
    x.textAlign = 'center'
    x.fillStyle = '#55ffff'
    x.fillText(`WAVE ${this.wave}`, W / 2, 16)
    if (this.combo >= 2) {
      x.fillStyle = '#ffff55'
      x.fillText(`COMBO ${this.combo}`, W / 2, 40)
    }
    x.textAlign = 'right'
    x.fillStyle = '#fff'
    x.fillText('SHIELDS', W - 16 - 5 * 20, 16)
    for (let i = 0; i < 5; i++) {
      x.fillStyle = i < this.shields ? '#55ffff' : '#333355'
      x.fillRect(W - 16 - (5 - i) * 20 + 4, 14, 14, 18)
    }
  },

  drawBanner(x, title, sub, sub2 = '') {
    x.fillStyle = 'rgba(0,0,170,0.85)'
    x.fillRect(0, 220, W, 130)
    x.fillStyle = '#ffffff'
    x.fillRect(0, 220, W, 4)
    x.fillRect(0, 346, W, 4)
    x.textAlign = 'center'
    x.textBaseline = 'top'
    x.font = `40px ${FONT}`
    x.fillStyle = '#aa5500'
    x.fillText(title, W / 2 + 4, 244 + 4)
    x.fillStyle = '#ffff55'
    x.fillText(title, W / 2, 244)
    x.font = `16px ${FONT}`
    x.fillStyle = '#ffffff'
    x.fillText(sub, W / 2, sub2 ? 300 : 308)
    if (sub2) {
      x.fillStyle = '#55ff55'
      x.fillText(sub2, W / 2, 324)
    }
  },
}
