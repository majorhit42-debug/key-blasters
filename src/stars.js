// Scrolling pixel starfield behind every screen. setWarp() speeds it up.

let warp = 1
let target = 1

export function setWarp(v) { target = Math.max(1, Math.min(v, 14)) }

export function startStars(canvas) {
  const ctx = canvas.getContext('2d')
  const stars = Array.from({ length: 140 }, () => ({
    x: Math.random() * 960,
    y: Math.random() * 600,
    z: Math.random() * 0.9 + 0.1,
  }))
  let last = performance.now()
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000)
    last = t
    warp += (target - warp) * Math.min(1, dt * 3)
    ctx.fillStyle = '#000014'
    ctx.fillRect(0, 0, 960, 600)
    for (const s of stars) {
      s.y += s.z * warp * 30 * dt
      if (s.y > 600) { s.y = -10; s.x = Math.random() * 960 }
      const size = s.z > 0.75 ? 3 : s.z > 0.4 ? 2 : 1
      const len = warp > 2 ? Math.round(s.z * warp * 3) : 0
      ctx.fillStyle = s.z > 0.75 ? '#ffffff' : s.z > 0.4 ? '#aaaaaa' : '#5555ff'
      ctx.fillRect(Math.round(s.x), Math.round(s.y), size, size + len)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
