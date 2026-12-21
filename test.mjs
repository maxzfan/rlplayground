import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 1200, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  p.setDefaultTimeout(14000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e))
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text())
  })
  await p.goto((process.env.URL || 'http://127.0.0.1:5173')+'/?community')
  await p.waitForSelector('.tourArt')
  await p.screenshot({ path: '/tmp/rl-tour.png' })
  for (let step = 0; step < 3; step++) await p.click('[data-act=nextStep]')
  await p.waitForSelector('#preview')
  await p.screenshot({ path: '/tmp/bot-start.png' })
  assert.equal(await p.locator('[data-shape]').count(), 0)
  await p.fill('#botName', 'TestBot_42')
  await p.click('[data-color="#348cff"]')
  await p.click('[data-color="#ff78ae"]')
  await p.click('[data-act=applyBot]')
  await p.reload()
  await p.waitForSelector('[data-act=help]')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await p.click('[data-act=help]')
  assert.equal(await p.locator('.guide').count(), 9)
  await p.click('[data-act=helpDone]')
  await p.waitForTimeout(500)
  await p.screenshot({ path: '/tmp/rlview.png' })
  const click = (id) => p.locator('[data-act="' + id + '"]').click()
  await click('title')
  await click('map5')
  const starRules = p
    .locator('aside option')
    .filter({ hasText: 'Pick up a star' })
  await click('mode1')
  assert.equal(await starRules.count(), 0)
  await click('add')
  assert.equal(
    await p
      .locator('aside select')
      .last()
      .locator('option:checked')
      .innerText(),
    'Move away',
  )
  await click('mode0')
  await click('part2')
  await p.mouse.click(600, 429)
  await click('mode1')
  assert.ok((await starRules.count()) > 0)
  await p.locator('input[aria-label="Pick up a star"]').fill('42')
  await p.locator('input[aria-label="Pick up a star"]').blur()
  await click('mode0')
  await click('tool-1')
  await p.mouse.click(600, 429)
  await click('mode1')
  assert.equal(await starRules.count(), 0)
  await click('undo')
  await click('openTeach')
  assert.equal(
    await p.locator('input[aria-label="Pick up a star"]').inputValue(),
    '42',
  )
  await click('title')
  await click('map0')
  await click('part1')
  await p.mouse.click(600, 429)
  assert.equal(await p.locator('[data-act=undo]').isEnabled(), true)
  await click('undo')
  await click('part0')
  await click('joint')
  await p.waitForFunction(
    () => document.querySelector('#feedback').textContent.includes('Round 1'),
    null,
    { timeout: 15000 },
  )
  await click('gaitRun')
  await p.waitForFunction(() =>
    document.querySelector('#feedback').textContent.includes('Round 2'),
  )
  await click('leave')
  await click('mode1')
  assert.equal(await p.locator('aside input[type=checkbox]').count(), 0)
  assert.match(await p.innerText('aside'), /Touching lava ends the try/)
  assert.match(await p.innerText('aside'), /tile closer/)
  await click('startTeach')
  await p.waitForFunction(() =>
    document.querySelector('#feedback').textContent.includes('♛'),
  )
  await click('mode2')
  assert.match(await p.innerText('[data-act=replay]'), /Stop/)
  await p.screenshot({ path: '/tmp/rl-training.png' })
  await click('stats')
  await click('replay')
  await p.waitForFunction(() =>
    document.querySelector('#feedback').textContent.includes('Learned run'),
  )
  await click('save')
  await click('share')
  await p.waitForFunction(
    () => document.getElementById('toast').textContent === 'Copied!',
  )
  const url = await p.evaluate(() => navigator.clipboard.readText())
  assert.ok(url.includes('#world='))
  await p.goto('about:blank')
  await p.goto(url)
  await p.waitForFunction(
    () => document.querySelector('#toast')?.textContent === 'Remix loaded!',
  )
  await click('mode2')
  await p.waitForSelector('[data-act=replay]')
  await click('title')
  await click('saves')
  await click('open0')
  await click('mode2')
  await p.waitForSelector('[data-act=replay]')
  console.log('World, workshop, training, save and link passed')
  await p.click('#daily')
  await click('backDaily')
  await click('startTeach')
  await p.waitForFunction(() => document.querySelector('#feedback').innerText.includes('Practice'))
  await click('skipTraining')
  await p.waitForSelector('[data-act=submit]')
  console.log(await p.innerText('dialog'))
  if (process.env.TEST_RANK) {
    const before = await p.evaluate(
      async () => await (await fetch('/api/daily')).json(),
    )
    await click('submit')
    await p.waitForSelector('[data-act=copyRank]')
    const after = await p.evaluate(
      async () => await (await fetch('/api/daily')).json(),
    )
    assert.equal(after.me.alias, 'TestBot_42')
    assert.equal(after.rows.length, before.rows.length + 1)
    const again = await p.evaluate(
      async (date) =>
        await (
          await fetch('/api/daily', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, values: [1, 2, 3, 4, 5, 6] }),
          })
        ).json(),
      after.date,
    )
    assert.equal(again.me.points, after.me.points)
    assert.equal(again.rows.length, after.rows.length)
  }
  assert.deepEqual(errors, [])
  console.log('passed')
} finally {
  await browser.close()
}
