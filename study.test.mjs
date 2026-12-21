import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { lessons } from './study/lessons.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 250))
  })
  p.setDefaultTimeout(8000)
  const url = process.env.URL || 'http://127.0.0.1:5173'
  await p.goto(url)
  await p.waitForSelector("#game")
  assert.equal(await p.innerText('#courseAction'),'Start learning')
  assert.equal(await p.getAttribute('#game','href'),'?study#daily')
  assert.equal(await p.locator('a[href="?study#daily"]').count(),1)
  await p.click("#course")
  await p.waitForTimeout(1800)
  await p.screenshot({ path: '/tmp/study.png' })
  for (const l of lessons) {
    await p.goto(url + '/#learn/' + l.number)
    await p.waitForFunction(
      (n) =>
        location.hash === '#learn/' + n &&
        document.title.startsWith(
          document
            .querySelector('.selected')
            .innerText.split('\n')
            .pop()
            .trim(),
        ) &&
        document.querySelector('#status').textContent !== 'Calculating…',
      l.number,
    )
    console.log(
      l.number,
      await p.locator('#status').innerText(),
      await p.locator('#value0').innerText(),
    )
    await p.click('#run')
    await p.waitForFunction(
      () =>
        !document.querySelector('#console').textContent.startsWith('Running'),
    )
    assert.match(await p.locator('#console').innerText(), /checks passed/)
  }
  await p.goto(url + '/#learn/01')
  await p.locator('#param0').fill('0.6')
  await p.click('[data-answer="' + lessons[0].correct + '"]')
  await p.waitForFunction(() =>
    document.querySelector('#progress').innerText.includes('1 / 17'),
  )
  await p.click('#play')
  await p.click('#predict button')
  await p.waitForSelector('#predict .answer')
  await p.click('#read')
  assert.equal(await p.inputValue('#param0'), '0.6')
  await p.click('#task')
  await p.locator('#editor .cm-content').fill('def solve(a,b): return 3, 4')
  await p.click('#run')
  await p.waitForFunction(
    () => document.querySelector('#value1').textContent === '4',
  )
  await p.click('#restore')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.reload()
  await p.waitForSelector('#figure svg')
  await p.screenshot({ path: '/tmp/studymobile.png' })
  await p.goto(url + '/#learn/06')
  await p.click('#trainChain')
  await p.waitForFunction(() =>
    document.querySelector('#training').textContent.includes('Corridor'),
  )
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390)
  await p.setViewportSize({ width: 1400, height: 900 })
  await p.click('#play')
  await p.waitForSelector('#predict button')
  await p.screenshot({ path: '/tmp/studyplay.png' })
  await p.click('#sandbox')
  assert.match(p.url(), /alpha=0.5&gamma=0.9/)
  await p.waitForSelector('canvas')
  await p.waitForTimeout(500)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
