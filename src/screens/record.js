import { go } from '../router.js'
import { esc, makeMenu } from '../ui.js'
import { shipImg } from '../sprites.js'
import { store } from '../store.js'
import { LESSONS } from '../lessons.js'
import { rankOf, totalStars, weakKeys, RANKS } from '../progress.js'
import { keyCaps } from './map.js'
import { playMusic, sfx } from '../audio.js'

export default {
  enter(root) {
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
          <img src="${shipImg(p.color, 6)}" alt="">
          <div class="rec-name">${esc(p.name)}</div>
          <div class="rec-rankname">${rank.name}</div>
          <div class="rec-meter"><div style="width:${pct}%"></div></div>
          <div class="rec-small">${rank.next ? `${rank.next.wpm} WPM FOR ${rank.next.name}` : 'MAX RANK!'}</div>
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
      <div class="rec-menu"></div>`
    this.menu = makeMenu(root.querySelector('.rec-menu'), [
      { label: 'PRACTICE TRICKY KEYS', disabled: !weak.length, act: () => go('lesson', { practice: weak.map((w) => w.k) }) },
      { label: 'BACK TO MENU', act: () => go('menu') },
    ], { onSelect: (it) => it.act(), initial: weak.length ? 0 : 1 })
  },
  key(e) {
    if (e.key === 'Escape') { sfx.back(); return go('menu') }
    this.menu.key(e)
  },
}
