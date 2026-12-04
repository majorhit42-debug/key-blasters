// On-screen keyboard, finger map and the two helper hands.

export const FINGER_NAMES = [
  'LEFT PINKY', 'LEFT RING', 'LEFT MIDDLE', 'LEFT POINTER', 'THUMB',
  'THUMB', 'RIGHT POINTER', 'RIGHT MIDDLE', 'RIGHT RING', 'RIGHT PINKY',
]
export const FINGER_COLORS = [
  '#ff55ff', '#55ffff', '#55ff55', '#ffff55', '#aaaaaa',
  '#aaaaaa', '#ffff55', '#55ff55', '#55ffff', '#ff55ff',
]

const ROWS = ['`1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./']
const SHIFTED = {
  '`': '~', 1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')',
  '-': '_', '=': '+', '[': '{', ']': '}', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?', '\\': '|',
}
const UNSHIFT = Object.fromEntries(Object.entries(SHIFTED).map(([a, b]) => [b, a]))

const FINGER = { ' ': 5 }
;[['`1qaz', 0], ['2wsx', 1], ['3edc', 2], ['45rtfgvb', 3], ['67yuhjnm', 6], ['8ik,', 7], ['9ol.', 8], ["0-=p[]\\;'/", 9]]
  .forEach(([s, f]) => { for (const c of s) FINGER[c] = f })

export function keyInfo(ch) {
  let base = ch
  let shift = false
  if (/[A-Z]/.test(ch)) { base = ch.toLowerCase(); shift = true }
  else if (UNSHIFT[ch]) { base = UNSHIFT[ch]; shift = true }
  const finger = FINGER[base] ?? 5
  // Capitals use the pinky on the opposite hand for Shift.
  const shiftFinger = shift ? (finger <= 4 ? 9 : 0) : null
  return { base, shift, finger, shiftFinger }
}

export function fingerText(info) {
  if (!info) return ''
  let t = FINGER_NAMES[info.finger]
  if (info.shift) t += ` + ${info.shiftFinger === 9 ? 'RIGHT' : 'LEFT'} SHIFT`
  return t
}

const S = 46
const ROW_START = [0, 69, 82, 106]

export function createKeyboard(parent, known) {
  const wrap = document.createElement('div')
  wrap.className = 'kb'
  parent.appendChild(wrap)
  const keys = {}

  function add(label, x, row, w, cls, id) {
    const d = document.createElement('div')
    d.className = 'key ' + cls
    d.style.left = x + 'px'
    d.style.top = row * S + 'px'
    d.style.width = w - 4 + 'px'
    d.textContent = label
    wrap.appendChild(d)
    if (id != null) keys[id] = d
  }

  ROWS.forEach((row, r) => {
    ;[...row].forEach((c, i) => {
      add(c.toUpperCase(), ROW_START[r] + i * S, r, S, `f${FINGER[c]}${known.has(c) ? ' known' : ''}`, c)
    })
  })
  add('BACK', 598, 0, 86, 'mod')
  add('TAB', 0, 1, 69, 'mod')
  add('\\', 621, 1, 63, 'f9' + (known.has('\\') ? ' known' : ''), '\\')
  add('CAPS', 0, 2, 82, 'mod')
  add('ENTER', 588, 2, 96, 'mod')
  add('SHIFT', 0, 3, 106, 'f0 known', 'shiftL')
  add('SHIFT', 566, 3, 118, 'f9 known', 'shiftR')
  add('', 160, 4, 360, 'f5 known space', ' ')

  let lit = []
  return {
    target(ch) {
      lit.forEach((k) => k.classList.remove('target'))
      lit = []
      if (ch == null) return null
      const info = keyInfo(ch)
      const k = keys[info.base]
      if (k) { k.classList.add('target'); lit.push(k) }
      if (info.shift) {
        const s = keys[info.shiftFinger === 9 ? 'shiftR' : 'shiftL']
        s.classList.add('target')
        lit.push(s)
      }
      return info
    },
    flash(ch, ok) {
      const k = keys[keyInfo(ch).base]
      if (!k) return
      k.classList.remove('hit', 'miss')
      void k.offsetWidth
      k.classList.add(ok ? 'hit' : 'miss')
    },
    markNew(chars) { for (const c of chars) keys[c]?.classList.add('new') },
    clearNew() { Object.values(keys).forEach((k) => k.classList.remove('new')) },
  }
}

// Pinky..pointer for the left hand; the right hand is mirrored.
const FINGER_SHAPES = [
  { x: 6, top: 42, h: 48 },
  { x: 28, top: 22, h: 68 },
  { x: 50, top: 12, h: 78 },
  { x: 72, top: 26, h: 64 },
]

export function createHands(leftParent, rightParent) {
  const fingers = []
  function build(parent, left) {
    const hand = document.createElement('div')
    hand.className = 'hand'
    parent.appendChild(hand)
    const ids = left ? [0, 1, 2, 3] : [9, 8, 7, 6]
    FINGER_SHAPES.forEach((s, i) => {
      const f = document.createElement('div')
      f.className = `finger f${ids[i]}`
      f.style.left = (left ? s.x : 110 - s.x - 20) + 'px'
      f.style.top = s.top + 'px'
      f.style.height = s.h + 'px'
      hand.appendChild(f)
      fingers[ids[i]] = f
    })
    const palm = document.createElement('div')
    palm.className = 'palm'
    palm.style.left = left ? '6px' : '20px'
    hand.appendChild(palm)
    const th = document.createElement('div')
    th.className = `finger thumb ${left ? 'left' : 'right'} f${left ? 4 : 5}`
    hand.appendChild(th)
    fingers[left ? 4 : 5] = th
  }
  build(leftParent, true)
  build(rightParent, false)
  return {
    show(info) {
      fingers.forEach((f) => f.classList.remove('on'))
      if (!info) return
      if (info.finger === 4 || info.finger === 5) {
        fingers[4].classList.add('on')
        fingers[5].classList.add('on')
      } else fingers[info.finger].classList.add('on')
      if (info.shift) fingers[info.shiftFinger].classList.add('on')
    },
  }
}
