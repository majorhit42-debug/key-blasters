import { go } from '../router.js'
import { byteImg } from '../sprites.js'
import { playMusic, sfx } from '../audio.js'
import { store } from '../store.js'

export default {
  enter(root) {
    const touchOnly = matchMedia('(hover: none) and (pointer: coarse)').matches
    root.innerHTML = `
      <div class="title-wrap">
        <div class="logo"><span class="logo-1">KEY</span><span class="logo-2">BLASTERS</span></div>
        <div class="tagline">A TYPING ADVENTURE IN SPACE</div>
        <img class="title-byte bob" src="${byteImg(8)}" alt="">
        <div class="press blink">${touchOnly ? 'THIS GAME NEEDS A KEYBOARD' : 'PRESS ANY KEY'}</div>
        <div class="title-foot">FOR CADETS AGE 6 TO 106</div>
      </div>`
    root.onclick = () => this.next()
    playMusic('title')
  },
  next() {
    sfx.select()
    if (store.profiles.length) go('profiles')
    else go('newpilot')
  },
  key() { this.next() },
}
