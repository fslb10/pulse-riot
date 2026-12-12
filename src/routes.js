import { clamp, dist, rand } from './config.js'

// Three stretches of road precede each indoor encounter. Their coordinates
// also drive scenery, collisions, warning markers and the local radar.
export const gates = [-13, -35, -57]
export const sockets = [
  [0, -3.4, 2.8],
  [-2.6, 3.3, -3.7],
  [2.65, -3.25, 0],
]
export const routes = [
  {
    name: 'Verdant delta',
    intro: 'Break the orange cores',
    subtitle: 'River crossing',
    color: '#76ffd5',
    width: 8,
    cells: [
      [-4, -3, 2.5, 2, 1],
      [5, -8, 2, 2.6, 0],
      [3, -18, 3.2, 2.2, 1],
      [-4, -24, 3, 2, 0],
      [4, -30, 2, 2, 1],
      [-5, -40, 2.6, 3, 0],
      [3, -45, 3, 2.2, 1],
      [-3, -51, 2, 2, 1],
    ],
  },
  {
    name: 'Glass pass',
    intro: 'Jump over frost vents',
    subtitle: 'Cryo vents',
    color: '#83eaff',
    width: 7,
    cells: [
      [4, -2, 2.2, 4, 0],
      [-4, -8, 3, 2, 1],
      [-4, -19, 3, 2, 1],
      [4, -24, 2, 4, 0],
      [-4, -30, 3, 2, 1],
      [4, -41, 2, 3, 1],
      [-3.4, -45, 3, 2, 0],
      [4, -51, 2, 2, 0],
    ],
  },
  {
    name: 'Cinder span',
    intro: 'Jump or dash through beams',
    subtitle: 'Laser sweep',
    color: '#ffb54d',
    width: 6.5,
    cells: [
      [-3.8, -4, 2.1, 2, 1],
      [4, -8, 2.1, 2, 1],
      [-4, -20, 2.1, 2, 0],
      [3, -26, 3, 2, 1],
      [-3, -30, 2, 2, 1],
      [3, -41, 2, 2, 1],
      [-3.6, -45, 3, 2, 1],
      [3.6, -50, 2, 2, 1],
    ],
  },
]
export class Route {
  constructor(room) {
    this.map = routes[room]
    this.room = room
    this.gate = 0
    this.bounds = { width: this.map.width, front: gates[0], back: 7 }
    this.vents = []
    this.beams = []
    this.clock = 0
    this.cleared = 0
  }
  get z() {
    return gates[this.gate]
  }
  get objective() {
    return this.core.hp > 0 ? 'Break core' : 'Advance'
  }
  activate(run) {
    const i = this.gate
    this.bounds.front = this.z
    const hp = (210 + this.room * 86 + i * 50) * (1 + 0.24 * run.loop)
    this.core = {
      x: sockets[this.room][i],
      z: this.z + 0.84,
      y: 1.32,
      vx: 0,
      vz: 0,
      r: 1.04,
      core: true,
      hp,
      max: hp,
      hit: 0,
      height: 2.55,
    }
    run.foes.push(this.core)
    const squad = 5 + this.room * 2 + i + Math.min(4, run.loop) + (run.veteran ? 2 : 0)
    for (let j = 0; j < squad; j++) {
      const type =
        j === 0 ? 0 : j === 3 && this.room + i > 0 ? 2 : j === 5 && this.room > 0 ? 3 : j % 3 ? 1 : 0
      const side = (j + i) % 2 ? 1 : -1
      let pos
      for (let k = 0; k < 32; k++) {
        const x = side * rand(1.6, this.map.width - 0.9)
        const z = this.z + rand(2.2, j < 2 ? 7.8 : 12)
        if (!run.blocked(x, z, 1.02) && dist({ x, z }, run.p) > 3.5) {
          pos = { x, z }
          break
        }
      }
      run.spawn(type, 0.55 + j * 0.51, pos || { x: side * 1.62, z: this.z + 2.13 })
    }
    // Guaranteed pickups make the first stretch a playable introduction.
    run.drop([2, 3, 5][this.room], { x: 0, z: i === 0 ? -2.3 : this.z + 17 }, 18)
    this.beamTime = 0.82
    if (this.room === 1)
      for (const n of [0, 1])
        this.vents.push({ x: n ? 2 : -2, z: this.z + (n ? 5 : 11), r: 2.92, offset: n * 1.75 })
  }
  opened(run, core) {
    this.cleared++
    this.bounds.front = this.z - 4
    run.score += 500
    run.send('boom', core, 1.35)
    run.send('sound', 'gate')
    run.send('points', core, 500)
    run.drop([5, 4, 1][this.gate], core, 16)
    run.send('note', 'Gate open  •  Advance', '#63ffcb')
  }
  tick(run, dt) {
    const p = run.p
    this.clock += dt
    this.core.hit = Math.max(0, this.core.hit - dt)
    if (this.room === 1) {
      for (const o of this.vents) {
        o.phase = (this.clock + o.offset) % 3.5
        o.active = o.phase > 2.52
        if (o.active && p.lift < 0.9 && dist(o, p) < o.r) run.hurt(13, o)
      }
    }
    if (this.room === 2) {
      this.beamTime -= dt
      if (this.beamTime < 0 && this.core.hp > 0) {
        this.beams.push({ x: 0, z: this.z + 0.5, y: 0.56, wait: 0.94 })
        this.beamTime = 3.8
        run.send('sound', 'warn', this.core)
      }
      for (const b of this.beams) {
        b.wait -= dt
        if (b.wait > 0) continue
        b.z += dt * 6.9
        if (!b.spent && Math.abs(p.z - b.z) < 0.42 && p.lift < 0.73) {
          if (!p.dash) run.hurt(15, b)
          b.spent = true
        }
      }
      this.beams = this.beams.filter((b) => b.z < this.z + 24)
    }
    if (this.core.hp <= 0 && p.z < this.z - 0.64) {
      if (this.gate === gates.length - 1) return true
      this.gate++
      this.vents = []
      this.beams = []
      this.activate(run)
    }
    return false
  }
}
