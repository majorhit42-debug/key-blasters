import { go } from '../router.js'
import { esc, makeMenu, byteBox } from '../ui.js'
import { shipImg } from '../sprites.js'
import { store } from '../store.js'
import { LESSONS } from '../lessons.js'
import { rankOf, nextMission, totalStars } from '../progress.js'
import { playMusic, sfx } from '../audio.js'
import { feedCode, findKorok, korokCount, KOROKS } from '../secrets.js'
import { CHAPTERS } from '../story.js'

export default {
  enter(root) {
    const p = store.current()
    if (!p) return go('profiles')
    playMusic('title')
    const rank = rankOf(p)
    root.innerHTML = `
      <div class="menu-top">
        <img src="${shipImg(p.color, 3, p.skin)}" alt="">
        <div>PILOT <span class="hl">${esc(p.name)}</span></div>
        <div>RANK <span class="hl">${rank.name}</span></div>
        <div>STARS <span class="hl">${totalStars(p)}/${LESSONS.length * 3}</span></div>
      </div>
      <div class="menu-logo"><span class="logo-1">KEY</span> <span class="logo-2">BLASTERS</span></div>
      <div class="menu-body">
        <div class="panel menu-panel"></div>
        <div class="menu-side"></div>
      </div>
      <div class="hint">ARROWS + ENTER &nbsp;&middot;&nbsp; OR PRESS A NUMBER</div>`
    this.byte = byteBox(root.querySelector('.menu-side'), { scale: 6 })
    this.byte.el.querySelector('.byte-img').onclick = (e) => {
      e.stopPropagation()
      this.byte.say('Hee hee! That tickles!')
      findKorok('antenna')
    }

    const nm = nextMission(p)
    const academyTip = nm >= 0
      ? `Next up: Mission ${nm + 1}, ${LESSONS[nm].title}. ${LESSONS[nm].keys ? 'New keys: ' + [...LESSONS[nm].keys].join(' ').toUpperCase() + '!' : 'Let\'s go!'}`
      : 'You have cleared every mission! Go for 3 stars on all of them.'

    const sDone = (p.story?.done || []).length
    const storyTip = sDone >= CHAPTERS.length
      ? 'You saved the galaxy! Replay any chapter of The Great Key Heist.'
      : sDone ? `The Great Key Heist continues! Chapter ${sDone + 1} is waiting.` : 'GLITCH stole every letter in the galaxy! Help me get them back in The Great Key Heist.'
    const items = [
      { hotkey: '1', go: 'map', label: '1. STAR ACADEMY', tip: academyTip },
      { hotkey: '2', go: 'story', label: '2. STORY MODE', tip: storyTip },
      { hotkey: '3', go: 'arcade', label: '3. METEOR STORM', tip: 'Meteors are falling on the space station! Type the word on a meteor to blast it.' },
      { hotkey: '4', go: 'speed', label: '4. WARP SPEED TEST', tip: `How fast can you type? Your best is ${p.speedBest || 0} WPM. That means words per minute.` },
      { hotkey: '5', go: 'leaderboard', label: '5. LEADERBOARD', tip: `See how you stack up against your whole crew! You have ${p.xp || 0} XP.` },
      { hotkey: '6', go: 'record', label: '6. PILOT RECORD', tip: `Your rank, best scores, tricky keys, and your ship color. Korok seeds found: ${korokCount(p)}/${KOROKS.length}.` },
      { hotkey: '7', go: 'profiles', label: '7. SWITCH PILOT', tip: 'Let someone else take the controls.' },
    ]
    this.menu = makeMenu(root.querySelector('.menu-panel'), items, {
      onMove: (it) => this.byte.say(it.tip),
      onSelect: (it) => go(it.go),
    })
  },
  exit() { this.byte?.stop() },
  key(e) {
    const code = feedCode(e)
    if (code === 'left') return
    if (code === 'refresh') return go('menu')
    if (e.key === 'Escape') { sfx.back(); return go('profiles') }
    this.menu.key(e)
  },
}
