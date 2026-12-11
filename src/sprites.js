// Pixel art drawn from text grids. Each character is one pixel; '.' is clear.

const PAL = {
  w: '#ffffff', g: '#aaaaaa', d: '#555555', k: '#000000',
  c: '#55ffff', C: '#00aaaa', b: '#5555ff', B: '#0000aa',
  y: '#ffff55', o: '#ff8800', r: '#ff5555', R: '#aa0000',
  m: '#ff55ff', G: '#55ff55', n: '#aa5500', p: '#ffcc99',
}

export function makeSprite(rows, scale = 4, overrides = {}) {
  const w = Math.max(...rows.map((r) => r.length))
  const c = document.createElement('canvas')
  c.width = w * scale
  c.height = rows.length * scale
  const x = c.getContext('2d')
  rows.forEach((row, j) => {
    ;[...row].forEach((ch, i) => {
      const col = ch in overrides ? overrides[ch] : PAL[ch]
      if (!col) return
      x.fillStyle = col
      x.fillRect(i * scale, j * scale, scale, scale)
    })
  })
  return c
}

// BYTE, the robot who runs the academy.
const BYTE = [
  '.......y........',
  '.......g........',
  '...wwwwwwwwww...',
  '..wggggggggggw..',
  '..wgkkggggkkgw..',
  '..wgkcggggkcgw..',
  '..wggggggggggw..',
  '..wggkkkkkkggw..',
  '..wggggggggggw..',
  '...wwwwwwwwww...',
  '......dddd......',
  '..bbbbbbbbbbbb..',
  '.bbwbbbyybbbwbb.',
  '.bb.bbbrrbbb.bb.',
  '.gg.bbbbbbbb.gg.',
  '....bb....bb....',
  '...ddd....ddd...',
]

// BYTE blinking / talking frame.
const BYTE_TALK = BYTE.map((r, i) => (i === 7 ? '..wggkwwwwkggw..' : i === 4 ? '..wgkkggggkkgw..' : r))

const SHIP = [
  '......w......',
  '.....wcw.....',
  '.....wcw.....',
  '....wwcww....',
  '....wsssw....',
  '...wwsssww...',
  '..rwwssswwr..',
  '.rrwwwwwwwrr.',
  'rrrwsw.wswrrr',
  'r...y...y...r',
  '....o...o....',
]

// Easter-egg sprites: a Korok, a loaf of bread with a face, a spinning top.
const SPRITES = {
  korok: [
    '.....GG.....',
    '....GGGG....',
    '...GGGGGG...',
    '..GGkGGkGG..',
    '..GGGGGGGG..',
    '...GGkkGG...',
    '....GGGG....',
    '.....nn.....',
    '...nnnnnn...',
    '..n..nn..n..',
    '.....nn.....',
    '....n..n....',
  ],
  bread: [
    '....nnnnnn....',
    '..nnyyyyyynn..',
    '.nyyoyyyyoyyn.',
    'nyyyyyyyyyyyyn',
    'noookooooookon',
    'noooooooooooon',
    'nooooRRRRoooon',
    'noooooooooooon',
    '.nnnnnnnnnnnn.',
  ],
  bey: [
    '.....ww.....',
    '...cccccc...',
    '.cwcccccwcc.',
    'cccbbbbbbccc',
    '.cbbbyybbbc.',
    '..bbbbbbbb..',
    '....dddd....',
    '.....dd.....',
    '.....d......',
  ],
}

// Story Mode faces. GLITCH is BYTE's corrupted copy, so he is drawn from BYTE.
const HERMES = [
  '....yyyyyy....',
  'w..yyyyyyyy..w',
  'ww.yyyyyyyy.ww',
  '.wwyyyyyyyyww.',
  '..wnnnnnnnnw..',
  '...nppppppn...',
  '...pkppppkp...',
  '...pppppppp...',
  '...ppprrppp...',
  '....pppppp....',
  '.....pppp.....',
  '...cccccccc...',
  '..cccccccccc..',
  '..cc.cccc.cc..',
]
const GLITCH_COLORS = { w: '#ff55ff', g: '#555555', c: '#ff5555', y: '#ff5555', b: '#aa0000', r: '#ffff55', d: '#333333' }

