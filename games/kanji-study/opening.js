import { yuki } from './yuki-action.js'
import { clamp, ease, glow } from './award.js'
import { downhill } from './downhill.js'
import { beatAt, duration } from './riff.js'

const { sin, cos, PI } = Math
const random = (i) => Math.abs(sin(i * 79.148) * 5371) % 1
const sheets = {
  ramp: [1, 0, 0.49, 0.38],
  wink: [1, 1, 0.46, 0.42],
}

export async function film(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  const art = {}
  await Promise.all(
    ['face', 'gear', 'coat', 'slope', 'title', 'finish', 'ridge'].map(async (key) => {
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
      const file = id === 'ramp' ? art.finish : art.ridge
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
      if (poster) shot('wink', 1.04 + 0.08 * (1 - p), 0.016 * p, -0.023)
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
    function sky(q, roll = 0) {
      const H = Math.max(h * 1.46, w * 0.53),
        W = (H * art.slope.width) / art.slope.height
      c.save()
      c.translate(cx, cy)
      c.rotate(roll)
      c.drawImage(art.slope, -W * (0.52 + q * 0.072), -cy - H * (0.16 - 0.075 * q), W, H)
      c.restore()
    }
    function actor(x, y, scale, angle, pose) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(scale, scale)
      yuki(c, art, t, pose)
      c.restore()
    }
    function closeup(end, p) {
      const v = ease(p)
      sky(v, 0.052 * sin(t * 5))
      const lean = end
        ? -0.18 * v + 0.036 * sin(t * 10)
        : 0.43 - 0.57 * v + 0.55 * ease((p - 0.75) * 4)
      const lift = ease((p - 0.09) * 3.3)
      const size = end ? 0.001165 + 0.000162 * lift : 0.0022 - 0.00074 * v
      const scale = size * m * (vertical ? (end ? 0.91 : 1.15) : 1)
      const dx = end ? 0.1 * v : -0.1 + 0.15 * v
      const X = cx + dx * m,
        Y =
          h * (end ? (vertical ? 0.37 : 0.346) : 0.47) + m * (end ? 0.019 : 0.045) * sin(p * PI * 2)
      const face = end
        ? p < 0.14
          ? 3
          : p < 0.2
            ? 4
            : p < 0.29
              ? 5
              : p < 0.46
                ? 6
                : p < 0.81
                  ? 7
                  : 6
        : p < 0.22
          ? 0
          : p < 0.32
            ? 1
            : p < 0.42
              ? 2
              : p < 0.6
                ? 3
                : p < 0.675
                  ? 4
                  : p < 0.77
                    ? 3
                    : 1
      const arms = end
        ? [0.31 + 0.49 * lift, 0.52 + 2.51 * lift, 1.14 - 0.65 * v, 1.24 - 0.68 * v]
        : [0.42 + 0.37 * v, 0.3 + 2.5 * sin(PI * v * 0.85), 1.4 - v, 0.62 + 0.51 * v]
      actor(X - 408 * sin(lean) * scale, Y + (565 + 408 * cos(lean) + 122) * scale, scale, 0, {
        face,
        tilt: end ? -0.136 * v : 0.14 - 0.28 * v,
        lean,
        peace: end && p > 0.21,
        arms,
        speed: end ? 0.23 : 0.85,
      })
      wind(0.28, -0.22)
    }
    rect(0, 0, w, h, '#07172f')
    if (t < 0) {
      title(0.96, true)
      return
    }
    if (b < 4) {
      closeup(false, b / 4)
    } else if (b < 11) {
      downhill(c, art, (b - 4) / 7, 2.5, true, pulse)
      spray(0.32 + 0.44 * pulse)
    } else if (b < 12) {
      shot('ramp', 1.51 - 0.5 * ease(b - 11), 0, 0.28 * (1 - ease((b - 11) * 1.7)))
      spray(1.38)
    } else if (b < 20) {
      const p = (b - 12) / 8
      const tuck = ease(p * 3.2) * (1 - ease((p - 0.65) * 3.2))
      const arc = 4 * p * (1 - p)
      sky(0.78 * arc + 0.12 * sin(p * PI), 0.129 * cos(p * PI))
      const scale = m * (0.00041 + 0.000235 * ease(p * 1.56) - 0.000053 * p) * (vertical ? 0.91 : 1)
      const boardY = h * (vertical ? 0.915 - 0.265 * arc : 0.92 - 0.159 * arc)
      const spin = -0.41 * cos(p * PI) + 0.14 * sin(2 * PI * p)
      const pose = {
        lean: -0.12 + 0.48 * tuck,
        turn: -0.49 * tuck,
        squat: 0.02 + 0.92 * tuck,
        air: arc,
        tilt: 0.12 * sin(p * PI * 2) - spin * 0.53,
        face: p < 0.13 ? 1 : p < 0.29 ? 2 : p < 0.39 ? 5 : p < 0.73 ? 6 : p < 0.865 ? 3 : 2,
        arms: [2.26 - 2.12 * tuck, 1.96 - 2.22 * tuck, 1.41 + 1.19 * tuck, 1.09 + 1.68 * tuck],
      }
      actor(cx + m * (p - 0.5) * (vertical ? 0.08 : 0.48), boardY, scale, spin, pose)
      spray(0.19 + 0.7 * (1 - arc))
      if (p > 0.36 && p < 0.64)
        glyph(
          '飛',
          w - 0.22 * m,
          vertical ? h * 0.21 : h * 0.32,
          m * (0.295 + 0.34 * (1 - ease((p - 0.36) * 11))),
          0.09,
        )
    } else if (b < 22) {
      const p = (b - 20) / 2,
        impact = sin(PI * clamp(p * 1.18))
      sky(0.04, -0.033)
      const scale = m * (0.00062 + 0.000105 * impact)
      const X = cx + m * (p - 0.5) * 0.36,
        Y = h * (0.86 + 0.05 * ease(p * 6))
      c.fillStyle = '#334e8c65'
      c.beginPath()
      c.ellipse(X - 0.083 * m, Y + 0.02 * m, m * 0.51, m * 0.04, -0.1, 0, 2 * PI)
      c.fill()
      actor(X, Y, scale, -0.11, {
        squat: 0.25 + 0.73 * impact,
        lean: 0.06 + 0.71 * impact,
        turn: -0.7,
        tilt: -0.1,
        face: p < 0.54 ? 1 : 2,
        arms: [
          1.85 - 0.56 * impact,
          1.9 - 0.68 * impact,
          1.52 - 1.04 * impact,
          1.72 - 1.25 * impact,
        ],
      })
      spray(2.26 * impact)
      // Powder thrown up in two fans from the landing edge.
      for (let i = 1; i < 350; i++) {
        const age = clamp(p * 1.43 - random(i) * 0.46),
          side = i % 2 ? 1 : -1
        if (!age || age === 1) continue
        const x = X + side * m * (0.11 + age * (0.25 + random(i + 234) * 0.67))
        const y = Y + m * (1.06 * age * age - age * (0.4 + random(i + 471) * 1.19))
        const r = m * random(i + 19) * 0.038 * (1 - age)
        stroke(x, y, x + side * r * 1.6, y - r, r, i % 5 ? '#fffffff0' : '#abd8f5cc')
      }
    } else {
      closeup(true, (b - 22) / 6)
      if (b >= 24) title(clamp((b - 24) / 4))
    }
    // Snow from the edge of the board crosses the lens on the pickup beats.
    for (const cut of [4, 12, 22]) {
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
