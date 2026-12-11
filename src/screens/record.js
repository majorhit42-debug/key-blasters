import { go } from '../router.js'
import { esc, makeMenu } from '../ui.js'
import { shipImg, spriteImg } from '../sprites.js'
import { store } from '../store.js'
import { LESSONS } from '../lessons.js'
import { rankOf, totalStars, weakKeys, RANKS, SHIP_COLORS } from '../progress.js'
import { keyCaps } from './map.js'
import { playMusic, sfx } from '../audio.js'
import { feedCode, korokCount, KOROKS } from '../secrets.js'

export default {
  enter(root, { initial } = {}) {
    const p = store.current()
    if (!p) return go('profiles')
    playMusic('title')
    const rank = rankOf(p)
    const weak = weakKeys(p)
    const hist = (p.speedHistory || []).slice(-12)
    const maxW = Math.max(20, ...hist.map((h) => h.wpm))
    const pct = rank.next ? Math.round(((rank.wpm - RANKS[rank.index].wpm) / (rank.next.wpm - RANKS[rank.index].wpm)) * 100) : 100

    root.innerHTML = `
      <h1 class="hdr">PILOT RECORD</h1>
      <div class="rec-grid">
        <div class="panel rec-rank">
          <img src="${shipImg(p.color, 6, p.skin)}" alt="">
          <div class="rec-name">${esc(p.name)}</div>
          <div class="rec-rankname">${rank.name}</div>
          <div class="rec-meter"><div style="width:${pct}%"></div></div>
          <div class="rec-small">${rank.next ? `${rank.next.wpm} WPM FOR ${rank.next.name}` : 'MAX RANK!'}</div>
          <div class="rec-korok"><img src="${spriteImg('korok', 3)}" alt=""><span>KOROK SEEDS <b>${korokCount(p)}/${KOROKS.length}</b></span></div>
        </div>
        <div class="panel rec-stats">
          <div><span>TOP SPEED</span><b>${rank.wpm} WPM</b></div>
          <div><span>MISSION STARS</span><b>${totalStars(p)} / ${LESSONS.length * 3}</b></div>
          <div><span>METEOR HIGH SCORE</span><b>${p.arcadeHigh || 0}</b></div>
          <div><span>FURTHEST WAVE</span><b>${p.arcadeWave || 0}</b></div>
        </div>
        <div class="panel rec-hist">
          <div class="rec-h">SPEED TESTS</div>
          <div class="bars">${hist.length
            ? hist.map((h) => `<div class="b" style="height:${Math.max(4, (h.wpm / maxW) * 100)}%"><span>${h.wpm}</span></div>`).join('')
            : '<div class="rec-small">NO TESTS YET. TRY THE WARP SPEED TEST!</div>'}</div>
        </div>
        <div class="panel rec-weak">
          <div class="rec-h">TRICKY KEYS</div>
          ${weak.length
            ? `<div class="weak-list">${weak.map((w) => `<div>${keyCaps(w.k)}<span>${Math.round(w.rate * 100)}% MISSED</span></div>`).join('')}</div>`
            : '<div class="rec-small">NO TRICKY KEYS YET. KEEP TYPING!</div>'}
        </div>
      </div>
      <div class="rec-menu"></div>
      <div class="overlay hidden"></div>`
    this.root = root
    this.hints = false
    this.picker = null
    this.menu = makeMenu(root.querySelector('.rec-menu'), [
      { label: 'PRACTICE TRICKY KEYS', disabled: !weak.length, act: () => go('lesson', { practice: weak.map((w) => w.k) }) },
      { label: 'SHIP COLOR', act: () => this.showColors(p) },
      { label: 'KOROK HINTS', act: () => this.showHints(p) },
      { label: 'MENU', act: () => go('menu') },
    ], { onSelect: (it) => it.act(), initial: initial ?? (weak.length ? 0 : 1) })
  },
  showColors(p) {
    const ov = this.root.querySelector('.overlay')
    ov.innerHTML = `
      <div class="panel recolor">
        <h2>PICK A NEW COLOR</h2>
        <div class="np-ships"></div>
        ${p.skin ? '<div class="recolor-note">THIS TAKES OFF YOUR SECRET SKIN</div>' : ''}
        <div class="hint-close">ENTER TO PAINT &nbsp;&middot;&nbsp; ESC TO CANCEL</div>
      </div>`
    ov.classList.remove('hidden')
    this.picker = makeMenu(ov.querySelector('.np-ships'), SHIP_COLORS.map((c) => ({
      c, html: `<img src="${shipImg(c, 5)}" alt="">`,
    })), {
      cols: 5,
      cls: 'ship-pick',
      initial: Math.max(0, SHIP_COLORS.indexOf(p.color)),
      onSelect: (it) => {
        store.setColor(p, it.c)
        sfx.levelUp()
        go('record', { initial: 1 })
      },
    })
  },
  showHints(p) {
    this.hints = true
    const found = p.koroks || []
    const ov = this.root.querySelector('.overlay')
    ov.innerHTML = `
      <div class="panel hints">
        <h2><img src="${spriteImg('korok', 3)}" alt=""> KOROK SEEDS ${found.length}/${KOROKS.length}</h2>
        ${KOROKS.map((k, i) => `<div class="hint-row${found.includes(k.id) ? ' found' : ''}"><b>${found.includes(k.id) ? 'FOUND' : String(i + 1).padStart(2, '0')}</b><span>${k.hint}</span></div>`).join('')}
        <div class="hint-close blink">PRESS ESC TO CLOSE</div>
      </div>`
    ov.classList.remove('hidden')
  },
  key(e) {
    if (this.picker) {
      if (e.key === 'Escape') {
        this.picker = null
        this.root.querySelector('.overlay').classList.add('hidden')
        sfx.back()
      } else this.picker.key(e)
      return
    }
    if (this.hints) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        this.hints = false
        this.root.querySelector('.overlay').classList.add('hidden')
        sfx.back()
      }
      return
    }
    const code = feedCode(e)
    if (code === 'left') return
    if (code === 'refresh') return go('record')
    if (e.key === 'Escape') { sfx.back(); return go('menu') }
    this.menu.key(e)
  },
}
