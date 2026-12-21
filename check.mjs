import assert from 'node:assert/strict'
import {
  trainer,
  level,
  levels,
  engine,
  availableEvents,
  types,
} from './learn.js'
import { contest, dailyTraining } from './daily.js'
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
for (const day of ['2026-12-20', '2026-12-21', '2026-12-22']) {
  const live = dailyTraining(day)
  const expected = contest(day)
  for (let count = 25; count <= 400; count += 25) {
    const batch = live.next().value
    assert.equal(batch.count, count)
    assert.equal(batch.runs.length, 8)
    if (count % 100 === 0) {
      const checkpoint = live.next().value
      assert.equal(checkpoint.number, count / 100)
      assert.deepEqual(checkpoint.test, expected.results[count / 100 - 1])
    }
  }
  assert.deepEqual(live.next(), {done:true, value:expected})
}
console.log('Daily live practice and four checkpoints match server scoring')
assert.notEqual(
  contest(date).score,
  contest(date, [100, 25, -40, -1, 1, -0.7]).score,
)
console.log('Daily reproducibility and reward sensitivity passed')

const empty = level(5)
assert.deepEqual(availableEvents(empty), [
  'Flag',
  'Crash',
  'Closer',
  'Step',
  'Farther',
  'Explore',
])
for (const [piece, event] of Object.entries({
  Star: 'Star',
  Gate: 'Gate',
  Ice: 'Ice',
  Lava: 'Lava',
  Spring: 'Jump',
})) {
  empty.map[0] = empty.map[1] = types.indexOf(piece)
  empty.map[0] = -1
  assert.ok(availableEvents(empty).includes(event))
  empty.map[1] = -1
  assert.ok(!availableEvents(empty).includes(event))
}
empty.body = 'Thrusters'
assert.ok(availableEvents(empty).includes('Jump'))
console.log('Map and body reward availability passed')

import { liveLeader } from './learn.js'
const first = { total: 1, arrived: {} },
  second = { total: 0, arrived: {} }
const pair = [first, second]
assert.equal(liveLeader(pair, first), first)
second.total = 3
assert.equal(liveLeader(pair, first), second)
first.total = 3
assert.equal(liveLeader(pair, second), second)
second.done = true
second.total = 4
assert.equal(liveLeader(pair, second), first)
second.arrived.win = true
assert.equal(liveLeader(pair, first), second)
console.log('Live leader changes, ties, failed runs and finishes passed')

const island = level(5)
const start = island.map.indexOf(0)
island.map[island.map.indexOf(4)] = -1
island.map[start + 1] = types.indexOf('Lava')
island.map[start - 1] = types.indexOf('Flag')
island.map[start - 11] = types.indexOf('Star')
for (const rules of [
  [],
  [
    ['Lava', 0],
    ['Flag', 0],
  ],
  [
    ['Lava', 50, false],
    ['Flag', -10, false],
    ['Star', 20, true],
  ],
]) {
  island.rules = rules
  const sim = engine(island)
  const move = (a) => sim.step(sim.start(), a, new Set([start]))
  assert.equal(move(0).end, true)
  assert.equal(move(0).win, false)
  assert.equal(move(2).win, true)
  assert.equal(move(2).end, true)
  assert.equal(move(3).end, false)
}
island.map[start - 11] = types.indexOf('Gate')
const gated = engine(island)
assert.equal(gated.step(gated.start(), 2, new Set()).end, false)
console.log('Fixed lava, goal and gate rules passed, including legacy rewards')
const jumpMap = level(5)
jumpMap.body = 'Thrusters'
const hop = () => {
  const e = engine(jumpMap)
  return e.step(e.start(), 4, new Set())
}
jumpMap.map[start + 1] = types.indexOf('Bush')
assert.equal(hop().p, start + 2)
jumpMap.map[start + 1] = types.indexOf('Wall')
assert.equal(hop().p, start)
jumpMap.gravity = 5
jumpMap.map[start + 1] = -1
jumpMap.map[start + 2] = types.indexOf('Wall')
assert.equal(hop().p, start)
console.log('Bush and wall jump checks passed')
