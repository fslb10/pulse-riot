import { Run } from '../src/game.js'
import { ops } from '../src/config.js'
import assert from 'node:assert/strict'
const dt = 1 / 120
const opt = { op: 0, kits: ops.map((o) => ({ armor: o.armor, trim: o.trim, hat: 0, gun: 0 })) }
for (let mode = 0; mode < 3; mode++)
  for (let i = 0; i < 4; i++) {
    let stats = []
    for (let j = 0; j < 4; j++) {
      let upgrade,
        win = false,
        seed = 31 + j
      Math.random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
      opt.op = i
      const game = new Run(opt, (name, a) => {
        if (name === 'upgrade') upgrade = a
        if (name === 'end') win = a
      })
      const p = game.p
      while (!game.ended && game.time < 300) {
        let t = game.time
        if (mode === 2 && game.wave % 3 === 0 && p.gun !== 2) game.equip(2)
        if (mode === 2 && game.wave % 3 !== 0 && p.gun !== 0) game.equip(0)
        game.update(dt, {
          x: mode ? Math.cos(t * 1.4) : 0,
          z: mode ? -Math.sin(t * 1.4) : 0,
          auto: true,
          skill: mode > 0 && !p.skill && game.foes.length >= 2,
          fps: Math.floor(t) % 2 === 1,
        })
        assert.ok(Number.isFinite(p.lift) && p.lift >= 0)
        assert.ok(p.x >= -14 && p.z >= -10 && p.x <= 14 && p.z <= 10 && p.hp >= 0)
        if (upgrade) {
          game.upgrade(upgrade[0])
          upgrade = null
        }
      }
      if (mode > 0) assert.ok(win && game.kills === 135, 'moving playthrough failed')
      stats.push(
        [
          win ? 'Win' : game.ended ? 'D' + game.wave : 'S' + game.wave,
          Math.round(game.time),
          game.kills,
        ].join('/'),
      )
    }
    console.log(mode, ops[i].name, stats)
  }
