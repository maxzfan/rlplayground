export const W = 11,
  H = 9
export const types = [
  'Bot',
  'Wall',
  'Star',
  'Lava',
  'Flag',
  'Tree',
  'Ball',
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
      '...*.#.....',
      '.##..#.~.T.',
      '.....#.*...',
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
    'Kick Off',
    'Push the ball onto the flag.',
    [
      'T.........T',
      '...........',
      '...#...#...',
      '...........',
      '.B..O....F.',
      '...........',
      '...#...#...',
      '...........',
      'T.........T',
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
    eyes: false,
    hinge: 35,
    gravity: 10,
    wind: 0,
    limit: 64,
    rules: [
      ['Flag', 100, true],
      ['Star', 12, false],
      ['Lava', -30, true],
      ['Crash', -3, false],
      ['Closer', 1, false],
      ['Step', -0.7, false],
      ['Gate', 20, false],
      ['Push', i === 3 ? 2 : 0, false],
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
  'Push',
  'Jump',
  'Ice',
  'Farther',
  'Explore',
]
export const names = [
  'Reach the flag',
  'Pick up a star',
  'Touch lava',
  'Bump a wall',
  'Goal progress',
  'Take a step',
  'Pass a gate',
  'Push the ball',
  'Jump',
  'Slide on ice',
  'Move away',
  'Visit a new tile',
]
export function engine(w) {
  const m = w.map,
    goal = m.indexOf(4),
    items = m.map((v, i) => (v === 2 || v === 9 ? i : -1)).filter((i) => i >= 0)
  const required = items.reduce((a, t, j) => (m[t] === 9 ? a | (1 << j) : a), 0)
  const start = () => ({ p: m.indexOf(0), b: m.indexOf(6), mask: 0 })
  const dist = (p) =>
    Math.abs((p % W) - (goal % W)) +
    Math.abs(Math.floor(p / W) - Math.floor(goal / W))
  const key = (s) => s.p + 100 * (s.b + 1) + 10000 * s.mask
  const blocked = (a, b) =>
    b < 0 ||
    b >= W * H ||
    Math.abs((a % W) - (b % W)) > 3 ||
    m[b] === 1 ||
    m[b] === 5
  const n = w.body === 'Thrusters' ? 8 : 4
  function step(s, a, visited) {
    let { p, b, mask } = s,
      d = delta[a % 4],
      jump = a >= 4 || m[p] === 7
    let q = p + d * (jump ? (w.gravity < 7 ? 3 : 2) : 1),
      hit = blocked(p, q),
      push = false
    if (!hit && q === b) {
      if (blocked(b, b + d)) hit = true
      else {
        b += d
        push = true
      }
    }
    if (hit) q = p
    const ice = !hit && m[q] === 8
    while (!hit && m[q] === 8 && !blocked(q, q + d) && q + d !== b) q += d
    const j = items.indexOf(q),
      fresh = j >= 0 && !(mask & (1 << j))
    if (fresh) mask |= 1 << j
    const win = (b >= 0 ? b : q) === goal && (mask & required) === required
    const diff = dist(b >= 0 ? s.b : p) - dist(b >= 0 ? b : q)
    const flags = {
      Step: true,
      Flag: win,
      Crash: hit,
      Push: push,
      Jump: jump,
      Ice: ice,
      Star: fresh && m[q] === 2,
      Gate: fresh && m[q] === 9,
      Lava: m[q] === 3,
      Closer: diff !== 0,
      Farther: diff < 0,
      Explore: !visited.has(q),
    }
    let r = 0,
      end = false
    for (const [e, v, t] of w.rules)
      if (flags[e]) {
        r += e === 'Closer' ? v * diff : v
        end ||= t
      }
    visited.add(q)
    return { p: q, b, mask, r, end, win, jump, flags }
  }
  return { start, step, key, n, items }
}
export function trainer(w, demo = [], random = Math.random) {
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
      q[a] += 0.38 * (t.r + (t.end ? 0 : 0.96 * next[arg(next)]) - q[a])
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
