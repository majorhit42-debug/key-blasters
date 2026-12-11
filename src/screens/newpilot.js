import { go } from '../router.js'
import { el, esc, makeMenu, byteBox } from '../ui.js'
import { shipImg } from '../sprites.js'
import { store } from '../store.js'
import { SHIP_COLORS } from '../progress.js'
import { playMusic, sfx } from '../audio.js'

export default {
  enter(root) {
    playMusic('title')
    this.root = root
    this.name = ''
    this.type = 'cadet'
    this.color = 0
    root.innerHTML = `<h1 class="hdr">NEW PILOT</h1><div class="np-body"></div><div class="np-byte"></div>`
    this.byte = byteBox(root.querySelector('.np-byte'), { scale: 5 })
    this.stepName()
  },
  exit() { this.byte.stop() },

  stepName() {
    this.step = 'name'
    this.byte.say(store.profiles.length ? 'A new recruit! What should I call you?' : 'Welcome to the Star Academy! I am BYTE. What is your name, pilot?')
    this.body().innerHTML = `
      <div class="np-label">TYPE YOUR NAME:</div>
      <div class="np-name"><span class="np-text"></span><span class="cursor blink">_</span></div>
      <div class="hint">PRESS ENTER WHEN DONE</div>`
    this.paintName()
  },
  paintName() { this.body().querySelector('.np-text').textContent = this.name },

  stepType() {
    this.step = 'type'
    this.byte.say(`Nice to meet you, ${this.name}! Are you brand new to typing, or already a pro?`)
    const b = this.body()
    b.innerHTML = '<div class="np-label">CHOOSE YOUR PATH:</div><div class="np-types"></div>'
    this.menu = makeMenu(b.querySelector('.np-types'), [
      { type: 'cadet', html: '<div class="t-big">CADET</div><div class="t-sm">NEW TO TYPING. LEARN EVERY KEY STEP BY STEP. MISSIONS UNLOCK ONE AT A TIME.</div>' },
      { type: 'ace', html: '<div class="t-big">ACE</div><div class="t-sm">ALREADY TYPE? EVERY MISSION IS OPEN AND THE METEORS ARE FASTER. BUILD SPEED!</div>' },
    ], { cls: 'type-card', onSelect: (it) => { this.type = it.type; this.stepColor() } })
  },

  stepColor() {
    this.step = 'color'
    this.byte.say('Last thing. Pick the color of your starship! You can change it later in your Pilot Record.')
    const b = this.body()
    b.innerHTML = '<div class="np-label">PICK YOUR SHIP:</div><div class="np-ships"></div><div class="hint">ARROWS TO CHOOSE &nbsp;&middot;&nbsp; ENTER TO LAUNCH</div>'
    this.menu = makeMenu(b.querySelector('.np-ships'), SHIP_COLORS.map((c, i) => ({
      i, html: `<img src="${shipImg(c, 5)}" alt="">`,
    })), {
      cols: 5,
      cls: 'ship-pick',
      onSelect: (it) => {
        store.create({ name: this.name, type: this.type, color: SHIP_COLORS[it.i] })
        sfx.levelUp()
        go('menu')
      },
    })
  },

  body() { return this.root.querySelector('.np-body') },

  key(e) {
    if (this.step === 'name') {
      if (e.key === 'Enter') {
        if (this.name.trim()) { this.name = this.name.trim(); sfx.select(); this.stepType() }
        else sfx.error()
      } else if (e.key === 'Backspace') {
        this.name = this.name.slice(0, -1); sfx.key(); this.paintName()
      } else if (e.key === 'Escape') {
        sfx.back(); go(store.profiles.length ? 'profiles' : 'title')
      } else if (/^[a-zA-Z0-9 ]$/.test(e.key) && this.name.length < 10) {
        this.name += e.key.toUpperCase(); sfx.key(); this.paintName()
      }
      return
    }
    if (e.key === 'Escape') {
      sfx.back()
      return this.step === 'color' ? this.stepType() : this.stepName()
    }
    this.menu.key(e)
  },
}
