import { go } from '../router.js'
import { el, esc, makeMenu } from '../ui.js'
import { shipImg } from '../sprites.js'
import { store } from '../store.js'
import { rankOf } from '../progress.js'
import { playMusic, sfx } from '../audio.js'

export default {
  enter(root) {
    playMusic('title')
    this.root = root
    this.confirm = null
    root.innerHTML = `
      <h1 class="hdr">WHO'S PLAYING?</h1>
      <div class="pilots"></div>
      <div class="hint">ARROWS + ENTER TO PICK &nbsp;&middot;&nbsp; DELETE TO REMOVE A PILOT</div>
      <div class="overlay hidden"></div>`
    const items = store.profiles.map((p) => ({
      p,
      html: `<img src="${shipImg(p.color, 5, p.skin)}" alt=""><div class="pc-name">${esc(p.name)}</div>
             <div class="pc-rank">${rankOf(p).name}</div><div class="pc-type">${p.type === 'ace' ? 'ACE' : 'CADET'}</div>`,
    }))
    items.push({ html: '<div class="pc-plus">+</div><div class="pc-name">NEW PILOT</div>' })
    const cur = store.profiles.findIndex((p) => p.id === store.current()?.id)
    this.menu = makeMenu(root.querySelector('.pilots'), items, {
      cols: 4,
      cls: 'pilot-card',
      initial: Math.max(0, cur),
      onSelect: (it) => {
        if (!it.p) return go('newpilot')
        store.select(it.p.id)
        go('menu')
      },
    })
    this.items = items
  },
  key(e) {
    if (this.confirm) {
      if (e.key === 'y' || e.key === 'Y') {
        store.remove(this.confirm.id)
        sfx.boom()
        this.confirm = null
        if (store.profiles.length) go('profiles')
        else go('newpilot')
      } else if (e.key === 'n' || e.key === 'N' || e.key === 'Escape') {
        this.confirm = null
        this.root.querySelector('.overlay').classList.add('hidden')
        sfx.back()
      }
      return
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const p = this.items[this.menu.index].p
      if (!p) return
      this.confirm = p
      const ov = this.root.querySelector('.overlay')
      ov.innerHTML = `<div class="panel confirm"><h2 class="red">DELETE ${esc(p.name)}?</h2>
        <p>ALL STARS AND SCORES WILL BE LOST.</p><p class="hl">Y = YES &nbsp;&nbsp; N = NO</p></div>`
      ov.classList.remove('hidden')
      sfx.error()
      return
    }
    if (e.key === 'Escape') { sfx.back(); return go('title') }
    this.menu.key(e)
  },
}
