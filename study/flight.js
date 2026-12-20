// The logo leaves its place in the header and perches on the preview edge.
export function flight() {
  const dock = document.querySelector('header .mascot')
  const flyer = document.createElement('div')
  flyer.id = 'flyer'
  flyer.setAttribute('aria-hidden', 'true')
  flyer.append(dock.cloneNode(true))
  flyer.insertAdjacentHTML('beforeend', '<i></i><i></i>')
  document.body.append(flyer)
  dock.style.visibility = 'hidden'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const choices = document.querySelectorAll('.choices a')
  let active,
    timer,
    frame,
    last,
    ratio = 0.5
  // Solve a critically damped spring per frame. Redirecting keeps the current velocity.
  const axis = () => ({ value: 0, velocity: 0, target: 0 })
  const x = axis(),
    y = axis(),
    size = axis(),
    lift = axis(),
    tilt = axis()
  function step(a, dt, rate) {
    const offset = a.value - a.target
    const slope = a.velocity + rate * offset
    const decay = Math.exp(-rate * dt)
    a.value = a.target + (offset + slope * dt) * decay
    a.velocity = (a.velocity - rate * slope * dt) * decay
  }
  function draw() {
    flyer.style.transform =
      'translate3d(' +
      x.value +
      'px,' +
      (y.value - lift.value) +
      'px,0) rotate(' +
      tilt.value +
      'deg) scale(' +
      size.value / 52 +
      ')'
  }
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    for (const a of [x, y, size]) step(a, dt, 24)
    const speed = Math.hypot(x.velocity, y.velocity)
    lift.target = Math.min(64, speed * 0.012, Math.max(0, y.value - 59))
    tilt.target = 14 * Math.tanh(x.velocity / 1500)
    step(lift, dt, 35)
    step(tilt, dt, 32)
    const firing = flyer.classList.contains('firing')
    flyer.classList.toggle('firing', speed > (firing ? 240 : 650))
    draw()
    if (
      speed < 4 &&
      Math.hypot(
        x.value - x.target,
        y.value - y.target,
        lift.value,
        tilt.value,
      ) < 0.3
    ) {
      frame = 0
      position(true)
    } else frame = requestAnimationFrame(tick)
  }
  function position(instant = false) {
    const rect = (active || dock).getBoundingClientRect()
    size.target = active ? Math.min(62, rect.width * 0.16) : rect.width
    x.target = rect.left + scrollX + rect.width * (active ? ratio : 0.5)
    y.target = rect.top + scrollY + (active ? 2 : (rect.height * 50) / 54)
    if (instant || reduced.matches) {
      cancelAnimationFrame(frame)
      frame = 0
      lift.target = tilt.target = 0
      for (const a of [x, y, size, lift, tilt]) {
        a.value = a.target
        a.velocity = 0
      }
      flyer.classList.remove('firing')
      draw()
    } else if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function land(link, e) {
    clearTimeout(timer)
    const box = link.getBoundingClientRect()
    const next = e
      ? Math.max(0.12, Math.min(0.88, (e.clientX - box.left) / box.width))
      : 0.5
    if (active === link && Math.abs(next - ratio) * box.width < 1) return
    active = link
    ratio = next
    position()
  }
  function leave() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      active = null
      position()
    }, 120)
  }
  for (const link of choices) {
    link.onpointerenter = (e) => land(link, e)
    link.onpointermove = (e) => {
      if (e.pointerType === 'mouse') land(link, e)
    }
    link.onpointerleave = leave
    link.onfocus = () => {
      if (link.matches(':focus-visible')) land(link)
    }
    link.onblur = leave
  }
  position(true)
  new ResizeObserver(() => position()).observe(
    document.querySelector('.choices'),
  )
  window.addEventListener('resize', () => position(true))
  document.fonts.ready.then(() => position())
}
