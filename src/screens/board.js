// LEADERBOARD: every pilot in the crew, ranked by XP, with a chart of how
// everyone's XP (or speed) has climbed over time.

import { go } from '../router.js'
import { esc, byteBox } from '../ui.js'
import { shipImg } from '../sprites.js'
import { store } from '../store.js'
import { board, mergeByName } from '../board.js'
import { playMusic, sfx } from '../audio.js'

const CW = 500 // chart size
const CH = 330
const PAD = { l: 44, r: 92, t: 14, b: 30 }
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const day = (t) => { const d = new Date(t); return `${MONTHS[d.getMonth()]} ${d.getDate()}` }

function niceMax(v) {
  const steps = [20, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 20000, 50000]
  return steps.find((s) => s >= v) || Math.ceil(v / 10000) * 10000
}

// Push labels apart so names don't overlap at the right edge.
function spreadLabels(items, min = 13) {
  items.sort((a, b) => a.y - b.y)
  for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < min) items[i].y = items[i - 1].y + min
  const over = items.length ? items[items.length - 1].y - (CH - PAD.b) : 0
  if (over > 0) items.forEach((it) => { it.y -= over })
}

function chartSvg(pilots, mode) {
  const series = pilots.map((p) => {
    let pts
    if (mode === 'xp') {
      const logged = p.log.reduce((a, e) => a + e.xp, 0)
      let total = Math.max(0, p.xp - logged)
      pts = p.log.map((e) => ({ t: e.at, v: (total += e.xp) }))
    } else {
      pts = p.log.filter((e) => e.k === 'speed' && e.wpm != null).map((e) => ({ t: e.at, v: e.wpm }))
    }
    return { p, pts }
  }).filter((s) => s.pts.length)

  if (!series.length) {
    return `<div class="lb-empty">${mode === 'xp' ? 'NO XP YET. GO PLAY SOMETHING!' : 'NO SPEED TESTS YET.<br><br>TRY THE WARP SPEED TEST!'}</div>`
  }
  const now = Date.now()
  const t0 = Math.min(...series.map((s) => s.pts[0].t))
  const t1 = Math.max(now, t0 + 3600_000)
  const vmax = niceMax(Math.max(...series.flatMap((s) => s.pts.map((q) => q.v))) * 1.05)
  const X = (t) => PAD.l + ((t - t0) / (t1 - t0)) * (CW - PAD.l - PAD.r)
  const Y = (v) => CH - PAD.b - (v / vmax) * (CH - PAD.t - PAD.b)

  let svg = `<svg width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" shape-rendering="crispEdges">`
  for (let i = 0; i <= 4; i++) {
    const v = (vmax / 4) * i
    svg += `<line x1="${PAD.l}" x2="${CW - PAD.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${i ? '#222266' : '#aaaaaa'}" stroke-width="2"/>`
    svg += `<text x="${PAD.l - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${Math.round(v)}</text>`
  }
  svg += `<text x="${PAD.l}" y="${CH - 8}" class="ax">${day(t0)}</text>`
  svg += `<text x="${CW - PAD.r}" y="${CH - 8}" text-anchor="end" class="ax">NOW</text>`

  const labels = []
  for (const { p, pts } of series) {
    let d = ''
    pts.forEach((q, i) => {
      const x = X(q.t).toFixed(1)
      const y = Y(q.v).toFixed(1)
      // XP only goes up in steps; speed tests connect point to point.
      d += i === 0 ? `M${x},${y}` : mode === 'xp' ? `H${x}V${y}` : `L${x},${y}`
    })
    const last = pts[pts.length - 1]
    if (mode === 'xp') d += `H${X(now).toFixed(1)}`
    svg += `<path d="${d}" fill="none" stroke="${p.color}" stroke-width="3"/>`
    if (mode === 'speed') {
      for (const q of pts) svg += `<rect x="${X(q.t) - 3}" y="${Y(q.v) - 3}" width="6" height="6" fill="${p.color}"/>`
    }
    labels.push({ p, y: Y(last.v), x: mode === 'xp' ? X(now) : X(last.t), v: last.v })
  }
  spreadLabels(labels)
  for (const l of labels) {
    svg += `<text x="${CW - PAD.r + 8}" y="${l.y + 4}" class="nm" fill="${l.p.color}">${esc(l.p.name)}</text>`
  }
  return svg + '</svg>'
}

