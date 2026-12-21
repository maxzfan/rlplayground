import { face } from './robot.js'
const violet = '#285fa6',
  green = '#058572'
export const num = (v) => Number(Number(v).toFixed(3)).toString()
export function paths(steps, values) {
  const delay = Number(steps),
    long = values[1] > values[0]
  function tile(x, y, on) {
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><path d="M-21 0 0 11 21 0V7L0 18 -21 7Z" fill="' +
      (on ? '#8c75e2' : '#a2b6cf') +
      '"/><path d="M-21 0 0 -11 21 0 0 11Z" stroke="#ffffff" fill="' +
      (on ? '#d4c5ff' : '#f7faff') +
      '"/></g>'
    )
  }
  function coin(x, y, v) {
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><ellipse cy="5" rx="17" ry="5" fill="#38367724"/><circle cy="-13" cx="2" r="15" fill="#ca7811"/><circle cy="-15" r="15" fill="#ffc837" stroke="#fff2af" stroke-width="2"/><text y="-10" font-size="13" font-weight="900" fill="#764014" text-anchor="middle">+' +
      v +
      '</text></g>'
    )
  }
  let tiles = '',
    dots = ''
  for (let i = 0; i <= 7; i++) tiles += tile(68 + 42 * i, 146, long)
  for (let i = 1; i <= delay; i++)
    dots +=
      '<circle cx="' +
      (68 + (294 * i) / (delay + 1)) +
      '" cy="139" r="3.1" fill="' +
      (long ? violet : '#8fa4c6') +
      '"/>'
  return `<svg viewBox="0 0 420 202" class="mapArt" role="img" aria-label="Two paths. Two now or five in ${steps} extra steps.">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d2e9ff"/><stop offset="1" stop-color="#eef6ff"/></linearGradient><linearGradient id="shell"><stop stop-color="#ffd84a"/><stop offset="1" stop-color="#ff9626"/></linearGradient></defs>
 <rect width="420" height="202" fill="url(#sky)"/>
 <g fill="#fff" opacity=".76"><path d="M0 61q5-17 22-14a20 20 0 0 1 39 1q20-3 25 13Z"/><path d="M288 38q6-16 25-13 18-32 39 0 15-5 25 13Z"/></g>
 <path d="M0 146 Q81 90 180 126 T420 95 V202 H0" fill="#bfdcf6"/><path d="M0 159 Q125 204 251 145 T420 134V202H0" fill="#b2d6f3"/>
 ${[1, 2, 3].map((i) => tile(68 + 21 * i, 146 - 12 * i, !long)).join('')}
 ${tiles}${dots}
 ${coin(131, 107, 2)}${coin(362, 142, 5)}
 <g font-size="11" font-weight="750" fill="#263654" text-anchor="middle">
 <rect x="87" y="45" width="88" height="24" rx="12" fill="white"/><text x="131" y="61">Immediate</text>
 <rect x="301" y="75" width="106" height="24" rx="12" fill="white"/><text x="354" y="91">${delay} extra step${delay === 1 ? '' : 's'}</text></g>
 <text id="routeValue" x="210" y="190" text-anchor="middle" font-size="13" font-weight="800" fill="#182940"></text>
 <g id="runner"><g transform="translate(68 143)">
 <ellipse rx="25" ry="7" fill="#22347738"/>
 <rect x="-17" y="-16" width="11" height="17" rx="4" fill="#1c2843"/><rect x="7" y="-16" width="11" height="17" rx="4" fill="#1c2843"/>
 <path d="M0-42v-10" stroke="#222956" stroke-width="3"/><circle cy="-53" r="4.5" fill="#ff6347"/>
 <rect x="-22" y="-45" width="45" height="36" rx="11" fill="url(#shell)"/><rect x="-17" y="-39" width="37" height="24" rx="8" fill="#202940"/>
 <path d="M-6-30v6m15-6v6" stroke="#8bfaff" stroke-linecap="round" stroke-width="4"/>
 </g></g></svg>`
}
export function animateRoute(later, steps, gamma, custom) {
  const el = document.getElementById('runner'),
    label = document.getElementById('routeValue')
  if (!el) return
  el.getAnimations().forEach((a) => a.cancel())
  const count = later ? steps + 1 : 1
  const dx = later ? 294 / count : 63,
    dy = later ? 0 : -36
  const frames = []
  for (let i = 0; i <= count * 12; i++) {
    const t = i / 12,
      f = t % 1
    const height = 4 * f * (1 - f) * (later ? 14 : 25)
    frames.push({
      transform: 'translate(' + dx * t + 'px,' + (dy * t - height) + 'px)',
    })
  }
  const run = el.animate(frames, {
    duration: matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : count * (later ? 325 : 450),
    fill: 'forwards',
  })
  function show() {
    if (!el.isConnected || run.playState === 'idle') return
    const t = run.effect.getComputedTiming().progress ?? 0
    const k = Math.min(steps, Math.floor(t * count))
    label.textContent = custom
      ? ''
      : later
        ? '5 × ' +
          num(gamma) +
          '^' +
          k +
          ' = ' +
          num(5 * gamma ** k) +
          ' points'
        : '2 points now · no discount'
    if (t < 1) requestAnimationFrame(show)
  }
  show()
}

export function graph(pairs, inputs, x) {
  const [label, low, high] = inputs[0]
  const all = pairs.flat(),
    min = Math.min(0, ...all),
    max = Math.max(0, ...all)
  const Y = (y) => 154 - ((y - min) / (max - min || 1)) * 101,
    X = (i) => 46 + (i / (pairs.length - 1)) * 346
  const cursor = Math.round(((x - low) / (high - low)) * (pairs.length - 1))
  return `<svg viewBox="0 0 420 200" class="chartArt" role="img" aria-label="Output curves as ${label} changes"><g font-weight="550" font-size="11" fill="#566580">
 ${[0, 0.5, 1].map((t) => `<path d="M46 ${53 + 101 * t}H392" stroke="#ccd6e9" stroke-dasharray="4 4"/><text x="40" y="${57 + 101 * t}" text-anchor="end">${num(max - (max - min) * t)}</text>`).join('')}
 <path d="M${X(cursor)} 43V154" stroke="#687389" stroke-width="1.4"/>
 ${[violet, green].map((c, i) => `<polyline points="${pairs.map((p, j) => X(j) + ',' + Y(p[i])).join(' ')}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(cursor)}" cy="${Y(pairs[cursor][i])}" r="5" stroke="white" stroke-width="2" fill="${c}"/>`).join('')}
 <g transform="translate(${X(cursor) - 18} 4)">${face.replace('<svg', '<svg width="36" height="38"')}</g><text x="46" y="174">${low}</text><text text-anchor="end" x="392" y="174">${high}</text><text text-anchor="middle" x="219" y="186">${label}</text>
 </g></svg>`
}
