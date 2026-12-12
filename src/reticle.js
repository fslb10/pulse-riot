import { clamp, dist, TAU } from './config.js'

// The aiming plane is the same one the mouse ray intersects. The small pointer
// stays attached to the operative even when the cursor is off the playing field.
const ink = '#03131e',
  white = '#f6ffff',
  cyan = '#39fff1',
  gold = '#ffba37'
function outline(c, style, width = 2) {
  c.strokeStyle = ink
  c.lineWidth = width + 2.6
  c.stroke()
  c.strokeStyle = style
  c.lineWidth = width
  c.stroke()
}
function dot(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fillStyle = color
  c.fill()
  c.strokeStyle = ink
  c.lineWidth = 1.65
  c.stroke()
}
export function reticle(hud, game, view, opt, control) {
  const { p } = game,
    { c, w, h } = hud,
    { fps } = opt
  const size = (opt.reticle / 100) * clamp(h / 707, 0.93, 1.49)
  const assisted = control.assist || control.touch
  const dx = Math.sin(p.angle),
    dz = -Math.cos(p.angle)
  let x = w / 2,
    y = h / 2
  c.save()
  c.shadowBlur = 0
  c.globalAlpha = 1
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (!fps) {
    const point = (d) => view.project({ x: p.x + dx * d, y: 1.34, z: p.z + dz * d })
    const start = point(0),
      end = point(5.5)
    const a = Math.atan2(end.y - start.y, end.x - start.x)
    const sx = Math.cos(a),
      sy = Math.sin(a)
    const range = Math.min(
      (w * 0.5 - Math.sign(sx) * (start.x - w * 0.5) - 24 * size) / Math.max(0.001, Math.abs(sx)),
      (h * 0.5 - Math.sign(sy) * (start.y - h * 0.5) - 24 * size) / Math.max(0.001, Math.abs(sy)),
    )
    const span = Math.min(Math.hypot(end.x - start.x, end.y - start.y), Math.max(0, range))
    x = assisted ? start.x + sx * span : control.mx
    y = assisted ? start.y + sy * span : control.my
    const reach = Math.hypot(x - start.x, y - start.y)
    const pivot = view.project(p, p.lift + game.op.height * 0.54)
    const n = clamp(Math.hypot(end.x - start.x, end.y - start.y) * 0.22, 22 * size, 64 * size)
    if (opt.guide && reach > n + 36 * size) {
      const line = reach - 29 * size
      c.save()
      c.translate(start.x, start.y)
      c.rotate(a)
      c.beginPath()
      c.moveTo(n + 8, 0)
      c.lineTo(line, 0)
      c.setLineDash([5.4 * size, 7.2 * size])
      c.globalAlpha = 0.79
      c.lineWidth = 3.2 * size
      c.strokeStyle = '#051622ad'
      c.stroke()
      c.lineWidth = 1.66 * size
      c.strokeStyle = '#79fff8'
      c.stroke()
      c.restore()
    }
    // A compass wedge on the physical avatar is visible even with the line off.
    c.save()
    c.translate(pivot.x, pivot.y)
    c.rotate(a)
    c.translate(n, 0)
    c.scale(size, size)
    c.beginPath()
    c.moveTo(7, 0)
    c.lineTo(-6, -7)
    c.lineTo(-3, 0)
    c.lineTo(-6, 7)
    c.closePath()
    c.strokeStyle = ink
    c.lineWidth = 3
    c.stroke()
    c.fillStyle = cyan
    c.fill()
    c.restore()
  }
  // In first person only signal a target that the current sightline intersects.
  const target = game.target(p.angle, 0.014, fps ? { x: p.x, y: p.y + 0.149, z: p.z } : p)
  let focus = !!target
  if (focus && fps) {
    const d = dist(p, target),
      height = p.y + 0.149 + Math.tan(p.pitch) * d
    focus = height >= 0 && height <= target.height
  }
  const accent = hud.crit > 0 ? gold : focus ? '#ff7550' : cyan
  c.translate(x, y)
  c.scale(size, size)
  const kick = p.kick * p.kick
  const radius = [10, 16, 7, 13, 14, 9, 8, 18][p.gun] + kick * [2, 5, 2, 4, 4, 3, 2, 3][p.gun]
  // Black keylines preserve the sight against white flashes, dark steel and sky.
  c.beginPath()
  for (let j = 0; j < 4; j++) {
    const b = j * Math.PI * 0.5
    c.moveTo(Math.cos(b) * radius, Math.sin(b) * radius)
    c.lineTo(Math.cos(b) * (radius + 8), Math.sin(b) * (radius + 8))
  }
  outline(c, white, 2.45)
  for (let j = 0; j < 4; j++) {
    c.rotate(Math.PI / 2)
    c.beginPath()
    if (p.gun === 2) {
      c.moveTo(radius + 12, -3)
      c.lineTo(radius + 12, 3)
    } else if (hud.hit <= 0 || hud.kill > 0) {
      const arc = p.gun === 1 || p.gun === 7 ? 0.49 : 0.28
      c.arc(0, 0, radius + 3.5, 0.785 - arc, 0.785 + arc)
    }
    outline(c, accent, 2)
  }
  dot(c, 0, 0, p.gun === 2 ? 1.85 : 2.65, white)
  if (hud.hit > 0 || hud.kill > 0) {
    const kill = hud.kill > 0,
      k = kill ? hud.kill / 0.215 : hud.hit / 0.12
    const r = kill ? 14 + 7 * (1 - k) : 5 + 3 * (1 - k)
    c.globalAlpha = Math.min(1, k * 3.2)
    c.beginPath()
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.moveTo(r, r)
      c.lineTo(r + (kill ? 6 : 3), r + (kill ? 6 : 3))
    }
    outline(c, hud.crit > 0 ? gold : kill ? '#ff683e' : white, kill ? 3 : 2)
  }
  c.restore()
}
