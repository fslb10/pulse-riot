import { Run } from '../src/game.js'
import { ops } from '../src/config.js'
import { nearBox, bodyHit, worldHit, slide } from '../src/motion.js'
import assert from 'node:assert/strict'
const dt = 1 / 120
function fresh(op = 0) {
  const log = []
  const g = new Run({ op, kits: ops.map(() => ({ gun: 0 })) }, (name) => log.push(name))
  g.pending = [{ wait: 1000 }]
  g.p.z = 0
  g.p.inv = 0
  g.covers = []
  const tick = (n = 1, x = 0, z = 0, keys = {}) => {
    for (let i = 0; i < n; i++) g.update(dt, { x, z, ...(i === 0 ? keys : {}) })
  }
  const foe = (type, x, z) => {
    g.materialize({ type, x, z, retry: true })
    return g.foes.at(-1)
  }
  return { g, p: g.p, tick, foe, log }
}
function check(n, f) {
  f()
  console.log('Passed', n)
}
check('diagonal normalization, all four operatives', () => {
  for (let id = 0; id < 4; id++) {
    const a = fresh(id),
      b = fresh(id)
    a.tick(66, 1, 0)
    b.tick(66, -1, 1)
    assert(Math.abs(a.p.x - Math.hypot(b.p.x, b.p.z)) < 1e-6)
  }
})
check('moving jump, landing, buffered second jump', () => {
  const { p, tick, log } = fresh()
  tick(41, 1, 0, { jump: true })
  assert(p.lift > 1.64 && p.lift < 1.78 && p.x > 2.4)
  tick(32, 1)
  tick(12, 1, 0, { jump: true })
  assert(p.lift > 0 && p.vy > 0)
  assert.equal(log.filter((n) => n === 'land').length, 1)
  tick(90)
  assert.equal(p.lift, 0)
  assert.equal(p.vy, 0)
  assert(p.grounded)
})
check('crate top, walk off, jump during grace period', () => {
  const { g, p, tick } = fresh()
  g.covers = [[3.5, 0, 2.5, 2.5, 1]]
  tick(52, 1, 0, { jump: true })
  tick(30)
  assert.equal(p.lift, 1.25)
  while (p.grounded && p.x < 6) tick(1, 1)
  assert(!p.grounded && p.lift > 1.2)
  tick(4, 1)
  tick(1, 1, 0, { jump: true })
  assert(p.vy > 8)
  tick(124)
  assert.equal(p.lift, 0)
})
check('tall cover blocks dash, diagonal glides around it', () => {
  const { g, p, tick } = fresh()
  const wall = [2, 0, 2, 6, 0]
  g.covers = [wall]
  tick(25, 1, 0, { dash: true })
  assert(Math.abs(p.x - 0.55) < 1e-6)
  tick(38, 1, 1)
  assert(!nearBox(p, wall) && p.z > 1.6 && Math.abs(p.x - 0.55) < 1e-6)
  tick(48, 1, 1)
  assert(p.x > 1 && !nearBox(p, wall))
  const o = { x: -5, z: 0, r: 0.5 }
  slide(o, 25, 0, [wall])
  assert(Math.abs(o.x - 0.5) < 1e-5)
})
check('dash does one impact per target and prevents contact damage', () => {
  const { p, tick, foe } = fresh()
  const e = foe(2, 2.1, 0),
    f = foe(1, 3.6, 0)
  tick(25, 1, 0, { dash: true })
  assert.equal(e.hp, e.max - 55)
  assert(f.hp <= 0)
  assert.equal(p.shield, 40)
})
check('piercing shot catches two bodies but stops at cover', () => {
  const { g, p, foe } = fresh()
  g.covers = [[0, -5, 2, 1, 0]]
  const one = foe(0, 0, -1),
    two = foe(1, 0, -3),
    three = foe(0, 0, -7)
  g.shot(p, 0, 80, 60, true, '#fff', 2)
  g.bullets(0.11)
  assert(one.hp <= 0 && two.hp <= 0 && three.hp === three.max)
  assert.equal(g.shots.length, 0)
})
check('height-aware sweeps and jumping over incoming shots', () => {
  const a = { x: 0, y: 3, z: 0 },
    v = { x: 0, y: -4, z: 0 }
  assert.equal(bodyHit(a, v, a, 1, 0, 2), 0.25)
  assert.equal(worldHit(a, v, 0, [[0, 0, 2, 2, 1]]), 0.4375)
  for (const jump of [true, false]) {
    const { g, p, tick } = fresh()
    tick(40, 0, 0, { jump })
    g.shot({ x: 0, y: 1.33, z: 2, r: 0.2 }, 0, 30, 12)
    g.bullets(0.11)
    assert.equal(p.shield, jump ? 40 : 28)
  }
})
check('manual FPS aim keeps elevation and registers high hits', () => {
  const { g, p, foe, log } = fresh()
  const e = foe(0, 0, -8)
  p.pitch = Math.atan((1.77 - p.y - 0.149) / 8)
  g.fire(false, true)
  g.bullets(0.22)
  assert(log.includes('critical') && e.max - e.hp > 25)
})
check('soldier can see and hit a player on a crate', () => {
  const { g, p, foe, tick } = fresh()
  p.lift = 1.25
  g.covers = [[0, 0, 2, 2, 1]]
  const e = foe(0, 0, -6)
  e.cd = 0
  tick(153)
  assert(p.shield < 40)
})
check('elevated targeting respects actual cover height', () => {
  const { g, p, foe } = fresh()
  p.lift = 1.32
  p.y += p.lift
  const e = foe(0, 0, -8)
  g.covers = [[0, -6, 2, 1, 0]]
  assert.equal(g.target(0, 4), null)
  g.covers[0][4] = 1
  assert.equal(g.target(0, 4), e)
})
check('nine waves contain 132 regular soldiers and three bosses', () => {
  const { g } = fresh()
  let soldiers = 0,
    bosses = []
  for (let wave = 0; wave < 9; wave++) {
    g.wave = wave
    g.nextRoom()
    for (const e of g.pending) {
      if (e.type >= 4) bosses.push(e.type)
      else soldiers++
      assert(!g.blocked(e.x, e.z, 0.38))
    }
  }
  assert.equal(soldiers, 132)
  assert.deepEqual(bosses, [4, 5, 6])
})

check('rusher telegraphs before contact and can be dodged', () => {
  for (const evade of [true, false]) {
    const { g, p, foe, tick } = fresh()
    const e = foe(1, 0, -1.12)
    e.cd = 0
    tick(5)
    assert(e.windup > 0 && p.shield === 40)
    tick(44, evade ? 1 : 0)
    assert.equal(p.shield, evade ? 40 : 24)
  }
})
check('tall operatives keep their camera under the vault ceiling', () => {
  const { g, p, tick } = fresh(1)
  g.room = 1
  p.lift = 1.25
  g.covers = [[0, 0, 2, 2, 1]]
  for (let i = 0; i < 100; i++) {
    tick(1, 0, 0, { jump: i === 0 })
    assert(p.lift + g.op.height <= 4.111)
  }
  assert.equal(p.lift, 1.25)
})
