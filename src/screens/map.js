import { go } from '../router.js'
import { el, esc, makeMenu, starsHtml } from '../ui.js'
import { store } from '../store.js'
import { LESSONS, SECTORS } from '../lessons.js'
import { isUnlocked, nextMission } from '../progress.js'
import { FINGER_COLORS, keyInfo } from '../keyboard.js'
import { playMusic, sfx } from '../audio.js'
import { feedCode } from '../secrets.js'

export function keyCaps(keys) {
  return [...keys].map((k) => `<span class="cap" style="--fc:${FINGER_COLORS[keyInfo(k).finger]}">${esc(k.toUpperCase())}</span>`).join('')
}

export default {
  enter(root, { select } = {}) {
    const p = store.current()
    if (!p) return go('profiles')
    playMusic('title')
    root.innerHTML = `
      <h1 class="hdr">STAR ACADEMY</h1>
      <div class="map-wrap"><div class="map-sectors"></div><div class="map-grid"></div></div>
      <div class="panel map-info"></div>
      <div class="hint">ARROWS TO MOVE &nbsp;&middot;&nbsp; ENTER TO LAUNCH &nbsp;&middot;&nbsp; ESC FOR MENU</div>`
    const sectors = root.querySelector('.map-sectors')
    SECTORS.forEach((s, i) => sectors.appendChild(el('div', 'sector', `SECTOR ${i + 1}<br><span>${s}</span>`)))
    const info = root.querySelector('.map-info')

    const items = LESSONS.map((L, i) => {
      const open = isUnlocked(p, i)
      const stars = p.lessons[i]?.stars || 0
      const sub = L.keys && !L.numbers ? keyCaps(L.keys) : `<span class="tile-tag">${L.review ? 'REVIEW' : L.caps ? 'CAPITALS' : L.numbers ? 'NUMBERS' : 'SENTENCES'}</span>`
      return {
        i, open,
        html: open
          ? `<div class="tile-num">${String(i + 1).padStart(2, '0')}</div><div class="tile-keys">${sub}</div><div class="tile-stars">${starsHtml(stars)}</div>`
          : `<div class="tile-num">${String(i + 1).padStart(2, '0')}</div><div class="tile-lock">LOCKED</div>`,
      }
    })
    const start = select ?? Math.max(0, nextMission(p))
    this.menu = makeMenu(root.querySelector('.map-grid'), items, {
      cols: 5,
      cls: 'tile',
      initial: start,
      onMove: (it) => {
        const L = LESSONS[it.i]
        const best = p.lessons[it.i]
        info.innerHTML = it.open
          ? `<div class="mi-title">MISSION ${it.i + 1}: ${L.title}</div>
             <div class="mi-tip">${esc(L.tip)}</div>
             <div class="mi-best">${best ? `BEST: ${best.wpm} WPM &nbsp; ${best.acc}% ACCURATE` : 'NOT FLOWN YET'}</div>`
          : `<div class="mi-title dim">MISSION ${it.i + 1}: ???</div><div class="mi-tip">Earn at least 1 star on mission ${it.i} to unlock this one.</div>`
      },
      onSelect: (it) => {
        if (!it.open) { sfx.error(); return }
        go('lesson', { index: it.i })
      },
    })
  },
  key(e) {
    if (feedCode(e) === 'left') return
    if (e.key === 'Escape') { sfx.back(); return go('menu') }
    this.menu.key(e)
  },
}
