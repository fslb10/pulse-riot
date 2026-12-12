import assert from 'node:assert/strict'
import { Graphics, frameTime, step, rendererType } from '../src/performance.js'
import { Run } from '../src/game.js'
function play(rate) {
  const run = new Run({ op: 0, kits: [{ gun: 0 }] }, () => {})
  run.pending = [{ wait: 1000 }]
  run.covers = []
  const input = { x: 1, z: 0, fire: true }
  let debt = 0,
    ticks = 0
  for (let i = 0; i < rate; i++) {
    debt += frameTime(1 / rate)
    while (debt + 1e-10 >= step) {
      run.update(step, input)
      debt -= step
      ticks++
    }
  }
  assert.equal(ticks, 120)
  assert(Math.abs(run.time - 1) < 1e-6)
  return [run.p.x, run.p.z, run.p.cd, run.shots.length]
}
for (const rate of [4, 10, 15, 24, 30, 60, 75, 144]) assert.deepEqual(play(rate), play(120))
assert.equal(frameTime(2), 0.25)
assert.equal(frameTime(-1), 0)
assert.equal(rendererType({ getExtension: () => null }), 'WebGL')
const gl = { getExtension: () => ({}), getParameter: () => 'ANGLE (SwiftShader Device)' }
const soft = new Graphics(rendererType(gl))
soft.configure('auto')
assert.equal(soft.software, true)
assert(!soft.high)
assert(soft.ratio(1920, 1080, 1) < 0.5)
const cfg = new Graphics('GPU')
cfg.configure('auto')
assert.equal(cfg.ratio(3840, 2160, 1), 0.5)
assert.equal(cfg.ratio(1920, 1080, 1.5), 1)
cfg.sample(3)
for (let i = 0; i < 180; i++) cfg.sample(1 / 60)
assert.equal(cfg.level, 4)
cfg.sample(0.21)
for (let i = 0; i < 120; i++) cfg.sample(1 / 60)
assert.equal(cfg.level, 4)
for (let i = 0; i < 40; i++) cfg.sample(1 / 10)
assert(!cfg.high)
cfg.configure('high')
for (let i = 0; i < 120; i++) cfg.sample(1 / 10)
assert(cfg.high)
cfg.configure('low')
assert(!cfg.high)
console.log(
  'Timing, movement and cooldowns agree at 4–144 FPS. Renderer, auto scaling and manual overrides passed.',
)
