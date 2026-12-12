import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 500))
})
mkdirSync('tests/shots', { recursive: true })
page.setDefaultTimeout(5000)
const key = (k) => page.keyboard.press(k),
  shot = (name) => page.screenshot({ path: 'tests/shots/' + name + '.jpg', quality: 91 })
try {
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('[data-go=loadout]').click()
  for (let pick of ['op:1', 'armor:7', 'trim:4', 'hat:2', 'gun:1', 'gun:-1'])
    await page.locator('[data-go="' + pick + '"]').click()
  await page.waitForTimeout(330)
  await shot('custom')
  await page.reload()
  await page.locator('[data-go=start]').click()
  let t0 = Date.now(),
    wave = 0,
    fps = false,
    last = -1,
    lastQ = 0,
    active = [],
    seen = new Set(),
    counter = 0
  await page.evaluate(() => {
    window.perfs = []
    function step(t) {
      window.perfs.push(t)
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
  while (Date.now() - t0 < 180000) {
    let elapsed = (Date.now() - t0) * 0.001
    let data = await page.evaluate(() => [
      document.getElementById('modal').className,
      document.querySelector('#wave').dataset.n,
      document.querySelector('#score').textContent,
      document.querySelector('#bars b')?.textContent,
      !!document.pointerLockElement,
      document.querySelector('#boss b')?.textContent,
    ])
    if (errors.length) throw Error(errors[0])
    if (data[0] === 'end') {
      await page.waitForTimeout(450)
      await shot('complete')
      console.log(await page.locator('#modal').innerText())
      if (!(await page.locator('[data-go=loop]').count())) throw Error('lost')
      await page.locator('[data-go=loop]').click()
      await page.waitForTimeout(800)
      if (wave !== 9 || (await page.locator('#wave').getAttribute('data-n')) !== '01')
        throw Error('Missing wave or Overdrive restart')
      console.log('Loop:', await page.locator('.mission').innerText())
      wave = 10
      break
    }
    if (data[0] === 'upgrade') {
      await page.waitForTimeout(450)
      await shot('upgrade' + wave)
      await page.keyboard.up('f')
      for (let k of active) await page.keyboard.up(k)
      active = []
      const available = await page.locator('.cards button').allTextContents()
      console.log(available)
      let index = available.findIndex((t) => t.match(/Twin link|Siphon/))
      await page
        .locator('.cards button')
        .nth(index < 0 ? 0 : index)
        .click()
      last = -1
      lastQ = 0
      continue
    }
    if (data[0] === 'pause') {
      await page.keyboard.up('f')
      await page.locator('[data-go=resume]').click()
      last = -1
      continue
    }
    if (+data[1] !== wave) {
      wave = +data[1]
      console.log(Math.round(elapsed), data)
      let useFps = [2, 6].includes(wave)
      if (useFps !== fps) {
        await key('v')
        fps = useFps
      }
      if ([3, 6, 9].includes(wave)) await key('3')
      else await key({ 1: '5', 2: '6', 4: '7', 5: '8', 7: '1', 8: '4' }[wave] || '1')
    }
    let j = Math.floor(elapsed * 1.76) % 8
    if (j !== last) {
      const next = wave % 3 === 1 ? 'w' : ['d', 'wd', 'w', 'wa', 'a', 'as', 's', 'sd'][j]
      for (let k of active) if (!next.includes(k)) await page.keyboard.up(k)
      for (let k of next) if (!active.includes(k) || last < 0) await page.keyboard.down(k)
      active = next
      last = j
      await page.keyboard.down('f')
    }
    if (counter % 39 === 13) await key('r')
    if (elapsed - lastQ > 1.65) {
      await key('q')
      lastQ = elapsed
    }
    if (
      elapsed > 2.7 &&
      !seen.has(wave) &&
      (wave % 3 ? counter % 25 === 0 : data[5] && data[5].includes('%') && !data[5].includes('100%'))
    ) {
      await shot('wave' + wave)
      seen.add(wave)
    }
    counter++
    await page.waitForTimeout(90)
  }
  if (wave !== 10) throw Error('Campaign stalled at wave ' + wave)
  console.log('fps', await page.evaluate(() => Math.round((1000 * perfs.length) / (perfs.at(-1) - perfs[0]))))
} finally {
  await browser.close()
}
