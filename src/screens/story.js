// STORY MODE: a chapter list, then chapters that mix talking and timed typing.
// Typing is stop-on-error like the Academy. Run out of time and you retry that
// beat with a little more time; nobody gets stuck.

import { go } from '../router.js'
import { esc, makeMenu, byteBox } from '../ui.js'
import { faceImg, shipImg } from '../sprites.js'
import { store } from '../store.js'
import { ALL_KEYS, wrap } from '../lessons.js'
import { createKeyboard, fingerText, FINGER_COLORS } from '../keyboard.js'
import { XP } from '../progress.js'
import { CHAPTERS, CAST, chapterUnlocked } from '../story.js'
import { playMusic, stopMusic, sfx, startHum, stopHum } from '../audio.js'
import { celebrate } from '../secrets.js'

const CHEERS = ['NICE!', 'GREAT!', 'ZAP!', 'AWESOME!', 'STELLAR!']
const pick = (a) => a[Math.floor(Math.random() * a.length)]

export default {
  enter(root, { chapter = null, select } = {}) {
    const p = store.current()
    if (!p) return go('profiles')
    this.p = p
    this.root = root
    p.story = p.story || { done: [] }
    if (chapter == null) this.list(select)
    else this.play(chapter)
  },
  exit() {
    clearInterval(this.ticker)
    clearTimeout(this.typeTimer)
    this.byte?.stop()
    stopHum()
  },

  // ─── CHAPTER LIST ─────────────────────────────────────────────────────────

  list(select) {
    this.phase = 'list'
    playMusic('title')
    const p = this.p
    const done = p.story.done
    this.root.innerHTML = `
      <h1 class="hdr">THE GREAT KEY HEIST</h1>
      <div class="st-list-body"><div class="panel st-list"></div><div class="st-list-side"></div></div>
      <div class="hint">ARROWS + ENTER &nbsp;&middot;&nbsp; ESC FOR MENU</div>`
    this.byte = byteBox(this.root.querySelector('.st-list-side'), { scale: 5 })
    const items = CHAPTERS.map((c, i) => {
      const open = chapterUnlocked(p, i)
      return {
        i, open,
        html: `<span class="st-num">${i + 1}.</span> ${open ? c.title : '? ? ?'}${done.includes(i) ? ' <i class="star on"></i>' : ''}`,
        disabled: false,
      }
    })
    const next = CHAPTERS.findIndex((_, i) => !done.includes(i))
    this.menu = makeMenu(this.root.querySelector('.st-list'), items, {
      initial: select ?? (next < 0 ? 0 : next),
      onMove: (it) => this.byte.say(it.open ? CHAPTERS[it.i].blurb : `Finish chapter ${it.i} to unlock this one.`),
      onSelect: (it) => {
        if (!it.open) { sfx.error(); return }
        go('story', { chapter: it.i })
      },
    })
  },

  // ─── PLAYING A CHAPTER ────────────────────────────────────────────────────

  play(ci) {
    stopMusic()
    this.ci = ci
    this.C = CHAPTERS[ci]
    this.bi = -1
    this.hp = 100
    this.fails = 0
    this.keystrokes = 0
    this.correct = 0
    this.typeMs = 0
    this.root.innerHTML = `
      <div class="ls-top">
        <div class="ls-title">CHAPTER ${ci + 1}: ${this.C.title}</div>
        <div class="st-threat hidden"><span>${this.C.threat}</span><div class="st-tbar"><div></div></div></div>
      </div>
      <div class="ls-progress"><div class="bar"></div></div>
      <div class="st-scene">
        <img class="st-face" alt="">
        <div class="st-talk">
          <div class="st-name"></div>
          <div class="bubble st-bubble"></div>
        </div>
        <div class="st-right">
          ${this.C.boss ? '<div class="st-hp"><span>GLITCH</span><div class="st-hpbar"><div></div></div></div>' : ''}
          <img class="st-ship bob" src="${shipImg(this.p.color, 4, this.p.skin)}" alt="">
        </div>
      </div>
      <div class="st-type"><div class="line cur"></div><div class="st-finger"></div></div>
      <div class="st-kbd"><div class="kbd"></div></div>
      <div class="hint st-hint"></div>
      <div class="overlay hidden"></div>`
    this.$ = (s) => this.root.querySelector(s)
    this.kb = createKeyboard(this.$('.kbd'), new Set(ALL_KEYS))
    if (this.C.hum) { this.root.classList.add('backrooms'); startHum() }
    this.paintHp()
    this.next()
  },

  next() {
    this.bi++
    this.fails = 0
    const beats = this.C.beats
    this.$('.ls-progress .bar').style.width = (this.bi / beats.length) * 100 + '%'
    if (this.bi >= beats.length) return this.finish()
    const b = beats[this.bi]
    this.show(b)
    if (b.type) this.startType(b)
    else this.startTalk()
  },

  text(s) { return s.replace(/\{NAME\}/g, this.p.name) },

  show(b) {
    const who = CAST[b.who]
    const face = this.$('.st-face')
    face.src = faceImg(b.who, 6)
    face.classList.toggle('glitchy', b.who === 'glitch')
    const nm = this.$('.st-name')
    nm.textContent = who.name
    nm.style.color = who.color
    clearTimeout(this.typeTimer)
    const bubble = this.$('.st-bubble')
    const msg = this.text(b.say)
    let i = 0
    bubble.textContent = ''
    this.talking = true
    const step = () => {
      i++
      bubble.textContent = msg.slice(0, i)
      if (i % 3 === 0) sfx.blip()
      if (i < msg.length) this.typeTimer = setTimeout(step, 22)
      else this.talking = false
    }
    step()
  },

  startTalk() {
    this.phase = 'talk'
    this.$('.st-type').classList.add('idle')
    this.$('.st-type .line').innerHTML = ''
    this.$('.st-finger').textContent = ''
    this.$('.st-threat').classList.add('hidden')
    this.kb.target(null)
    this.$('.st-hint').innerHTML = 'SPACE TO CONTINUE &nbsp;&middot;&nbsp; ESC TO LEAVE'
  },

  // Time allowed: a gentle target speed, more time after each miss.
  timeLimit(chars) {
    const wpm = (this.p.type === 'ace' ? 20 : 7) * (this.C.pace || 1)
    return (3 + (chars * 60) / (wpm * 5)) * Math.pow(1.4, this.fails)
  },

  startType(b) {
    this.phase = 'ready'
    const line = b.type
    this.line = line
    this.pos = 0
    this.missed = new Set()
    this.limit = this.timeLimit(line.length)
    this.left = this.limit
    this.$('.st-type').classList.remove('idle')
    this.$('.st-type .line').innerHTML = [...line]
      .map((c) => `<span class="ch${c === ' ' ? ' sp' : ''}">${c === ' ' ? '&middot;' : esc(c)}</span>`).join('')
    this.spans = [...this.$('.st-type .line').children]
    this.$('.st-threat').classList.remove('hidden')
    this.paintTimer()
    this.mark()
    this.$('.st-hint').innerHTML = 'START TYPING WHEN YOU ARE READY &nbsp;&middot;&nbsp; ESC TO LEAVE'
  },

  begin() {
    this.phase = 'type'
    this.$('.st-hint').innerHTML = '&nbsp;'
    this.last = performance.now()
    clearInterval(this.ticker)
    this.ticker = setInterval(() => {
      const now = performance.now()
      const dt = (now - this.last) / 1000
      this.last = now
      this.typeMs += dt * 1000
      this.left -= dt
      this.paintTimer()
      if (this.left <= 0) this.timeUp()
    }, 100)
  },

  paintTimer() {
    const f = Math.max(0, this.left / this.limit)
    const bar = this.$('.st-tbar div')
    bar.style.width = f * 100 + '%'
    bar.style.background = f > 0.5 ? 'var(--lgreen)' : f > 0.25 ? 'var(--yellow)' : 'var(--lred)'
  },
  paintHp() {
    const bar = this.$('.st-hpbar div')
    if (bar) bar.style.width = this.hp + '%'
  },

  mark() {
    this.spans.forEach((s, i) => s.classList.toggle('cursor', i === this.pos))
    const info = this.kb.target(this.line[this.pos])
    const f = this.$('.st-finger')
    f.textContent = info ? 'USE: ' + fingerText(info) : ''
    if (info) f.style.color = FINGER_COLORS[info.finger]
  },

  type(k) {
    if (this.phase === 'ready') this.begin()
    const expected = this.line[this.pos]
    this.keystrokes++
    const span = this.spans[this.pos]
    if (k === expected) {
      this.correct++
      store.recordKey(this.p, expected, true)
      span.classList.add(this.missed.has(this.pos) ? 'fix' : 'ok')
      this.kb.flash(expected, true)
      sfx.key()
      this.pos++
      if (this.pos >= this.line.length) return this.beatDone()
      this.mark()
    } else {
      store.recordKey(this.p, expected, false)
      this.missed.add(this.pos)
      span.classList.remove('bad')
      void span.offsetWidth
      span.classList.add('bad')
      this.kb.flash(k, false)
      sfx.error()
    }
  },

  beatDone() {
    clearInterval(this.ticker)
    this.phase = 'wait'
    this.kb.target(null)
    this.$('.st-finger').textContent = ''
    const b = this.C.beats[this.bi]
    sfx.laser()
    if (b.hit) {
      this.hp = Math.max(0, this.hp - b.hit)
      this.paintHp()
      sfx.boom()
      const face = this.$('.st-face')
      face.src = faceImg('glitch', 6)
      face.classList.remove('hurt')
      void face.offsetWidth
      face.classList.add('hurt')
    }
    this.$('.st-bubble').textContent = b.hit ? `DIRECT HIT! ${b.hit} DAMAGE!` : pick(CHEERS)
    this.$('.st-name').textContent = ''
    this.typeTimer = setTimeout(() => this.next(), 900)
  },

  timeUp() {
    clearInterval(this.ticker)
    this.phase = 'fail'
    this.fails++
    this.kb.target(null)
    sfx.hurt()
    const ov = this.$('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel results">
        <h2 class="red">TOO SLOW!</h2>
        <div class="res-byte"></div>
        <div class="press blink">PRESS SPACE TO TRY AGAIN</div>
      </div>`
    this.byte = byteBox(ov.querySelector('.res-byte'), { scale: 4 })
    this.byte.say(this.C.boss
      ? 'GLITCH dodged it! Try again. I will slow him down a little.'
      : 'So close! Let\'s try that one again. I will give you a little more time.')
  },

  retry() {
    this.byte?.stop()
    this.$('.overlay').classList.add('hidden')
    sfx.select()
    this.startType(this.C.beats[this.bi])
  },

  finish() {
    this.phase = 'done'
    stopHum()
    const p = this.p
    const first = !p.story.done.includes(this.ci)
    if (first) p.story.done = [...p.story.done, this.ci]
    const acc = this.keystrokes ? Math.round((this.correct / this.keystrokes) * 100) : 100
    const wpm = this.typeMs > 2000 ? Math.round(this.correct / 5 / (this.typeMs / 60000)) : 0
    const xp = store.earn(p, 'chapter', XP.chapter(first), { wpm })
    const last = this.ci === CHAPTERS.length - 1
    const hasNext = !last
    const ov = this.$('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel results">
        <h2 class="green">${last ? 'THE END!' : 'CHAPTER COMPLETE!'}</h2>
        <div class="res-stats">
          <div><span>SPEED</span><b>${wpm} WPM</b></div>
          <div><span>ACCURACY</span><b>${acc}%</b></div>
        </div>
        <div class="res-xp">+${xp} XP</div>
        ${first && hasNext ? `<div class="res-unlock blink">CHAPTER ${this.ci + 2} UNLOCKED!</div>` : ''}
        <div class="res-byte"></div>
        <div class="res-menu"></div>
      </div>`
    this.byte = byteBox(ov.querySelector('.res-byte'), { scale: 4 })
    this.byte.say(last
      ? `You saved the whole galaxy, ${p.name}! Thank you for playing The Great Key Heist.`
      : `Great flying, ${p.name}! Next stop: ${CHAPTERS[this.ci + 1].title.toLowerCase()}.`)
    sfx.fanfare()
    if (last && first) setTimeout(() => celebrate('GALAXY SAVED!', 'EVERY LETTER IS HOME. YOU ARE A HERO!', { img: faceImg('byte', 6), sound: sfx.levelUp }), 1200)
    const items = []
    if (hasNext) items.push({ label: 'NEXT CHAPTER', act: () => go('story', { chapter: this.ci + 1 }) })
    items.push({ label: 'CHAPTER LIST', act: () => go('story', { select: hasNext ? this.ci + 1 : this.ci }) })
    items.push({ label: 'MAIN MENU', act: () => go('menu') })
    this.menu = makeMenu(ov.querySelector('.res-menu'), items, { onSelect: (it) => it.act() })
  },

  key(e) {
    const k = e.key
    if (this.phase === 'list') {
      if (k === 'Escape') { sfx.back(); return go('menu') }
      return this.menu.key(e)
    }
    if (this.phase === 'done') {
      if (k === 'Escape') { sfx.back(); return go('story', { select: this.ci }) }
      return this.menu.key(e)
    }
    if (k === 'Escape') { sfx.back(); return go('story', { select: this.ci }) }
    if (this.phase === 'talk') {
      if (k === ' ' || k === 'Enter') {
        if (this.talking) {
          // First press finishes the sentence, the next one moves on.
          clearTimeout(this.typeTimer)
          this.talking = false
          this.$('.st-bubble').textContent = this.text(this.C.beats[this.bi].say)
        } else { sfx.select(); this.next() }
      }
      return
    }
    if (this.phase === 'fail') {
      if (k === ' ' || k === 'Enter') this.retry()
      return
    }
    // A leftover SPACE from skipping talk shouldn't count as a mistake.
    if (this.phase === 'ready' && k === ' ') return
    if ((this.phase === 'ready' || this.phase === 'type') && k.length === 1) this.type(k)
  },
}
