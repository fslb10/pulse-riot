import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('tests/shots', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 260))
})
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url())
})
page.setDefaultTimeout(6500)
const wait = (t) => page.waitForTimeout(t),
  key = (k) => page.keyboard.press(k)
const go = (name) =>
  page
    .locator('[data-go="' + name + '"]:visible')
    .first()
    .click()
const shot = (name) => page.screenshot({ path: 'tests/shots/' + name + '.jpg', quality: 94 })
async function reticlePixel(x, y) {
  const rgba = await page.evaluate(
    ([x, y]) => {
      const canvas = document.querySelector('#fx')
      const c = canvas.getContext('2d'),
        d = canvas.width / innerWidth
      return Array.from(c.getImageData(x * d, y * d, 1, 1).data)
    },
    [x, y],
  )
  console.log('Reticle', x, y, rgba)
  assert(
    rgba.every((v) => v > 195),
    'missing crosshair at ' + [x, y],
  )
}
async function meter() {
  return page.evaluate(() => {
    const v = new Float32Array(4096)
    return window.meters.map((m) => {
      m.getFloatTimeDomainData(v)
      let sum = 0
      for (let x of v) sum += x * x
      return Math.sqrt(sum / v.length)
    })
  })
}
try {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination && !window.meters) {
        const splitter = this.context.createChannelSplitter(2)
        connect.call(this, splitter)
        window.meters = [0, 1].map((i) => {
          const meter = this.context.createAnalyser()
          meter.fftSize = 4096
          connect.call(splitter, meter, i)
          return meter
        })
      }
      return connect.apply(this, args)
    }
  })
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await go('settings')
  const slider = page.locator('input[data-set=reticle]')
  await slider.fill('145')
  await go('set:guide')
  await go('back')
  await page.reload()
  await go('settings')
  assert.equal(await slider.inputValue(), '145')
  assert((await page.locator('[data-go="set:guide"]').innerText()).toLowerCase().includes('off'))
  await go('set:guide')
  await go('back')
  await go('start')
  await page.locator('#gear [data-go=jump]').waitFor()
  await wait(580)
  await page.mouse.move(917, 231)
  await wait(140)
  await reticlePixel(917, 231)
  await shot('guide')
  await page.mouse.down()
  await wait(530)
  const on = await meter()
  console.log('Playing RMS', on)
  assert(on.every((x) => x > 0.002))
  await key('m')
  await wait(560)
  const off = await meter()
  console.log('Muted RMS', off)
  assert(off.every((x) => x < 0.0002))
  await key('m')
  await page.mouse.up()
  await key('v')
  await wait(410)
  await reticlePixel(640, 360)
  await shot('sight')
  assert((await meter()).every((x) => x > 0.001))
  for (const id of ['1', '2', '3', '4', '5', '6', '7', '8']) {
    await key(id)
    await wait(376)
    await shot('gear' + id)
    await page.mouse.down()
    await wait(231)
    await page.mouse.up()
  }
  await key('v')
  await key('ArrowRight')
  await key('q')
  await wait(136)
  await shot('shock')
  assert.deepEqual(errors, [])
  console.log(
    'Settings, both reticles, stereo output, mute, restore, all eight effects, offline checks passed',
  )
} finally {
  if (errors.length) console.log(errors)
  await browser.close()
}
