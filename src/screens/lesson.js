import { go } from '../router.js'
import { el, esc, makeMenu, byteBox, starsHtml } from '../ui.js'
import { store } from '../store.js'
import { LESSONS, ALL_KEYS, lessonKeys, buildLesson, buildPractice, wrap } from '../lessons.js'
import { createKeyboard, createHands, fingerText, FINGER_COLORS } from '../keyboard.js'
import { knownKeys, starsFor, isUnlocked, XP } from '../progress.js'
import { keyCaps } from './map.js'
import { sfx, stopMusic, startHum, stopHum } from '../audio.js'
import { findKorok } from '../secrets.js'

const CHEERS = ['NICE!', 'GREAT!', 'AWESOME!', 'STELLAR!', 'ON FIRE!', 'UNSTOPPABLE!']
const BACKROOMS = {
  title: 'LEVEL 0',
  keys: '',
  tip: 'Uh oh... you noclipped out of reality. Type your way to the exit. And whatever you do, keep typing!',
  text: 'You noclipped out of reality. The lights hum. The carpet is damp. The yellow walls go on forever. Drink some almond water. Keep typing to find the exit. Do not look behind you.',
}

const PASS_LINES = [
  'Mission complete! Your fingers are getting smarter.',
  'Outstanding flying, pilot!',
  'BYTE is impressed. Beep boop!',
  'The Academy is proud of you!',
]

