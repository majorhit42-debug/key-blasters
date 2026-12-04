// The Academy missions. Each mission adds a few keys; drills are generated
// from the keys learned so far.

import { WORDS, KID_SENTENCES } from './words.js'

export const MAXLEN = 28
export const ALL_KEYS = "abcdefghijklmnopqrstuvwxyz;,./'1234567890-"

export const SECTORS = ['HOME ROW', 'TOP ROW', 'BOTTOM ROW', 'PRO SKILLS']

export const LESSONS = [
  { keys: 'fj', title: 'HOME BASE', tip: 'Feel the little bumps on F and J? Rest your pointer fingers there. That is HOME BASE!' },
  { keys: 'dk', title: 'MIDDLE MATES', tip: 'Your middle fingers rest on D and K, right next door to home base.' },
  { keys: 'sl', title: 'RING RANGERS', tip: 'Ring fingers go on S and L. Keep your fingers curved, like holding a ball.' },
  { keys: 'a;', title: 'PINKY POWER', tip: 'Pinkies on A and the ; key. Now all eight fingers are on the home row!' },
  { keys: '', title: 'HOME ROW HERO', review: true, tip: 'Real words using only the home row. Tap SPACE with your thumb.' },
  { keys: 'gh', title: 'REACH FOR IT', tip: 'Pointer fingers slide over to G and H, then hop right back home.' },
  { keys: 'ei', title: 'UP WE GO', tip: 'Middle fingers reach up to E and I. Always come back home!' },
  { keys: 'ru', title: 'POINTER PATROL', tip: 'Pointer fingers reach up to R and U.' },
  { keys: 'ty', title: 'STRETCH ZONE', tip: 'Pointers stretch up and over for T and Y.' },
  { keys: 'wo', title: 'RING RISE', tip: 'Ring fingers climb up to W and O.' },
  { keys: 'qp', title: 'PINKY PEAKS', tip: 'Pinkies reach up to Q and P. Keep your other fingers home.' },
  { keys: '', title: 'TOP ROW TREK', review: true, tip: 'Words from the home row and the top row. You have learned so much!' },
  { keys: 'c,', title: 'DOWN UNDER', tip: 'Middle fingers curl down to C and the comma.' },
  { keys: 'vm', title: 'POINTER DIVE', tip: 'Pointer fingers dive down to V and M.' },
  { keys: 'x.', title: 'RING DROP', tip: 'Ring fingers drop down to X and the period.' },
  { keys: 'z/', title: 'PINKY PLUNGE', tip: 'Pinkies reach down to Z and the slash.' },
  { keys: 'bn', title: 'LAST LETTERS', tip: 'Pointers reach for B and N. That is EVERY letter of the alphabet!' },
  { keys: '', title: 'SHIFT SHIELDS', caps: true, tip: 'For a capital letter, hold SHIFT with the pinky on the OTHER hand.' },
  { keys: '', title: 'FULL ALPHABET', sentences: true, tip: 'Whole sentences with capitals and periods. Steady and smooth!' },
  { keys: "1234567890'", title: 'NUMBER NEBULA', numbers: true, tip: 'Numbers live on the top row. Use the same finger as the letter below it.' },
]

const rand = (n) => Math.floor(Math.random() * n)
const pick = (a) => a[rand(a.length)]
const textLen = (toks) => toks.reduce((n, t) => n + t.length + 1, 0)

export function lessonKeys(i) {
  const s = new Set()
  for (let k = 0; k <= i; k++) for (const c of LESSONS[k].keys) s.add(c)
  return s
}

export function wordsFrom(known) {
  return WORDS.filter((w) => [...w].every((c) => known.has(c)))
}

export function wrap(text, max = MAXLEN) {
  const lines = []
  let cur = ''
  for (const w of text.split(' ')) {
    if (!cur) cur = w
    else if (cur.length + 1 + w.length <= max) cur += ' ' + w
    else { lines.push(cur); cur = w }
  }
  if (cur) lines.push(cur)
  return lines
}

function drillToken(focus, letters) {
  const len = 2 + rand(3)
  let t = ''
  for (let i = 0; i < len; i++) t += Math.random() < 0.6 || !letters.length ? pick(focus) : pick(letters)
  return t
}

