import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('tests/shots', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
const key = (k) => page.keyboard.press(k)
const wait = (t) => page.waitForTimeout(t)
const hold = async (k, d) => {
  await page.keyboard.down(k)
  await wait(d)
  await page.keyboard.up(k)
}
const shot = (n) => page.screenshot({ path: 'tests/shots/' + n + '.jpg', quality: 92 })
try {
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.locator('[data-go=start]').click()
  await page.locator('#gear [data-go=jump]').waitFor()
  await wait(540)
  await page.keyboard.down('w')
  await wait(470)
  await key('Space')
  await wait(420)
  await page.keyboard.up('w')
  await wait(130)
  await hold('a', 1050)
  await key('q')
  await wait(640)
  await hold('s', 454)
  await wait(120)
  await shot('behind')
  await key('v')
  await wait(400)
  await page.mouse.move(640, 14, { steps: 4 })
  await wait(350)
  await shot('above')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
