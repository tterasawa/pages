import { isSpeaking, voiceLevel } from './audio.js'

// Keep the full-size artwork stationary. Only repaint the mouth during dialogue.
async function mount() {
  const rig = document.querySelector('#scenery .rig')
  const actor = rig.querySelector('img')
  await actor.decode()
  const source = document.createElement('canvas')
  source.width = 100
  source.height = 80
  const src = source.getContext('2d')
  src.drawImage(actor, 630, 380, 100, 80, 0, 0, 100, 80)
  const pixels = src.getImageData(0, 0, 100, 80).data
  // Mouth contour in the crop: x, upper edge, lower edge, closed lip.
  const points = [
    [2, 28, 45, 37],
    [14, 20, 60, 43],
    [28, 15, 70, 46],
    [48, 9, 73, 45],
    [64, 8, 68, 39],
    [82, 6, 56, 28],
    [92, 7, 28, 20],
  ]
  const start = points[0][0],
    w = points.at(-1)[0] - start
  const top = Math.min(...points.map((p) => p[1])) - 4
  const h = Math.max(...points.map((p) => p[2])) + 4 - top
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.style.cssText =
    'left:' +
    (630 + start) / 12.54 +
    '%;top:' +
    (380 + top) / 12.54 +
    '%;width:' +
    w / 12.54 +
    '%;height:' +
    h / 12.54 +
    '%'
  rig.append(c)
  const ctx = c.getContext('2d')
  const frame = ctx.createImageData(w, h)
  const guides = Array.from({ length: w }, (_, i) => {
    const x = i + start
    const j = points.findIndex((p) => p[0] > x)
    const a = points[j - 1],
      b = points[j]
    return a.map((v, n) => v + ((b[n] - v) * (x - a[0])) / (b[0] - a[0]))
  })
  // Diffuse neighboring original colors inside the traced silhouette once.
  // Unlike straight row extension, this keeps hair and blush from streaking.
  const clean = new Float32Array(w * h * 3)
  const inside = []
  guides.forEach(([x, a, b], i) => {
    for (let j = 0; j < h; j++) {
      const k = 3 * (w * j + i)
      for (let ch = 0; ch < 3; ch++) clean[k + ch] = pixels[4 * ((top + j) * 100 + x) + ch]
      if (i && i < w - 1 && top + j > a && top + j < b) {
        inside.push(k)
        for (let ch = 0; ch < 3; ch++) clean[k + ch] = (sample(x, a, ch) + sample(x, b, ch)) * 0.5
      }
    }
  })
  const stride = w * 3
  for (let pass = 0; pass < 110; pass++) {
    for (const k of inside) {
      for (let c = k; c < k + 3; c++) {
        const avg = (clean[c - 3] + clean[c + 3] + clean[c - stride] + clean[c + stride]) * 0.25
        clean[c] += (avg - clean[c]) * 1.75
      }
    }
  }
  function sample(x, y, ch) {
    const r = Math.floor(y),
      k = 4 * (100 * r + x) + ch
    return pixels[k] + (pixels[k + 100 * 4] - pixels[k]) * (y - r)
  }
  let last
  const smile = (openness) => {
    const t = Math.round(openness * 32) / 32
    if (t === last) return
    last = t
    ctx.clearRect(0, 0, w, h)
    if (t >= 1) return
    for (let i = 0; i < w; i++) {
      const [x, a, b, fold] = guides[i]
      const lo = fold + (a - fold) * t,
        hi = fold + (b - fold) * t
      for (let j = Math.floor(a); j <= Math.ceil(b); j++) {
        const k = 4 * ((j - top) * w + i)
        const feather = 4
        const alpha = Math.min(1, (j - a) / feather, (b - j) / feather, i / 5, (w - i) / 5)
        if (alpha <= 0) continue

        for (let ch = 0; ch < 3; ch++) {
          const skin = clean[(k / 4) * 3 + ch]
          if (j >= lo && j <= hi && t > 0) {
            const sy = a + (j - lo) / t
            const blend = Math.min(1, (sy - a) / 5, (b - sy) / 5, t / 0.28)
            frame.data[k + ch] = skin * (1 - blend) + blend * sample(x, sy, ch)
          } else {
            frame.data[k + ch] = skin
          }
        }
        frame.data[k + 3] = 255 * alpha
      }
    }
    ctx.putImageData(frame, 0, 0)
    if (t < 0.34) {
      ctx.save()
      ctx.translate(-start, -top)
      ctx.globalAlpha = 1 - t / 0.34
      ctx.fillStyle = '#873f46'
      ctx.fill(new Path2D('M4 35 Q40 60 88 19 Q41 55 4 35'))
      ctx.restore()
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let timer
  function animate() {
    if (!isSpeaking() || document.hidden || reduced.matches || !rig.offsetWidth) {
      smile(1)
      return
    }
    smile(Math.min(1, voiceLevel() * 1.7))
    timer = setTimeout(animate, 42)
  }
  document.addEventListener('yuki-voice', () => {
    clearTimeout(timer)
    animate()
  })
}
mount().catch(() => {}) // The base image also works without canvas.
