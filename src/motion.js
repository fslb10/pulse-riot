import { X, Z, clamp, TAU } from './config.js'
export const roof = (box) => (box[4] ? 1.25 : 2.08)
const sq = (n) => n * n
export const nearBox = (p, b) =>
  sq(Math.max(0, Math.abs(p.x - b[0]) - b[2] / 2)) + sq(Math.max(0, Math.abs(p.z - b[1]) - b[3] / 2)) <
  sq(p.r - 0.001)
// Short, bounded displacements. Remove only inward motion at a contact.
// Round corners use the actual closest point on the box rather than its expanded square.
export function slide(p, dx, dz, boxes, bounds) {
  const { width = X, front = -Z, back = Z } = bounds || {}
  const ox = p.x,
    oz = p.z,
    r = p.r,
    n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.33)))
  let sx = dx / n,
    sz = dz / n
  function contact(nx, nz, d) {
    p.x += nx * d
    p.z += nz * d
    const inwards = Math.min(0, sx * nx + sz * nz)
    sx -= inwards * nx
    sz -= inwards * nz
    if (p.vx != null) {
      const lost = Math.min(0, p.vx * nx + p.vz * nz)
      p.vx -= lost * nx
      p.vz -= lost * nz
    }
  }
  for (let i = 0; i < n; i++) {
    p.x += sx
    p.z += sz
    if (Math.abs(p.x) > width - r) contact(-Math.sign(p.x), 0, Math.abs(p.x) - width + r)
    if (p.z < front + r) contact(0, 1, front + r - p.z)
    if (p.z > back - r) contact(0, -1, p.z - back + r)
    for (const b of boxes) {
      const [x, z, w, h] = b,
        u = p.x - x,
        v = p.z - z
      if (Math.abs(u) >= w * 0.5 + r || Math.abs(v) >= h * 0.5 + r || p.lift >= roof(b) - 0.0001) continue
      const rx = u - clamp(u, -w * 0.5, w * 0.5),
        rz = v - clamp(v, -h * 0.5, h * 0.5),
        d = Math.hypot(rx, rz)
      if (d >= r) continue
      if (d > 1e-6) contact(rx / d, rz / d, r - d)
      else if (w * 0.5 - Math.abs(u) < h * 0.5 - Math.abs(v))
        contact(Math.sign(u) || 1, 0, w * 0.5 - Math.abs(u) + r)
      else contact(0, Math.sign(v) || 1, h * 0.5 - Math.abs(v) + r)
    }
  }
  return Math.hypot(p.x - ox, p.z - oz)
}
export function initMotion(p) {
  Object.assign(p, {
    lift: 0,
    vy: 0,
    grounded: true,
    grace: 0.09,
    buffer: 0,
    dashBuffer: 0,
    speed: 0,
    phase: 0,
    pace: 0,
    land: 0,
    ax: 0,
    az: 0,
    bumpX: 0,
    bumpZ: 0,
    stride: 0,
    airTime: 0,
    leanX: 0,
    leanZ: 0,
    aimYaw: 0,
  })
}
export const dashDuration = 0.2
export function updateMotion(game, dt, input) {
  const { p, op, covers } = game
  let { x, z } = input
  const len = Math.hypot(x, z),
    speed = op.speed
  if (len > 1) {
    x /= len
    z /= len
  }
  if (input.dash) {
    p.dashBuffer = 0.112
    input.dash = false
  }
  if (input.jump) {
    p.buffer = 0.125
    input.jump = false
  }
  if (p.dashBuffer > 0 && p.recover <= 0) {
    game.dash(x, z)
    p.dashBuffer = 0
  }
  p.dashBuffer -= dt
  if (p.buffer > 0 && p.grace > 0 && !p.dash) {
    p.vy = 10.3
    p.buffer = 0
    p.grounded = false
    p.grace = 0
    p.land = 0
    game.send('sound', 'jump')
  }
  p.buffer -= dt
  p.land = Math.max(0, p.land - dt * 5.5)
  const floor = p.lift
  p.vy -= dt * 30
  let newY = p.lift + p.vy * dt
  if (!game.route && game.room === 1 && newY > 4.11 - op.height) {
    newY = 4.11 - op.height
    p.vy = 0
  }
  const ox = p.x,
    oz = p.z
  if (newY > p.lift) p.lift = newY
  const braking = !len,
    opposite = x * p.vx + z * p.vz < 0
  const acceleration = (braking ? 26 : opposite ? 28 : 17.8) * speed * (p.grounded ? 1 : 0.63)
  const ax = x * speed - p.vx,
    az = z * speed - p.vz,
    k = Math.min(1, (dt * acceleration) / Math.max(0.0001, Math.hypot(ax, az)))
  p.vx += ax * k
  p.vz += az * k
  let vx = p.vx,
    vz = p.vz
  if (p.dash > 0) {
    const u = 1 - p.dash / dashDuration
    const power = (1 - u) * (1 - u) * (1 + 2 * u),
      boost = power * 46
    vx = boost * p.dx + (1 - power) * vx
    vz = boost * p.dz + (1 - power) * vz
    if (u < 0.68) game.send('spark', { x: p.x, y: floor + 0.42, z: p.z }, op.c, 1)
  }
  const travel = slide(p, (vx + p.bumpX) * dt, (vz + p.bumpZ) * dt, covers, game.bounds)
  p.bumpX *= Math.exp(-18 * dt)
  p.bumpZ *= Math.exp(-18 * dt)
  let support = 0
  for (const b of covers) if (floor >= roof(b) - 0.0001 && nearBox(p, b)) support = Math.max(support, roof(b))
  if (newY <= support && p.vy < 0) {
    if (!p.grounded && p.vy < -3) {
      p.land = clamp(-p.vy / 10, 0, 1)
      game.send('land', p)
    }
    newY = support
    p.vy = 0
    p.grounded = true
    p.grace = 0.095
    p.airTime = 0
  } else {
    p.grounded = false
    p.grace -= dt
    p.airTime += dt
  }
  p.lift = newY
  p.y = op.height * 0.74 + newY
  const v = travel / dt
  p.speed = Math.min(1, v / speed)
  const blend = 1 - Math.exp(-dt * 24)
  p.pace += (p.speed - p.pace) * blend
  p.leanX += ((p.x - ox) / dt / speed - p.leanX) * blend
  p.leanZ += ((p.z - oz) / dt / speed - p.leanZ) * blend
  if (v > 0.05) {
    p.ax = (p.x - ox) / travel
    p.az = (p.z - oz) / travel
  }
  if (p.grounded && !p.dash) {
    const old = p.phase
    p.phase += (travel * TAU) / (op.height * 1.98)
    if (Math.floor((old + 0.8) / Math.PI) !== Math.floor((p.phase + 0.8) / Math.PI) && p.speed > 0.4)
      game.send('step', p)
  }
  p.aimYaw +=
    Math.atan2(Math.sin(p.angle - p.aimYaw), Math.cos(p.angle - p.aimYaw)) * (1 - Math.exp(-dt * 32))
}
// Ray segment clipped against a finite, vertical cylinder. Return entry fraction.
export function bodyHit(a, d, o, r, bottom, top) {
  const x = a.x - o.x,
    z = a.z - o.z,
    A = d.x * d.x + d.z * d.z,
    b = d.x * x + d.z * z,
    c = x * x + z * z - r * r
  const disc = b * b - A * c
  if (disc < 0 || (A === 0 && c > 0)) return Infinity
  let lo = A ? Math.max(0, (-b - Math.sqrt(disc)) / A) : 0,
    hi = A ? Math.min(1, (-b + Math.sqrt(disc)) / A) : 1
  if (d.y === 0) {
    if (a.y < bottom || a.y > top) return Infinity
  } else {
    const l = (bottom - a.y) / d.y,
      h = (top - a.y) / d.y
    lo = Math.max(lo, Math.min(l, h))
    hi = Math.min(hi, Math.max(l, h))
  }
  return lo <= hi ? lo : Infinity
}
export function worldHit(a, d, r, boxes, bounds) {
  const { width = X, front = -Z, back = Z } = bounds || {}
  let first = Infinity
  const bound = (q, v, l, h) => (v > 0 ? (h - q) / v : v < 0 ? (l - q) / v : Infinity)
  const edge = Math.min(
    bound(a.x, d.x, -width + r, width - r),
    bound(a.z, d.z, front + r, back - r),
    bound(a.y, d.y, r, 8),
  )
  if (edge <= 1) first = Math.max(0, edge)
  for (const box of boxes) {
    const [x, z, w, h] = box
    const dx = d.x || 1e-9,
      dz = d.z || 1e-9,
      dy = d.y || 1e-9
    const l = (x - w / 2 - r - a.x) / dx,
      u = (x + w / 2 + r - a.x) / dx,
      b = (z - h / 2 - r - a.z) / dz,
      f = (z + h / 2 + r - a.z) / dz
    const top = (roof(box) + r - a.y) / dy
    const enter = Math.max(0, Math.min(l, u), Math.min(b, f), dy < 0 ? top : 0)
    const exit = Math.min(1, Math.max(l, u), Math.max(b, f), dy > 0 ? top : 1)
    if (enter <= exit && enter < first) first = enter
  }
  return first
}
