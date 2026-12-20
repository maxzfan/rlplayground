import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  p.setDefaultTimeout(8000)
  await p.addInitScript(() => (localStorage.walkthrough = '1'))
  await p.goto('http://127.0.0.1:5173/?sandbox')
  const click = (id) => p.click('[data-act="' + id + '"]')
  await click('title')
  await click('map5')
  await p.evaluate(async () => {
    window.sceneTools = await import(
      performance
        .getEntriesByType('resource')
        .find((x) => x.name.includes('/scene.js')).name
    )
  })
  const snapshot = () =>
    p.evaluate(() => {
      const { cam, objects } = window.sceneTools
      return {
        walls: objects.flatMap((o, i) =>
          o.children.length === 3 &&
          o.children.every((m) => m.geometry.type === 'RoundedBoxGeometry')
            ? [[i, o.scale.y]]
            : [],
        ),
        count: objects[49].children.length,
        cam: cam.position.toArray(),
      }
    })
  await click('part1')
  await p.mouse.click(600, 436)
  const placed = await snapshot()
  const before = await p.evaluate(() => sceneTools.cam.quaternion.toArray())
  assert.equal(placed.count, 3)
  assert.equal(await p.evaluate(() => window.sceneTools.objects[49].scale.y), 1)
  await p.mouse.click(600, 436)
  assert.equal((await snapshot()).count, 0)
  assert.match(await p.innerText('#toast'), /Drag to rotate the map/)
  await p.mouse.click(600, 436)
  await p.mouse.move(600, 436)
  await p.mouse.down()
  await p.mouse.move(745, 436, { steps: 4 })
  await p.mouse.up()
  const moved = await snapshot()
  assert.equal(moved.count, 3)
  assert.notDeepEqual(moved.cam, placed.cam)
  assert.equal(await p.evaluate(() => sceneTools.controls.target.x), 0)
  assert.notDeepEqual(
    await p.evaluate(() => sceneTools.cam.quaternion.toArray()),
    before,
  )
  await click('undo')
  assert.equal((await snapshot()).count, 0)
  console.log('Full-height wall, toggle, hint, orbit and undo passed')
} finally {
  await browser.close()
}