export default {
  enter(root, { askCrew = false } = {}) {
    const p = store.current()
    if (!p) return go('profiles')
    playMusic('title')
    this.root = root
    this.mode = 'xp'
    this.me = p.name
    if (!board.crew || askCrew) this.askCrew()
    else this.load()
  },
  exit() { this.byte?.stop() },

  askCrew() {
    this.phase = 'crew'
    this.code = board.crew || ''
    this.root.innerHTML = `
      <h1 class="hdr">LEADERBOARD</h1>
      <div class="np-body">
        <div class="np-label">TYPE YOUR CREW CODE:</div>
        <div class="np-name"><span class="np-text"></span><span class="cursor blink">_</span></div>
        <div class="hint">LETTERS AND NUMBERS &nbsp;&middot;&nbsp; ENTER WHEN DONE &nbsp;&middot;&nbsp; ESC FOR MENU</div>
      </div>
      <div class="np-byte"></div>`
    this.byte = byteBox(this.root.querySelector('.np-byte'), { scale: 5 })
    this.byte.say('Make up a secret crew code. Everyone in your family types the SAME code on their computer, and you all show up on one leaderboard!')
    this.paintCode()
  },
  paintCode() { this.root.querySelector('.np-text').textContent = this.code.toUpperCase() },

  async load() {
    this.phase = 'loading'
    this.root.innerHTML = `
      <h1 class="hdr">LEADERBOARD</h1>
      <div class="lb-crew">CREW ${esc(board.crew.toUpperCase())}</div>
      <div class="lb-loading blink">CONTACTING STAR BASE...</div>`
    try {
      this.pilots = mergeByName(await board.load())
      if (this.phase !== 'loading') return
      this.render()
    } catch {
      if (this.phase !== 'loading') return
      this.phase = 'error'
      this.root.querySelector('.lb-loading').outerHTML = `
        <div class="lb-loading red">NO SIGNAL FROM STAR BASE.</div>
        <div class="hint">ARE YOU ONLINE? &nbsp; R TO RETRY &nbsp;&middot;&nbsp; ESC FOR MENU</div>`
    }
  },

  render() {
    this.phase = 'show'
    const rows = this.pilots.slice(0, 8).map((q, i) => `
      <div class="lb-row${q.name === this.me ? ' me' : ''}">
        <div class="lb-pos">${i + 1}</div>
        <img src="${shipImg(q.color, 2, q.skin)}" alt="">
        <div class="lb-who">
          <div class="lb-name" style="color:${q.color}">${esc(q.name)}</div>
          <div class="lb-sub">${q.speedBest} WPM &middot; ${q.stars}<i class="star on sm"></i> &middot; CH ${q.chapters} &middot; ${q.arcadeHigh} PTS</div>
        </div>
        <div class="lb-xp">${q.xp}<span>XP</span></div>
      </div>`).join('')
    this.root.innerHTML = `
      <h1 class="hdr">LEADERBOARD</h1>
      <div class="lb-crew">CREW ${esc(board.crew.toUpperCase())}</div>
      <div class="lb-body">
        <div class="panel lb-table">${rows || '<div class="lb-empty">NO PILOTS YET</div>'}</div>
        <div class="panel lb-chart">
          <div class="lb-tabs"><span data-m="xp">XP RACE</span><span data-m="speed">TOP SPEED</span></div>
          <div class="lb-svg"></div>
        </div>
      </div>
      <div class="hint">LEFT/RIGHT SWITCH CHART &nbsp;&middot;&nbsp; R REFRESH &nbsp;&middot;&nbsp; C CHANGE CREW &nbsp;&middot;&nbsp; ESC MENU</div>`
    this.root.querySelectorAll('.lb-tabs span').forEach((s) => {
      s.onclick = (e) => { e.stopPropagation(); this.setMode(s.dataset.m) }
    })
    this.paintChart()
  },
  setMode(m) {
    if (m === this.mode) return
    this.mode = m
    sfx.move()
    this.paintChart()
  },
  paintChart() {
    this.root.querySelectorAll('.lb-tabs span').forEach((s) => s.classList.toggle('on', s.dataset.m === this.mode))
    this.root.querySelector('.lb-svg').innerHTML = chartSvg(this.pilots, this.mode)
  },

  key(e) {
    if (this.phase === 'crew') {
      if (e.key === 'Enter') {
        if (this.code.length >= 3) { board.setCrew(this.code); sfx.levelUp(); this.byte.stop(); this.load() }
        else { sfx.error(); this.byte.say('At least 3 letters or numbers, please!') }
      } else if (e.key === 'Backspace') { this.code = this.code.slice(0, -1); sfx.key(); this.paintCode() }
      else if (e.key === 'Escape') { sfx.back(); go('menu') }
      else if (/^[a-zA-Z0-9]$/.test(e.key) && this.code.length < 16) { this.code += e.key.toLowerCase(); sfx.key(); this.paintCode() }
      return
    }
    if (e.key === 'Escape') { sfx.back(); return go('menu') }
    if (e.key === 'r' || e.key === 'R') { sfx.select(); return this.load() }
    if (e.key === 'c' || e.key === 'C') { sfx.select(); return this.askCrew() }
    if (this.phase !== 'show') return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Tab') this.setMode(this.mode === 'xp' ? 'speed' : 'xp')
  },
}
