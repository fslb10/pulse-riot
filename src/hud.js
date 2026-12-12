import { reticle } from './reticle.js'
import { ico, $, num, face, skillIcon } from './interface.js'
import { clamp, rand, TAU, guns, drops } from './config.js'
export class Hud {
  constructor(el) {
    this.canvas = el
    this.c = el.getContext('2d')
    this.embers = Array.from({ length: 58 }, () => [Math.random(), Math.random(), rand(0.48, 1.7)])
    this.reset()
  }
  reset() {
    this.hurt = 0
    this.hit = 0
    this.crit = 0
    this.kill = 0
    this.points = []
    this.title = null
    this.note = null
    this.last = ''
  }
  resize(software = false) {
    if (software && !this.software) {
      // Keep the 2D overlay off the software WebGL command queue.
      const overlay = this.canvas.cloneNode(false)
      this.canvas.replaceWith(overlay)
      this.canvas = overlay
      this.c = overlay.getContext('2d', { willReadFrequently: true })
      this.software = true
    }
    this.w = innerWidth
    this.h = innerHeight
    this.u = Math.max(0.64, Math.min(innerWidth / 1440, innerHeight / 810))
    const d = Math.min(
      1.75,
      devicePixelRatio,
      Math.sqrt((software ? 960 * 540 : 2560 * 1440) / (this.w * this.h)),
    )
    this.canvas.width = this.w * d
    this.canvas.height = this.h * d
    this.c.scale(d, d)
  }
  text(str, x, y, size, col = '#ffffff', style = 'italic 800', font = 'Display') {
    const c = this.c
    c.textAlign = 'center'
    c.fillStyle = col
    c.font = style + ' ' + size * this.u + 'px ' + font
    c.fillText(String(str).toUpperCase(), x, y)
  }
  menu(t) {
    const { c, w, h, u } = this
    c.clearRect(0, 0, w, h)
    for (let [x, y, r] of this.embers) {
      const a = ((x + t * 0.012 * r) % 1) * w,
        b = ((y + 100 - t * 0.057 * r) % 1) * h
      c.globalAlpha = Math.max(0, Math.sin(t * r * 1.68 + x * 71) * 0.85)
      c.shadowBlur = 7
      c.shadowColor = '#ff5100'
      c.strokeStyle = '#ff9028'
      c.lineWidth = r * u
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(a + 2.3 * r * u, b - 2.7 * r * u)
      c.stroke()
    }
    c.shadowBlur = 0
    c.globalAlpha = 1
  }
  bars(run, touch) {
    const p = run.p,
      g = guns[p.gun],
      n = num(run.wave)
    const state = [run.id, p.gun, Math.ceil(p.hp), Math.ceil(p.shield), p.max, touch].join()
    if (state !== this.last) {
      this.last = state
      $('#vitals .face').outerHTML = face(run.id)
      $('#bars').innerHTML = [
        ['HP', p.hp, p.max, p.hp < 35 ? '#ff6239' : '#62ffdb'],
        ['SH', p.shield, 40, '#77caff'],
      ]
        .map(
          ([label, val, max, c]) =>
            `<div class="bar" style="--c:${c};--n:${(val / max) * 100}%"><span>${label}</span><i></i><b>${Math.ceil(val)}</b></div>`,
        )
        .join('')
    }
    const loadout = [run.id, p.gun, touch].join()
    if (loadout !== this.gear) {
      this.gear = loadout
      $('#gear').innerHTML =
        `<button class="gun" style="--c:${g.c}" data-go="cycle"><small>${touch ? '↻' : p.gun + 1 + ' / E'}</small>${ico(g.icon)}${g.name}</button>` +
        [
          ['jump', 'Shift', 'jump', 0, 1, 'Jump'],
          ['dash', 'Space', 'fast', p.recover, run.dashTime, 'Dash'],
          ['skill', 'Q', skillIcon[run.id], p.skill, run.skillTime, run.op.special.split(' ')[0]],
        ]
          .map(
            ([id, key, i, left, dur, name]) =>
              `<button data-go="${id}" style="--n:${100 - (left / dur) * 100}%;color:${left ? '#8cb6c3' : 'var(--cyan)'}"><small>${touch ? '' : key}</small>${ico(i)}${left ? left.toFixed(1) : name}</button>`,
          )
          .join('')
    }
    for (const [id, left, dur, label] of [
      ['dash', p.recover, run.dashTime, 'Dash'],
      ['skill', p.skill, run.skillTime, run.op.special.split(' ')[0]],
    ]) {
      const key = left > 0 ? Math.max(0.1, Math.ceil(left * 10) * 0.1).toFixed(1) : label
      const button = $('#gear [data-go=' + id + ']')
      if (button.lastChild.textContent !== key) {
        button.lastChild.textContent = key
        button.style.setProperty('--n', 100 - (left / dur) * 100 + '%')
        button.style.color = left ? '#8cb6c3' : 'var(--cyan)'
      }
    }
    if ($('#room').textContent !== run.zone.name) $('#room').textContent = run.zone.name
    if ($('#wave').dataset.n !== n) {
      $('#wave').dataset.n = n
      $('#wave').innerHTML = n + '<small> / 09</small>'
    }
    const score = 'SCORE ' + num(run.score, 7)
    if ($('#score').textContent !== score) $('#score').textContent = score
    const boss = run.foes.find((e) => e.boss)
    $('#boss').hidden = !boss
    if (!boss && $('#boss b').textContent) $('#boss b').textContent = ''
    if (boss) {
      $('#boss b').textContent = run.zone.boss + '   /   ' + Math.ceil((100 * boss.hp) / boss.max) + '%'
      $('#boss i').style.setProperty('--n', (100 * boss.hp) / boss.max + '%')
    }
  }
  draw(run, view, opt, control, dt) {
    const { w, h, u, c } = this,
      p = run.p,
      fps = opt.fps,
      touch = control.touch
    this.bars(run, touch)
    c.clearRect(0, 0, w, h)
    c.save()
    if (!this.software || this.hurt > 0 || p.fort > 0 || p.ghost > 0) {
      const grad = c.createRadialGradient(
        w * 0.5,
        h * 0.5,
        h * 0.33,
        w * 0.5,
        h * 0.5,
        Math.hypot(w, h) * 0.55,
      )
      grad.addColorStop(0, 'transparent')
      grad.addColorStop(
        1,
        this.hurt > 0
          ? 'rgba(255,33,7,' + this.hurt * 0.98 + ')'
          : p.fort > 0
            ? '#ffaa274f'
            : p.ghost > 0
              ? '#ac5bff47'
              : '#00091666',
      )
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
    }
    this.hurt = Math.max(0, this.hurt - dt * 1.49)
    this.hit -= dt
    this.crit -= dt
    this.kill -= dt
    if (fps && p.kick > 0.5) {
      const x = w * 0.5 + Math.min(1, w / h) * h * 0.115,
        y = h * 0.669,
        r = 53 * u * p.kick
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#ffffffdb')
      g.addColorStop(0.29, guns[p.gun].c + '9b')
      g.addColorStop(1, guns[p.gun].c + '00')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const route = run.route
    const center = route ? p.z - 4 : 0
    const mx = w - 86 * u,
      my = 120 * u,
      s = 4.25 * u
    c.fillStyle = '#03141cd9'
    c.fillRect(mx - 15 * s, my - 11 * s, 30 * s, 22 * s)
    c.strokeStyle = '#9cdedf8c'
    c.strokeRect(mx - 14 * s, my - 10 * s, 28 * s, 20 * s)
    c.save()
    c.beginPath()
    c.rect(mx - 14 * s, my - 10 * s, 28 * s, 20 * s)
    c.clip()
    if (route) {
      const width = run.bounds.width
      for (let sign of [-1, 1]) {
        c.fillStyle = '#689795'
        c.fillRect(mx + sign * width * s, my - 10 * s, 1.5 * u, 20 * s)
      }
      c.fillStyle = route.core.hp > 0 ? '#ff9d47' : '#6affb3'
      c.fillRect(mx - width * s, my + (route.z - center) * s, 2 * width * s, 2 * u)
      for (let b of route.beams) {
        c.fillStyle = '#ff364c'
        c.fillRect(mx - width * s, my + (b.z - center) * s, 2 * width * s, 2 * u)
      }
    }
    for (const item of run.items) {
      c.fillStyle = drops[item.kind].c
      c.fillRect(mx + item.x * s - 2 * u, my + (item.z - center) * s - 2 * u, 4 * u, 4 * u)
    }
    for (let [x, z, a, b] of run.covers) {
      c.fillStyle = '#486673'
      c.fillRect(mx + (x - a / 2) * s, my + (z - center - b / 2) * s, a * s, b * s)
    }
    for (let e of run.foes) {
      const r = (e.boss ? 5 : 2.4) * u
      c.fillStyle = e.core ? '#ffb629' : '#ff5440'
      c.fillRect(mx + e.x * s - r, my + (e.z - center) * s - r, r * 2, r * 2)
    }
    c.restore()
    for (const e of run.foes) {
      if (e.core) continue
      const projection = view.project(e)
      if (!projection.visible) {
        const dx = e.x - p.x,
          dz = e.z - p.z,
          near = Math.hypot(dx, dz) < 5
        let ang = Math.atan2(dx, -dz) - (fps ? p.angle : 0),
          rx = Math.sin(ang),
          ry = -Math.cos(ang)
        const scale = Math.min(
          (w * 0.5 - 24 * u) / (Math.abs(rx) || 0.001),
          (h * 0.5 - 75 * u) / (Math.abs(ry) || 0.001),
        )
        c.save()
        c.translate(w * 0.5 + scale * rx, h * 0.5 + scale * ry)
        c.rotate(ang)
        c.scale(u, u)
        c.beginPath()
        c.moveTo(0, -10)
        c.lineTo(8, 6)
        c.lineTo(0, 3)
        c.lineTo(-8, 6)
        c.closePath()
        c.fillStyle = near ? '#ff4c28' : '#ff8266ac'
        c.strokeStyle = '#210f17aa'
        c.lineWidth = 2
        c.stroke()
        c.fill()
        c.restore()
      }
      if (e.hp < e.max && !e.boss) {
        const b = view.project(e, e.height + 0.196)
        if (b.visible) {
          const l = u * (fps ? 62 : 34)
          c.fillStyle = '#110c0a'
          c.fillRect(b.x - l * 0.5 - 1, b.y - 1, l + 2, 5 * u)
          c.fillStyle = '#ff4545'
          c.fillRect(b.x - l * 0.5, b.y, (l * e.hp) / e.max, 3 * u)
        }
      }
    }
    c.save()
    c.translate(mx + p.x * s, my + (p.z - center) * s)
    c.rotate(p.angle)
    c.beginPath()
    c.moveTo(0, -7 * u)
    c.lineTo(5 * u, 5 * u)
    c.lineTo(0, 3 * u)
    c.lineTo(-5 * u, 5 * u)
    c.closePath()
    c.fillStyle = '#59ffff'
    c.fill()
    c.restore()
    c.shadowColor = '#00121c'
    c.shadowBlur = this.software ? 0 : 6
    for (const item of run.items) {
      const d = drops[item.kind],
        pt = view.project(item, 1.39)
      if (!pt.visible || (item.life < 2 && ((item.life * 6) | 0) % 2 === 0)) continue
      c.fillStyle = '#06151cea'
      c.beginPath()
      c.arc(pt.x, pt.y, 12 * u, 0, TAU)
      c.fill()
      c.strokeStyle = d.c
      c.lineWidth = 1.65 * u
      c.stroke()
      this.text(d.symbol, pt.x, pt.y + 6 * u, 17, d.c, '700', 'Tech')
    }
    if (route) {
      const o = route.core,
        closed = o.hp > 0,
        tint = closed ? '#ffbd57' : '#72ffcc'
      const distance = Math.ceil(
        closed ? Math.hypot(p.x - o.x, p.z - o.z) : Math.max(0, p.z - route.z + 0.64),
      )
      const a = Math.atan2(closed ? o.x - p.x : 0, Math.max(0.1, p.z - route.z)) - (fps ? p.angle : 0)
      const pt = view.project(o, 2.94)
      const size = Math.min(w / 520, clamp(h / 760, 0.75, 1.32))
      if (!this.title || h > 500) {
        c.save()
        c.translate(145 * size, (opt.showPerf ? 134 : 102) * size)
        c.scale(size, size)
        c.fillStyle = '#071b22e9'
        c.fillRect(-124, -20, 248, 37)
        this.text(
          route.objective + '  ' + (route.gate + 1) + '/3    ' + distance + ' m',
          11,
          4,
          14 / u,
          tint,
          '700',
          'Tech',
        )
        c.translate(-104, -1)
        c.rotate(a)
        c.beginPath()
        c.moveTo(0, -10)
        c.lineTo(7, 6)
        c.lineTo(0, 3)
        c.lineTo(-7, 6)
        c.closePath()
        c.fillStyle = tint
        c.fill()
        c.restore()
      }
      if (pt.visible && closed) {
        c.fillStyle = '#110a0d'
        c.fillRect(pt.x - 39 * u, pt.y - 2 * u, 78 * u, 8 * u)
        c.fillStyle = tint
        c.fillRect(pt.x - 38 * u, pt.y - u, (76 * u * o.hp) / o.max, 6 * u)
      }
      if (route.beams.some((b) => p.z - b.z < 6.5 && p.z > b.z))
        this.text('JUMP  /  DASH', w * 0.5, h * 0.69, 24, '#ff8855')
      if (route.vents.some((o) => o.phase > 1.7 && Math.hypot(p.x - o.x, p.z - o.z) < o.r))
        this.text('FROST  /  JUMP', w * 0.5, h * 0.69, 22, '#89eeff')
    } else if (!this.title && !run.hold && run.wave % 3 !== 0)
      this.text(
        run.pending.length +
          run.foes.length +
          ' HOSTILE' +
          (run.pending.length + run.foes.length === 1 ? '' : 'S'),
        w * 0.5,
        38 * u,
        15,
        '#ffdf9d',
        '700',
        'Tech',
      )
    if (run.chain > 1 && run.timer > 0) {
      this.text('×' + run.chain + '  Chain', 88 * u, h * 0.46, 26, '#ffbe4b')
      c.fillStyle = '#ffb348'
      c.fillRect(33 * u, h * 0.46 + 10 * u, (110 * u * run.timer) / 2.85, 3 * u)
    }
    for (let q of this.points) {
      const b = view.project(q.o, q.o.y + 1.5 - q.life)
      q.life -= dt
      if (b.visible) {
        c.globalAlpha = clamp(q.life * 3, 0, 1)
        this.text('+' + q.n, b.x, b.y, 19, '#fff0ab')
      }
    }
    this.points = this.points.filter((q) => q.life > 0)
    c.globalAlpha = 1
    if (this.title) {
      const q = this.title
      q.life -= dt
      c.globalAlpha = clamp(q.life * 3, 0, 1)
      const ty = h * (fps ? 0.19 : 0.155)
      this.text(q.sub, w / 2, ty, 15, '#affff9', '700', 'Tech')
      this.text(q.name, w / 2, ty + 43 * u, 42, '#ffcf79')
      if (q.life < 0) this.title = null
      c.globalAlpha = 1
    }
    if (this.note) {
      this.note.life -= dt
      this.text(this.note.name, w * 0.5, h * 0.816, 25, this.note.col)
      if (this.note.life <= 0) this.note = null
    } else if (p.ghost + p.fort > 0)
      this.text(p.fort ? 'Fortress' : 'Ghost', w * 0.5, h * 0.845, 22, '#ffcd73')
    let badges = 0
    for (const d of drops)
      if (d.key && p[d.key] > 0) {
        const y = h - (touch ? (w < h ? 315 : 214) : 105) * u - 26 * u * badges++
        c.fillStyle = '#021922e6'
        c.fillRect(21 * u, y - 18 * u, 133 * u, 23 * u)
        c.fillStyle = d.c
        c.fillRect(21 * u, y + 5 * u, (133 * u * p[d.key]) / d.time, 2 * u)
        this.text(
          d.name + '  ' + Math.ceil(p[d.key]) + (d.key === 'guard' ? '×' : 's'),
          87 * u,
          y,
          14,
          d.c,
          '700',
          'Tech',
        )
      }
    if (this.impact && this.hurt > 0 && fps) {
      const a = Math.atan2(this.impact.x - p.x, p.z - this.impact.z) - p.angle
      c.save()
      c.translate(w / 2, h / 2)
      c.rotate(a)
      c.globalAlpha = this.hurt
      c.strokeStyle = '#ff3920'
      c.lineWidth = 7 * u
      c.beginPath()
      c.arc(0, 0, 116 * u, -1.98, -1.16)
      c.stroke()
      c.restore()
    }
    if (fps && run.hazards.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.r))
      this.text('DODGE', w * 0.5, h * 0.68, 31, '#ff532a')
    if (run.rings.some((o) => !o.passed && Math.abs(o.r - Math.hypot(o.x - p.x, o.z - p.z)) < 4.7))
      this.text('JUMP', w * 0.5, h * 0.68, 27, '#ff9555')
    reticle(this, run, view, opt, control)
    c.restore()
  }
}
