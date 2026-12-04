import { sfx } from './audio.js'
import { byteImg } from './sprites.js'

export function el(tag, cls = '', html = '') {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html) e.innerHTML = html
  return e
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

export function starsHtml(n, total = 3, cls = '') {
  let h = ''
  for (let i = 0; i < total; i++) h += `<i class="star ${cls}${i < n ? ' on' : ''}"></i>`
  return h
}

// Keyboard + mouse menu. cols > 1 makes it a grid.
export function makeMenu(parent, items, { onSelect, onMove, cols = 1, initial = 0, cls = 'menu-item' } = {}) {
  let idx = Math.min(initial, items.length - 1)
  if (items[idx]?.disabled) idx = items.findIndex((it) => !it.disabled)
  const nodes = items.map((it, i) => {
    const d = el('div', cls + (it.disabled ? ' disabled' : ''), it.html ?? esc(it.label))
    d.onmouseenter = () => { if (!it.disabled && idx !== i) { idx = i; render(); onMove?.(items[idx], idx) } }
    d.onclick = (e) => { e.stopPropagation(); if (!it.disabled) { idx = i; render(); choose() } }
    parent.appendChild(d)
    return d
  })
  function render() { nodes.forEach((n, i) => n.classList.toggle('sel', i === idx)) }
  function move(d) {
    let n = idx
    for (let k = 0; k < items.length; k++) {
      n = (n + d + items.length) % items.length
      if (!items[n].disabled) break
    }
    if (n !== idx) { idx = n; sfx.move(); render(); onMove?.(items[idx], idx) }
  }
  function choose() { sfx.select(); onSelect?.(items[idx], idx) }
  render()
  onMove?.(items[idx], idx)
  return {
    key(e) {
      const k = e.key
      if (k === 'ArrowUp') move(-cols)
      else if (k === 'ArrowDown') move(cols)
      else if (k === 'ArrowLeft' && cols > 1) move(-1)
      else if (k === 'ArrowRight' && cols > 1) move(1)
      else if (k === 'Enter' || k === ' ') choose()
      else {
        const hot = items.findIndex((it) => !it.disabled && it.hotkey && it.hotkey === k.toLowerCase())
        if (hot >= 0) { idx = hot; render(); choose() }
        else return false
      }
      return true
    },
    get index() { return idx },
  }
}

// BYTE the robot with a speech bubble that types itself out.
export function byteBox(parent, { scale = 5, cls = '' } = {}) {
  const box = el('div', 'byte-box ' + cls)
  const img = el('img', 'byte-img')
  img.src = byteImg(scale)
  img.alt = 'BYTE the robot'
  const bubble = el('div', 'bubble')
  box.append(img, bubble)
  parent.appendChild(box)
  let timer = null
  return {
    el: box,
    say(text, { instant = false } = {}) {
      clearInterval(timer)
      if (instant) { bubble.textContent = text; img.src = byteImg(scale); return }
      let i = 0
      bubble.textContent = ''
      timer = setInterval(() => {
        i++
        bubble.textContent = text.slice(0, i)
        img.src = byteImg(scale, i % 6 < 3)
        if (i % 3 === 0) sfx.blip()
        if (i >= text.length) { clearInterval(timer); img.src = byteImg(scale) }
      }, 22)
    },
    stop() { clearInterval(timer) },
  }
}

let toastTimer = null
export function toast(msg, ms = 1600) {
  const t = document.getElementById('toast')
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(toastTimer)
  if (ms) toastTimer = setTimeout(() => t.classList.remove('show'), ms)
}
export function hideToast() {
  document.getElementById('toast').classList.remove('show')
}
