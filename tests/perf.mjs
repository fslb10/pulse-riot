import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const flags = process.argv.slice(2)
const has = (k) => flags.includes('--' + k)
const channel = has('edge') ? 'msedge' : 'chrome',
  cpu = has('cpu') || has('disabled'),
  old = has('old')
const width = has('small') ? 1280 : 1920,
  height = (width * 9) / 16
const args = has('disabled')
  ? ['--disable-gpu', '--enable-unsafe-swiftshader']
  : cpu
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : []
const browser = await chromium.launch({ channel, args, headless: !has('window') })
const errors = []
mkdirSync('tests/shots', { recursive: true })
try {
  for (const mode of has('both') ? ['High', 'Low'] : [has('low') ? 'Low' : has('high') ? 'High' : 'Auto']) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: has('dense') ? 1.5 : 1,
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 240))
        errors.push(m.text())
      }
    })
    await page.addInitScript(
      ({ mode, cap }) => {
        let seed = 88231
        Math.random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
        localStorage.setItem(
          'pulse-riot-01',
          JSON.stringify({ showPerf: true, quality: mode !== 'Low', graphics: mode.toLowerCase() }),
        )
        const real = requestAnimationFrame.bind(window)
        window.ticks = []
        let dc = 0,
          tri = 0,
          first
        window.clearHintClock = () => {
          first = undefined
          window.hintTime = 0
        }
        window.clearHintClock()
        const gl = WebGL2RenderingContext.prototype
        for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
          const fn = gl[key]
          gl[key] = function (...a) {
            dc++
            if (a[0] === 4)
              tri += ((key.includes('Arrays') ? a[2] : a[1]) * (key.includes('Instanced') ? a.at(-1) : 1)) / 3
            return fn.apply(this, a)
          }
        }
        window.requestAnimationFrame = (func) => {
          const schedule = () =>
            real((stamp) => {
              const start = performance.now()
              dc = tri = 0
              func(stamp)
              if (dc) {
                ticks.push([stamp, start, performance.now() - start, dc, tri])
                if (!first) first = stamp
                if (!window.hintTime && !document.querySelector('#hint').textContent)
                  window.hintTime = stamp - first
              }
            })
          return cap ? setTimeout(schedule, 85) : schedule()
        }
      },
      { mode, cap: has('cap') },
    )
    await page.goto(pathToFileURL(resolve(old ? 'archive/v3/Pulse Riot.html' : 'Pulse Riot.html')).href)
    const timestamp = Date.now()
    await page.locator('[data-go=start]').click()
    await page.waitForFunction(() => window.ticks.length >= 2)
    console.log(
      channel,
      old ? '3.0' : 'current',
      mode,
      Date.now() - timestamp + 'ms to second frame',
      await page.evaluate(() => {
        const cv = document.querySelector('#scene'),
          gl = cv.getContext('webgl2')
        const dbg = gl.getExtension('WEBGL_debug_renderer_info')
        return [
          dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
          cv.width,
          cv.height,
          gl.getParameter(gl.SAMPLES),
        ]
      }),
    )
    if (has('cap')) {
      // Warm the shaders before measuring the physics clock. Cold compilation
      // intentionally falls outside the bounded catch-up interval.
      await page.waitForTimeout(1200)
      await page.keyboard.press('p')
      await page.evaluate(() => window.clearHintClock())
      await page.locator('[data-go=retry]').click()
      await page.waitForFunction(() => document.querySelector('#hint').textContent.length > 0)
    }
    for (const perspective of ['overhead', 'fps']) {
      if (has('quick') && perspective === 'fps' && !has('cap')) break
      if (perspective === 'fps') await page.keyboard.press('v')
      if (perspective === 'overhead') await page.keyboard.down('f')
      await page.waitForTimeout(cpu ? 900 : 1250)
      await page.evaluate(() => {
        ticks.length = 0
      })
      await page.waitForTimeout(has('quick') ? 3400 : cpu ? 6250 : 4550)
      const result = await page.evaluate(() => {
        const frames = ticks.slice()
        if (frames.length < 2) return { samples: frames.length }
        const delta = frames.slice(1).map((f, i) => f[0] - frames[i][0])
        const wall = delta.reduce((a, b) => a + b, 0)
        const avg = (i) => Math.round((frames.reduce((s, r) => s + r[i], 0) / frames.length) * 10) / 10
        const pct = (n) => Math.round(delta.sort((a, b) => a - b)[Math.floor(delta.length * n)])
        return {
          frames: frames.length,
          fps: +((delta.length * 1000) / wall).toFixed(1),
          p50: pct(0.5),
          p95: pct(0.95),
          max: pct(0.999),
          js_ms: avg(2),
          draws: avg(3),
          triangles: avg(4),
          timeLimit64msPct: Math.round((delta.reduce((s, v) => s + Math.min(v, 64), 0) * 100) / wall),
          resolution: document.querySelector('#scene').width,
          stats: document.querySelector('#perf')?.textContent,
        }
      })
      console.log(perspective, JSON.stringify(result))
      if (has('shots'))
        await page.screenshot({
          path: 'tests/shots/' + (cpu ? 'cpu-' : 'gpu-') + perspective + '.jpg',
          quality: 90,
        })
    }
    if (has('cap')) {
      const hint = await page.evaluate(() => window.hintTime)
      console.log('5-second game hint expired at', hint, 'ms')
      if (!old && (hint < 4500 || hint > 5500)) throw Error('Simulation fell behind')
    }
    if (!old) {
      await page.keyboard.press('g')
      if (await page.locator('#perf').isVisible()) throw Error('G did not hide display')
      await page.keyboard.press('g')
      if (!(await page.locator('#perf').isVisible())) throw Error('G did not show display')
    }
    await page.close()
  }
  if (errors.length) throw Error('Browser error')
} finally {
  await browser.close()
}
