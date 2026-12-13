// Local space: y points down, (0,0) is the midpoint of the two bindings.
// Solve the knees after setting the board and hip pose, keeping both boots locked.
import { clamp } from './award.js'
const { sin, cos, atan2, PI, hypot } = Math
const mix = (a, b, k) => a + (b - a) * k
const move = ([x, y], a, d) => [x + cos(a) * d, y + sin(a) * d]
function segment(c, img, rect, a, b, width, overlap, flip = 1) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  c.save()
  c.translate(...a)
  c.rotate(atan2(-dx, dy))
  c.scale(flip, 1)
  c.drawImage(img, ...rect, -width / 2, -overlap, width, hypot(dx, dy) + overlap * 1.7)
  c.restore()
}
function rotated(c, [x, y], a, fn) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  fn()
  c.restore()
}
function board(c, edge) {
  const depth = 33 + edge * 138
  const surface = new Path2D(
    'M-647 -40 Q-580 -4 -465 -6 L465 -6 Q582 -4 647 -40 C716 -58 713 87 591 106 Q0 77 -591 106 C-713 87 -716 -58 -647 -40Z',
  )
  c.save()
  c.scale(1, depth / 106)
  c.lineWidth = 12
  c.strokeStyle = '#111731'
  c.stroke(surface)
  const g = c.createLinearGradient(-450, -40, -340, 128)
  g.addColorStop(0, '#ffea9c')
  g.addColorStop(0.21, '#ff8b13')
  g.addColorStop(1, '#ea3900')
  c.fillStyle = g
  c.fill(surface)
  c.clip(surface)
  for (const mirror of [-1, 1]) {
    c.save()
    c.scale(mirror, 1)
    c.fillStyle = '#142040'
    c.fill(new Path2D('M340 110L612 0L489 95L580 60L548 113ZM-120 82L245 6L120 49L190 42L50 82Z'))
    c.fillStyle = '#fff'
    c.fill(new Path2D('M340 87L519 11L412 68ZM575 8L680 -30L677 -18Z'))
    c.restore()
  }
  c.restore()
}
function scarf(c, t, speed) {
  for (const layer of [1, 0]) {
    const pt = (q) => [
      -26 - q * (680 + speed * 200 - 145 * layer),
      -12 +
        q * (92 - 206 * speed) +
        q * (102 * sin(q * 6 - t * 10 + layer) + 30 * sin(14 * q - 13 * t)),
    ]
    const width = (q) => (69 + 19 * sin(q * 9 - t * 11 + layer)) * (1 - 0.63 * q ** 6)
    const edge = (q, d) => {
      const [x, y] = pt(q)
      return [x, y + d * width(q)]
    }
    function ribbon(top, bottom, color) {
      c.fillStyle = color
      c.beginPath()
      for (let i = 0; i <= 56; i++) c.lineTo(...edge(i / 56, top))
      for (let i = 56; i >= 0; i--) c.lineTo(...edge(i / 56, bottom))
      c.closePath()
      c.fill()
    }
    const sheen = c.createLinearGradient(-800, 0, 0, 0)
    for (let i = 0; i <= 14; i++)
      sheen.addColorStop(i / 14, sin(t * 10 + i * 0.8 + layer) > 0.04 ? '#ff8115' : '#df4100')
    ribbon(0, 1, layer ? '#a6300a' : sheen)
    ribbon(0, 0.105, layer ? '#f26005' : '#ffbf3f')
    ribbon(0.82, 1, layer ? '#8b270b' : '#ce3c0e')
  }
}
function leg(c, gear, side, hip, foot) {
  const dx = foot[0] - hip[0],
    dy = foot[1] - hip[1],
    d = hypot(dx, dy)
  const bend =
    Math.sqrt(Math.max(0, 254 ** 2 - (d * d) / 4)) * side * (0.66 + 0.34 * clamp((d - 246) / 200))
  const knee = [hip[0] + dx * 0.5 + (dy / d) * bend, hip[1] + dy * 0.5 - (dx / d) * bend]
  segment(c, gear, [105, 10, 300, 423], hip, knee, 165, 55, side)
  segment(c, gear, [105, 474, 300, 410], knee, foot, 149, 44, side)
  rotated(c, knee, -0.19 * side, () => c.drawImage(gear, 126, 335, 262, 243, -74, -67, 148, 138))
}
function arm(c, art, s, a, b, reach, v, grip = 0, goal = null) {
  // Angles run outwards from a lowered arm. Elbow flexion is independent.
  const shoulder = [s * 126, -319]
  const elbow = move(shoulder, PI / 2 - s * a, 197)
  const hand = move(elbow, PI / 2 - s * b, 202 * reach)
  if (grip > 0) {
    for (const axis of [0, 1]) {
      hand[axis] = mix(hand[axis], goal[axis], grip)
      elbow[axis] = mix(
        elbow[axis],
        (shoulder[axis] + goal[axis]) * 0.5 - (axis === 0 ? 57 : 0),
        grip,
      )
    }
  }
  segment(c, art.coat, [951, 6, 280, 435], shoulder, elbow, 157, 74, s)
  segment(c, art.coat, [972, 385, 243, 498], elbow, hand, 131 * reach, 48, s)
  rotated(c, hand, PI - s * b, () => {
    c.scale(s < 0 ? 1 : -1, 1)
    if (v) c.drawImage(art.coat, 1344, 54, 336, 786, -87, -327, 166, 366)
    else c.drawImage(art.gear, 1280, 140, 470, 704, -58, -121, 116, 147)
  })
}
export function yuki(c, art, t, pose) {
  const {
    squat = 0,
    lean = 0,
    turn = 0,
    face = 2,
    tilt = 0,
    air = 0,
    peace = false,
    speed = 1,
    arms = [1, 1, 1, 1],
  } = pose
  const grip = clamp((air - 0.61) * 3.6)
  const waist = [turn * 95, -565 + squat * 239 + grip * 42]
  const neck = move(waist, lean - PI / 2, 408)
  rotated(c, neck, lean * 0.22, () => scarf(c, t, speed))
  rotated(c, waist, lean * 0.3, () => {
    c.fillStyle = '#262339'
    c.beginPath()
    c.ellipse(0, 0, 134, 75, 0, 0, PI * 2)
    c.fill()
  })
  const boots = []
  for (const s of [-1, 1]) {
    const foot = [s * 236, -97]
    leg(c, art.gear, s, [waist[0] + s * 72, waist[1] - 12], foot)
    boots.push([s, foot])
  }
  rotated(c, waist, lean, () => {
    arm(c, art, 1, arms[2], arms[3], 1, false)
    c.drawImage(art.coat, 95, 0, 761, 887, -200, -482, 400, 512)
    const dx = -67 - waist[0],
      dy = -71 - waist[1]
    arm(c, art, -1, arms[0], arms[1], peace ? 1.12 : 1, peace, grip, [
      dx * cos(lean) + dy * sin(lean),
      dy * cos(lean) - dx * sin(lean),
    ])
  })
  for (const [s, foot] of boots)
    rotated(c, foot, 0, () => {
      c.scale(s, 1)
      c.drawImage(art.gear, 520, 110, 714, 730, -61, -62, 151, 164)
    })
  board(c, air)
  if (grip > 0.97) c.drawImage(art.gear, 1290, 151, 448, 415, -124, -26, 114, 67)
  // Anchor each facing direction under the ears, not at the edge of the hair.
  rotated(c, neck, tilt + 0.3 * lean, () => {
    const k = face % 4,
      anchor = face >= 4 ? 0.566 : [0.614, 0.594, 0.568, 0.566][face]
    const size = 414
    c.drawImage(
      art.face,
      k * 443,
      face < 4 ? 0 : 444,
      443,
      438,
      -size * anchor,
      -size * 0.823,
      size,
      size * 0.99,
    )
  })
}
export function carve(c, art, t, bank, rise) {
  const press = 0.5 + 0.5 * sin(6.1 * t - 0.9)
  const squat = mix(0.23 + 0.62 * press, 0.02, rise)
  const lean = (0.16 + 0.46 * bank + 0.25 * press) * (1 - rise)
  const swing = sin(5.6 * t - 0.6)
  yuki(c, art, t, {
    squat,
    lean,
    turn: -bank * 0.76,
    tilt: -0.11 * bank + 0.05 * sin(t * 9),
    face: bank < -0.5 ? 1 : bank > 0.48 ? 3 : 2,
    arms: [
      1.12 - 0.58 * swing + rise * 0.94,
      1.67 - 0.61 * swing + rise,
      1.01 + 0.61 * swing + rise * 0.89,
      1.34 + 0.78 * swing + rise,
    ],
  })
}
