import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { guns, zones } from '../src/config.js'
import { routes } from '../src/routes.js'
const cpu = process.argv.includes('--cpu')
const browser = await chromium.launch({
  channel: 'chrome',
  args: cpu ? ['--disable-gpu', '--enable-unsafe-swiftshader'] : [],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 350))
})
page.on('request', (r) => {
  if (/^http/.test(r.url())) errors.push(r.url())
})
const wait = (t) => page.waitForTimeout(t),
  click = (name) =>
    page
      .locator('[data-go="' + name + '"]:visible')
      .first()
      .click(),
  key = (k) => page.keyboard.press(k)
mkdirSync('tests/shots', { recursive: true })
const shot = async (name, ms = 275) => {
  await wait(ms)
  assert.deepEqual(errors, [])
  await page.screenshot({ path: 'tests/shots/' + (cpu ? 'soft-' : '') + name + '.jpg', quality: 94 })
}
try {
  page.setDefaultTimeout(8000)
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  for (let i = 0; i < 4; i++) {
    await click('missions')
    if (!i) await shot('missions')
    if (i === 2 || i === 3) {
      await click('difficulty')
      assert.equal(
        (await page.locator('[data-go=difficulty]').innerText()).toLowerCase(),
        i === 2 ? 'veteran' : 'standard',
      )
    }
    await click('chapter:' + (i === 3 ? 'arena' : i))
    await page.reload()
    if (i === 2) {
      await shot('veteran')
      assert((await page.locator('#missionLabel').innerText()).includes('VETERAN'))
    }
    await click('start')
    await page.waitForFunction(() => document.querySelector('#room').textContent.length > 0)
    assert.equal(await page.locator('#room').textContent(), i === 3 ? zones[0].name : routes[i].name)
    await shot('road' + i, 1850)
    await key('Tab')
    if (i === 0) await shot('arsenal')
    assert.equal(await page.locator('.arsenal-grid button').count(), 8)
    await click('arm:' + (4 + i))
    await wait(260)
    assert((await page.locator('#gear').innerText()).includes(guns[4 + i].name.toUpperCase()))
    await key('v')
    await page.mouse.down()
    await shot('road-fps' + i, 510)
    await page.mouse.up()
    await key('v')
    await page.keyboard.down('w')
    await page.keyboard.down('f')
    await shot('crossing' + i, 1100)
    await page.keyboard.up('f')
    await page.keyboard.up('w')
    await key('p')
    await click('menu')
    console.log('Passed', i === 3 ? 'Arena' : routes[i].name)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
