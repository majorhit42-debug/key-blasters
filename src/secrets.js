// Easter eggs: Korok seeds to collect, secret codes, and the pop-up that celebrates them.

import { store } from './store.js'
import { sfx } from './audio.js'
import { spriteImg } from './sprites.js'
import { go } from './router.js'
import { XP } from './progress.js'

// Breath of the Wild-style hidden seeds. Hints show in Pilot Record.
export const KOROKS = [
  { id: 'konami', hint: 'A FAMOUS OLD CHEAT CODE WORKS ON THE MENU. UP, UP...' },
  { id: 'antenna', hint: 'BYTE IS TICKLISH. TRY CLICKING HIM ON THE MENU.' },
  { id: 'leaf', hint: 'A LITTLE LEAF SOMETIMES FALLS WITH THE METEORS.' },
  { id: 'streak', hint: 'TYPE 100 KEYS IN A ROW WITHOUT A SINGLE MISTAKE.' },
  { id: 'perfect', hint: 'FINISH ANY MISSION WITH 100% ACCURACY.' },
  { id: 'backrooms', hint: 'SOME SAY IF YOU TYPE NOCLIP ON THE MISSION MAP...' },
  { id: 'hydra', hint: 'CUT OFF EVERY HEAD OF THE HYDRA IN METEOR STORM.' },
  { id: 'bread', hint: 'GIVE A FLYING LOAF OF BREAD A FRESH HAIRCUT.' },
  { id: 'bey', hint: 'ON THE MENU, TYPE WHAT BLADERS SHOUT AT THE LAUNCH.' },
  { id: 'miraculous', hint: 'ON THE MENU, TRANSFORM LIKE A HERO OF PARIS.' },
  { id: 'greens', hint: 'ON THE MENU, TYPE THE NAME OF A COUNTRY BOY IN BIG CITY.' },
  { id: 'hermes', hint: 'RUN LIKE HERMES: 25 WPM IN A WARP SPEED TEST.' },
]

// ─── POP-UP ───────────────────────────────────────────────────────────────────

const queue = []
let showing = false

function pump() {
  if (showing || !queue.length) return
  showing = true
  const { title, sub, img, sound } = queue.shift()
  const fx = document.getElementById('fx')
  fx.innerHTML = `<div class="fx-card">${img ? `<img src="${img}" alt="">` : ''}<div class="fx-title">${title}</div><div class="fx-sub">${sub}</div></div>`
  fx.classList.add('show')
  sound?.()
  setTimeout(() => {
    fx.classList.remove('show')
    setTimeout(() => { showing = false; pump() }, 300)
  }, 2600)
}

export function celebrate(title, sub, opts = {}) {
  queue.push({ title, sub, ...opts })
  pump()
}

export function korokCount(p) { return (p.koroks || []).length }

export function findKorok(id) {
  const p = store.current()
  if (!p) return false
  p.koroks = p.koroks || []
  if (p.koroks.includes(id)) return false
  p.koroks.push(id)
  store.earn(p, 'korok', XP.korok)
  celebrate('YAHAHA!', `YOU FOUND ME! KOROK SEED ${p.koroks.length}/${KOROKS.length}`, { img: spriteImg('korok', 6), sound: sfx.korok })
  return true
}

// ─── SECRET CODES ─────────────────────────────────────────────────────────────
// Typed on the menu, mission map or pilot record. Typing a skin code again takes it off.

function toggleSkin(p, skin) {
  p.skin = p.skin === skin ? null : skin
  store.save()
  return p.skin === skin
}

const CODES = [
  {
    code: 'letitrip',
    run(p) {
      const on = toggleSkin(p, 'bey')
      celebrate('3... 2... 1...', on ? 'LET IT RIP! YOUR SHIP IS A SPINNING TOP!' : 'BEY RETURNED TO THE LAUNCHER.', { sound: sfx.launch })
      const stage = document.getElementById('stage')
      stage.classList.remove('spin')
      void stage.offsetWidth
      stage.classList.add('spin')
      setTimeout(() => stage.classList.remove('spin'), 1300)
      findKorok('bey')
    },
  },
  {
    code: 'spotson',
    run(p) {
      const on = toggleSkin(p, 'ladybug')
      celebrate(on ? 'SPOTS ON!' : 'SPOTS OFF!', on ? 'YOUR SHIP HAS LADYBUG LUCK NOW.' : 'BACK TO YOUR NORMAL SHIP.', { sound: sfx.fanfare })
      findKorok('miraculous')
    },
  },
  {
    code: 'clawsout',
    run(p) {
      const on = toggleSkin(p, 'catnoir')
      celebrate(on ? 'CLAWS OUT!' : 'CLAWS IN!', on ? 'CAT NOIR MODE ENGAGED.' : 'BACK TO YOUR NORMAL SHIP.', { sound: sfx.fanfare })
      findKorok('miraculous')
    },
  },
  {
    code: 'cricket',
    run(p) {
      const on = toggleSkin(p, 'cricket')
      celebrate(on ? 'WELCOME TO BIG CITY!' : 'BACK TO SMALLTOWN', on ? 'YOUR SHIP GOT A FARM-FRESH PAINT JOB.' : 'BACK TO YOUR NORMAL SHIP.', { sound: sfx.levelUp })
      findKorok('greens')
    },
  },
  {
    code: 'noclip',
    run() {
      sfx.bigBoom()
      go('lesson', { secret: 'backrooms' })
      return 'left'
    },
  },
]

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
let typed = ''
let keys = []

// Returns 'refresh' if the screen should redraw (new ship skin), 'left' if it changed screens.
export function feedCode(e) {
  const p = store.current()
  if (!p) return null
  keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-KONAMI.length)
  if (keys.join() === KONAMI.join()) {
    keys = []
    celebrate('UP UP DOWN DOWN...', '+30 LIVES! (JUST KIDDING.)', { sound: sfx.levelUp })
    findKorok('konami')
    return null
  }
  if (!/^[a-z]$/i.test(e.key)) return null
  typed = (typed + e.key.toLowerCase()).slice(-12)
  for (const c of CODES) {
    if (typed.endsWith(c.code)) {
      typed = ''
      return c.run(p) || 'refresh'
    }
  }
  return null
}
