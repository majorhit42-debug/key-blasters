import { go } from '../router.js'
import { esc, makeMenu, byteBox } from '../ui.js'
import { store } from '../store.js'
import { KID_SENTENCES, ACE_SENTENCES } from '../words.js'
import { rankOf, XP } from '../progress.js'
import { setWarp } from '../stars.js'
import { sfx, stopMusic } from '../audio.js'
import { findKorok } from '../secrets.js'

const DURATIONS = [30, 60, 120]
const LINE = 34

function passage(ace) {
  const src = ace ? ACE_SENTENCES : KID_SENTENCES
  let out = []
  while (out.join(' ').length < 2400) out = out.concat([...src].sort(() => Math.random() - 0.5))
  return out.join(' ')
}

// Break text into lines of whole words; each line keeps its trailing space.
function lineStarts(text) {
  const starts = [0]
  let lineStart = 0
  let lastSpace = -1
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ') lastSpace = i
    if (i - lineStart >= LINE && lastSpace > lineStart) {
      lineStart = lastSpace + 1
      starts.push(lineStart)
    }
  }
  return starts
}

export default {
  enter(root) {
    const p = store.current()
    if (!p) return go('profiles')
    stopMusic()
    this.p = p
    this.root = root
    this.dur = DURATIONS.includes(p.speedDur) ? p.speedDur : 60
    root.innerHTML = `
      <div class="sp-top">
        <div class="ls-title">WARP SPEED TEST</div>
        <div class="sp-dur"></div>
      </div>
      <div class="ls-progress"><div class="bar"></div></div>
      <div class="sp-big">
        <div><span>WPM</span><b class="wpm">0</b></div>
        <div><span>TIME</span><b class="time"></b></div>
        <div><span>ACCURACY</span><b class="acc">100%</b></div>
      </div>
      <div class="panel sp-text"></div>
      <div class="hint sp-hint">START TYPING TO BEGIN &nbsp;&middot;&nbsp; LEFT/RIGHT CHANGES TIME &nbsp;&middot;&nbsp; ESC TO GO BACK</div>
      <div class="overlay hidden"></div>`
    this.$ = (s) => root.querySelector(s)
    this.reset()
  },
  exit() {
    clearInterval(this.timer)
    setWarp(1)
  },

  reset() {
    this.phase = 'ready'
    this.text = passage(this.p.type === 'ace')
    this.starts = lineStarts(this.text)
    this.state = new Array(this.text.length).fill(0) // 1 ok, -1 wrong
    this.pos = 0
    this.keystrokes = 0
    this.correctKeys = 0
    this.start = null
    clearInterval(this.timer)
    setWarp(1)
    this.$('.overlay').classList.add('hidden')
    this.$('.sp-hint').style.visibility = 'visible'
    this.paintDur()
    this.render()
    this.stats()
  },

  paintDur() {
    this.$('.sp-dur').innerHTML = DURATIONS.map((d) => `<span class="${d === this.dur ? 'on' : ''}">${d}S</span>`).join('')
    this.$('.time').textContent = this.dur
  },

  lineOf(pos) {
    let l = 0
    while (l + 1 < this.starts.length && this.starts[l + 1] <= pos) l++
    return l
  },

  render() {
    const cur = this.lineOf(this.pos)
    const first = Math.max(0, cur - 1)
    let html = ''
    for (let l = first; l < first + 4 && l < this.starts.length; l++) {
      const a = this.starts[l]
      const b = this.starts[l + 1] ?? this.text.length
      html += `<div class="sp-line${l < cur ? ' past' : ''}">`
      for (let i = a; i < b; i++) {
        const c = this.text[i]
        const st = this.state[i]
        let cls = st === 1 ? 'ok' : st === -1 ? 'bad' : ''
        if (i === this.pos) cls += ' cursor'
        html += `<span class="${cls}">${c === ' ' ? (st === -1 ? '_' : ' ') : esc(c)}</span>`
      }
      html += '</div>'
    }
    this.$('.sp-text').innerHTML = html
  },

  elapsed() { return this.start ? (performance.now() - this.start) / 1000 : 0 },
  correctChars() { return this.state.reduce((n, s) => n + (s === 1 ? 1 : 0), 0) },
  wpm() {
    const t = this.elapsed()
    return t > 2 ? Math.round(this.correctChars() / 5 / (t / 60)) : 0
  },
  acc() { return this.keystrokes ? Math.round((this.correctKeys / this.keystrokes) * 100) : 100 },

  stats() {
    const t = this.elapsed()
    const wpm = this.wpm()
    this.$('.wpm').textContent = wpm
    this.$('.acc').textContent = this.acc() + '%'
    this.$('.time').textContent = Math.max(0, Math.ceil(this.dur - t))
    this.$('.bar').style.width = Math.min(100, (t / this.dur) * 100) + '%'
    if (this.phase === 'play') setWarp(1 + wpm / 8)
  },

  begin() {
    this.phase = 'play'
    this.start = performance.now()
    this.$('.sp-hint').style.visibility = 'hidden'
    this.timer = setInterval(() => {
      this.stats()
      if (this.elapsed() >= this.dur) this.finish()
    }, 100)
  },

  type(k) {
    if (this.phase === 'ready') this.begin()
    if (this.pos >= this.text.length) return
    const expected = this.text[this.pos]
    const ok = k === expected
    this.keystrokes++
    if (ok) { this.correctKeys++; sfx.key() } else sfx.error()
    store.recordKey(this.p, expected, ok)
    this.state[this.pos] = ok ? 1 : -1
    this.pos++
    this.render()
  },

  backspace() {
    if (this.pos === 0) return
    this.pos--
    this.state[this.pos] = 0
    this.render()
  },

  finish() {
    clearInterval(this.timer)
    this.phase = 'done'
    setWarp(1)
    const p = this.p
    const wpm = Math.round(this.correctChars() / 5 / (this.dur / 60))
    const acc = this.acc()
    const oldRank = rankOf(p)
    const pb = wpm > (p.speedBest || 0)
    if (pb) p.speedBest = wpm
    p.speedDur = this.dur
    p.speedHistory = [...(p.speedHistory || []), { wpm, acc, dur: this.dur, at: Date.now() }].slice(-20)
    const xp = store.earn(p, 'speed', XP.speed(wpm), { wpm })
    const rank = rankOf(p)
    const promoted = rank.index > oldRank.index
    const ov = this.$('.overlay')
    ov.classList.remove('hidden')
    ov.innerHTML = `
      <div class="panel results">
        <h2 class="${pb ? 'green' : ''}">${promoted ? 'PROMOTED!' : pb ? 'NEW PERSONAL BEST!' : 'TEST COMPLETE'}</h2>
        <div class="res-stats">
          <div><span>SPEED</span><b>${wpm} WPM</b></div>
          <div><span>ACCURACY</span><b>${acc}%</b></div>
          <div><span>RANK</span><b>${rank.name}</b></div>
        </div>
        <div class="res-xp">+${xp} XP</div>
        <div class="res-note">${rank.next ? `${rank.next.wpm} WPM TO REACH ${rank.next.name}` : 'THE HIGHEST RANK IN THE GALAXY!'}</div>
        <div class="res-byte"></div>
        <div class="res-menu"></div>
      </div>`
    this.byte = byteBox(ov.querySelector('.res-byte'), { scale: 4 })
    this.byte.say(promoted
      ? `Attention all ships! ${p.name} is now ${rank.name}!`
      : acc < 90
        ? 'Lots of mistakes slow you down. Try a little slower and more accurate!'
        : pb ? 'Your fastest run ever. Warp drive engaged!' : 'Good run! Every test makes you faster.')
    if (wpm >= 25) setTimeout(() => findKorok('hermes'), 1500)
    if (promoted || pb) sfx.fanfare()
    else sfx.levelUp()
    this.menu = makeMenu(ov.querySelector('.res-menu'), [
      { label: 'GO AGAIN', act: () => this.reset() },
      { label: 'MAIN MENU', act: () => go('menu') },
    ], { onSelect: (it) => it.act() })
  },

  key(e) {
    if (this.phase === 'done') {
      if (e.key === 'Escape') { sfx.back(); return go('menu') }
      return this.menu.key(e)
    }
    if (e.key === 'Escape') { sfx.back(); return go('menu') }
    if (this.phase === 'ready' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const i = DURATIONS.indexOf(this.dur) + (e.key === 'ArrowLeft' ? -1 : 1)
      this.dur = DURATIONS[(i + DURATIONS.length) % DURATIONS.length]
      sfx.move()
      return this.paintDur()
    }
    if (e.key === 'Backspace') return this.phase === 'play' && this.backspace()
    if (e.key.length === 1) this.type(e.key)
  },
}
