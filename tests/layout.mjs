import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('tests/shots', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
const page = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true })
page.setDefaultTimeout(7000)
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
const tap = (go) =>
    page
      .locator('[data-go="' + go + '"]:visible')
      .first()
      .tap(),
  wait = (ms) => page.waitForTimeout(ms)
async function shot(n, ms = 370) {
  await wait(ms)
  await page.screenshot({ path: 'tests/shots/' + n + '.jpg', quality: 92 })
}
try {
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  await shot('phone')
  await tap('loadout')
  await shot('phoneop', 640)
  await page.setViewportSize({ width: 852, height: 393 })
  await shot('horizop', 570)
  await tap('start')
  await shot('horizplay', 1900)
  await tap('jump')
  await shot('touchjump', 240)
  await tap('dash')
  await shot('touchdash', 100)
  const session = await page.context().newCDPSession(page)
  const loc = await page.locator('#look').boundingBox()
  const touch = (type, off = 0) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd' ? [] : [{ x: loc.x + loc.width / 2 + off, y: loc.y + loc.height / 2 - 19 }],
    })
  await touch('touchStart')
  await touch('touchMove', 12)
  await wait(450)
  await touch('touchEnd')
  await tap('camera')
  await shot('horizfps')
  await tap('pause')
  await tap('menu')
  await shot('horizmenu')
  await tap('camera')
  await tap('start')
  await page.setViewportSize({ width: 393, height: 852 })
  await shot('phoneplay', 1350)
  if (errors.length) throw Error(errors.join())
} finally {
  await browser.close()
}
