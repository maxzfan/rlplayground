import assert from 'node:assert/strict'
import { lessons } from './study/lessons.js'
import { loadMicroPython } from '@micropython/micropython-webassembly-pyscript'
const m = await loadMicroPython({
  url: 'node_modules/@micropython/micropython-webassembly-pyscript/micropython.wasm',
})
for (const l of lessons) {
  m.runPython(l.code)
  const [xx, yy] = l.inputs.map(([, a, b, d]) =>
    Array.from(
      { length: 1 + Math.round((b - a) / d) },
      (_, i) => +(a + i * d).toFixed(5),
    ),
  )
  let hits = 0,
    auto = false
  for (const y of yy) {
    m.runPython(
      'import json\nvals=json.dumps([solve(x,' +
        y +
        ') for x in ' +
        JSON.stringify(xx) +
        '])',
    )
    const pairs = JSON.parse(m.globals.get('vals'))
    for (const [i, x] of xx.entries())
      if (l.passes(x, y, pairs[i])) {
        hits++
        if (x === l.inputs[0][4] && y === l.inputs[1][4]) auto = true
      }
  }
  assert.ok(hits > 0, l.short)
  assert.equal(auto, false, l.short)
}
console.log('All study challenges have solutions and start unsolved.')
