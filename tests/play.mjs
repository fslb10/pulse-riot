import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-first-run', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 380))
})
const key = (k) => page.keyboard.press(k),
  wait = (m) => page.waitForTimeout(m),
  click = (go) =>
    page
      .locator('[data-go="' + go + '"]:visible')
      .first()
      .click()
mkdirSync('tests/shots', { recursive: true })
async function shot(name, ms = 350) {
  await wait(ms)
  await page.screenshot({ path: 'tests/shots/' + name + '.jpg', quality: 91 })
}
try {
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  await shot('menu')
  await click('loadout')
  await shot('kira', 800)
  await click('op:1')
  await shot('atlas')
  await click('op:2')
  await shot('sage')
  await click('op:3')
  await shot('ren')
  await click('op:0')
  await click('start')
  await page.mouse.move(861, 361)
  await shot('arena', 2150)
  await page.keyboard.down('d')
  await key('Shift')
  await shot('jump', 315)
  await page.keyboard.up('d')
  await page.keyboard.down('f')
  await shot('shoot', 950)
  await key('v')
  await shot('fps', 1250)
  console.log(await page.evaluate(() => [document.pointerLockElement?.id, document.body.innerText]))
  await key('2')
  await shot('scatter', 440)
  await key('v')
  await key('q')
  await key('Space')
  await shot('nova', 170)
  await page.keyboard.up('f')
  await key('p')
  await shot('paused')
  await click('settings')
  await shot('settings')
  await click('back')
  await click('controls')
  await shot('controls')
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
