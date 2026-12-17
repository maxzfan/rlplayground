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
  await p.goto(process.env.URL || 'http://127.0.0.1:5173')
  await p.waitForTimeout(1800)
  await p.screenshot({ path: '/tmp/rlview.png' })
  const click = (id) => p.locator('[data-act="' + id + '"]').click()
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
  await click('startTeach')
  await p.waitForFunction(() =>
    document.querySelector('#feedback').textContent.includes('Try'),
  )
  await click('stats')
  await click('replay')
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
