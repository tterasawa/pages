import parts from './crest.js'
const tau = Math.PI * 2,
  { sin, cos } = Math
export const clamp = (x) => Math.min(1, Math.max(0, x))
export const ease = (x) => 1 - (1 - clamp(x)) ** 3
export function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
// Perspective projection of the Angelo mesh. Sort faces back to front, then light each facet.
export function medal(c, x, y, r, yaw, pitch, wings) {
  const faces = []
  for (const [j, { v, f }] of parts.entries()) {
    if (j > 2 && !wings) continue
    const verts = v.map(([a, b, d]) => {
      const h = d * cos(yaw) - a * sin(yaw),
        z = h * cos(pitch) + b * sin(pitch),
        s = (r * 5) / (5 - z)
      return [x + s * (a * cos(yaw) + d * sin(yaw)), y - s * (b * cos(pitch) - h * sin(pitch)), z]
    })
    for (const [mat, ...ids] of f) {
      const vs = ids.map((i) => verts[i])
      faces.push([vs.reduce((t, p) => t + p[2], 0) / vs.length, mat, vs])
    }
  }
  const metals = [
    [213, 54, 15],
    [207, 64, 29],
    [29, 99, 39],
    [43, 100, 55],
    [50, 100, 78],
    [185, 99, 67],
  ]
  for (const [, m, ps] of faces.sort((a, b) => a[0] - b[0])) {
    const [[a, b], [u, v]] = ps
    const [h, s, l] = metals[m]
    const shine = sin(Math.atan2(v - b, u - a) + yaw * 2 - 0.7)
    c.fillStyle = c.strokeStyle = 'hsl(' + h + ' ' + s + '% ' + (l + shine * (m ? 16 : 4)) + '%)'
    c.lineWidth = 0.65
    c.beginPath()
    for (const [px, py] of ps) c.lineTo(px, py)
    c.closePath()
    c.fill()
    c.stroke()
  }
}
export function award(target, run, clear) {
  const canvas = document.createElement('canvas')
  canvas.className = 'salute'
  canvas.ariaHidden = 'true'
  document.getElementById('screen').append(canvas)
  const c = canvas.getContext('2d'),
    big = run > 0 && run % 5 === 0
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = performance.now(),
    duration = clear ? 2.45 : big ? 1.55 : 1.16
  function frame(now) {
    if (!canvas.isConnected) return
    const { width: w, height: h, left, top } = target.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio, 1.75),
      size = Math.min(innerWidth, innerHeight)
    const W = Math.round(innerWidth * scale),
      H = Math.round(innerHeight * scale)
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W
      canvas.height = H
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)
    const t = still ? duration : Math.min(duration, (now - start) / 1000),
      p = t / duration
    const x = left + w / 2,
      y = top + h / 2,
      R = clear ? Math.min(size * 0.133, w * 0.96) : w * (big ? 0.142 : 0.112)
    const k = ease(p * 2.5),
      settle = ease((p - 0.53) / 0.47)
    const cx = clear ? x : x + w * 0.414 * settle
    const cy = clear
      ? y - Math.min(R * 0.84, Math.max(0, y - R * 1.28)) * (1 - settle)
      : top + h * (0.25 - 0.14 * k - 0.035 * settle)
    const r =
      R * (0.24 + 0.95 * k + 0.25 * sin(Math.PI * clamp(p * 3)) - (clear ? 0.52 : 0.56) * settle)
    c.save()
    c.translate(cx, cy)
    glow(c, 0, 0, r * 2.3, '#00ceff88')
    glow(c, 0, 0, r * 1.6, '#ffb914ca')
    if (!still && p < 1) {
      c.globalAlpha = 1 - settle
      for (let i = 0; i < (big ? 94 : 60); i++) {
        const a = i * 2.39996,
          life = clamp((p - (i % 7) * 0.019) * 1.42)
        const z = 1 / (1 - (life * (i % 11)) / 14),
          d = (0.5 + life * (1.3 + (i % 9) * 0.36)) * R * z
        const L = R * (1 - life) * (0.1 + (i % 5) * 0.11) * z
        c.save()
        c.rotate(a)
        c.fillStyle = ['#ffab00', '#00d6ff', '#fff4ac', '#13759b'][i % 4]
        c.beginPath()
        c.moveTo(d, 0)
        c.lineTo(d + L, -L * 0.1)
        c.lineTo(d + L * 1.6, 0)
        c.lineTo(d + L, L * 0.06)
        c.fill()
        c.restore()
      }
      for (let j = 0; j < 3; j++) {
        const radius = r * (1.18 + j * 0.27)
        c.save()
        c.rotate(j * 1.1 + t * 1.8)
        c.scale(1, 0.66 + 0.29 * sin(t * 6 + j))
        c.lineWidth = r * 0.043
        c.strokeStyle = ['#fff', '#ffb400', '#08c9f5'][j]
        c.setLineDash([radius * 0.9, radius * 0.16, radius * 0.06, radius * 0.15])
        c.beginPath()
        c.arc(0, 0, radius, 0, tau)
        c.stroke()
        c.restore()
      }
      c.globalAlpha = 1
    }
    medal(c, 0, 0, r, tau * (1 - k), -0.15 * (1 - settle), big)
    if (p < 0.68 && p > 0.22) {
      c.globalAlpha = sin(((p - 0.22) / 0.46) * Math.PI)
      glow(c, r * 0.29, -r * 0.45, r * 0.62, '#ffffff')
      c.fillStyle = '#fff'
      c.fillRect(-r * 1.6, -r * 0.46, r * 3.6, r * 0.022)
    }
    c.restore()
    if (p < 1) requestAnimationFrame(frame)
  }
  frame(start)
  const resize = new ResizeObserver(() => {
    if (!canvas.isConnected) resize.disconnect()
    else if (still || performance.now() - start >= duration * 1000) frame(performance.now())
  })
  resize.observe(canvas)
}
