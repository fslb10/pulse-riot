import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } })
page.setDefaultTimeout(5000)
const errors = [],
  calls = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) calls.push(r.url())
})
const key = (k) => page.keyboard.press(k),
  wait = (ms) => page.waitForTimeout(ms),
  click = (v) =>
    page
      .locator('[data-go="' + v + '"]:visible')
      .first()
      .click()
try {
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  await click('loadout')
  await click('op:3')
  await click('armor:5')
  await click('hat:1')
  await click('gun:-1')
  await click('back')
  await click('settings')
  await click('set:quality')
  await click('back')
  await page.reload()
  await click('start')
  await wait(1120)
  assert((await page.locator('#gear').innerText()).includes('INFERNO'))
  assert.equal(await page.locator('#bars b').first().innerText(), '85')
  await page.mouse.move(720, 347)
  await page.mouse.down()
  await page.keyboard.down('d')
  await wait(360)
  await key('Space')
  await page.keyboard.up('d')
  await page.mouse.click(719, 271, { button: 'right' })
  await wait(1030)
  await page.mouse.up()
  assert((await page.locator('#gear').innerText()).includes('GHOST') === false)
  await key('v')
  await wait(400)
  assert.equal(await page.evaluate(() => document.pointerLockElement?.id), 'scene')
  await page.mouse.move(640, 394, { steps: 6 })
  await page.mouse.down()
  await wait(410)
  await page.mouse.up()
  await key('p')
  await click('settings')
  await click('set:fps')
  await click('back')
  await click('resume')
  await click('pause')
  await click('retry')
  await page.locator('#modal.end').waitFor({ timeout: 45000 })
  await click('retry')
  await wait(850)
  assert.equal(await page.locator('#wave').getAttribute('data-n'), '01')
  assert.deepEqual(calls, [])
  assert.deepEqual(errors, [])
  console.log(
    'Edge passed. No network calls.',
    await page.evaluate(() => localStorage.getItem('pulse-riot-01')),
  )
} finally {
  console.log(errors)
  await browser.close()
}
