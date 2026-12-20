export const W = 11,
  H = 9
export const types = [
  'Bot',
  'Wall',
  'Star',
  'Lava',
  'Flag',
  'Bush',
  null, // Reserved for old maps.
  'Spring',
  'Ice',
  'Gate',
]
export const levels = [
  [
    'Meadow Maze',
    'Reach the red flag. Can you collect both stars?',
    [
      '..T.....T..',
      '...###...F.',
      '.T...#..##.',
      '...*.#..*..',
      '.##..#.~.T.',
      '.....#.....',
      '.B.#...##..',
      '...#.~...T.',
      'T......T...',
    ],
  ],
  [
    'Tiny Racers',
    'Cross the blue gates and finish at the flag.',
    [
      'T.........T',
      '.B.G...G...',
      '..#######..',
      '..#..T..#..',
      '..#..T..#G.',
      '..#######..',
      '.F.....G...',
      '...........',
      'T...T.....T',
    ],
  ],
  [
    'Hot Feet',
    'Bounce over the lava to reach the flag.',
    [
      'T....~....T',
      '.....~...F.',
      '.....~.....',
      '.....~.###.',
      '.B..S~...*.',
      '.....~.....',
      '..T..~.T...',
      '.....~.....',
      'T....~....T',
    ],
  ],
  [
    'Bush Hop',
    'Jump over the hedge using a spring.',
    [
      '.....T.....',
      '..*..T..*..',
      '.....T.....',
      '.....T.....',
      '.B..ST...F.',
      '.....T.....',
      '.....T.....',
      '.....T.....',
      '.....T.....',
    ],
  ],
  [
    'Ice Slide',
    'Slide across the ice. Where will you stop?',
    [
      '.....T.....',
      '..iii....F.',
      '..#..ii....',
      '..#..#..#..',
      '..#..#..#..',
      '..#..#..#..',
      '.....#.....',
      '.B.iii.....',
      'T.......T..',
    ],
  ],
  [
    'Empty World',
    'Create your own challenge.',
    Array.from({ length: H }, (_, i) =>
      i === 1 ? '.........F.' : i === 7 ? '.B.........' : '...........',
    ),
  ],
]
export function level(i) {
  const map = levels[i][2]
    .join('')
    .split('')
    .map((c) => '.B#*~FTOSiG'.indexOf(c) - 1)
  return {
    i,
    map,
    body: 'Wheels',
    color: '#ffba17',
    eyeColor: '#93ffff',
    eyes: false,
    hinge: 35,
    gravity: 10,
    wind: 0,
    limit: 64,
    rules: [
      ['Flag', 100],
      ['Star', 12],
      ['Lava', -30],
      ['Crash', -3],
      ['Closer', 1],
      ['Step', -0.7],
      ['Gate', 20],
    ],
  }
}
export const delta = [1, W, -1, -W]
export const events = [
  'Flag',
  'Star',
  'Lava',
  'Crash',
  'Closer',
  'Step',
  'Gate',
  'Jump',
  'Ice',
  'Farther',
  'Explore',
]
export const names = [
  'Reach the flag',
  'Pick up a star',
  'Touch lava',
  'Hit a barrier or edge',
  'Closer to flag',
  'Take a step',
  'Pass a gate',
  'Jump',
  'Slide on ice',
  'Move away',
  'Visit a new tile',
]
export function availableEvents(w) {
  const pieces = new Set(w.map.map((k) => types[k]))
  return events.filter((event) => {
    switch (event) {
      case 'Jump':
        return pieces.has('Spring') || w.body === 'Thrusters'
      case 'Flag':
      case 'Closer':
      case 'Farther':
        return pieces.has('Flag')
      case 'Star':
      case 'Lava':
      case 'Ice':
      case 'Gate':
        return pieces.has(event)
      // Even an empty island has solid edges.
      default:
        return true
    }
  })
}

