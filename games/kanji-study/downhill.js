import { clamp, ease, glow } from './award.js'

const { sin, cos, PI } = Math
const rand = (i) => (((sin(i * 137.41) * 41267.73) % 1) + 1) % 1

function shape(c, color, ...points) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}

// Perspective camera following the board. Longitudinal distances are in metres.
export function downhill(c, { slope, rider }, t, turn, launch, punch) {
  const { width: w, height: h } = c.canvas,
    m = Math.min(w, h)
  const seconds = t * turn,
    dist = seconds * 24
  const path = (z) => 2.3 * sin(0.116 * z - 0.94) + 0.48 * sin(0.18 * z)
  const bank = cos(0.116 * dist - 0.94)
  const rise = launch ? ease((t - 0.81) / 0.19) : 0
  const horizon = h * (0.51 + 0.032 * sin(seconds * 3) + 0.24 * rise)
  const f = m * (1.04 + 0.085 * punch),
    height = 2.4
  const distance = (f * height) / (h * (0.35 - 0.035 * cos(seconds * 4)))
  const lens = w < h ? path(dist) * 0.82 + path(dist - 3) * 0.18 : path(dist - 3) * 0.76
  const sx = w / 2
  const ground = (z, x = 0, y = 0) => {
    const scale = f / z
    return [sx + (x - lens) * scale, horizon + (height - y) * scale, scale]
  }
  c.save()
  c.translate(sx, h * 0.5)
  c.rotate(-bank * 0.088 + 0.003 * sin(70 * seconds))
  c.translate(-sx, -h * 0.5)
  const sh = Math.max(h * 1.34, w * 0.59),
    sw = (sh * slope.width) / slope.height
  const ox = sx - sw * (0.5 + 0.049 * bank)
  c.drawImage(slope, ox, horizon - sh * 0.715, sw, sh)
  const floor = c.createLinearGradient(0, horizon, 0, h * 1.04)
  floor.addColorStop(0, '#dfecff00')
  floor.addColorStop(0.31, '#e9f5ffdd')
  floor.addColorStop(1, '#88afe5')
  c.fillStyle = floor
  c.fillRect(-w, horizon, 3 * w, h)
  glow(c, ox + sw * 0.678, horizon - sh * 0.393, m * 0.43, '#ffba5477')
  // Terrain glints sweep past at different depths.
  for (let i = 0; i < 560; i++) {
    const z = 1 + ((rand(i) * 63 - (dist % 63) + 63) % 63)
    const x = (rand(i + 93) - 0.5) * 28
    const [a, b, s] = ground(z, x)
    if (a < -0.2 * w || a > w * 1.2 || b > h * 1.4) continue
    const [u, v] = ground(z + (0.48 + rand(9 + i) * 3.1), x)
    shape(
      c,
      i % 4 ? '#ffffffa8' : '#4970ac59',
      a,
      b,
      u,
      v,
      a + s * rand(i + 90) * 0.109,
      b + s * 0.008,
    )
  }
  for (let j = 12; j >= 0; j--) {
    const z = 1 + 8 * j + 8 - (dist % 8)
    for (const side of [-1, 1]) {
      const x = side * (4.7 + sin((z + dist) * 0.05)) + path(dist + z - distance) * 0.41
      const [a, b, s] = ground(z, x)
      if (a < -0.6 * w || a > 1.6 * w) continue
      const flag = Math.floor((dist + z) / 8) % 3 === 0
      c.save()
      c.translate(a, b)
      c.scale(s * side, s)
      shape(c, '#5a71a358', 0, 0, -side * 2.4, 0.32, -side * 2.2, 0.32, 0.07, 0)
      c.fillStyle = '#142e54'
      c.fillRect(-0.03, -2.22, 0.06, 2.22)
      c.fillStyle = '#ff6624'
      c.fillRect(-0.046, -2.24, 0.092, 0.36)
      const v = sin(seconds * 17 + j) * 0.086
      shape(
        c,
        flag ? '#172742' : '#ff5616',
        0.03,
        -2.19,
        1.24,
        -2.09 + v,
        1.06,
        -1.42 + v,
        0.03,
        -1.49,
      )
      for (const dx of [0.22, 0.53])
        shape(
          c,
          '#fff',
          dx,
          -2.06,
          dx + 0.18,
          -2.05,
          dx + 0.34,
          -1.8,
          dx + 0.17,
          -1.57,
          dx,
          -1.6,
          dx + 0.15,
          -1.81,
        )
      c.restore()
    }
  }
  const [x, y] = ground(distance, path(dist))
  const r = m * (0.43 + 0.07 * sin(t * PI) + 0.05 * cos(seconds * 4) + 0.14 * rise + 0.032 * punch)
  // A pair of grooves remains on the path actually taken.
  for (let j = 0; j < 31; j++) {
    const z = distance * (1 - j * 0.029)
    const at = (z) => ground(z, path(dist + z - distance))
    const [a, b, s] = at(z),
      [u, v, l] = at(z - distance * 0.03)
    shape(c, '#92b6d7', a - 0.18 * s, b, a + 0.17 * s, b, u + 0.17 * l, v, u - 0.18 * l, v)
    shape(c, '#fff', a - 0.19 * s, b, a - 0.04 * s, b, u - 0.04 * l, v, u - 0.19 * l, v)
  }
  c.fillStyle = '#27488780'
  c.beginPath()
  c.ellipse(x - r * 0.28, y, r * 0.66, r * 0.067, -0.12, 0, 2 * PI)
  c.fill()
  c.save()
  c.translate(x, y - h * 0.53 * rise)
  c.rotate(0.168 - 0.2 * bank - 0.51 * rise)
  c.drawImage(rider, -0.46 * r, -0.88 * r, r, r)
  // Two strips of scarf. Phase delay along their length keeps the ends trailing behind.
  for (let layer = 0; layer < 2; layer++) {
    const point = (q) => [
      r * (0.023 - q * (0.79 + 0.33 * bank + 0.2 * layer)),
      r *
        (-0.693 -
          q * 0.15 +
          0.138 * q * sin(7 * q - seconds * 12 + layer) +
          q * q * 0.16 * sin(3 * seconds)),
    ]
    for (let i = 24; i > 0; i--) {
      const q = i / 24,
        [a, b] = point(q),
        [u, v] = point(q - 0.045)
      const width = r * ((0.079 + 0.022 * cos(q * 8 - seconds * 11 + layer)) * (1 - 0.8 * q ** 6))
      shape(c, layer ? '#ff7515' : '#ad290c', a, b, u, v, u, v + width, a, b + width)
      shape(c, layer ? '#ffc03c' : '#ff8d0d', a, b, u, v, u, v + 0.14 * width, a, b + 0.14 * width)
    }
  }
  c.restore()
  // Short ballistic powder plumes at the tail, with the closest clumps crossing the lens.
  for (let i = 0; i < 340; i++) {
    const age = (rand(i) + seconds * (1.6 + rand(i + 19))) % 1
    const side = i % 4 ? -1 : 1
    const a = x + r * (side * (0.18 + age * (rand(i + 4) + 0.23)) - 0.38 * bank * age)
    const b = y + r * (-0.08 - rand(i + 7) * 1.65 * age + 2.25 * age * age)
    const d = r * (0.007 + 0.06 * age) * rand(i + 5)
    shape(
      c,
      i % 3 ? '#ffffffdf' : '#d0eeffbb',
      a,
      b,
      a + d * side * 2,
      b - d * 0.8,
      a + d * side,
      b + d,
    )
  }
  c.restore()
}