export default {
  enter(root, { index = 0, practice = null, secret = null }) {
    stopMusic()
    const p = store.current()
    if (!p) return go('profiles')
    this.p = p
    this.root = root
    this.index = index
    this.practice = practice
    this.secret = secret
    this.L = secret
      ? BACKROOMS
      : practice
        ? { title: 'TRICKY KEY TRAINING', keys: practice.join(''), tip: `Let's practice the keys that trip you up: ${practice.join(' ').toUpperCase()}. Slow and steady!` }
        : LESSONS[index]
    const known = secret || p.type === 'ace' ? new Set(ALL_KEYS) : practice ? knownKeys(p) : lessonKeys(index)
    this.label = secret ? '???' : practice ? 'PRACTICE' : `MISSION ${index + 1}`

    root.innerHTML = `
      <div class="ls-top">
        <div class="ls-title">${this.label}: ${this.L.title}</div>
        <div class="ls-stats">WPM <b class="wpm">0</b> &nbsp; ACC <b class="acc">100%</b></div>
      </div>
      <div class="ls-progress"><div class="bar"></div></div>
      <div class="ls-text"><div class="line cur"></div><div class="line next"></div></div>
      <div class="ls-finger"></div>
      <div class="ls-kbd-row"><div class="hand-l"></div><div class="kbd"></div><div class="hand-r"></div></div>
      <div class="ls-coach"></div>
      <div class="overlay"></div>`
    this.$ = (s) => root.querySelector(s)
    this.kb = createKeyboard(this.$('.kbd'), known)
    this.hands = createHands(this.$('.hand-l'), this.$('.hand-r'))
    this.coach = byteBox(this.$('.ls-coach'), { scale: 3, cls: 'mini' })
    if (secret) { root.classList.add('backrooms'); startHum() }
    this.intro()
  },
  exit() {
    clearInterval(this.ticker)
    this.coach?.stop()
    this.introByte?.stop()
    stopHum()
  },

  intro() {
    this.phase = 'intro'
    this.lines = this.secret
      ? wrap(BACKROOMS.text)
      : this.practice
      ? buildPractice(this.practice, knownKeys(this.p), this.p.type)
      : buildLesson(this.index, this.p.type)
    this.li = 0
    this.correct = 0
    this.keystrokes = 0
    this.errors = 0
    this.errorKeys = {}
    this.streak = 0
    this.start = null
    this.doneChars = 0
    this.totalChars = this.lines.reduce((n, l) => n + l.length, 0)
    this.renderLine()
    this.updateStats()
    this.kb.target(null)
    this.hands.show(null)
    this.$('.ls-finger').textContent = ''
    if (this.L.keys) this.kb.markNew(this.L.keys)
    this.coach.say('Eyes on the screen, not your fingers!', { instant: true })

    const ov = this.$('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel intro">
        <div class="intro-num">${this.label}</div>
        <h2>${this.L.title}</h2>
        ${this.L.keys ? `<div class="intro-keys">${keyCaps(this.L.keys)}</div>` : ''}
        <div class="intro-byte"></div>
        <div class="press blink">PRESS SPACE TO START</div>
      </div>`
    this.introByte = byteBox(ov.querySelector('.intro-byte'), { scale: 5 })
    this.introByte.say(this.L.tip)
  },

  begin() {
    this.introByte?.stop()
    this.$('.overlay').classList.add('hidden')
    this.kb.clearNew()
    this.phase = 'play'
    this.mark()
    sfx.select()
    clearInterval(this.ticker)
    this.ticker = setInterval(() => this.updateStats(), 500)
  },

  renderLine() {
    const line = this.lines[this.li]
    this.$('.line.cur').innerHTML = [...line]
      .map((c) => `<span class="ch${c === ' ' ? ' sp' : ''}">${c === ' ' ? '&middot;' : esc(c)}</span>`)
      .join('')
    this.spans = [...this.$('.line.cur').children]
    this.$('.line.next').textContent = this.lines[this.li + 1] || ''
    this.ci = 0
    this.missed = new Set()
  },

  mark() {
    this.spans.forEach((s, i) => s.classList.toggle('cursor', i === this.ci))
    const ch = this.lines[this.li][this.ci]
    const info = this.kb.target(ch)
    this.hands.show(info)
    const f = this.$('.ls-finger')
    f.textContent = 'USE: ' + fingerText(info)
    f.style.color = FINGER_COLORS[info.finger]
  },

  wpm() {
    if (!this.start) return 0
    const min = (performance.now() - this.start) / 60000
    return min > 0.03 ? Math.round(this.correct / 5 / min) : 0
  },
  acc() {
    return this.keystrokes ? Math.round((this.correct / this.keystrokes) * 100) : 100
  },
  updateStats() {
    this.$('.wpm').textContent = this.wpm()
    this.$('.acc').textContent = this.acc() + '%'
    this.$('.bar').style.width = (this.doneChars / this.totalChars) * 100 + '%'
  },

  type(k) {
    const line = this.lines[this.li]
    const expected = line[this.ci]
    if (!this.start) this.start = performance.now()
    this.keystrokes++
    const span = this.spans[this.ci]
    if (k === expected) {
      this.correct++
      this.doneChars++
      this.streak++
      store.recordKey(this.p, expected, true)
      span.classList.add(this.missed.has(this.ci) ? 'fix' : 'ok')
      this.kb.flash(expected, true)
      sfx.key()
      if (this.streak > 0 && this.streak % 25 === 0) {
        this.coach.say(`${this.streak} IN A ROW! ${CHEERS[Math.min(CHEERS.length - 1, this.streak / 25 - 1)]}`)
        sfx.star(1)
      }
      if (this.streak === 100) findKorok('streak')
      this.ci++
      if (this.ci >= line.length) {
        this.li++
        if (this.li >= this.lines.length) return this.finish()
        this.renderLine()
      }
      this.mark()
    } else {
      this.errors++
      this.streak = 0
      this.errorKeys[expected] = (this.errorKeys[expected] || 0) + 1
      store.recordKey(this.p, expected, false)
      this.missed.add(this.ci)
      span.classList.remove('bad')
      void span.offsetWidth
      span.classList.add('bad')
      this.kb.flash(k, false)
      sfx.error()
      if (this.errorKeys[expected] === 3) {
        const shown = expected === ' ' ? 'SPACE' : expected.toUpperCase()
        this.coach.say(`Tip: use your ${fingerText(this.kb.target(expected)).toLowerCase()} for ${shown}!`)
      }
    }
    this.updateStats()
  },

  finish() {
    this.phase = 'done'
    clearInterval(this.ticker)
    this.kb.target(null)
    this.hands.show(null)
    this.$('.ls-finger').textContent = ''
    const wpm = this.wpm()
    const acc = this.acc()
    const stars = starsFor(acc, wpm, this.p.type)
    const p = this.p
    let unlocked = false

    if (!this.practice && !this.secret) {
      const prev = p.lessons[this.index] || { stars: 0, wpm: 0, acc: 0 }
      const nextWasLocked = this.index + 1 < LESSONS.length && !isUnlocked(p, this.index + 1)
      p.lessons[this.index] = {
        stars: Math.max(prev.stars, stars),
        wpm: Math.max(prev.wpm, wpm),
        acc: Math.max(prev.acc, acc),
      }
      unlocked = nextWasLocked && isUnlocked(p, this.index + 1)
    }
    const xp = store.earn(p, this.secret ? 'secret' : this.practice ? 'practice' : 'lesson',
      this.secret ? (stars ? 20 : 2) : this.practice ? XP.practice : XP.lesson(stars), { wpm })

    const tricky = Object.entries(this.errorKeys).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k)
    const passed = stars > 0
    const hasNext = !this.practice && !this.secret && this.index + 1 < LESSONS.length && isUnlocked(p, this.index + 1)
    const ov = this.$('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel results">
        <h2 class="${passed ? 'green' : 'red'}">${!passed ? 'SO CLOSE!' : this.secret ? 'YOU FOUND THE EXIT!' : 'MISSION COMPLETE!'}</h2>
        <div class="stars-big">${starsHtml(0, 3, 'big')}</div>
        <div class="res-stats">
          <div><span>SPEED</span><b>${wpm} WPM</b></div>
          <div><span>ACCURACY</span><b class="${acc >= 90 ? '' : 'red'}">${acc}%</b></div>
        </div>
        ${unlocked ? '<div class="res-unlock blink">NEW MISSION UNLOCKED!</div>' : ''}
        <div class="res-xp">+${xp} XP</div>
        ${tricky.length ? `<div class="res-tricky">TRICKY KEYS: ${keyCaps(tricky.map((k) => (k === ' ' ? '_' : k)).join(''))}</div>` : ''}
        <div class="res-byte"></div>
        <div class="res-menu"></div>
      </div>`
    const b = byteBox(ov.querySelector('.res-byte'), { scale: 4 })
    this.introByte = b
    if (passed && this.secret) {
      b.say('Phew! Back to reality. Was that almond water, or just nerves?')
      sfx.fanfare()
      findKorok('backrooms')
    } else if (passed) {
      b.say(stars === 3 ? 'PERFECT! Three stars! You are a natural!' : PASS_LINES[Math.floor(Math.random() * PASS_LINES.length)] + (stars < 3 ? ' Try again for 3 stars?' : ''))
      sfx.fanfare()
    } else {
      b.say('You need 90% accuracy to pass. Slow down a little. Accuracy first, speed comes later!')
      sfx.fail()
    }
    const starEls = ov.querySelectorAll('.star.big')
    if (acc === 100) setTimeout(() => findKorok('perfect'), 1200)
    for (let i = 0; i < stars; i++) {
      setTimeout(() => { starEls[i]?.classList.add('on', 'pop'); sfx.star(i) }, 900 + i * 450)
    }

    const items = []
    if (passed && hasNext) items.push({ label: 'NEXT MISSION', act: () => go('lesson', { index: this.index + 1 }) })
    items.push({ label: 'TRY AGAIN', hotkey: 'r', act: () => go('lesson', { index: this.index, practice: this.practice, secret: this.secret }) })
    items.push(this.practice
      ? { label: 'PILOT RECORD', act: () => go('record') }
      : { label: 'MISSION MAP', act: () => go('map', { select: hasNext && passed ? this.index + 1 : this.index }) })
    this.menu = makeMenu(ov.querySelector('.res-menu'), items, { onSelect: (it) => it.act() })
  },

  key(e) {
    if (this.phase === 'intro') {
      if (e.key === ' ' || e.key === 'Enter') this.begin()
      else if (e.key === 'Escape') { sfx.back(); this.leave() }
      return
    }
    if (this.phase === 'done') {
      if (e.key === 'Escape') { sfx.back(); return this.leave() }
      this.menu.key(e)
      return
    }
    if (e.key === 'Escape') { sfx.back(); return this.leave() }
    if (e.key.length === 1) this.type(e.key)
  },

  leave() {
    store.save()
    if (this.practice) go('record')
    else go('map', { select: this.index })
  },
}
