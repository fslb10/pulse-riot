import { Run } from '../src/game.js'
import { drops, guns } from '../src/config.js'
import { gates } from '../src/routes.js'
import assert from 'node:assert/strict'
const step = 1 / 120
let seed = 16441
Math.random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
function setup(gun = 0, chapter) {
  const options = { op: 0, kits: [{ gun }], chapter, campaign: chapter != null }
  const g = new Run(options, () => {})
  if (!g.route) {
    g.covers = []
    g.pending = [{ wait: 1000 }]
  }
  return g
}
const foe = (g, x, z, type = 2) => {
  g.materialize({ x, z, type, retry: true })
  return g.foes.at(-1)
}
function stepN(g, t, keys = {}) {
  for (let i = 0; i < Math.round(t / step); i++) g.update(step, { x: 0, z: 0, ...keys })
}
const attack = (g, n) => {
  g.fire(false, false)
  for (let i = 0; i < n; i++) g.bullets(step)
}
{
  const g = setup(4)
  for (let i = -1; i <= 1; i++) foe(g, i * 4, -4)
  g.fire(false, false)
  assert.equal(new Set(g.shots.map((b) => b.target)).size, 3)
  for (let i = 0; i < 90; i++) g.bullets(step)
  assert(g.foes.every((e) => e.hp < e.max))
}
{
  const g = setup(5),
    e = foe(g, 0, -3)
  attack(g, 69)
  assert(g.shots[0].dz > 0)
  assert.equal(g.shots[0].bounces, 1)
  assert(e.hp <= e.max - 76)
}
{
  const g = setup(6)
  for (let i = 0; i < 5; i++) foe(g, i * 3, -4)
  attack(g, 25)
  assert.equal(g.foes.filter((e) => e.hp < e.max).length, 4)
}
{
  const g = setup(7),
    e = foe(g, 0, -1)
  attack(g, 24)
  assert(e.burn > 0)
  const before = e.hp
  stepN(g, 0.3)
  assert(e.hp < before)
}
{
  const g = setup(),
    p = g.p
  p.hp = 44
  p.shield = 0
  for (let i = 0; i < drops.length; i++) g.collect(i)
  assert.equal(p.hp, 79)
  assert.equal(p.shield, 20)
  g.fire(false, false)
  assert.equal(g.shots.length, 3)
  assert(p.cd < guns[0].rate)
  p.inv = 0
  for (let i = 0; i < 3; i++) {
    g.hurt(15, { x: 1, z: 0 })
    p.inv = 0
  }
  assert.equal(p.guard, 0)
  assert.equal(p.shield, 20)
  g.hurt(15, { x: 1, z: 0 })
  assert.equal(p.shield, 5)
  foe(g, 4, -3)
  g.shot({ x: -5, y: 1, z: 0, r: 0 }, 0, 10, 1)
  stepN(g, 0.1)
  assert(g.drone && g.shots.some((s) => s.id === -4))
  const hostile = g.shots.find((s) => !s.mine)
  assert(Math.abs(hostile.z + 0.44) < 1e-6)
  stepN(g, 12.1)
  assert(!g.drone && drops.slice(1).every((d) => !p[d.key]))
}
for (let chapter = 0; chapter < 3; chapter++) {
  const g = setup(0, chapter)
  g.pending = []
  stepN(g, 2.5, { z: -1 })
  assert(g.p.z >= gates[0] + g.p.r - 0.001 && !g.route.cleared)
  g.hit(g.route.core, 1e4)
  assert.equal(g.route.cleared, 1)
  stepN(g, 0.4, { z: -1 })
  assert.equal(g.route.gate, 1)
  for (let gun = 0; gun < 8; gun++) {
    const level = setup(gun, chapter)
    for (let i = 0; i < 120 * 56 && level.route && !level.ended; i++) {
      level.update(step, { x: 0, z: -1, auto: true, skill: level.p.skill === 0, jump: i % 154 === 0 })
      assert(Number.isFinite(level.p.x + level.p.z))
    }
    assert(
      !level.route && level.wave === chapter * 3 + 2,
      'Did not clear route ' + chapter + ' with ' + guns[gun].name,
    )
  }
  console.log('Route', chapter + 1, 'passed with all 8 starting weapons')
}
for (const t of [4, 5, 6]) {
  const g = setup()
  g.campaign = true
  const e = foe(g, 0, -5, t)
  e.special = 0
  g.signature(e, step)
  assert(t === 4 ? g.rings.length : t === 5 ? e.spin > 0 : g.hazards.length > 4)
}
console.log('Passed weapon behaviors, rewards, gate collision, route exits and boss attacks')
