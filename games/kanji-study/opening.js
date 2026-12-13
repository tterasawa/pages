import { clamp, ease, glow } from './award.js'
import { downhill } from './downhill.js'
import { beatAt, duration } from './riff.js'

const { sin, cos, PI } = Math
const random = (i) => Math.abs(sin(i * 79.148) * 5371) % 1
const sheets = {
  ready: [0, 0, 0.44, 0.42],
  ramp: [1, 0, 0.49, 0.38],
  grab: [0, 1, 0.43, 0.56],
  land: [1, 1, 0.46, 0.34],
  eye: [0, 0, 0.56, 0.43],
  boot: [1, 0, 0.49, 0.56],
  carve: [0, 1, 0.52, 0.37],
  jump: [1, 1, 0.52, 0.37],
  peak: [0, 0, 0.51, 0.53],
  aerial: [1, 0, 0.46, 0.7],
  run: [0, 1, 0.75, 0.54],
  wink: [1, 1, 0.46, 0.42],
}

export async function film(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  const art = {}
  await Promise.all(
    ['ride', 'ridge', 'rider', 'slope', 'title', 'finish', 'air'].map(async (key) => {
      const img = new Image()
      img.src = './op/' + key + '.webp'
      await img.decode()
      art[key] = img
    }),
  )
  return function draw(time) {
    const { width: w, height: h } = canvas,
      m = Math.min(w, h),
      cx = w * 0.5,
      cy = h * 0.5,
      vertical = w < h
    const b = beatAt(time),
      t = time
    const pulse = (1 - (b % 1)) ** 5
    function rect(x, y, width, height, col) {
      c.fillStyle = col
      c.fillRect(x, y, width, height)
    }
    function shot(id, zoom = 1, pan = 0, tilt = 0, roll = 0) {
      const [i, j, x, y] = sheets[id]
      const file = ['ready', 'ramp', 'grab', 'land'].includes(id)
        ? art.finish
        : ['eye', 'boot', 'carve', 'jump'].includes(id)
          ? art.ride
          : art.ridge
      const W = file.width / 2 - 6,
        H = Math.floor(file.height / 2) - 6
      const s = Math.max(w / W, h / H) * zoom * (1 + Math.abs(roll) * Math.max(w / h, h / w))
      const a =
        clamp(((x + pan) * s * W) / (s * W - w + 0.001) - cx / (s * W - w + 0.001)) * (w - s * W)
      const d = clamp(((y + tilt) * s * H - cy) / (s * H - h + 0.001)) * (h - s * H)
      c.save()
      c.translate(cx, cy)
      c.rotate(roll)
      c.drawImage(
        file,
        (i * file.width) / 2 + 3,
        j * Math.floor(file.height / 2) + 3,
        W,
        H,
        a - cx,
        d - cy,
        s * W,
        s * H,
      )
      c.restore()
    }
    function stroke(x, y, u, v, weight, color) {
      c.lineWidth = weight
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
    }
    function wind(velocity, angle = 0) {
      const vx = cos(angle),
        vy = sin(angle)
      for (let i = 1; i < 152; i++) {
        const speed = velocity * (0.15 + random(i)),
          l = m * (0.001 + speed * speed * 0.05)
        const x = ((random(i + 80) + t * speed) % 1) * w * 1.3 - 0.15 * w
        const y = h * ((random(i + 165) + 10 + t * 0.051) % 1) + vy * (x - cx)
        stroke(
          x,
          y,
          x + vx * l,
          y + vy * l,
          m * (0.001 + random(i + 239) ** 5 * 0.006),
          i % 4 ? '#ffffffa0' : '#effdff52',
        )
      }
    }
    function spray(power) {
      for (let i = 1; i < 161; i++) {
        const q = (random(i) + t * (1.72 + random(i + 90))) % 1,
          a = i * 2.39996
        const r = (0.26 + 0.72 * q * q) * m
        const x = cx + (cos(a) * r * w) / m,
          y = cy + (sin(a) * r * h) / m
        const l = (0.02 + random(i) * 0.15) * power * q
        stroke(
          x,
          y,
          x + (x - cx) * l,
          y + (y - cy) * l,
          m * (0.001 + 0.014 * random(i + 7) ** 6) * q,
          i % 6 ? '#ffffffc0' : '#fff1b4dd',
        )
      }
    }
    function panel(left, right, tilt, render) {
      c.save()
      c.beginPath()
      c.moveTo(left + tilt, 0)
      c.lineTo(right + tilt, 0)
      c.lineTo(right - tilt, h)
      c.lineTo(left - tilt, h)
      c.closePath()
      c.clip()
      render()
      c.restore()
    }
    function glyph(ch, x, y, size, angle) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.transform(1, 0, -0.11, 1, 0, 0)
      c.font = '900 ' + size + 'px "Noto Sans JP",sans-serif'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.strokeStyle = '#091736'
      c.lineJoin = 'round'
      c.lineWidth = size * 0.068
      c.strokeText(ch, 0, 0)
      c.fillStyle = '#ff5814'
      c.fillText(ch, size * 0.018, size * 0.026)
      c.fillStyle = '#fff'
      c.fillText(ch, 0, 0)
      c.restore()
    }
    function title(p, poster = false) {
      shot('wink', 1.04 + 0.08 * (1 - p), 0.016 * p, -0.023)
      const y = vertical ? h * 0.64 : poster ? h * 0.61 : h * 0.725
      const g = c.createLinearGradient(0, h * 0.35, 0, h)
      g.addColorStop(0, '#05152c00')
      g.addColorStop(1, '#020c26bb')
      rect(0, 0, w, h, g)
      wind(0.24, -0.4)
      const size =
        Math.min(w * 0.91, h * (poster ? 1 : 1.22)) *
        (1 + 1.6 * (1 - ease(p * 6)) + 0.032 * sin(PI * clamp(p * 4)))
      c.save()
      c.translate(cx, y)
      c.rotate(-0.042)
      c.drawImage(art.title, -size / 2, -size / 6, size, size / 3)
      c.restore()
      if (!poster && p < 0.56) {
        c.globalAlpha = sin(PI * clamp((p - 0.16) / 0.4))
        glow(c, w * (p - 0.16) * 2.5, y, m * 0.19, '#fffde4ed')
        c.globalAlpha = 1
      }
    }
    rect(0, 0, w, h, '#07172f')
    if (t < 0) {
      title(0.96, true)
      return
    }
    if (b < 1) {
      shot('eye', 1.15 + 0.75 * b, 0, -0.02)
      const gap = h * (0.09 + 0.4 * ease(b))
      rect(0, 0, w, cy - gap, '#040d1c')
      rect(0, cy + gap, w, cy - gap, '#040d1c')
    } else if (b < 5) {
      const p = (b - 1) / 4
      shot('peak', 1.36 - 0.32 * ease(p), 0.012 * (1 - p), 0.03 * (1 - p))
      wind(0.112, -0.21)
      const band = cy * 0.18 * (1 - ease(p * 1.52))
      rect(0, 0, w, band, '#071024')
      rect(0, h - band, w, band, '#071024')
    } else if (b < 7) {
      const p = (b - 5) / 2
      shot('ready', 1.39 - 0.38 * ease(p), -0.04 * p, 0, -0.024 * p)
      glow(c, cx + 0.11 * m, cy - 0.106 * m, m * (0.13 + 0.22 * pulse), '#ffbe53be')
      wind(0.39, -0.48)
    } else if (b < 8) {
      const p = b - 7
      shot('boot', 1.02 + 0.24 * p + 0.045 * pulse, 0.05 - 0.1 * p, 0.045 * sin(p * 6), -0.052 * p)
      spray(1.4)
    } else if (b < 16) {
      downhill(c, art, (b - 8) / 8, 2.6, false, pulse)
      if (b < 10)
        glyph('走', m * 0.205, h * 0.29, m * (0.29 + 0.35 * (1 - ease((b - 8) * 2))), -0.17)
      spray(0.48)
    } else if (b < 20) {
      const p = (b - 16) / 4
      shot('aerial', 1 + 0.73 * p * p, -0.04 * p, 0.05 * p, (0.5 - p) * 0.24)
      wind(0.55, -0.6)
    } else if (b < 23) {
      shot('run', 1.33 - 0.32 * ease((b - 20) / 3), 0.04 * sin(b * 2), 0, 0)
      wind(2.21, 0.18)
    } else if (b < 27) {
      shot('carve', 1.01 + 0.29 * ((b - 23) / 4) ** 2, 0, -0.018, -0.045)
      spray(1.8)
    } else if (b < 31) {
      downhill(c, art, (b - 27) / 4, 1.5, false, pulse)
      spray(0.84)
      if (b > 28) {
        const x = clamp((b - 28) * 1.6) * 0.39 * w
        panel(-w, x, 0.09 * m, () => {
          c.translate(-w * (vertical ? 0.32 : 0.475), 0)
          shot('run', 1.19, 0, 0)
        })
        stroke(x + 0.09 * m, 0, x - 0.09 * m, h, 0.011 * m, '#fff')
      }
      if (b > 29) {
        const x = w - clamp((b - 29) * 1.6) * 0.37 * w
        panel(x, w * 2, 0.09 * m, () => {
          c.translate(w * 0.33, 0)
          shot('boot', 1.32, 0, 0)
        })
        stroke(x + 0.09 * m, 0, x - 0.09 * m, h, 0.011 * m, '#fff')
      }
    } else if (b < 32) {
      shot('eye', 1.06 + 0.9 * (b - 31))
      spray(2.1)
    } else if (b < 38) {
      downhill(c, art, (b - 32) / 6, 2.82, true, pulse)
      spray(1.38)
    } else if (b < 40) {
      const p = (b - 38) / 2
      shot('ramp', 1.54 - 0.51 * ease(p), 0, 0.36 * (1 - ease(p * 1.5)))
      wind(0.44, -1.46)
    } else if (b < 41) {
      shot('grab', 1.16 + 0.32 * (b - 40))
      spray(1.7)
    } else if (b < 46) {
      const p = (b - 41) / 5
      const arc = 4 * p * (1 - p)
      const sh = Math.max(h * 1.55, w * 0.53),
        sw = sh * 2.5
      c.drawImage(art.slope, cx - sw * (0.43 + 0.14 * p), -0.31 * h + 0.306 * arc * h, sw, sh)
      const r = m * (0.41 + 0.55 * p + 0.23 * arc) * (vertical ? 1.16 : 1)
      c.save()
      c.translate(cx + (p - 0.5) * m * (vertical ? 0.26 : 0.89), h * (0.86 - 0.41 * arc))
      c.rotate(-0.62 + p * 0.97)
      c.drawImage(art.air, -r * 0.5, -r * 0.4, r, r * 0.8)
      c.restore()
      spray(0.49)
      if (p < 0.77)
        glyph(
          '飛',
          w - 0.18 * m,
          vertical ? h * 0.185 : h * 0.27,
          m * (0.29 + 0.34 * (1 - ease(p * 6))),
          0.09,
        )
    } else if (b < 48) {
      const p = (b - 46) / 2
      shot('jump', 1 + 0.36 * p * p, 0, -0.22 * p, -0.035 * p)
      spray(1.23)
    } else if (b < 52) {
      const p = (b - 48) / 4
      shot(
        'land',
        1.03 + 0.19 * ease(p * 2.2),
        0.036 * cos(p * 4),
        0.017 * sin(p * 43) * (1 - p),
        0.017 * cos(t * 33),
      )
      spray(2.25 - p)
    } else if (b < 56) {
      const p = (b - 52) / 4
      shot('wink', 1.41 - 0.37 * ease(p), 0.06 * (1 - p))
      wind(0.44, -0.3)
    } else title(clamp((b - 56) / 8))
    // Snow from the edge of the board crosses the lens on the pickup beats.
    for (const cut of [8, 16, 32, 48, 56]) {
      const q = (b - cut + 0.23) * 3.2
      if (Math.abs(q) > 1) continue
      c.save()
      c.translate(cx + w * q * 1.45, cy)
      c.rotate(-0.32)
      for (let i = 0; i < 108; i++) {
        const y = (i / 108 - 0.5) * (h + w * 0.6)
        rect(
          -w * (0.35 + random(i + 8) * 0.3),
          y,
          w * (0.68 + random(i + 23) * 0.63),
          (h + w * 0.6) / 81,
          i % 8 ? '#f3fcff' : '#daeeff',
        )
      }
      c.restore()
    }
    rect(0, 0, w, h, 'rgba(3,11,30,' + clamp((time - duration + 0.38) / 0.38) + ')')
  }
}

