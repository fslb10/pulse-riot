import { initMotion, updateMotion, slide, dashDuration, worldHit, bodyHit } from './motion.js'
import { Route } from './routes.js'
import { drops, ops, guns, zones, rand, clamp, dist, lerp, TAU, X, Z, mods } from './config.js'
export const heading = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export const dir = (a) => [Math.sin(a), -Math.cos(a)]
const here = (o, y = o.y) => ({ x: o.x, y, z: o.z })
const enemyData = [
  // hit points, radius, height of core, movement, score
  [42, 0.407, 1.33, 3.6, 120],
  [30, 0.38, 1.23, 5.25, 90],
  [139, 0.57, 1.45, 2.49, 300],
  [68, 0.42, 1.37, 3.83, 200],
  [1080, 1.37, 1.42, 2.49, 2000],
  [1580, 1.33, 1.94, 3.67, 3000],
  [2320, 1.57, 1.55, 2.72, 5000],
]
export class Run {
  constructor(opt, event, loop = 0, prev = null) {
    this.send = event
    this.op = ops[opt.op]
    this.id = opt.op
    this.kit = { ...opt.kits[this.id] }
    this.loop = loop
    const m = this.op
    this.p = {
      x: 0,
      y: m.height * 0.72,
      z: 3.5,
      r: 0.45,
      max: m.hp,
      hp: m.hp,
      shield: 40,
      vx: 0,
      vz: 0,
      angle: 0,
      pitch: 0,
      inv: 0,
      dash: 0,
      skill: 0,
      recover: 0,
      boost: 0,
      spread: 0,
      guard: 0,
      wing: 0,
      slow: 0,
      wingCd: 0,
      fort: 0,
      ghost: 0,
      speed: 0,
      kick: 0,
      cd: 0,
      gun: this.kit.gun,
    }
    this.veteran = !!opt.veteran
    this.campaign = !!opt.campaign
    this.wave = this.campaign && !loop ? (opt.chapter || 0) * 3 : 0
    this.dropIndex = 0
    this.score = prev?.score || 0
    this.kills = prev?.kills || 0
    this.time = prev?.time || 0
    this.chain = 0
    this.best = prev?.best || 0
    this.mods = []
    this.hold = 0
    this.ended = false
    this.nextRoom()
  }
  nextRoom() {
    this.focus = null
    this.room = Math.floor(this.wave / 3)
    this.drone = null
    this.route = this.campaign && this.wave % 3 === 0 ? new Route(this.room) : null
    this.zone = this.route?.map ?? zones[this.room]
    this.covers = this.route?.map.cells ?? this.zone.cover
    this.bounds = this.route?.bounds ?? { width: X, front: -Z, back: Z }
    this.foes = []
    this.shots = []
    this.rings = []
    this.hazards = []
    this.items = []
    this.pending = []
    Object.assign(this.p, {
      x: 0,
      z: this.route ? 1.5 : 3.5,
      vx: 0,
      vz: 0,
      angle: 0,
      pitch: 0,
      hp: Math.min(this.p.max, this.p.hp + 30),
      shield: 40,
      skill: 0,
      recover: 0,
      dash: 0,
      inv: 1.5,
    })
    initMotion(this.p)
    this.p.y = this.op.height * 0.74
    this.p.fort = this.p.ghost = 0
    this.nextBurst = 0
    this.timer = 0
    this.chain = 0
    this.send('room', this)
    this.begin()
  }
  begin() {
    const w = ++this.wave,
      boss = w % 3 === 0
    this.hold = 0
    this.waveAge = 0
    if (this.route) {
      this.route.activate(this)
      this.send('title', this.zone.name, this.zone.intro)
      this.send('sound', 'wave')
      return
    }
    if (this.campaign && !boss) this.drop([1, 5, 2][this.room], { x: 0, z: 0 }, 14)
    const groupSize = 5 + this.room * 2,
      amount = [10, 15, 4, 16, 21, 6, 22, 30, 8][w - 1] + this.loop * 3 + (this.veteran ? 4 : 0)
    this.send(
      'title',
      boss ? this.zone.boss : 'Wave ' + String(w).padStart(2, '0'),
      boss ? 'BOSS INBOUND' : this.zone.name,
    )
    this.send('sound', boss ? 'alarm' : 'wave')
    if (boss) this.spawn(this.room + 4, 0.9, { x: 0, z: -5 })
    for (let i = 0; i < amount; i++) {
      const roll = Math.random()
      const type =
        i === 0 && !boss ? 0 : roll < 0.39 ? 1 : roll < 0.74 ? 0 : roll < 0.88 && w >= 2 ? 2 : w >= 3 ? 3 : 0
      this.spawn(type, (boss ? 2.3 : 0.7) + Math.floor(i / groupSize) * 2.15 + (i % groupSize) * 0.19)
    }
  }
  blocked(x, z, r = 0) {
    return (
      Math.abs(x) > this.bounds.width - r ||
      z < this.bounds.front + r ||
      z > this.bounds.back - r ||
      this.covers.some(([u, v, w, h]) => Math.abs(u - x) < w / 2 + r && Math.abs(v - z) < h / 2 + r)
    )
  }
  obstruction(a, b, pad = 0) {
    // Slab intersections on the movement plane, nearest obstacle first.
    let nearest = 1,
      block = null
    const dx = b.x - a.x || 0.00001,
      dz = b.z - a.z || 0.00001
    for (const box of this.covers) {
      const [x, z, w, h] = box,
        l = (x - w * 0.5 - pad - a.x) / dx,
        r = (x + w * 0.5 + pad - a.x) / dx,
        t = (z - h * 0.5 - pad - a.z) / dz,
        s = (z + h * 0.5 + pad - a.z) / dz
      const enter = Math.max(0, Math.min(l, r), Math.min(t, s)),
        exit = Math.min(1, Math.max(l, r), Math.max(t, s))
      if (enter < exit && enter < nearest) {
        block = box
        nearest = enter
      }
    }
    return block
  }
  clear(a, b) {
    return !this.obstruction(a, b, 0.015)
  }
  visible(a, b, pad = 0.038) {
    return worldHit(a, { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, pad, this.covers, this.bounds) > 1
  }
  steer(e, p, box) {
    const [x, z, w, h] = box
    let cost = Infinity,
      goal = null
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        const q = { x: x + i * (w / 2 + e.r + 0.18), z: z + j * (h / 2 + e.r + 0.18) }
        if (dist(e, q) < 0.13 || this.blocked(q.x, q.z, e.r)) continue
        if (this.obstruction(e, q, Math.max(0, e.r - 0.08))) continue
        const score = dist(e, q) + dist(p, q) + (this.obstruction(q, p, e.r - 0.08) ? 2 : 0)
        if (score < cost) {
          cost = score
          goal = q
        }
      }
    return goal
  }
  move(o, dx, dz) {
    return slide(o, dx, dz, this.covers, this.bounds)
  }
  spawn(type, wait, at) {
    let best = null,
      score = -Infinity
    // Reinforcements enter from the perimeter. Never fall back to a blocked spawn.
    if (!at)
      for (let i = 0; i < 64; i++) {
        const side = i % 4,
          x = side < 2 ? rand(-12.6, 12.6) : (side === 2 ? 1 : -1) * rand(11.9, 13.1)
        const z = side < 2 ? (side ? 1 : -1) * rand(7.4, 9.12) : rand(-8.7, 8.7)
        const q = { x, z }
        if (this.blocked(x, z, enemyData[type][1] + 0.2)) continue
        const nearby = this.pending.filter((e) => Math.abs(wait - e.wait) < 1.85)
        const separation = Math.min(3, ...nearby.map((e) => dist(e, q)))
        const rank = Math.min(dist(q, this.p), 8) + separation * 2 + Math.random()
        if (rank > score) {
          best = q
          score = rank
        }
        if (rank > 14.5) break
      }
    this.pending.push({ ...(at || best || { x: 0, z: -8.5 }), type, wait })
  }
  materialize(e) {
    if (dist(e, this.p) < 2.6 && e.retry !== true) {
      const far = this.route
        ? { x: this.p.x > 0 ? -1.5 : 1.5, z: this.route.z + 1.78 }
        : { x: this.p.x > 0 ? -4 : 4, z: this.p.z > 0 ? -8 : 8 }
      this.pending.push({ ...e, ...far, wait: 0.76, retry: true })
      return
    }
    let [hp, r, y, speed, points] = enemyData[e.type]
    hp = Math.round(hp * (1 + this.loop * 0.35 + (this.veteran && e.type > 3 ? 0.25 : 0)))
    Object.assign(e, {
      hp,
      max: hp,
      r,
      y,
      speed: speed * (1 + this.loop * 0.09 + (this.veteran ? 0.2 : 0)),
      points,
      homeY: y,
      a: heading(e, this.p),
      side: Math.random() < 0.5 ? -1 : 1,
      hit: 0,
      cd: rand(0.7, 1.5),
      age: 0,
      cycle: 0,
      boss: e.type >= 4,
      charge: 0,
      tele: 0,
    })
    Object.assign(e, {
      height: [1.86, 1.78, 2.04, 1.89, 2.78, 3.51, 3.5][e.type],
      phase: rand(0, TAU),
      gait: 0,
      vx: 0,
      vz: 0,
      kx: 0,
      kz: 0,
      aim: 0,
      recoil: 0,
      stagger: 0,
      burst: 0,
      attackCd: 0,
      skin: Math.floor(rand(0, 3)),
      facing: e.a,
    })
    this.foes.push(e)
    this.send('spawn', e)
  }
  equip(n) {
    const p = this.p
    if (n === p.gun) return
    p.gun = n
    p.cd = Math.max(0.1, p.cd)
    this.send('sound', 'equip')
    this.send('note', guns[n].name, guns[n].c)
  }
  dash(x, z) {
    const p = this.p
    if (p.recover > 0) return
    const d = Math.hypot(x, z)
    p.dx = d ? x / d : Math.sin(p.angle)
    p.dz = d ? z / d : -Math.cos(p.angle)
    p.dash = dashDuration
    p.inv = Math.max(p.inv, 0.33)
    p.recover = this.dashTime
    p.touched = new Set()
    this.send('sound', 'dash')
    this.send('wave', here(p), 2.4, '#5fffff')
  }
  get dashTime() {
    return this.mods.includes(3) ? 0.92 : 1.42
  }
  get skillTime() {
    return this.op.cd * (this.mods.includes(3) ? 0.65 : 1)
  }
  skill() {
    const p = this.p,
      id = this.id
    if (p.skill > 0) return
    p.skill = this.skillTime
    p.inv = Math.max(0.56, p.inv)
    this.send('wave', here(p), id === 0 ? 9 : 4, this.op.c)
    this.send('sound', 'nova')
    this.send('note', this.op.special, this.op.c)
    const near = this.foes.slice().sort((a, b) => dist(a, p) - dist(b, p))
    if (id === 0) {
      for (let e of near) if (dist(e, p) < 9) this.hit(e, 158)
      for (let b of this.shots)
        if (!b.mine && dist(b, p) < 10) {
          b.mine = true
          b.id = -2
          b.dx *= -2
          b.dz *= -2
          b.dy *= -1
          b.c = '#43ffff'
          b.damage = 80
          b.homing = 1
        }
    } else if (id === 1) {
      p.fort = 5
      p.inv = 5
    } else if (id === 2) {
      p.hp = Math.min(p.max, p.hp + 35)
      let a = p
      for (let e of near.slice(0, 8)) {
        this.send('line', here(a), here(e), '#bdff65')
        this.hit(e, 111)
        a = e
      }
    } else {
      p.ghost = 2
      p.inv = 2
      for (let i = 0; i < 12; i++) {
        this.shot(p, (i * TAU) / 12, 20, 45, true, '#d994ff', -2, 0, 55)
        const b = this.shots.at(-1)
        b.homing = 1
        b.target = near[i % near.length]
      }
    }
  }
  hit(e, dmg, projectile = null) {
    if (e.hp <= 0) return
    e.hp -= dmg
    e.hit = 0.098
    if (e.core) {
      this.send('hit', e)
      if (e.hp <= 0) this.route.opened(this, e)
      return
    }
    if (!e.boss) {
      const angle = projectile ? Math.atan2(projectile.dx, -projectile.dz) : heading(this.p, e)
      const force = clamp(dmg * 0.135, 1.6, 12) * (e.type === 2 ? 0.47 : 1)
      e.kx += Math.sin(angle) * force
      e.kz -= Math.cos(angle) * force
      if (dmg > 42) e.stagger = 0.165
    }
    this.send('hit', e)
    if (e.hp > 0) return
    this.chain++
    this.timer = 2.85
    this.kills++
    this.best = Math.max(this.best, this.chain)
    const gained = Math.round(e.points * (this.veteran ? 1.5 : 1) * Math.min(5, 1 + (this.chain - 1) * 0.2))
    this.score += gained
    if (e.boss) this.send('boom', here(e), 2.6)
    else this.send('down', e, this.p.gun)
    this.send('points', here(e), gained)
    const p = this.p
    if (this.mods.includes(2)) p.hp = Math.min(p.max, p.hp + 3)
    if (!e.boss && (Math.random() < 0.12 || this.kills % 6 === 0)) {
      const kind = p.hp < p.max * 0.65 ? 0 : [2, 1, 3, 5, 4, 0][this.dropIndex++ % drops.length]
      this.drop(kind, e)
    }
  }
  drop(kind, position, life = 12) {
    this.items.push({ ...here(position, 0.65), kind, life })
  }
  collect(kind) {
    const p = this.p,
      d = drops[kind]
    if (!kind) {
      p.hp = Math.min(p.max, p.hp + 35)
      p.shield = Math.min(40, p.shield + 20)
    } else p[d.key] = d.time
    this.send('sound', 'heal')
    this.send('wave', here(p), 1.7, d.c)
    this.send('note', kind ? d.name : 'Repair +35', d.c)
  }
  hurt(n, e) {
    const p = this.p
    if (p.inv > 0 || p.hp <= 0) return
    if (p.guard > 0) {
      p.guard--
      p.inv = 0.68
      this.send('wave', here(p), 2.16, '#44eaff')
      this.send('sound', 'equip')
      return
    }
    if (this.veteran) n = Math.ceil(n * 1.32)
    p.inv = this.veteran ? 0.44 : 0.55
    p.since = 0
    p.hp = Math.max(0, p.hp - Math.max(n - p.shield, 0))
    p.shield = Math.max(0, p.shield - n)
    const a = heading(e, p),
      nudge = n > 20 ? 5 : 2.6
    p.bumpX = Math.sin(a) * nudge
    p.bumpZ = -Math.cos(a) * nudge
    this.send('hurt', e)
  }
  shot(o, a, speed, dmg, mine = false, c = '#ff3521', id = -1, vertical = 0, range = 35) {
    const [x, z] = dir(a),
      offset = mine ? 0 : o.r * 0.47
    this.shots.push({
      x: o.x + x * offset,
      y: o.y,
      z: o.z + z * offset,
      dx: x * speed,
      dz: z * speed,
      dy: vertical * speed,
      age: 0,
      life: range / speed,
      damage: dmg,
      mine,
      c,
      id,
      r: mine ? 0.145 : id === -3 ? 0.24 : 0.185,
      hit: new Set(),
    })
  }
  target(a, cone, from = this.p) {
    let target = null,
      best = Infinity
    for (const e of this.foes) {
      if (e.hp <= 0) continue
      const diff = Math.abs(delta(heading(from, e), a)),
        d = dist(e, from)
      const weight = cone > 3 ? d : diff + d * 0.001
      if (diff < cone + Math.atan2(e.r * 0.58, d) && weight < best && this.visible(from, e)) {
        best = weight
        target = e
      }
    }
    return target
  }
  fire(auto, fps) {
    const p = this.p,
      g = guns[p.gun],
      a = p.angle
    const origin = fps ? { ...here(p, p.y + 0.149) } : p
    let e = this.target(a, auto ? 4 : fps ? 0.026 : 0.074, origin),
      aim = a,
      tilt = fps ? Math.tan(p.pitch) : -p.lift / 9
    if (fps && auto) {
      if (this.focus?.hp > 0 && this.visible(origin, this.focus)) e = this.focus
      else this.focus = e = this.target(a, 0.72, origin) || e
      if (e) {
        const yawGap = delta(heading(p, e), a)
        const elevation = Math.atan2(e.y - origin.y, Math.max(0.6, dist(e, p)))
        p.angle += clamp(yawGap * 0.28, -0.049, 0.049)
        p.pitch += clamp((elevation - p.pitch) * 0.25, -0.036, 0.036)
        if (Math.abs(yawGap) > 0.068 || Math.abs(p.pitch - elevation) > 0.069) return
      }
    } else this.focus = null
    if (e) {
      const dy = (e.y - origin.y) / Math.max(0.6, dist(e, p))
      // Preserve manual elevation and precise aim through the centre of the reticle.
      if (fps && !auto) {
        const err = delta(heading(p, e), a)
        const edge = Math.asin(Math.min(1, e.r / Math.max(0.01, dist(p, e))))
        if (Math.abs(err) > edge && Math.abs(tilt - dy) < 0.14) aim += err * 0.38
      } else {
        aim = heading(p, e)
        tilt = clamp(dy, -2.15, 1.35)
        // Intercept a running target during its flight time.
        const t = Math.min(0.36, dist(e, p) / g.speed)
        const predicted = { x: e.x + e.vx * t * 0.86, y: e.y, z: e.z + e.vz * t * 0.86 }
        if (this.visible(origin, predicted)) aim = heading(p, predicted)
      }
      if (auto && !fps) {
        p.angle = aim
        p.pitch = 0
      }
    }
    if (p.cd > 0) return
    const twin = this.mods.includes(1)
    const fire = (angle, power, dart = 0) => {
      this.shot(origin, angle, g.speed, g.damage * power, true, g.c, p.gun, tilt, g.range)
      const b = this.shots.at(-1)
      b.flat = !fps
      if (p.gun === 4) {
        b.homing = true
        b.target = locks[dart % locks.length]
      }
      if (p.gun === 5) b.bounces = 2
    }
    // Seekers fan out, then track separate visible targets.
    const locks =
      p.gun === 4
        ? this.foes
            .filter(
              (o) => o.hp > 0 && this.visible(origin, o) && Math.abs(delta(heading(origin, o), aim)) < 1.28,
            )
            .sort((a, b) => dist(a, p) - dist(b, p))
        : []
    const count = p.gun === 1 ? 3 : p.gun === 4 ? 1 : 0
    for (let i = 0; i < (twin ? 2 : 1); i++) {
      for (let k = -count; k <= count; k++) {
        const offset = k * (p.gun === 4 ? 0.265 : 0.117) + rand(-1, 1) * (p.gun === 7 ? 0.09 : 0.009)
        fire(aim + (i ? 0.051 : 0) + offset, i ? 0.55 : 1, k + count)
      }
    }
    if (p.spread > 0)
      for (const side of [-1, 1]) fire(aim + side * (p.gun === 1 ? 0.49 : 0.245), 0.68, side + 1)
    p.cd = g.rate / (p.fort > 0 || p.boost > 0 ? 2 : 1) / (this.mods.includes(0) ? 1.25 : 1)
    p.kick = 1
    this.send('fire', p.gun, aim)
  }
  blast(b) {
    this.send('boom', here(b), 1.35)
    for (const e of this.foes) {
      const d = dist(b, e)
      if (d < 3.65 && Math.abs(e.y - b.y) < 3.25 && (d < 1 || this.clear(b, e)))
        this.hit(e, b.damage * clamp(1.35 - d * 0.29, 0.35, 1))
    }
  }
  ricochet(b) {
    const { width, front, back } = this.bounds
    let axis = Math.abs(b.x) > width - 0.041 ? 'x' : b.z < front + 0.041 || b.z > back - 0.041 ? 'z' : 'y'
    for (const [x, z, w, h] of this.covers) {
      const dx = Math.abs(b.x - x) - w / 2,
        dz = Math.abs(b.z - z) - h / 2
      if (dx <= 0.04 && dz <= 0.04 && (dx > 0.036 || dz > 0.036)) {
        axis = dx > dz ? 'x' : 'z'
        break
      }
    }
    b['d' + axis] *= -1
    b[axis] += Math.sign(b['d' + axis]) * 0.006
    b.bounces--
    b.hit.clear()
    this.send('spark', here(b), b.c, 6)
    this.send('sound', 'surface', b)
  }
  chainArc(e, b) {
    const seen = new Set([e])
    let from = e
    for (let i = 0; i < (b.id === 6 ? 3 : 1); i++) {
      let target,
        range = b.id === 6 ? 6.6 : 5
      for (const other of this.foes) {
        const d = dist(other, from)
        if (!seen.has(other) && other.hp > 0 && d < range && this.clear(from, other)) {
          target = other
          range = d
        }
      }
      if (!target) break
      seen.add(target)
      this.send('line', here(from), here(target), b.c)
      this.hit(target, b.damage * (b.id === 6 ? 0.82 ** (i + 1) : 0.6), b)
      from = target
    }
  }
  bullets(dt) {
    const p = this.p
    for (const b of this.shots) {
      const flight = b.mine ? dt : dt * (p.slow > 0 ? 0.44 : 1) * (this.veteran ? 1.2 : 1)
      if (b.flat && ((b.y < 0.46 && b.dy < 0) || (b.y > 1.69 && b.dy > 0))) b.dy = 0
      if (b.homing && (b.id !== 4 || b.age > 0.078)) {
        if (!b.target || b.target.hp <= 0) b.target = this.target(0, 4, b)
        if (b.target) {
          let a = heading(b, b.target)
          if (b.id === 4) {
            const prev = Math.atan2(b.dx, -b.dz)
            a = prev + clamp(delta(a, prev), -dt * 12, dt * 12)
          }
          const speed = b.id === 4 ? 27 : 23
          b.dx = Math.sin(a) * speed
          b.dz = -Math.cos(a) * speed
          b.dy = (b.target.y - b.y) * 7
        }
      }
      b.life -= flight
      b.age += flight
      const d = { x: b.dx * flight, y: b.dy * flight, z: b.dz * flight }
      const obstacle = worldHit(b, d, b.mine ? 0.038 : 0.078, this.covers, this.bounds)
      const candidates = []
      if (!b.mine) {
        const t = bodyHit(b, d, p, p.r + b.r * 0.68, p.lift - 0.08, p.lift + this.op.height + 0.04)
        if (t < obstacle) candidates.push({ t, e: p })
      } else
        for (const e of this.foes) {
          if (e.hp <= 0 || b.hit.has(e)) continue
          const t = bodyHit(b, d, e, e.r + 0.147, e.type === 5 ? 0.51 : 0, e.height + 0.09)
          if (t < obstacle) candidates.push({ t, e })
        }
      candidates.sort((a, b) => a.t - b.t)
      for (const { t, e } of candidates) {
        const point = { x: b.x + d.x * t, y: b.y + d.y * t, z: b.z + d.z * t }
        if (!b.mine) {
          this.hurt(b.damage, point)
          b.life = 0
          break
        }
        b.hit.add(e)
        if (b.id === 3) this.blast({ ...b, ...point })
        else {
          const crit = !e.core && !e.boss && !b.flat && point.y > e.height * 0.86
          this.hit(e, b.damage * (crit ? 1.72 : 1), b)
          if (crit) this.send('critical', e)
          this.send('spark', point, b.c, 6)
          if (b.id === 6 || this.mods.includes(5)) this.chainArc(e, b)
          if (b.id === 7 && !e.core && e.hp > 0) {
            e.burn = 1.48
            e.ember ??= 0
          }
        }
        if (![2, 5, 7].includes(b.id)) {
          b.life = 0
          break
        }
      }
      if (b.life === 0) continue
      const t = Math.min(1, obstacle)
      b.x += d.x * t
      b.y += d.y * t
      b.z += d.z * t
      if (b.bounces > 0 && obstacle <= 1 && b.life > 0) {
        this.ricochet(b)
        continue
      }
      if (obstacle <= 1 || b.life <= 0) {
        if (b.id === 3) this.blast(b)
        else {
          this.send('spark', b, b.c, 4)
          if (obstacle <= 1) this.send('sound', 'surface', b)
        }
        b.life = 0
      }
    }
    this.shots = this.shots.filter((b) => b.life > 0)
  }
  signature(e, dt) {
    const p = this.p
    e.special = (e.special ?? 1.6) - dt
    if (e.special <= 0) {
      e.special = e.hp < e.max * 0.5 ? 3.6 : 5
      this.send('sound', 'warn', e)
      if (e.type === 4) {
        this.rings.push({ ...here(e, 0.14), wait: 0.72, r: 0.82 })
        this.send('note', 'Shockwave  /  Jump', '#ffb147')
      } else if (e.type === 5) {
        e.spin = 9
        e.rot = heading(e, p)
        e.pulse = 0.53
        this.send('note', 'Spiral  /  Strafe', '#79eaff')
      } else {
        // Crossing stripes of delayed blasts leave four escape quadrants.
        for (let i = -3; i <= 3; i++)
          for (const axis of [0, 1]) {
            if (!i && axis) continue
            const x = p.x + (axis ? 0 : i * 2.68),
              z = p.z + (axis ? i * 2.68 : 0)
            if (!this.blocked(x, z)) {
              const wait = 1.23 + 0.075 * Math.abs(i)
              this.hazards.push({ x, z, y: 0.15, from: here(e), wait, total: wait, r: 1.56 })
            }
          }
        this.send('note', 'Crossfire  /  Move diagonally', '#ffbb71')
      }
      e.cd = Math.max(e.cd, 1.26)
    }
    if (e.spin > 0 && (e.pulse -= dt) <= 0) {
      e.pulse = 0.195
      e.spin--
      e.rot += 0.236
      for (let i = 0; i < 4; i++) this.shot(e, e.rot + (i * TAU) / 4, 6.36, 13, false, '#ff2164', -3)
    }
  }
  attack(e) {
    const p = this.p,
      t = e.type,
      a = heading(e, p),
      d = dist(e, p),
      s = 7.4 + this.room * 0.69
    e.cycle++
    if (t === 1) {
      e.lock = a
      e.windup = 0.267
      e.cd = 1.08
      e.fist = -e.fist || e.side
      this.send('sound', 'rush', e)
      return
    }
    if (t === 0) {
      e.aim = 0.38
      e.lock = a
      e.rise = 0
      e.burst = 2
      e.cd = rand(2.13, 2.87)
    } else if ((t === 2 || t === 4 || t === 6) && e.cycle % 3 === 1 && d > 2) {
      e.tele = 0.85
      e.lock = a
      e.cd = e.boss ? 2.27 : 3.1
    } else if (t === 3 || (e.boss && e.cycle % 3 === 0)) {
      for (let i = 0; i < (e.boss ? 4 : 1); i++) {
        let x = clamp(p.x + (i ? rand(-4, 4) : 0), -13, 13),
          z = clamp(p.z + (i ? rand(-4, 4) : 0), -9, 9)
        this.hazards.push({
          x,
          z,
          y: 0.17,
          from: here(e),
          total: 1.19 + i * 0.12,
          r: e.boss ? 2.46 : 1.96,
          wait: 1.19 + i * 0.12,
        })
      }
      e.cd = e.boss ? 1.44 : 2.43
    } else if (e.boss && e.cycle % 2 === 0) {
      const n = 11 + this.room * 3 + (e.hp < e.max * 0.5 ? 4 : 0)
      for (let i = 0; i < n; i++) this.shot(e, a + (i * TAU) / n, 6.4, 16, false, '#ff3a19', -3)
      e.cd = 1.48 - this.room * 0.15
    } else {
      const n = e.boss ? 2 : 1
      for (let k = -n; k <= n; k++) this.shot(e, a + k * 0.228, s + 1, 14)
      e.cd = e.boss ? 1.32 : 2.18
    }
    if (t !== 0) this.send('sound', e.tele ? 'warn' : 'enemy', e)
  }
  enemies(dt) {
    const p = this.p
    for (const e of this.foes) {
      if (e.hp <= 0 || e.core) continue
      const d = dist(e, p),
        t = e.type,
        contact = d < p.r + e.r + 0.036
      e.hit -= dt
      e.cd -= dt * (this.veteran ? 1.28 : 1)
      e.age += dt
      const oldX = e.x,
        oldZ = e.z
      e.a = heading(e, p)
      e.recoil = Math.max(0, e.recoil - dt * 6)
      e.stagger = Math.max(0, e.stagger - dt)
      if (e.aim > 0) {
        e.aim -= dt
        if (e.aim > 0.17) {
          e.lock = e.a
          // Jumping can evade a burst. Holding high ground still draws fire.
          e.rise = p.grounded && p.lift > 0 ? clamp((p.y - e.y) / Math.max(1, d), 0, 1) : 0
        }
        if (e.aim <= 0 && e.burst > 0) {
          this.shot(e, e.lock, 9.1 + this.room * 0.62, 10, false, '#ff3521', -1, e.rise)
          this.send('sound', 'enemy', e)
          e.recoil = 1
          if (--e.burst > 0) e.aim = 0.143
        }
      }
      if (e.boss && this.campaign) this.signature(e, dt)
      const flyer = t === 5
      if (flyer) e.y = e.homeY + Math.sin(e.age * 4) * 0.134
      if (e.stagger > 0) {
        e.windup = e.lunge = 0
      }
      if (e.windup > 0) {
        e.a = e.lock
        e.windup -= dt
        e.vx = e.vz = 0
        if (e.windup <= 0) {
          e.lunge = 0.181
          e.swung = false
        }
      } else if (e.lunge > 0) {
        e.a = e.lock
        e.lunge -= dt
        const k = clamp(e.lunge / 0.18, 0, 1)
        this.move(e, Math.sin(e.lock) * dt * k * 15, -Math.cos(e.lock) * dt * k * 15)
        if (
          !e.swung &&
          dist(p, e) < 1.24 &&
          p.lift < 1.09 &&
          Math.abs(delta(heading(e, p), e.lock)) < 1.44 &&
          this.clear(e, p)
        ) {
          this.hurt(16, e)
          e.swung = true
        }
      } else if (e.stagger > 0 || e.aim > 0) {
        if (e.aim > 0) e.a = e.lock
        e.vx *= 0.82
        e.vz *= 0.82
      } else if (e.tele > 0) {
        e.a = e.lock
        e.tele -= dt
        if (e.tele <= 0) e.charge = 0.49
      } else if (e.charge > 0) {
        e.a = e.lock
        e.charge -= dt
        if (this.move(e, Math.sin(e.a) * dt * 21, -Math.cos(e.a) * dt * 21) < dt * 8) e.charge = 0
      } else {
        const ranged = flyer || t === 0 || t === 3
        const los = this.clear(e, p) || (ranged && p.lift >= 1.24 && this.visible(e, p, 0.078))
        let advance = ranged && los ? clamp((d - (e.boss ? 7 : 6)) * 0.38, -0.7, 1) : contact ? 0 : 1
        let drift = ranged ? e.side * (0.39 + Math.sin(e.age * 1.58) * 0.45) : 0
        if (!los) {
          advance = 1
          drift = 0
        }
        if (p.ghost > 0) advance = -0.45
        let path = e.a
        if (!los) {
          if (e.waypoint && dist(e.waypoint, e) < 0.16) e.waypoint = null
          if (!e.waypoint) e.waypoint = this.steer(e, p, this.obstruction(e, p, 0.015))
          if (e.waypoint) path = heading(e, e.waypoint)
        } else e.waypoint = null
        const [x, z] = dir(path)
        let vx = x * advance - z * drift,
          vz = z * advance + x * drift
        // Steer around air handlers and crates instead of pressing into a corner.
        if (!e.waypoint && this.blocked(e.x + vx * 0.66, e.z + vz * 0.66, e.r)) {
          let turn = 0
          for (let j = 1; j <= 6 && !turn; j++)
            for (let s of [e.side, -e.side]) {
              const a = e.a + j * s * 0.437
              if (!this.blocked(e.x + Math.sin(a) * 0.67, e.z - Math.cos(a) * 0.67, e.r - 0.025)) {
                turn = a
                break
              }
            }
          if (turn) {
            vx = Math.sin(turn)
            vz = -Math.cos(turn)
          }
        }
        const sp = e.speed / Math.max(1, Math.hypot(vx, vz))
        const blend = 1 - Math.exp(-dt * (t === 1 ? 19 : 11))
        e.vx = lerp(e.vx, vx * sp, blend)
        e.vz = lerp(e.vz, vz * sp, blend)
        this.move(e, e.vx * dt, e.vz * dt)
        if (
          e.cd <= 0 &&
          (t !== 1 || d < 2.27) &&
          (los || t === 3 || e.boss) &&
          p.ghost <= 0 &&
          (t === 1 || e.boss || this.time >= this.nextBurst)
        ) {
          this.attack(e)
          if (t !== 1) this.nextBurst = this.time + 0.112
        }
      }
      if (e.kx || e.kz) {
        this.move(e, e.kx * dt, e.kz * dt)
        e.kx *= 0.87
        e.kz *= 0.87
      }
      if (contact && p.lift < e.height * 0.72) {
        if (!p.dash && d > 0.0001) {
          const overlap = Math.max(0, p.r + e.r - d),
            x = (p.x - e.x) / d,
            z = (p.z - e.z) / d
          const f = e.charge > 0 || e.boss ? 0.8 : 0.24
          this.move(p, x * overlap * f, z * overlap * f)
          this.move(e, -x * overlap * (1 - f), -z * overlap * (1 - f))
        }
        if (p.dash > 0 && !p.touched.has(e)) {
          p.touched.add(e)
          this.hit(e, 55)
        } else if (t !== 1) this.hurt(e.boss || t === 2 ? 24 : 13, e)
      }
      for (const other of this.foes) {
        if (other === e || other.core) continue
        const r = e.r + other.r + 0.064,
          x = e.x - other.x,
          z = e.z - other.z,
          d = Math.hypot(x, z)
        if (d > 0 && d < r) this.move(e, (x / d) * (r - d) * 0.078, (z / d) * (r - d) * 0.078)
      }
      e.facing += delta(e.a, e.facing) * (1 - Math.exp(-dt * 19))
      const moved = Math.hypot(e.x - oldX, e.z - oldZ)
      if (moved > 1e-4) {
        e.ax = (e.x - oldX) / moved
        e.az = (e.z - oldZ) / moved
      }
      e.gait += (clamp(moved / (dt * e.speed), 0, 1) - e.gait) * 0.18
      e.phase += (Math.min(moved, 0.06) * TAU) / (e.height * 1.6)
    }
    for (const o of this.rings) {
      o.wait -= dt
      if (o.wait > 0) continue
      o.r += dt * 8.2
      if (!o.passed && Math.abs(dist(o, p) - o.r) < 0.39) {
        o.passed = true
        if (p.lift < 0.48 && !p.dash) this.hurt(18, o)
      }
    }
    this.rings = this.rings.filter((o) => o.r < 31)
    for (let h of this.hazards) {
      h.wait -= dt
      if (h.wait <= 0) {
        this.send('boom', h, 1.52)
        if (dist(p, h) < h.r && (p.grounded || p.lift < 1.06)) this.hurt(25, h)
      }
    }
    this.hazards = this.hazards.filter((h) => h.wait > 0)
  }
  update(dt, input) {
    if (this.ended) return
    const p = this.p
    this.time += dt
    this.waveAge += dt
    if ((this.timer -= dt) <= 0) this.chain = 0
    for (const k of [
      'inv',
      'cd',
      'recover',
      'skill',
      'dash',
      'boost',
      'fort',
      'ghost',
      'spread',
      'wing',
      'wingCd',
      'slow',
    ])
      p[k] = Math.max(0, p[k] - dt)
    p.kick = Math.max(0, p.kick - dt * 8)
    p.since = (p.since || 0) + dt
    if (p.since > 4.35) p.shield = Math.min(p.shield + dt * 7, 40)
    updateMotion(this, dt, input)
    if (input.skill) {
      this.skill()
      input.skill = false
    }
    if (input.fire || input.auto) this.fire(input.auto, input.fps)
    if (p.wing > 0) {
      this.drone = {
        x: clamp(p.x + Math.cos(this.time * 3) * 1.51, -this.bounds.width + 0.1, this.bounds.width - 0.1),
        z: clamp(p.z + Math.sin(this.time * 3) * 1.51, this.bounds.front + 0.1, this.bounds.back - 0.1),
        y: p.y + 0.91,
      }
      const e = p.wingCd <= 0 && this.target(0, 4, this.drone)
      if (e && dist(this.drone, e) < 18) {
        p.wingCd = 0.21
        this.shot(
          this.drone,
          heading(this.drone, e),
          42,
          18,
          true,
          '#c1ff4a',
          -4,
          (e.y - this.drone.y) / Math.max(0.5, dist(this.drone, e)),
          19,
        )
      }
    } else this.drone = null
    for (const e of this.foes)
      if (e.burn > 0 && e.hp > 0) {
        e.burn -= dt
        e.ember -= dt
        if (e.ember <= 0) {
          e.ember = 0.24
          this.hit(e, 6)
          this.send('spark', here(e), '#ff7021', 3)
        }
      }
    for (const e of this.pending.slice()) {
      e.wait -= dt
      if (e.wait <= 0) this.materialize(e)
    }
    this.pending = this.pending.filter((e) => e.wait > 0)
    this.enemies(p.slow > 0 ? dt * 0.44 : dt)
    this.bullets(dt)
    this.foes = this.foes.filter((e) => e.hp > 0)
    for (let item of this.items) {
      item.life -= dt
      const d = dist(p, item)
      if (d < 3.7 && d > 1.42 && this.clear(item, p)) {
        item.x += (p.x - item.x) * dt * 5
        item.z += (p.z - item.z) * dt * 5
      }
      if (d < 1.42) {
        this.collect(item.kind)
        item.life = 0
      }
    }
    this.items = this.items.filter((o) => o.life > 0)
    if (p.hp <= 0) {
      this.end(false)
      return
    }
    if (this.route) {
      const done = this.route.tick(this, dt)
      if (p.hp <= 0) {
        this.end(false)
        return
      }
      if (done) {
        this.score += this.wave * 100 + Math.max(0, Math.ceil(36 - this.waveAge)) * 25
        this.nextRoom()
      }
      return
    }
    if (!this.pending.length && !this.foes.length) {
      if (!this.hold) {
        this.hold = 1.85
        this.shots = []
        this.hazards = []
        this.rings = []
        this.send('sound', 'heal')
        this.send(
          'title',
          this.wave % 3 === 0 ? 'Sector clear' : 'Wave clear',
          '+' + this.wave * 100 + '  BONUS',
        )
        this.score += this.wave * 100
      }
      this.hold -= dt
      if (this.hold <= 0) {
        if (this.wave === 9) this.end(true)
        else if (this.wave % 3 === 0) {
          const choices = mods.map((_, i) => i).filter((i) => !this.mods.includes(i))
          const picks = Array.from(
            { length: 3 },
            () => choices.splice(Math.floor(rand(0, choices.length)), 1)[0],
          )
          this.send('upgrade', picks)
        } else this.begin()
      }
    }
  }
  upgrade(i) {
    this.mods.push(i)
    if (i === 4) {
      this.p.max += 50
      this.p.hp = this.p.max
    }
    this.nextRoom()
  }
  end(win) {
    this.ended = true
    this.send('end', win)
  }
}
