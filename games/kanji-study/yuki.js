import { createScene } from './scene.js'

const root = document.querySelector('#scenery')
const actor = new Image()
const peaks = new Image()
actor.src = './yuki.webp'
peaks.src = './peaks.webp'
actor.alt = peaks.alt = ''

async function mount() {
  await Promise.all([actor.decode(), peaks.decode()])
  root.innerHTML =
    '<div class="far"></div><div class="middle"></div><div class="actor"><div class="rig"></div></div><div class="near"></div>'
  const rig = root.querySelector('.rig')
  rig.append(actor)
  // Larger, slightly defocused flakes pass in front of the existing distant snow.
  const near = root.querySelector('.near')
  for (let i = 0; i < 5; i++) {
    const flake = document.createElement('i')
    flake.style.left = 6 + ((i * 37) % 92) + '%'
    flake.style.animationDuration = 17 + (i % 5) * 1.6 + 's'
    flake.style.animationDelay = -(i * 4.31 + 3.1) + 's'
    near.append(flake)
  }
  root.querySelector('.far').append(peaks)
  // The guides follow the ink, not a box. Units are half-pixels in the
  // 230 x 170 face crop at (315, 155). Each point: x, top, bottom, closed.
  const source = document.createElement('canvas')
  source.width = 460
  source.height = 340
  const src = source.getContext('2d')
  src.drawImage(actor, 315, 155, 230, 170, 0, 0, 460, 340)
  const pixels = src.getImageData(0, 0, 460, 340).data
  function feature(points, eye) {
    if (!eye) points = points.map(([x, a, b, f]) => [x, a - 6, b + 2, f])
    const start = points[0][0],
      w = points.at(-1)[0] - start
    const top = Math.min(...points.map((p) => p[1])) - 4
    const h = Math.max(...points.map((p) => p[2])) + 4 - top
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.style.cssText =
      'left:' +
      (630 + start) / 25.6 +
      '%;top:' +
      (310 + top) / 16 +
      '%;width:' +
      w / 25.6 +
      '%;height:' +
      h / 16 +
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
        for (let ch = 0; ch < 3; ch++)
          clean[k + ch] = pixels[4 * ((top + j) * 460 + x) + ch]
        if (i && i < w - 1 && top + j > a && top + j < b) {
          inside.push(k)
          for (let ch = 0; ch < 3; ch++)
            clean[k + ch] = (sample(x, a, ch) + sample(x, b, ch)) * 0.5
        }
      }
    })
    const stride = w * 3
    for (let pass = 0; pass < 110; pass++) {
      for (const k of inside) {
        for (let c = k; c < k + 3; c++) {
          const avg =
            (clean[c - 3] +
              clean[c + 3] +
              clean[c - stride] +
              clean[c + stride]) *
            0.25
          clean[c] += (avg - clean[c]) * 1.75
        }
      }
    }
    function sample(x, y, ch) {
      const r = Math.floor(y),
        k = 4 * (460 * r + x) + ch
      return pixels[k] + (pixels[k + 460 * 4] - pixels[k]) * (y - r)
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
          const feather = eye ? 6 : 4
          const alpha = Math.min(
            1,
            (j - a) / feather,
            (b - j) / feather,
            i / 5,
            (w - i) / 5,
          )
          if (alpha <= 0) continue

          for (let ch = 0; ch < 3; ch++) {
            const skin = clean[(k / 4) * 3 + ch]
            if (j >= lo && j <= hi && t > 0) {
              const sy = a + (j - lo) / t
              const blend = Math.min(1, (sy - a) / 5, (b - sy) / 5, t / 0.28)
              frame.data[k + ch] =
                skin * (1 - blend) + blend * sample(x, sy, ch)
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
        ctx.fillStyle = eye ? '#382331' : '#873f46'
        const ink =
          eye === 1
            ? 'M56 152 Q104 183 192 135 Q138 163 91 154 L80 147 84 154 68 146 76 154Z M80 158 L71 161 93 161Z M102 163 L97 168 113 162Z'
            : eye === 2
              ? 'M289 115 Q346 138 411 83 L393 91 399 82 384 93 386 87 Q346 121 289 115Z M377 105 L392 101 382 101Z M357 114 L369 114 365 111Z'
              : 'M219 248 C244 269 296 249 322 222 C297 245 246 265 219 248Z'
        if (ctx.filter !== undefined) ctx.filter = 'blur(.65px)'
        ctx.fill(new Path2D(ink))
        if (eye) {
          ctx.fillStyle = '#9d635d'
          ctx.globalAlpha *= 0.55
          ctx.fill(
            new Path2D(
              eye === 1
                ? 'M103 139 Q143 125 175 128 Q142 121 103 139'
                : 'M299 101 Q329 81 367 77 Q330 78 299 101',
            ),
          )
        }
        ctx.restore()
      }
    }
  }
  const left = feature(
    [
      [52, 146, 163, 153],
      [68, 141, 164, 155],
      [78, 120, 169, 158],
      [95, 115, 176, 160],
      [107, 105, 178, 160],
      [118, 100, 179, 159],
      [145, 104, 171, 154],
      [166, 108, 164, 147],
      [184, 117, 153, 140],
      [202, 129, 142, 135],
    ],
    1,
  )
  const right = feature(
    [
      [282, 111, 122, 116],
      [295, 90, 126, 116],
      [312, 78, 135, 117],
      [330, 67, 134, 115],
      [341, 54, 131, 113],
      [352, 63, 130, 110],
      [366, 54, 128, 103],
      [379, 62, 124, 98],
      [396, 75, 106, 92],
      [416, 78, 90, 83],
    ],
    2,
  )
  const smile = feature(
    [
      [211, 243, 258, 248],
      [224, 236, 269, 251],
      [241, 229, 281, 253],
      [258, 222, 287, 251],
      [275, 217, 290, 246],
      [293, 214, 286, 238],
      [308, 213, 273, 230],
      [319, 213, 255, 224],
      [332, 214, 226, 221],
    ],
    0,
  )
  root.classList.add('animated')
  createScene(root, ({ time, x, y, mouth, nod }) => {
    const breath = Math.sin(time * 1.24)
    const sway = Math.sin(time * 0.62)
    rig.style.transform =
      'rotate(' +
      (sway * 0.055 + x * 0.19 + nod * 0.45) +
      'deg) scale(1,' +
      (1 + breath * 0.0024 - y * 0.002 - nod * 0.006) +
      ')'
    const t = time % 15
    const d = Math.min(...[2.7, 7.4, 7.7, 12.9].map((at) => Math.abs(t - at)))
    const open = Math.min(1, Math.max(0, (d - 0.023) / 0.085))
    left(open)
    right(open)
    smile(time === 0 ? 1 : Math.min(1, Math.max(0, mouth - 0.025) * 1.52))
  })
}
mount().catch((error) => {
  root.classList.remove('animated')
  root.replaceChildren()
  console.warn('Using still artwork', error)
})