export async function opening(state, auto, finish) {
  const box = document.createElement('dialog')
  box.className = 'cinema'
  box.setAttribute('aria-label', 'オープニング')
  box.innerHTML = '<canvas></canvas><button class="exitFilm">スキップ ≫</button>'
  const canvas = box.firstChild
  const audio = new Audio('./music/opening.mp3')
  box.append(audio)
  const muted = state.muted || !state.sound
  const hide = () => {
    if (document.hidden && !box.querySelector('.playFilm')) end()
  }
  const resize = () => {
    if (box.querySelector('.playFilm')) paint(-1)
  }
  const end = () => {
    if (!box.open) return
    removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', hide)
    audio.pause()
    box.close()
    box.remove()
    finish()
  }
  document.body.append(box)
  box.showModal()
  document.addEventListener('visibilitychange', hide)
  box.oncancel = end
  box.querySelector('button').onclick = end
  const start = () => {
    if (auto && !muted) audio.play().catch(() => {})
    box.querySelector('.playFilm')?.remove()
    const zero = performance.now()
    function tick(now) {
      if (!box.open) return
      const elapsed = (now - zero) / 1000
      const t =
        !muted && !audio.paused && !audio.ended && elapsed < duration + 3
          ? audio.currentTime
          : elapsed
      if (audio.ended || t >= duration) return end()
      paint(t)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  if (!auto && !muted) audio.play().catch(() => {})
  let render
  function paint(t) {
    const scale = Math.min(devicePixelRatio, 1600 / Math.max(innerWidth, innerHeight))
    const w = Math.round(innerWidth * scale),
      h = Math.round(innerHeight * scale)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    render(t)
  }
  try {
    render = await film(canvas)
    if (!box.open) return
    if (!auto) return start()
    paint(-1)
    const play = document.createElement('button')
    play.className = 'playFilm'
    play.innerHTML = '<span>▶</span> オープニングをみる'
    play.onclick = start
    box.append(play)
    play.focus()
    addEventListener('resize', resize)
  } catch {
    end()
  }
}
