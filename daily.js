import { level, engine, trainer } from './learn.js'
export const day = () => new Date().toISOString().slice(0, 10)
function rng(date) {
  let x = Number(date.replaceAll('-', '')) | 0
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function daily(date, values) {
  const rand = rng(date),
    w = level(5)
  w.map.fill(-1)
  const flip = rand() > 0.5
  for (let i = 0; i < 99; i++) {
    const x = i % 11,
      y = Math.floor(i / 11)
    if (x === 0 || x === 10 || y === 0 || y === 8) {
      if (rand() < 0.32) w.map[i] = 5
      continue
    }
    if (x % 2 === 0 && rand() < 0.49) w.map[i] = rand() < 0.3 ? 3 : 1
  }
  for (let x = 2; x <= 8; x += 2)
    w.map[(1 + Math.floor(rand() * 7)) * 11 + x] = -1
  w.map[11 * (flip ? 1 : 7) + 1] = 0
  w.map[11 * (flip ? 7 : 1) + 9] = 4
  for (const x of [3, 5, 7]) w.map[11 * (1 + Math.floor(rand() * 7)) + x] = 2
  w.rules = w.rules.slice(0, 6)
  values ||= [40, 0, -20, -3, 0.3, -1]
  if (values) w.rules.forEach((r, i) => (r[1] = values[i]))
  return w
}
// The worker advances the same seeded simulation that the server scores.
export function* dailyTraining(date, values, live = true) {
  const w = daily(date, values),
    brain = trainer(w, [], rng(date)),
    sim = engine(w)
  let results = [],
    runs = [],
    batch = []
  for (let i = 1; i <= 400; i++) {
    const run = brain.episode()
    if (i <= 16) runs.push(run)
    if (live && batch.length < 8) batch.push(run)
    if (live && i % 25 === 0) {
      yield { ...brain.snapshot(), runs: batch }
      batch = []
    }
    if (i % 100 === 0) {
      const { policy } = brain.snapshot(),
        seen = new Set(),
        moves = []
      let s = sim.start(),
        stars = 0
      for (let j = 0; j < w.limit; j++) {
        const a = policy[sim.key(s)] ?? 0
        moves.push(a)
        s = sim.step(s, a, seen)
        if (s.flags.Star) stars++
        if (s.end) break
      }
      results.push({
        moves,
        stars,
        win: s.win,
        points: s.win ? 200 + stars * 50 - moves.length : 0,
      })
      if (live) yield { test: results.at(-1), number: results.length }
    }
  }
  return {
    ...brain.snapshot(),
    runs,
    results,
    score: results.reduce((a, b) => a + b.points, 0),
  }
}

export function contest(date, values) {
  return dailyTraining(date, values, false).next().value
}
