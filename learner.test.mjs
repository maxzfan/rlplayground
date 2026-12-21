import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { lessons } from './study/lessons.js'
const answers = [
  [0.6, 3],
  [0.99, 20],
  [2, 4],
  [-1, 7],
  [0.3, 0.6],
  [1, 0.2],
  [4, 16],
  [2, 2],
  [0.6, 0.8],
  [0.2, 11],
  [2, 0.9],
  [8, 1],
  [0, 2.5],
  [6, 0.95],
  [2, 6],
  [1, -3],
  [2, 100],
]
const b = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 850 } })
  p.setDefaultTimeout(4800)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#course')
  assert.deepEqual(
    await p.locator('.choices a').evaluateAll((a) => a.map((el) => el.id)),
    ['course', 'game'],
  )
  assert.ok(
    (await p.locator('#course').boundingBox()).x <
      (await p.locator('#game').boundingBox()).x,
  )
  await p.screenshot({ path: '/tmp/opening.png' })
  await p.setViewportSize({ width: 375, height: 812 })
  assert.ok(
    (await p.locator('#course').boundingBox()).y <
      (await p.locator('#game').boundingBox()).y,
  )
  await p.screenshot({ path: '/tmp/openingphone.png' })
  await p.click('#course')
  for (const [i, l] of lessons.entries()) {
    await p.waitForFunction(
      (n) =>
        document.querySelector('.selected')?.dataset.lesson === String(n) &&
        document.querySelector('#figure svg'),
      i,
    )
    if (i === 0) {
      await p.click('#tryIt')
      await p.waitForFunction(() =>
        document
          .querySelector('#routeValue')
          ?.textContent.includes('2.56 points'),
      )
      await p.click('summary')
      await p.locator('#challenge').evaluate((el) => el.scrollIntoView())
      const before = await p.locator('#content').evaluate((el) => el.scrollTop)
      await p.click('#switch')
      await p.waitForSelector('#predict button')
      await p.click('#read')
      await p.waitForSelector('#theory')
      const after = await p.locator('#content').evaluate((el) => el.scrollTop)
      console.log('reading position', before, after)
      assert.ok(Math.abs(before - after) < 5)
    }
    for (const [j, val] of answers[i].entries())
      await p.fill('#param' + j, String(val))
    await p.waitForSelector('#status.earned')
    assert.ok(await p.innerText('#verdict'))
    await p.click('[data-answer="' + ((l.correct + 1) % 3) + '"]')
    assert.match(await p.innerText('#why'), /Try again/)
    await p.click('[data-answer="' + l.correct + '"]')
    assert.equal(await p.innerText('#progress b'), i + 1 + ' / 17')
    const overflow = await p
      .locator('#content')
      .evaluate((el) => el.scrollWidth - el.clientWidth)
    assert.equal(overflow, 0, l.number)
    console.log(l.number, await p.innerText('#verdict'))
    if (i < lessons.length - 1) await p.click('#continue')
  }
  await p.click('#list')
  assert.ok(
    await p
      .locator('.selected')
      .evaluate((el) => el.getBoundingClientRect().bottom < innerHeight),
  )
  await p.keyboard.press('Escape')
  await p.reload()
  await p.waitForSelector('#milestone.earned')
  assert.match(await p.innerText('#milestone'), /Course complete/)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