function fakeWord(letters, focus) {
  const len = 2 + rand(3)
  let t = focus.length ? pick(focus) : ''
  while (t.length < len) t += pick(letters)
  return [...t].sort(() => Math.random() - 0.5).join('')
}

// Sprinkle the punctuation keys a player knows onto words.
function punctuate(w, known, focus) {
  const boost = (k) => (focus.includes(k) ? 0.35 : 0.08)
  if (known.has(',') && Math.random() < boost(',')) return w + ','
  if (known.has('.') && Math.random() < boost('.')) return w + '.'
  if (known.has(';') && Math.random() < boost(';') * 0.5) return w + ';'
  return w
}

const NAMES = ['Sam', 'Max', 'Lily', 'Mom', 'Dad', 'Zoe', 'Ben', 'Mia', 'Leo', 'Ava', 'Jack', 'Ruby', 'Kai', 'Nora', 'Eli', 'Ivy']
const cap = (w) => w[0].toUpperCase() + w.slice(1)

export function buildLesson(i, type) {
  const L = LESSONS[i]
  const ace = type === 'ace'
  const total = ace ? 150 : 100
  const known = lessonKeys(i)
  const letters = [...known].filter((c) => /[a-z]/.test(c))
  const focus = [...L.keys]
  const pool = wordsFrom(known)
  const toks = []

  if (L.sentences) {
    const s = [...KID_SENTENCES].sort(() => Math.random() - 0.5)
    while (textLen(toks) < total) toks.push(s.pop())
    return wrap(toks.join(' '))
  }

  if (L.caps) {
    for (const n of NAMES.slice(0, 3)) toks.push(n)
    while (textLen(toks) < total) {
      const r = Math.random()
      toks.push(r < 0.35 ? pick(NAMES) : r < 0.7 ? cap(pick(pool)) : pick(pool))
    }
    return wrap(toks.join(' '))
  }

  if (L.numbers) {
    const digits = '1234567890'
    for (const d of digits) toks.push(d.repeat(3))
    const things = ['cats', 'dogs', 'frogs', 'stars', 'apples', 'rockets', 'robots', 'kids', 'days', 'pies']
    while (textLen(toks) < total) {
      const r = Math.random()
      if (r < 0.3) toks.push(String(1 + rand(99)), pick(things))
      else if (r < 0.5) toks.push(pick(["it's", "I'm", "don't", "can't", "let's", "we're"]))
      else toks.push(String(rand(1000)))
    }
    return wrap(toks.join(' '))
  }

  // New-key drills first, then real words.
  if (focus.length) {
    for (const k of focus) toks.push(k.repeat(3))
    while (textLen(toks) < total * 0.35) toks.push(drillToken(focus, letters))
  }
  const focusLetters = focus.filter((c) => /[a-z]/.test(c))
  const poolNew = focusLetters.length ? pool.filter((w) => focusLetters.some((k) => w.includes(k))) : pool
  while (textLen(toks) < total) {
    let w
    if (poolNew.length >= 4 && Math.random() < 0.7) w = pick(poolNew)
    else if (pool.length >= 6) w = pick(pool)
    else w = fakeWord(letters, focusLetters)
    if (focus.includes('/') && Math.random() < 0.2) w += '/' + pick(pool.length ? pool : [w])
    toks.push(punctuate(w, known, focus))
  }
  return wrap(toks.join(' '))
}

// A custom drill built around the keys a player misses most.
export function buildPractice(weak, known, type) {
  const total = type === 'ace' ? 150 : 110
  const letters = [...known].filter((c) => /[a-z]/.test(c))
  const pool = wordsFrom(known)
  const toks = []
  for (const k of weak) toks.push(k.repeat(3))
  const withWeak = pool.filter((w) => weak.some((k) => w.includes(k)))
  while (textLen(toks) < total) {
    if (withWeak.length >= 3 && Math.random() < 0.7) toks.push(pick(withWeak))
    else toks.push(drillToken(weak, letters))
  }
  return wrap(toks.join(' '))
}
