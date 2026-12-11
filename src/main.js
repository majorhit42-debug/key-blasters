import '@fontsource/press-start-2p'
import './style.css'
import { register, go, current } from './router.js'
import { startStars } from './stars.js'
import { audio } from './audio.js'
import { toast, hideToast } from './ui.js'
import title from './screens/title.js'
import profiles from './screens/profiles.js'
import newpilot from './screens/newpilot.js'
import menu from './screens/menu.js'
import map from './screens/map.js'
import lesson from './screens/lesson.js'
import arcade from './screens/arcade.js'
import speed from './screens/speed.js'
import record from './screens/record.js'
import story from './screens/story.js'
import leaderboard from './screens/board.js'
import './board.js'

register({ title, profiles, newpilot, menu, map, lesson, arcade, speed, record, story, leaderboard })

// The game is drawn at 960x600 and scaled to fit the window.
function fit() {
  const k = Math.min(innerWidth / 960, innerHeight / 600)
  document.getElementById('stage').style.transform = `translate(-50%, -50%) scale(${k})`
}
addEventListener('resize', fit)
fit()

startStars(document.getElementById('stars'))

const muteBtn = document.getElementById('mute')
const paintMute = () => { muteBtn.textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON' }
muteBtn.onclick = (e) => { e.stopPropagation(); audio.toggle(); paintMute(); muteBtn.blur() }
paintMute()

// Keys the browser would otherwise act on (scrolling, quick-find, back).
const PREVENT = new Set([' ', 'Backspace', 'Tab', 'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
let capsShown = false

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key.length === 1 || PREVENT.has(e.key)) e.preventDefault()
  audio.unlock()
  const caps = e.getModifierState?.('CapsLock')
  if (caps && !capsShown) { toast('CAPS LOCK IS ON!', 0); capsShown = true }
  else if (!caps && capsShown) { hideToast(); capsShown = false }
  current()?.key?.(e)
})

// Lets browser tests reach the current screen in dev builds.
if (import.meta.env.DEV) window.__screen = current

document.fonts.load('16px "Press Start 2P"').finally(() => go('title'))
