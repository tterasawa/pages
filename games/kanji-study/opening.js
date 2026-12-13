import { clamp, ease, medal, glow } from './award.js'
const tau = Math.PI * 2,
  { cos, sin } = Math
export async function film(canvas, data) {
  const c = canvas.getContext('2d')
  const [mountain, yuki] = await Promise.all(
    ['peaks', 'yuki'].map(async (name) => {
      const img = new Image()
      img.src = name + '.webp'
      await img.decode()
      return img
    }),
  )
  const strokes = data.find((k) => k.c === '空').points
  return function draw(t) {
    const { width: w, height: h } = canvas,
      m = Math.min(w, h),
      cx = w / 2,
      cy = h / 2,
      portrait = w < h
    function text(s, x, y, size, color = '#fff', face = 'Barlow', align = 'center') {
      c.fillStyle = color
      c.textBaseline = 'middle'
      c.textAlign = align
      c.font = '700 ' + size + 'px ' + face + ', "Noto Sans JP", sans-serif'
      c.fillText(s, x, y)
    }
    function rect(x, y, a, b, col) {
      c.fillStyle = col
      c.fillRect(x, y, a, b)
    }
    function line(x, y, a, b, col, weight) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(a, b)
      c.lineWidth = weight
      c.strokeStyle = col
      c.stroke()
    }
    function vista(zoom, offset = 0) {
      const s = Math.max(w / 1280, h / 800) * zoom
      c.drawImage(mountain, (w - 1280 * s) * 0.53 + offset, (h - 800 * s) * 0.39, 1280 * s, 800 * s)
    }
    function snow(speed) {
      c.save()
      c.translate(cx, cy)
      for (let i = 1; i < 170; i++) {
        const a = i * 2.39996,
          z = (i * 0.321 + t * speed) % 1,
          d = (m * 0.07) / (1.03 - z),
          x = cos(a) * d * 1.8,
          y = sin(a) * d
        line(
          x,
          y,
          x * (1 + 0.45 * speed),
          y * (1 + 0.45 * speed),
          'rgba(230,251,255,' + clamp(z * 1.4 - 0.45) + ')',
          0.6 + z * z * m * 0.004,
        )
      }
      c.restore()
    }
    function hud(r, tint) {
      c.save()
      c.translate(cx, cy)
      for (let i = 0; i < 120; i++) {
        c.rotate(tau / 120)
        rect(-0.001 * m, r, 0.002 * m, (i % 10 ? 0.011 : 0.036) * m, tint)
      }
      for (let i = 0; i < 4; i++) {
        c.rotate(tau / 4)
        c.beginPath()
        c.arc(0, 0, r - 0.012 * m, t * 0.66, t * 0.66 + 1.13)
        c.strokeStyle = tint
        c.lineWidth = 0.004 * m
        c.stroke()
      }
      c.restore()
    }
    rect(0, 0, w, h, '#061225')
    if (t < 3.2) {
      vista(1.04 + t * 0.14)
      rect(0, 0, w, h, 'rgba(2,19,42,' + (0.52 + 0.25 * ease((t - 1.25) * 3)) + ')')
      // Fly between a pair of receding mountain ridges.
      for (let j = 37; j >= 0; j--) {
        const z = (j + 1 - ((t * 12) % 1)) * 0.28 + 0.32
        c.beginPath()
        for (let i = -28; i <= 28; i++) {
          const u = i * 0.32,
            q = z + 3.36 * t
          const elevation =
            (0.8 + 0.3 * cos(u * 2 + q) + 0.19 * sin(q * 3 - u)) * Math.max(0, Math.abs(u) - 1.45)
          c.lineTo(cx + (u * m) / z, cy + ((1.14 - elevation * 0.68) * m) / z)
        }
        c.strokeStyle = 'rgba(76,217,255,' + 0.33 * (1 - clamp(t - 1.35)) + ')'
        c.lineWidth = m * 0.0015
        c.stroke()
      }
      snow(0.63)
      hud(m * (0.31 + 0.06 * ease(t)), '#97eeff99')
      if (t < 1.6) {
        c.save()
        c.translate(cx, cy)
        c.scale(1 + ease(t) * 0.14, 1 + ease(t) * 0.14)
        text('N O R T H   //   0 1', 0, -0.17 * m, 0.028 * m, '#ffe062')
        text('雪山基地', 0, -0.025 * m, 0.111 * m)
        text('S I G N A L    A C Q U I R E D', 0, 0.093 * m, 0.023 * m, '#96ebff')
        rect(-0.16 * m, 0.17 * m, 0.32 * m, 0.005 * m, '#ffffff44')
        rect(-0.16 * m, 0.17 * m, 0.32 * m * ease(t / 1.6), 0.005 * m, '#ffd13d')
        c.restore()
      } else {
        const progress = (t - 1.6) * 6.65
        c.save()
        c.translate(cx, cy)
        c.scale(m * 0.0052, m * 0.0052)
        c.translate(-54.5, -54.5)
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.shadowColor = '#56dfff'
        c.shadowBlur = m * 0.023
        for (const [i, ps] of strokes.entries()) {
          if (progress < i) break
          const n = Math.ceil(clamp(progress - i) * (ps.length - 1))
          c.beginPath()
          for (const [x, y] of ps.slice(0, n + 1)) c.lineTo(x, y)
          c.strokeStyle = '#edffff'
          c.lineWidth = 4.5
          c.stroke()
          if (progress < i + 1) glow(c, ...ps[n], 16, '#ffe057')
        }
        c.restore()
        text('一 画 ず つ 、 空 へ 。', cx, cy + 0.308 * m, 0.035 * m, '#ffe070')
      }
    } else if (t < 6.4) {
      const u = t - 3.2,
        cut = u < 1.6,
        phase = u % 1.6
      vista(1.31 - u * 0.07)
      const s =
        (cut ? Math.min(w / 231, Math.max(w / 790, h / 405) * 1.22) : Math.max(w / 1400, h / 860)) *
        (1.16 - ease(phase * 2) * 0.1 - phase * 0.044)
      const X = w * (portrait ? 0.49 : cut ? 0.54 : 0.315) + (1 - ease(phase * 3)) * 0.12 * m,
        Y = h * (cut ? 0.425 : 0.325)
      c.drawImage(yuki, X - 426 * s, Y - 235 * s, 1280 * s, 800 * s)
      const g = c.createLinearGradient(0, h * 0.47, 0, h)
      g.addColorStop(0, '#08182e00')
      g.addColorStop(1, '#051227ee')
      rect(0, 0, w, h, g)
      snow(0.21)
      if (!cut) {
        c.save()
        c.translate(
          w * (portrait ? 0.48 : 0.73) + m * 0.45 * (1 - ease(phase * 3.6)),
          h * (portrait ? 0.71 : 0.59),
        )
        c.transform(1, 0, -0.14, 1, 0, 0)
        rect(-0.259 * m, -0.151 * m, 0.48 * m, 0.054 * m, '#ffcd25')
        text('01    /    N A V I G A T O R', -0.02 * m, -0.125 * m, 0.031 * m, '#0b1b30')
        c.shadowBlur = 0.02 * m
        c.shadowColor = '#092d4f'
        text('YUKI', 0, 0.025 * m, 0.29 * m)
        text('ユ キ   //   い っ し ょ に 行 こ う ！', 0, 0.18 * m, 0.033 * m)
        c.restore()
      } else {
        text('「 準 備 は い い ？ 」', cx, h * 0.802, 0.048 * m)
      }
    } else {
      const u = t - 6.4,
        k = ease(u * 1.6)
      vista(1.25 - u * 0.055)
      rect(0, 0, w, h, '#05152de6')
      glow(c, cx, cy - m * 0.16, m * 0.69, '#0e79b4a0')
      snow(0.31)
      hud(m * 0.442, '#45dcff55')
      const r = m * (0.14 + 0.42 * (1 - k))
      medal(c, cx, cy - 0.19 * m, r, (1 - k) * tau, -0.12 * cos(u * 2), true)
      c.save()
      c.translate(cx, cy + 0.085 * m)
      c.transform(1, 0, -0.14, 1, 0, 0)
      for (let i = 0; i < 4; i++) {
        const q = ease((u - 0.21 - i * 0.064) * 3.7)
        c.globalAlpha = q
        text(
          '漢字作戦'[i],
          (i - 1.5) * m * 0.199,
          (1 - q) * m * 0.15,
          m * 0.185,
          i < 2 ? 'white' : '#ffcf2e',
        )
      }
      c.globalAlpha = ease(u - 0.45)
      text('K A N J I    / /    O P S', 0, 0.174 * m, 0.049 * m)
      for (const side of [-1, 1])
        line(side * m * 0.23, m * 0.174, side * m * 0.39, m * 0.174, '#ffcf2e', m * 0.006)
      c.restore()
      if (u > 0.7 && u < 1.65) {
        c.globalAlpha = sin(((u - 0.7) / 0.95) * Math.PI)
        glow(c, cx + m * (u - 1.12), cy, m * 0.18, '#fff4b5')
        c.globalAlpha = 1
      }
    }
    for (const at of [1.6, 3.2, 4.8, 6.4]) {
      const p = (t - at) / 0.26
      if (p > -0.7 && p < 1) {
        c.save()
        c.transform(1, 0, -0.35, 1, w * (p * 1.6 + 0.45), 0)
        rect(-w * 0.47, 0, w * 0.92 + h * 0.35, h, '#061426')
        rect(-w * 0.51, 0, w * 0.035, h, '#ffcb21')
        rect(w * 0.45 + h * 0.35, 0, w * 0.013, h, '#96efff')
        c.restore()
      }
    }
    const bar = h * 0.064
    rect(0, 0, w, bar, '#050e1c')
    rect(0, h - bar, w, bar, '#050e1c')
    text('K / O    +    01', m * 0.046, bar * 0.5, m * 0.022, '#b7d1e2', 'Barlow', 'left')
    rect(0, h - bar, (w * t) / 9.6, 2, '#ffcd25')
    const fade = Math.max(1 - ease(t * 2.5), clamp((t - 9.08) / 0.52))
    rect(0, 0, w, h, 'rgba(4,11,22,' + fade + ')')
  }
}
export async function opening(data, state, auto, finish) {
  const box = document.createElement('dialog')
  box.className = 'cinema'
  box.setAttribute('aria-label', 'オープニング')
  box.innerHTML = '<canvas></canvas><button class="exitFilm">スキップ ≫</button>'
  const canvas = box.firstChild
  const audio = new Audio('./music/opening.mp3')
  const muted = state.muted || !state.sound
  const resize = () => {
    if (box.querySelector('.playFilm')) paint(5.92)
  }
  const end = () => {
    if (!box.open) return
    removeEventListener('resize', resize)
    audio.pause()
    box.close()
    box.remove()
    finish()
  }
  document.body.append(box)
  box.showModal()
  box.oncancel = end
  box.querySelector('button').onclick = end
  const start = () => {
    if (!muted) audio.play().catch(() => {})
    box.querySelector('.playFilm')?.remove()
    const zero = performance.now()
    function tick(now) {
      if (!box.open) return
      const t = (now - zero) / 1000
      if (t >= 9.6) return end()
      paint(t)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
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
    render = await film(canvas, data)
    if (!box.open) return
    if (!auto) return start()
    paint(5.92)
    const play = document.createElement('button')
    play.className = 'playFilm'
    play.textContent = '▶　オープニングをみる'
    play.onclick = start
    box.append(play)
    play.focus()
    addEventListener('resize', resize)
  } catch {
    end()
  }
}