export function faceImg(who, scale = 6) {
  const key = `face${who}${scale}`
  if (!cache[key]) {
    const c = who === 'glitch' ? makeSprite(BYTE, scale, GLITCH_COLORS)
      : who === 'hermes' ? makeSprite(HERMES, scale)
      : who === 'byte' ? makeSprite(BYTE, scale)
      : spriteCanvas(who, scale)
    cache[key] = c.toDataURL()
  }
  return cache[key]
}

// Ship skins unlocked by secret codes (see secrets.js).
const SKINS = {
  ladybug: { s: '#ff5555', w: '#ff5555', c: '#000000', r: '#000000', y: '#ffffff' },
  catnoir: { s: '#000000', w: '#333333', c: '#55ff55', r: '#55ff55', y: '#55ff55', o: '#00aa00' },
  bey: { s: '#5555ff', w: '#aaaaaa', c: '#ffffff', r: '#ff5555' },
  cricket: { s: '#55ff55', w: '#ffffff', c: '#aa5500', r: '#ff8800' },
}

const cache = {}

export function byteImg(scale = 4, talk = false) {
  const key = `byte${scale}${talk}`
  if (!cache[key]) cache[key] = makeSprite(talk ? BYTE_TALK : BYTE, scale).toDataURL()
  return cache[key]
}

export function spriteCanvas(name, scale = 4) {
  return makeSprite(SPRITES[name], scale)
}

export function spriteImg(name, scale = 4) {
  const key = `${name}${scale}`
  if (!cache[key]) cache[key] = spriteCanvas(name, scale).toDataURL()
  return cache[key]
}

export function shipCanvas(color, scale = 4, skin = null) {
  return makeSprite(SHIP, scale, { s: color, ...SKINS[skin] })
}

export function shipImg(color, scale = 4, skin = null) {
  const key = `ship${color}${scale}${skin}`
  if (!cache[key]) cache[key] = shipCanvas(color, scale, skin).toDataURL()
  return cache[key]
}

const METEOR_COLORS = {
  rock: ['#aaaaaa', '#887766', '#555555'],
  golden: ['#ffff55', '#ff8800', '#aa5500'],
  hydra: ['#55ff55', '#00aa00', '#aa00aa'],
}

// A lumpy pixel meteor with craters. r is the radius in pixels (cells).
export function meteorCanvas(r, scale = 4, kind = 'rock') {
  const n = r * 2 + 1
  const c = document.createElement('canvas')
  c.width = c.height = n * scale
  const x = c.getContext('2d')
  const base = METEOR_COLORS[kind] || METEOR_COLORS.rock
  const bumps = Array.from({ length: 6 }, () => Math.random() * 0.8 - 0.4)
  const craters = Array.from({ length: Math.max(2, Math.floor(r / 2)) }, () => {
    const a = Math.random() * Math.PI * 2
    const d = Math.random() * r * 0.6
    return { x: r + Math.cos(a) * d, y: r + Math.sin(a) * d, s: 1 + Math.random() * (r / 4) }
  })
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const dx = i - r
      const dy = j - r
      const ang = Math.atan2(dy, dx)
      const bump = bumps[Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 6) % 6]
      const edge = r + bump
      const d = Math.hypot(dx, dy)
      if (d > edge) continue
      let col = base[1]
      if (d > edge - 1.2) col = base[2]
      else if (dx + dy < -r * 0.5) col = base[0]
      for (const cr of craters) {
        if (Math.hypot(i - cr.x, j - cr.y) < cr.s) col = base[2]
      }
      x.fillStyle = col
      x.fillRect(i * scale, j * scale, scale, scale)
    }
  }
  return c
}
