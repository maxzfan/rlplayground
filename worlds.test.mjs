import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1150, height: 760 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(15000)
  const url = process.env.URL || 'http://127.0.0.1:5173'
  await p.goto(url + '/#worlds')
  await p.waitForSelector('.tourArt')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#worldGrid')
  await p.screenshot({ path: '/tmp/rlgallery.png' })
  await p.click('[data-act=publish]')
  await p.waitForSelector('dialog[open]')
  assert.equal(await p.locator('#worldTitle').count(), 0)
  await p.reload()
  await p.waitForSelector('#worldGrid')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await p.click('[data-act=remix0]')
  await p.waitForSelector('#tray')
  await p.setViewportSize({ width: 390, height: 840 })
  await p.screenshot({ path: '/tmp/rlmobile.png' })
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
  await p.click('#worlds')
  await p.waitForSelector('#worldGrid')
  assert.deepEqual(errors, [])
  console.log(
    'Walkthrough before deep link, skipped tour, guest gallery and remix passed',
  )
} finally {
  await browser.close()
}
