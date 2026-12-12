import { Run } from '../src/game.js'
import { existsSync } from 'node:fs'
import { ops } from '../src/config.js'
import assert from 'node:assert/strict'
const cfg = { op: 0, kits: ops.map((o) => ({ ...o, gun: 0 })) }
const dt = 1 / 120
function bench(Sim) {
  const g = new Sim(cfg, () => {})
  g.pending = [{ wait: 1000 }]
  const p = g.p
  const step = (x = 0, z = 0, buttons = {}) => g.update(dt, { x, z, ...buttons })
  let j = 0
  do {
    step(1)
    j++
  } while (p.vx < g.op.speed * 0.95 && j < 120)
  for (let i = 0; i < 30; i++) step(1)
  let x = p.x
  for (let i = 0; i < 40; i++) step()
  let coast = p.x - x
  for (let i = 0; i < 300; i++) step(1)
  let wall = p.speed
  p.x = 0
  p.z = 0
  p.vx = 0
  p.vz = 0
  const samples = []
  for (let i = 0; i < 26; i++) {
    step(0, 0, { dash: i === 0 })
    samples.push(Number(((p.z - (samples.z || 0)) / dt).toFixed(1)))
    samples.z = p.z
  }
  const e = { x: -9, z: -5, r: 0.45 }
  g.move(e, 0, 0)
  const stuck = Math.abs(e.x + 9) < 1.3 && Math.abs(e.z + 5) < 1.5
  return {
    to95ms: Math.round((j * 1000) / 120),
    coast_m: +coast.toFixed(3),
    wall_speed: wall.toFixed(3),
    dash: samples.join(' '),
    embedded: stuck,
  }
}
const baseline = new URL('../archive/v1/src/game.js', import.meta.url)
const runs = existsSync(baseline) ? [bench((await import(baseline)).Run)] : []
console.table([...runs, bench(Run)])
if (process.argv.includes('--check')) {
  const n = bench(Run)
  assert(n.coast_m < 0.18)
  assert.equal(+n.wall_speed, 0)
  assert(!n.embedded)
  assert(n.to95ms < 80)
}
