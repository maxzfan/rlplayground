import assert from 'node:assert/strict'
import { trainer, level, levels, engine } from './learn.js'
import { contest } from './daily.js'
for (let i = 0; i < levels.length; i++) {
  let seed = 17
  const w = level(i),
    b = trainer(
      w,
      [],
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    )
  for (let j = 0; j < 1200; j++) b.episode()
  const e = engine(w),
    seen = new Set(),
    { policy } = b.snapshot()
  let s = e.start()
  for (let j = 0; j < w.limit && !s.end; j++)
    s = e.step(s, policy[e.key(s)] ?? 0, seen)
  assert.ok(s.win, levels[i][0] + ' policy did not reach goal')
  console.log(levels[i][0] + ' passed')
}
const date = '2026-12-17'
assert.deepEqual(contest(date), contest(date))
assert.notEqual(
  contest(date).score,
  contest(date, [100, 25, -40, -1, 1, -0.7]).score,
)
console.log('Daily reproducibility and reward sensitivity passed')
