// Coordinates are in the 109 × 109 KanjiVG viewBox. Keep pen direction and aspect ratio.
const dist = ([x, y], [a, b]) => Math.hypot(x - a, y - b)
const sub = ([x, y], [a, b]) => [x - a, y - b]
const length = (p) => p.slice(1).reduce((s, q, i) => s + dist(q, p[i]), 0)
// Shape thresholds use the 85-unit normalized character. Keep the same distance
// function for stroke order, direction and comparisons with other characters.
const normalShape = { rise: 8, rms: 17.5, offset: 21, vector: 0.56, short: 0.41, long: 2.05 }
// Only the geometric allowance varies. Every level uses the same order,
// direction, structural and closest-character checks below.
const missionShapes = {
  classic: { minSize: 25, rise: 12, rms: 21.5, offset: 26, vector: 0.65, short: 0.35, long: 2.28 },
  gentle: { minSize: 24, rise: 13, rms: 22.5, offset: 27.25, vector: 0.685, short: 0.338, long: 2.36 },
  relaxed: { minSize: 23, rise: 14, rms: 23.75, offset: 28.5, vector: 0.72, short: 0.325, long: 2.43 },
}
export const defaultLevel = 'gentle'
export function validLevel(value) {
  return typeof value === 'string' && Object.hasOwn(missionShapes, value)
}
function sample(p) {
  const d = [0]
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + dist(p[i], p[i - 1]))
  let j = 1
  return Array.from({ length: 16 }, (_, i) => {
    const t = (d.at(-1) * i) / 15
    while (j < d.length - 1 && d[j] < t) j++
    const f = (t - d[j - 1]) / (d[j] - d[j - 1] || 1)
    return p[j - 1].map((v, k) => v + (p[j][k] - v) * f)
  })
}
function normalize(lines) {
  const points = lines.flat(),
    x = points.map((p) => p[0]),
    y = points.map((p) => p[1])
  const w = Math.max(...x) - Math.min(...x),
    h = Math.max(...y) - Math.min(...y)
  const size = Math.max(w, h),
    cx = Math.min(...x) + w / 2,
    cy = Math.min(...y) + h / 2
  const strokes = lines.map((p) => {
    const q = p.map(([x, y]) => [((x - cx) * 85) / (size || 1), ((y - cy) * 85) / (size || 1)])
    return { p: q, len: length(q), v: sub(q[15], q[0]) }
  })
  return { strokes, size }
}
// Alternate proportions for a square 口 and taller side strokes of 山.
const variants = {
  口: [
    [
      [20, 20],
      [22, 90],
    ],
    [
      [20, 20],
      [90, 20],
      [88, 90],
    ],
    [
      [22, 90],
      [88, 90],
    ],
  ],
  山: [
    [
      [54, 12],
      [54, 92],
    ],
    [
      [16, 42],
      [16, 92],
      [93, 92],
    ],
    [
      [93, 42],
      [93, 92],
    ],
  ],
  人: [
    [
      [54, 12],
      [48, 49],
      [36, 70],
      [13, 92],
    ],
    [
      [51, 39],
      [70, 72],
      [95, 92],
    ],
  ],
}
for (const c in variants) variants[c] = normalize(variants[c].map(sample)).strokes
const cache = new WeakMap()
function template(k) {
  if (!cache.has(k)) cache.set(k, normalize(k.points).strokes)
  return cache.get(k)
}
// Mean point displacement plus changes in direction at five intervals along the path.
function cost(a, b) {
  let pos = 0,
    shape = 0
  for (let i = 0; i < 16; i++) {
    const dx = a.p[i][0] - b.p[i][0],
      dy = a.p[i][1] - b.p[i][1]
    pos += dx * dx + dy * dy
    if (i % 3 === 0 && i) {
      const x = dx - a.p[i - 3][0] + b.p[i - 3][0],
        y = dy - a.p[i - 3][1] + b.p[i - 3][1]
      shape += Math.sqrt(x * x + y * y)
    }
  }
  return Math.sqrt(pos / 16) + shape * 0.24 + Math.abs(a.len - b.len) * 0.11
}
function score(a, b, limit = Infinity) {
  let s = 0
  for (let i = 0; i < a.length; i++) {
    s += cost(a[i], b[i]) ** 2
    if (s >= limit) break
  }
  return s
}
function closest(a, k) {
  const ref = template(k),
    alt = variants[k.c]
  return alt && score(a, alt) < score(a, ref) ? alt : ref
}
function fail(reason, index) {
  return { ok: false, reason, index }
}
// Similar silhouettes need a few explicit structural checks. Use the whole line,
// not just endpoints, because a vertical line often extends beyond a corner.
function gap(p, q) {
  let best = Infinity
  for (const a of p) for (const b of q) best = Math.min(best, dist(a, b))
  return best
}
function structure(c, a, mission, shape) {
  const join = mission ? 14 : 10
  const peak = mission ? 6 : 9
  const [s, t, u] = a.map((x) => x.p)
  if (c === '一') {
    // Allow an overall slant, not a V shape or a zigzag.
    if (s.some(([, y]) => Math.abs(y) > shape.rise)) return '横にまっすぐ書こう'
    if (mission && a[0].len > Math.hypot(...a[0].v) * 1.1) return '横にまっすぐ書こう'
  }
  if (
    c === '十' &&
    !(t[0][1] < s[7][1] - (mission ? 10 : 12) && t[15][1] > s[7][1] + (mission ? 10 : 12) && gap(s, t) < 7)
  )
    return 'たてと横を交わらせよう'
  if (
    c === '人' &&
    (t[0][1] - s[0][1] < (mission ? 4 : 7) || (mission ? gap(s, [t[0]]) > 12 : gap(s, t) > join))
  )
    return '2画目は1画目の途中から書こう'
  if (
    c === '入' &&
    (s[0][1] - t[0][1] < (mission ? 4 : 7) || (mission ? gap([s[0]], t) > 12 : gap(s, t) > join))
  )
    return '2画目を上から書こう'
  if (c === '八' && gap(s, t) < 4) return '左右の線をはなそう'
  if (c === '口') {
    const gaps = [gap(s, t), gap(s, u), gap(t, u)]
    if (Math.max(...gaps) > join || (mission && gaps[0] + gaps[1] + gaps[2] > 24))
      return 'かどをつないで書こう'
  }
  if (c === '山' && (gap(t, u) > join || gap(t, s) > join || Math.min(t[0][1], u[0][1]) < s[0][1] + peak))
    return 'まん中の線を高くして下をつなごう'
}
// Top bar / upright stroke indices for characters distinguished by whether
// the upright projects above the bar (牛 vs 午, 由 vs 田, etc.).
const uprights = {
  丁: [0, 1],
  工: [0, 1],
  土: [0, 1],
  士: [0, 1],
  刀: [0, 1],
  力: [0, 1],
  天: [0, 2],
  夫: [0, 2],
  午: [1, 3],
  牛: [1, 3],
  田: [1, 2],
  由: [1, 2],
}
// A descending diagonal can be close in Euclidean distance while its start is
// far to one side at the actual join (crossed strokes or a detached 八).
function meetsAtHeight([x, y], stroke) {
  return stroke.some(([x1, y1], i) => {
    if (!i) return false
    const [x0, y0] = stroke[i - 1]
    if (y < Math.min(y0, y1) || y > Math.max(y0, y1)) return false
    return Math.abs(x - (x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1))) <= 14
  })
}
function missionStructure(c, a, b) {
  const [s, t] = a.map((x) => x.p)
  if (c === '入' && !meetsAtHeight(s[0], t)) return '1画目と2画目をつなごう'
  if (c === '一') {
    // Slant is fine; a deep V is not a single straight line.
    const [x, y] = s[0], [dx, dy] = a[0].v
    const limit = Math.hypot(dx, dy) * 15
    if (s.some(([u, v]) => Math.abs(dx * (v - y) - dy * (u - x)) > limit))
      return '横にまっすぐ書こう'
  }
  // One slightly open corner is fine; two long tails turn 日 into 月.
  if ('口日目田由'.includes(c)) {
    const bottom = a.at(-1).p
    const toe = t.reduce((low, point) => (point[1] > low[1] ? point : low))
    if (gap([s[15]], bottom) + gap([toe], bottom) > 32) return '下のかどをつなごう'
  }
  if (uprights[c]) {
    const [bar, stem] = uprights[c].map((i) => a[i].p)
    const through = '土士力夫牛由'.includes(c)
    if (through ? bar[3][1] - stem[0][1] < 9 : gap(bar, [stem[0]]) > 14) return 'たての線の長さを見よう'
    if ('工土士田由'.includes(c) && gap(a.at(-1).p, [stem[15]]) > 14) return 'たての線を下まで書こう'
  }
  if (c === '本') {
    const mark = a[4].p
    if (!t.some(([x, y]) => Math.abs(y - mark[7][1]) < 8 && mark[0][0] < x && x < mark[15][0]))
      return '短い横線をたての線と交わらせよう'
  }
  // Reject traced-over strokes and large gaps at expected contacts, even
  // without a competing character in the library.
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (cost(a[i], a[j]) < 3.5) return '線が重なっていないか見よう'
      if (gap(b[i].p, b[j].p) < 4.5 && gap(a[i].p, a[j].p) > 20) return '線のつながりを見よう'
    }
  }
}
export function judge(raw, k, library = [], { tolerance, level = defaultLevel } = {}) {
  const mission = tolerance === 'mission'
  const shape = mission ? missionShapes[validLevel(level) ? level : defaultLevel] : normalShape
  const n = k.points.length
  if (raw.length !== n) return fail('画数をチェック！ ' + n + '画で書こう')
  if (raw.some((p) => p.length < 2 || length(p) < 1.5)) return fail('線をしっかり書こう')
  const { size, strokes: a } = normalize(raw.map(sample)),
    b = closest(a, k)
  if (size < (mission ? shape.minSize : 29)) return fail('もう少し大きく書こう')
  const errors = b.map((s, i) => cost(a[i], s))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (cost(a[i], b[j]) + cost(a[j], b[i]) + 4 < errors[i] + errors[j])
        return fail(i + 1 + '画目の書き順を見よう', i)
    }
  }
  for (let i = 0; i < n; i++) {
    const s = a[i],
      t = b[i],
      v = s.v,
      w = t.v
    const dot = (v[0] * w[0] + v[1] * w[1]) / (Math.hypot(...v) * Math.hypot(...w) || 1)
    if (
      (dot < 0.38 && Math.hypot(...w) > t.len * 0.48) ||
      cost({ ...s, p: s.p.slice().reverse() }, t) + 2.5 < errors[i]
    )
      return fail(i + 1 + '画目の向きを見よう', i)
    if (
      s.len < t.len * shape.short - 1 ||
      s.len > t.len * shape.long + 3 ||
      (length(raw[i]) * 85) / size > s.len * 1.7 + 6 ||
      errors[i] > shape.offset + t.len * 0.12 ||
      dist(v, w) > t.len * shape.vector + 12
    )
      return fail(i + 1 + '画目の形を見よう', i)
  }
  const e = score(a, b)
  const issue = structure(k.c, a, mission, shape) || (mission && missionStructure(k.c, a, b))
  if (issue) return fail(issue)
  if ((mission && !Number.isFinite(e)) || e > n * shape.rms ** 2) return fail('線の長さと位置を見よう')
  // The extra shape allowance is only safe for an unambiguous match.
  // Require a lead over similar characters instead of accepting a near tie.
  const cutoff = e * (mission ? 1.12 : 0.94)
  const other = library.find(
    (x) => x.c !== k.c && x.points.length === n && score(a, closest(a, x), cutoff) < cutoff,
  )
  if (other) return fail('「' + other.c + '」に近いよ。形を見よう')
  if ('土士未末'.includes(k.c)) {
    const top = a[0].len,
      lower = a[k.c === '土' || k.c === '士' ? 2 : 1].len
    if (('土未'.includes(k.c) ? lower - top : top - lower) < 2) return fail('横の線の長さを見よう')
  }
  return { ok: true }
}