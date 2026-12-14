import { isSpeaking, voiceLevel } from './audio.js'

import { wind } from './wind.js'
// Trace each feature in local coordinates, then sample only this small crop.
function feature(rig, actor, box, points, ink) {
  const [left, y, width, height] = box
  const source = document.createElement('canvas')
  source.width = width
  source.height = height
  const src = source.getContext('2d')
  src.drawImage(actor, left, y, width, height, 0, 0, width, height)
  const pixels = src.getImageData(0, 0, width, height).data
  const start = points[0][0],
    w = points.at(-1)[0] - start
  const top = Math.min(...points.map((p) => p[1])) - 4
  const h = Math.max(...points.map((p) => p[2])) + 4 - top
  const c = document.createElement('canvas')
  c.className = ink ? 'eye' : 'mouth'
  c.width = w
  c.height = h
  c.style.cssText =
    'left:' +
    (left + start) / 12.54 +
    '%;top:' +
    (y + top) / 12.54 +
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
      for (let ch = 0; ch < 3; ch++) clean[k + ch] = pixels[4 * ((top + j) * width + x) + ch]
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
      k = 4 * (width * r + x) + ch
    return pixels[k] + (pixels[k + width * 4] - pixels[k]) * (y - r)
  }
  let last
  return (openness) => {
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
            // Let the upper lid descend over the iris without flattening its highlights.
            const compressed = a + (j - lo) / t
            const lid = ink ? Math.min(1, (j - lo) / Math.max(1, 15 * t)) : 0
            const sy = compressed + (j - compressed) * lid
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
      ctx.fillStyle = ink ? '#371f2a' : '#873f46'
      ctx.fill(new Path2D(ink || 'M4 35 Q40 60 88 19 Q41 55 4 35'))
      ctx.restore()
    }
  }
}
async function mount() {
  const rig = document.querySelector('.rig')
  const actor = rig.querySelector('img')
  await actor.decode()
  // Mouth contour in the crop: x, upper edge, lower edge, closed lip.
  const lips = [
    [2, 28, 45, 37],
    [14, 20, 60, 43],
    [28, 15, 70, 46],
    [48, 9, 73, 45],
    [64, 8, 68, 39],
    [82, 6, 56, 28],
    [92, 7, 28, 20],
  ]

  const smile = feature(rig, actor, [630, 380, 100, 80], lips)
  const eyes = [480, 245, 340, 145]
  const left = feature(
    rig,
    actor,
    eyes,
    [
      [24, 101, 111, 106],
      [41, 94, 117, 110],
      [50, 78, 121, 113],
      [62, 69, 126, 115],
      [85, 64, 127, 115],
      [106, 65, 116, 109],
      [126, 74, 110, 101],
      [141, 90, 100, 95],
    ],
    'M29 105 Q73 126 135 94 Q76 135 29 105 M40 109 L32 112 53 114 M54 115 L48 119 66 117',
  )
  const right = feature(
    rig,
    actor,
    eyes,
    [
      [204, 70, 82, 76],
      [216, 52, 86, 78],
      [230, 39, 88, 79],
      [247, 29, 87, 78],
      [270, 30, 85, 72],
      [288, 38, 75, 62],
      [300, 45, 60, 53],
      [312, 43, 51, 48],
    ],
    'M208 75 Q254 85 308 47 Q262 93 208 75 M282 64 L296 64 277 69 M269 71 L281 72 264 75',
  )
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const dialog = document.querySelector('dialog')

  let draw,
    initialized = false,
    request,
    timer,
    active,
    light
  let blinkAt,
    prev = 0,
    windTime = 0
  function schedule() {
    cancelAnimationFrame(request)
    clearTimeout(timer)
    if (!active) return
    // In light mode, sleep between blinks unless a speech clip is playing.
    const delay = blinkAt - performance.now()
    if (light && !isSpeaking() && delay > 0) {
      timer = setTimeout(schedule, delay)
    } else {
      request = requestAnimationFrame(frame)
    }
  }
  function frame(now) {
    if (now - prev >= 32) {
      if (!light && draw) {
        windTime += Math.min(80, now - prev) / 1000
        draw(windTime)
      }
      prev = now
      const t = now - blinkAt
      if (t >= 0) {
        const openness = t < 95 ? 1 - t / 95 : Math.min(1, Math.max(0, (t - 124) / 150))
        left(openness)
        right(openness)
        if (openness === 1) blinkAt = now + 2600 + Math.random() * 3300
      }
      smile(isSpeaking() ? Math.min(1, voiceLevel() * 1.7) : 1)
    }
    schedule()
  }
  function sync() {
    active =
      !reduced.matches && !document.hidden && !dialog.open && document.body.dataset.view === 'home'
    light = document.body.hasAttribute('data-light-home')
    rig.classList.toggle('breathing', active && !light)
    left(1)
    right(1)
    smile(1)
    if (active && !light && !initialized) {
      initialized = true
      try {
        draw = wind(rig, actor)
      } catch {
        /* Keep the still portrait on devices without WebGL. */
      }
    }
    prev = performance.now()
    blinkAt = prev + 1600
    schedule()
  }
  document.addEventListener('yuki-voice', schedule)
  const observer = new MutationObserver(sync)
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['data-view', 'data-light-home'],
  })
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', sync)
  sync()
}
mount().catch(() => {}) // Static portrait if canvas is unavailable.
