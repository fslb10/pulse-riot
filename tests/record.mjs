// Record the actual standalone game. Only the game's Web Audio mix is connected.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const stream = await page.context().newCDPSession(page)
const frames = []
let start = 0,
  end = 0
mkdirSync('tests/shots', { recursive: true })
try {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (this instanceof GainNode && args[0] === this.context.destination && !window.gameAudio) {
        const channel = this.context.createMediaStreamDestination()
        connect.call(this, channel)
        const rec = new MediaRecorder(channel.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 192000,
        })
        const data = []
        rec.ondataavailable = (e) => data.push(e.data)
        window.gameAudio = {
          start: Date.now(),
          stop: () =>
            new Promise((resolve) => {
              rec.onstop = () => {
                const fr = new FileReader()
                fr.onload = () => resolve(fr.result.split(',')[1])
                fr.readAsDataURL(new Blob(data))
              }
              rec.stop()
            }),
        }
        rec.start()
      }
      return connect.apply(this, args)
    }
  })
  await page.goto(pathToFileURL(resolve('Pulse Riot.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const press = (k) => page.keyboard.press(k)
  stream.on('Page.screencastFrame', (e) => {
    stream.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {})
    frames.push([1000 * e.metadata.timestamp, Buffer.from(e.data, 'base64')])
  })
  await stream.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 91,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 1,
  })
  const click = (v) =>
    page
      .locator('[data-go="' + v + '"]:visible')
      .first()
      .click()
  const wait = (t) => page.waitForTimeout(t)
  const down = (k) => page.keyboard.down(k),
    up = (k) => page.keyboard.up(k)
  for (let i = 0; i < 3; i++) {
    if (i === 0) {
      await click('loadout')
      await click('op:1')
      await click('back')
    }
    await click('missions')
    if (i === 0) start = await page.evaluate(() => window.gameAudio.start)
    await wait(i === 0 ? 1040 : 425)
    await click('chapter:' + i)
    await wait(220)
    await click('start')
    await page.waitForFunction(
      (i) => document.querySelector('#wave').dataset.n === String(1 + 3 * i).padStart(2, '0'),
      i,
    )
    await page.mouse.move(620, 190)
    await wait(665)
    const first = ['5', '6', '7'][i]
    if (i === 0) {
      await press('Tab')
      await wait(1330)
      await click('arm:4')
    } else await press(first)
    await down('f')
    await down('w')
    await wait(964)
    await press('r')
    await wait(817)
    await up('w')
    await press('v')
    await down(i === 1 ? 'a' : 'd')
    await wait(486)
    await up(i === 1 ? 'a' : 'd')
    await wait(1160)
    await press(['7', '5', '8'][i])
    await wait(1710)
    await press('v')
    await down('w')
    await wait(543)
    await press('q')
    await wait(1021)
    await press('Space')
    await wait(760)
    await press(['4', '7', '6'][i])
    await wait(1864)
    await up('w')
    await up('f')
    if (errors.length) throw Error(errors.join(','))
    console.log('Recorded', i, await page.locator('.mission').innerText())
    if (i < 2) {
      await press('p')
      await click('menu')
    }
  }
  end = Date.now()
  const audio = await page.evaluate(() => window.gameAudio.stop())
  writeFileSync('tests/shots/audio.webm', Buffer.from(audio, 'base64'))
  await stream.send('Page.stopScreencast')
} finally {
  await browser.close()
}
const seconds = (end - start) / 1000
console.log(frames.length, 'frames', seconds, 'seconds')
if (frames.length < 10) throw Error('Capture failed')
const enc = spawn(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    '30',
    '-i',
    '-',
    '-i',
    'tests/shots/audio.webm',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '20',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-af',
    'afade=t=out:st=' + (seconds - 0.34) + ':d=0.32',
    '-movflags',
    '+faststart',
    '-shortest',
    'Gameplay.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const done = once(enc, 'exit')
let j = 0
for (let i = 0; i < seconds * 30; i++) {
  const at = start + (i * 1000) / 30
  while (j + 1 < frames.length && frames[j + 1][0] <= at) j++
  if (!enc.stdin.write(frames[j][1])) await once(enc.stdin, 'drain')
}
enc.stdin.end()
if ((await done)[0] !== 0) throw Error('FFmpeg failed')
