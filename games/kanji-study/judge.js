// Coordinates are in the 109 × 109 KanjiVG viewBox. Keep pen direction and aspect ratio.
const dist = ([x, y], [a, b]) => Math.hypot(x - a, y - b)
const sub = ([x, y], [a, b]) => [x - a, y - b]
const length = (p) => p.slice(1).reduce((s, q, i) => s + dist(q, p[i]), 0)
// Shape thresholds use the 85-unit normalized character. Keep the same distance
// function for stroke order, direction and comparisons with other characters.
const maxShapeRms = 17.5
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
function structure(c, a) {
  const [s, t, u] = a.map((x) => x.p)
  if (c === '一' && s.some(([x, y]) => Math.abs(y) > 8)) return '横にまっすぐ書こう'
  if (c === '十' && !(t[0][1] < s[7][1] - 12 && t[15][1] > s[7][1] + 12 && gap(s, t) < 7))
    return 'たてと横を交わらせよう'
  if (c === '人' && (t[0][1] - s[0][1] < 7 || gap(s, t) > 10)) return '2画目は1画目の途中から書こう'
  if (c === '入' && (s[0][1] - t[0][1] < 7 || gap(s, t) > 10)) return '2画目を上から書こう'
  if (c === '八' && gap(s, t) < 4) return '左右の線をはなそう'
  if (c === '口' && (gap(s, t) > 10 || gap(s, u) > 10 || gap(t, u) > 10)) return 'かどをつないで書こう'
  if (c === '山' && (gap(t, u) > 10 || gap(t, s) > 10 || Math.min(t[0][1], u[0][1]) < s[0][1] + 9))
    return 'まん中の線を高くして下をつなごう'
}
export function judge(raw, k, library = []) {
  const n = k.points.length
  if (raw.length !== n) return fail('画数をチェック！ ' + n + '画で書こう')
  if (raw.some((p) => p.length < 2 || length(p) < 1.5)) return fail('線をしっかり書こう')
  const { size, strokes: a } = normalize(raw.map(sample)),
    b = closest(a, k)
  if (size < 29) return fail('もう少し大きく書こう')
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
      s.len < t.len * 0.41 - 1 ||
      s.len > t.len * 2.05 + 3 ||
      (length(raw[i]) * 85) / size > s.len * 1.7 + 6 ||
      errors[i] > 21 + t.len * 0.12 ||
      dist(v, w) > t.len * 0.56 + 12
    )
      return fail(i + 1 + '画目の形を見よう', i)
  }
  const e = score(a, b)
  const issue = structure(k.c, a)
  if (issue) return fail(issue)
  if (e > n * maxShapeRms ** 2) return fail('線の長さと位置を見よう')
  const other = library.find(
    (x) => x.c !== k.c && x.points.length === n && score(a, closest(a, x), e) < e * 0.94,
  )
  if (other) return fail('「' + other.c + '」に近いよ。形を見よう')
  if ('土士未末'.includes(k.c)) {
    const top = a[0].len,
      lower = a[k.c === '土' || k.c === '士' ? 2 : 1].len
    if (('土未'.includes(k.c) ? lower - top : top - lower) < 2) return fail('横の線の長さを見よう')
  }
  return { ok: true }
}
