import { voiceLevel } from './audio.js'

// All positions are relative to the visible illustration, independent of the menu.
export function createScene(root, draw) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const near = root.querySelector('.near')
  const middle = root.querySelector('.middle')
  const far = root.querySelector('.far')
  const actor = root.querySelector('.actor')
  let previous,
    frame,
    started = performance.now()
  let targetX = 0,
    targetY = 0,
    x = 0,
    y = 0,
    until = 0,
    mouth = 0
  let greeting = -10000
  const pointer = (e) => {
    if (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.buttons)
      return
    if (
      document.body.dataset.view !== 'home' ||
      reduced.matches ||
      document.querySelector('dialog[open]')
    )
      return
    targetX = (e.clientX / innerWidth) * 2 - 1
    targetY = (e.clientY / innerHeight) * 2 - 1
    until = performance.now() + 1700
  }
  window.addEventListener('pointermove', pointer, { passive: true })
  window.addEventListener('pointerdown', pointer, { passive: true })

  function tick(now) {
    const dt = Math.min((now - (previous || now)) / 1000, 0.1)
    previous = now
    const still = reduced.matches
    const time = still ? 0 : (now - started) / 1000
    const angle = (time * 2 * Math.PI) / 15
    const live = now < until && !still
    const ease = 1 - Math.exp(-dt * (live ? 4.5 : 2.4))
    x = still ? 0 : x + ((live ? targetX : 0) - x) * ease
    y = still ? 0 : y + ((live ? targetY : 0) - y) * ease
    const pan = x * 0.44 + Math.sin(angle) * 0.065
    const tilt = y * 0.38 + Math.sin(angle * 2) * 0.035
    const dolly = still ? 0 : Math.hypot(x, y) * 0.32
    function plane(el, depth, travel = depth) {
      const scale = 1 + depth * dolly * 0.005
      el.style.transform =
        'perspective(1250px) translate3d(' +
        -pan * travel * 12 +
        'px,' +
        -tilt * travel * 8 +
        'px,0) rotateY(' +
        x * 0.21 +
        'deg) rotateX(' +
        -y * 0.16 +
        'deg) scale(' +
        scale +
        ')'
    }
    // Counter-pan the peaks while keeping the face on the smaller arc.
    plane(far, 0.6, -1.45)
    plane(middle, 1.15, 1.1)
    plane(actor, 1.0, 0.78)
    plane(near, 1.55, 2.55)
    const level = still ? 0 : voiceLevel()
    mouth = still
      ? 0
      : mouth +
        (level - mouth) * (1 - Math.exp(-dt * (level > mouth ? 36 : 17)))
    const elapsed = (now - greeting) / 1000
    const nod =
      still || elapsed > 1
        ? 0
        : Math.sin(elapsed * 8) * Math.sin(elapsed * Math.PI)
    draw({ time, x, y, mouth, nod })
    if (!still) frame = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(frame)
    previous = undefined
    if (
      document.hidden ||
      !['home', 'victory'].includes(document.body.dataset.view)
    )
      return
    tick(performance.now())
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-act=talk]')) greeting = performance.now()
  })
  document.addEventListener('visibilitychange', update)
  reduced.addEventListener('change', update)
  new MutationObserver(update).observe(document.body, {
    attributes: true,
    attributeFilter: ['data-view'],
  })
  update()
}