export function engine(w) {
  const available = availableEvents(w)
  const activeRules = w.rules.filter(([event]) => available.includes(event))
  const m = w.map,
    goal = m.indexOf(4),
    items = m.map((v, i) => (v === 2 || v === 9 ? i : -1)).filter((i) => i >= 0)
  const required = items.reduce((a, t, j) => (m[t] === 9 ? a | (1 << j) : a), 0)
  const start = () => ({ p: m.indexOf(0), mask: 0 })
  const dist = (p) =>
    Math.abs((p % W) - (goal % W)) +
    Math.abs(Math.floor(p / W) - Math.floor(goal / W))
  const key = (s) => s.p + 10000 * s.mask
  const blocked = (a, b) =>
    b < 0 ||
    b >= W * H ||
    Math.abs((a % W) - (b % W)) > 3 ||
    m[b] === 1 ||
    m[b] === 5
  const n = w.body === 'Thrusters' ? 8 : 4
  function step(s, a, visited) {
    let { p, mask } = s,
      d = delta[a % 4],
      jump = a >= 4 || m[p] === 7
    const stride = jump ? (w.gravity < 7 ? 3 : 2) : 1
    let q = p + d * stride,
      hit = blocked(p, q)
    // The landing square must be clear. Only walls block the flight path.
    for (let step = 1; step < stride; step++)
      if (m[p + d * step] === 1) hit = true
    if (hit) jump = false
    if (hit) q = p
    const ice = !hit && m[q] === 8
    while (!hit && m[q] === 8 && !blocked(q, q + d)) q += d
    const j = items.indexOf(q),
      fresh = j >= 0 && !(mask & (1 << j))
    if (fresh) mask |= 1 << j
    const lava = m[q] === 3
    const win = !lava && q === goal && (mask & required) === required
    const diff = dist(p) - dist(q)
    const flags = {
      Step: true,
      Flag: win,
      Crash: hit,
      Jump: jump,
      Ice: ice,
      Star: fresh && m[q] === 2,
      Gate: fresh && m[q] === 9,
      Lava: lava,
      Closer: diff !== 0,
      Farther: diff < 0,
      Explore: !visited.has(q),
    }
    const end = lava || win
    let r = 0
    for (const [e, v] of activeRules)
      if (flags[e]) {
        r += e === 'Closer' ? v * diff : v
      }
    visited.add(q)
    return { p: q, mask, r, end, win, jump, flags }
  }
  return { start, step, key, n, items }
}
export function trainer(w, demo = [], random = Math.random, {alpha = 0.38, gamma = 0.96} = {}) {
  const { start, step, key, n } = engine(w),
    table = new Map()
  const row = (s) => {
    const k = key(s)
    if (!table.has(k)) table.set(k, new Float64Array(n))
    return table.get(k)
  }
  const arg = (q) => {
    let a = 0
    for (let i = 1; i < n; i++) if (q[i] > q[a]) a = i
    return a
  }
  let count = 0,
    best = -Infinity,
    success = 0,
    history = [],
    record = []
  function episode(actions = null) {
    let s = start(),
      sum = 0,
      seen = new Set([s.p]),
      trace = [],
      win = false
    const epsilon = Math.max(0.08, 0.88 * Math.exp(-count / 220))
    for (let i = 0; i < (actions?.length ?? w.limit); i++) {
      const q = row(s),
        a = actions
          ? actions[i]
          : random() < epsilon
            ? Math.floor(random() * n)
            : arg(q)
      s = step(s, a, seen)
      trace.push([q, a, s])
      sum += s.r
      if (s.win) win = true
      if (s.end) break
    }
    for (let i = trace.length - 1; i >= 0; i--) {
      const [q, a, t] = trace[i],
        next = row(t)
      q[a] += alpha * (t.r + (t.end ? 0 : gamma * next[arg(next)]) - q[a])
    }
    if (sum > best) {
      best = sum
      record = trace.map((t) => t[1])
    }
    count++
    success += +win
    history.push(Math.round(sum))
    if (history.length > 100) history.shift()
    return trace.map((t) => t[1])
  }
  if (demo.length) for (let i = 0; i < 6; i++) episode(demo)
  function snapshot() {
    const policy = {}
    for (const [k, q] of table) policy[k] = arg(q)
    return { count, best, success, history, policy, record }
  }
  return { episode, snapshot }
}

// Only completed actions count. A failed run drops out while others are active.
export function liveLeader(bots, current) {
  const eligible = bots.filter((b) => !b.done || b.arrived.win)
  const pool = eligible.length ? eligible : bots
  return pool.reduce(
    (best, b) => (b.total > best.total + 1e-9 ? b : best),
    pool.includes(current) ? current : pool[0],
  )
}
