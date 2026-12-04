// Screen manager. Each screen is { enter(root, params), key(event), exit() }.

let screens = {}
let cur = null

export function register(s) { screens = s }

export function go(name, params = {}) {
  cur?.exit?.()
  const root = document.getElementById('screen')
  root.innerHTML = ''
  root.onclick = null
  root.className = 'screen-' + name
  cur = screens[name]
  cur.enter(root, params)
}

export const current = () => cur
