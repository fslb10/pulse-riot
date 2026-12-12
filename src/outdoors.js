import { cutout } from './arena.js'
import * as T from 'three'
import { group, box, rod, cyl, ball, ring, pack, gray, steel, dark, black, simple } from './mesh.js'
import { routes, gates, sockets } from './routes.js'
import { TAU } from './config.js'

// Landscape meshes and tiled textures are made once per chapter.
function randomSequence(n) {
  return (a = 0, b = 1) => a + (b - a) * ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296)
}
function canvasTexture(w, h, paint) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d'), w, h)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = simple ? 1 : 4
  return map
}
function road(id, rand) {
  return canvasTexture(768, 1024, (c, w, h) => {
    function rect(x, y, dx, dy, color) {
      c.fillStyle = color
      c.fillRect(x, y, dx, dy)
    }
    rect(0, 0, w, h, ['#172820', '#284055', '#181824'][id])
    const color = ['#928877', '#90b0c5', '#635857'][id],
      accent = ['#ffca55', '#86fcff', '#ff8720'][id]
    const n = id === 0 ? 26 : 10
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 6; j++) {
        const y = (i * h) / n,
          x = j * 128
        rect(x + 1, y + 1, 126, h / n - 2, color)
        rect(x + 1, y + 1, 126, 1.6, '#ffffff73')
        rect(x + 1, y + 1, 126, h / n - 2, 'rgba(4,21,34,' + rand(0.1, 0.35) + ')')
        for (let a = 0; a < 4; a++) {
          const u = x + (a % 2 ? 119 : 8),
            v = y + (a > 1 ? h / n - 7 : 6)
          rect(u, v, 3, 3, '#081722aa')
          rect(u, v + 3, 3, 1, '#fff9')
        }
        for (let a = 0; a < (id === 0 ? 28 : 8); a++)
          rect(
            x + rand(0, 115),
            y + rand(0, h / n),
            rand(15, 78),
            rand(0.5, 1.7),
            a % 2 ? '#12171018' : '#fff2',
          )
      }
    for (const s of [-1, 1]) {
      const side = w / 2 + 351 * s
      rect(side - 21, 0, 42, h, '#112331bb')
      rect(side - 27 * s, 0, 5, h, accent)
      rect(side - 60 * s, 0, 4, h, '#f4e8c080')
      for (let j = 0; j < 32; j++) {
        rect(side - 15, j * 32, 30, 3, '#0009')
        if (j % 4 === 0) rect(side - 7, j * 32 + 4, 14, 21, accent)
      }
      for (let j = 0; j < 14; j++) rect(w / 2 + s * 84, 22 + j * 74, 5, 34, '#fffeca56')
      for (let j = 0; j < 7; j++) {
        const x = w / 2 + s * 170 + rand(-30, 30)
        rect(x, 0, rand(2, 18), h, '#1b1c2520')
      }
    }
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(w / 2, h * (0.32 + i * 0.5))
      c.fillStyle = '#f6f8c58c'
      for (let j = 0; j < 2; j++) {
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(51, 28)
        c.lineTo(51, 45)
        c.lineTo(0, 17)
        c.lineTo(-51, 45)
        c.lineTo(-51, 28)
        c.fill()
        c.translate(0, 32)
      }
      c.restore()
    }
    for (let k = 0; k < 320; k++) {
      const x = rand(0, w),
        y = rand(0, h),
        r = rand(8, 113)
      const grad = c.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, k % 3 === 0 ? ['#425b198e', '#f3ffff80', '#f0782636'][id] : '#041c3237')
      grad.addColorStop(1, 'transparent')
      rect(x - r, y - r, 2 * r, 2 * r, grad)
    }
    for (let k = 0; k < 29000; k++)
      rect(rand(0, w), rand(0, h), rand(1, 4), rand(1, 2.4), k % 2 ? '#06142338' : '#fbffff26')
  })
}
function horizon(parent, id, rand) {
  const map = canvasTexture(2048, 768, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h * 0.56)
    grad.addColorStop(0, ['#085c85', '#1c2c61', '#2a163e'][id])
    grad.addColorStop(0.68, ['#56c9c1', '#4595bf', '#eb4a34'][id])
    grad.addColorStop(1, ['#ffede0', '#f1fbff', '#ffc06a'][id])
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 390; i++) {
      c.fillStyle = '#ffffff12'
      c.beginPath()
      c.ellipse(rand(0, w), rand(180, 390), rand(10, 78), rand(1, 7), 0, 0, TAU)
      c.fill()
    }
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w; x += 4)
        c.lineTo(
          x,
          339 +
            j * 20 +
            Math.sin(x * 0.029 + j * 4) * 19 +
            Math.cos(x * 0.012) * 21 +
            Math.sin(x * 0.135) * 6 +
            rand(-4, 4),
        )
      c.lineTo(w, h)
      c.fillStyle = [
        ['#7cbeb7', '#509da0', '#34727b', '#285c62'],
        ['#adcbe6', '#6798bf', '#326e91', '#274571'],
        ['#db6b36', '#af492f', '#813336', '#43212a'],
      ][id][j]
      c.fill()
    }
  })
  const dome = new T.Mesh(
    new T.SphereGeometry(76, 48, 24),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false }),
  )
  dome.renderOrder = -10
  parent.add(dome)
  return dome
}
function scenery(g, id, z0, rand, w) {
  const rock = new T.DodecahedronGeometry(1, 0)
  const mat = new Map()
  function solid(geo, c, x, y, z, sx, sy, sz) {
    if (!mat.has(c)) mat.set(c, new T.MeshPhongMaterial({ color: c }))
    const m = new T.Mesh(geo, mat.get(c))
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.rotation.y = rand(0, TAU)
    g.add(m)
    return m
  }
  // Tapered, arcing fronds. Two shaded planes meet at the midrib.
  const leaf = new T.BufferGeometry()
  const p = [],
    ix = []
  for (let i = 0; i <= 6; i++) {
    const a = i / 6,
      b = Math.sin(a * Math.PI) * 0.163,
      y = a * 1.52 - a * a * 1.57
    p.push(-b, y - b * 0.54, a, 0, y, a, b, y - b * 0.54, a)
    if (i)
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j
        ix.push(k - 3, k, k + 1, k - 3, k + 1, k - 2)
      }
  }
  leaf.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  leaf.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((2 * p.length) / 3), 2))
  leaf.setIndex(ix)
  leaf.computeVertexNormals()
  const shard = new T.ConeGeometry(1, 1, 5)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const z = z0 + j * 2.2 + rand(-0.5, 0.5),
        x = side * (w + rand(0.85, 3.1))
      const h = rand(1.35, 3.5)
      solid(
        rock,
        [0x244438, 0x5c87a7, 0x47232b][id],
        side * (w + rand(7, 13)),
        0.2,
        z,
        rand(3, 6),
        rand(3, 10),
        rand(2, 5),
      )
      if (id === 0) {
        solid(rock, 0x365054, x, -1.25, z, h * 0.61, 1.24, 1.57)
        solid(rock, 0x48723b, x, -0.52, z, h * 0.56, 0.48, 1.44)
        const palm = j % 4 === 1
        const trunk = palm ? rand(2.65, 4.6) : 0
        const head = x + side * trunk * 0.24
        if (palm) rod(g, 0x634934, [x, -0.2, z], [head, trunk, z], 0.164)
        for (let a = 0; a < (palm ? 11 : 7); a++) {
          const len = palm ? rand(2.2, 3.46) : rand(0.86, 1.94)
          const l = solid(
            leaf,
            [0x365f2b, 0x54a547, 0x83c637, 0x15694b, 0x46a749][(a + j) % 5],
            head,
            trunk,
            z,
            len,
            len * 0.83,
            len,
          )
          l.rotation.order = 'YXZ'
          l.rotation.y = a * 2.4 + j
          l.rotation.x = rand(-0.53, 0.36)
        }
        if (!palm)
          for (let a = 0; a < 4; a++)
            solid(
              shard,
              a % 2 ? 0xff8332 : 0xff3342,
              x + rand(-0.4, 0.4),
              0.43,
              z + rand(-0.4, 0.4),
              0.101,
              rand(0.39, 0.84),
              0.11,
            ).rotation.z = rand(-0.58, 0.58)
      } else if (id === 1) {
        solid(rock, 0xadcfdc, x, -0.81, z, 1.22, 1.44, 2.37)
        for (let a = 0; a < 3; a++) {
          const size = h * rand(0.41, 1.81)
          solid(
            shard,
            [0x71b9da, 0x4e82b7, 0xb6f5ff][a],
            x + a * 0.52 * side,
            0.6,
            z + rand(-0.52, 0.52),
            0.57,
            size,
            0.8,
          ).rotation.z = rand(-0.31, 0.31)
        }
      } else {
        solid(rock, 0x3c2832, x, -1.85, z, 1.1, 1.23, 1.39)
        if (j % 3 === 0) {
          box(g, 0x492934, x, 1, z, 1.11, 8, 1.12)
          for (let n = 0; n < 6; n++) box(g, n === 5 ? '*#ff6530' : gray, x, n * 0.97, z, 1.31, 0.127, 1.35)
          rod(g, 0x9e4720, [x, 3.7, z], [x, 0.04, z + 6.6], 0.124)
        }
      }
    }
  }
  pack(g)
}

function checkpoint(g, w, z, offset) {
  const frame = group(g, 0, 0, z)
  for (const s of [-1, 1]) {
    const x = w * s
    box(frame, black, x, 1.81, 0, 0.66, 3.62, 1.15)
    box(frame, gray, x, 2.12, 0, 0.82, 2.62, 1.24)
    for (let j = 0; j < 7; j++)
      box(frame, j % 2 ? '*#ff7527' : dark, x, 0.47 + j * 0.393, 0.64, 0.57, 0.19, 0.04, 0, 0, 0.36 * s)
    box(frame, '*#ffd28c', x, 3.69, 0, 0.57, 0.29, 0.76)
  }
  pack(frame)
  const fence = group(frame)
  const glow = new T.Mesh(
    new T.PlaneGeometry(2 * w, 2.62),
    new T.MeshBasicMaterial({
      color: 0xff3c18,
      transparent: true,
      opacity: 0.145,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  glow.position.y = 1.32
  fence.add(glow)
  for (let j = 0; j < 5; j++) box(fence, '*#ff5921', 0, 0.22 + j * 0.57, 0, w * 2, 0.032, 0.044)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      box(fence, '*#ff9e42', offset + s * (1.69 + 0.31 * j), 1.32, 0, 0.128, 0.53, 0.1, 0, 0, 0.28 * s)
  }
  pack(fence)
  const core = group(fence, offset, 0, 0)
  cyl(core, black, 0, 0.23, 0.77, 1.16, 0.46)
  cyl(core, gray, 0, 0.54, 0.77, 0.96, 0.21)
  cyl(core, '*#ff4812', 0, 0.68, 0.77, 0.91, 0.12)
  ball(core, '*#ff8021', 0, 1.43, 0.78, 0.638, 0.64, 0.64)
  ring(core, black, 0, 1.43, 0.78, 0.84, 0.17)
  ring(core, '*#ffdc53', 0, 1.43, 0.95, 0.79, 0.058)
  pack(core)
  const wheel = group(core, 0, 1.43, 0.8)
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4
    box(wheel, steel, Math.sin(a) * 0.954, Math.cos(a) * 0.954, 0, 0.56, 0.31, 0.48, 0, 0, -a)
    box(wheel, '*#ff3215', Math.sin(a) * 0.963, Math.cos(a) * 0.963, 0.25, 0.37, 0.14, 0.08, 0, 0, -a)
  }
  pack(wheel)
  const lane = group(frame)
  for (let j = 0; j < 3; j++)
    for (let s of [-1, 1])
      box(lane, '*#67ffb1', s * 0.63, 0.043, 1.22 - j * 0.89, 0.18, 0.05, 1.64, 0, s * 0.92)
  pack(lane)
  return { wheel, fence, lane }
}
export function outdoors(id) {
  const rand = randomSequence(1056 + id),
    map = routes[id],
    w = map.width
  const root = group(),
    outside = group(root),
    dome = horizon(outside, id, rand)
  const liquidMap = canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = ['#146678', '#3b709f', '#d9300d'][id]
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 2300; j++) {
      c.fillStyle = j % 5 === 0 ? '#0a182d45' : id === 2 ? '#ffcb3888' : '#c3fff747'
      c.fillRect(rand(0, w), rand(0, h), rand(1, 38), rand(1, 4))
    }
  })
  liquidMap.repeat.set(7, 16)
  const surface = new T.Mesh(new T.PlaneGeometry(56, 116), new T.MeshBasicMaterial({ map: liquidMap }))
  surface.position.set(0, -0.91, -27)
  surface.rotation.x = -Math.PI / 2
  root.add(surface)
  const floorMap = road(id, rand)
  floorMap.repeat.set(1, 3.5)
  const mat = simple
    ? new T.MeshBasicMaterial({ map: floorMap })
    : new T.MeshPhongMaterial({ map: floorMap, shininess: 14, specular: 0x141d22 })
  const floor = new T.Mesh(new T.PlaneGeometry(2 * w, 77), mat)
  floor.position.set(0, 0, -29.5)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  root.add(floor)
  const { cutaway, fadeObstacle } = cutout()
  const sceneryParts = []
  for (let i = 0; i < 3; i++) {
    const z0 = gates[i] - 1
    const edge = group(root)
    scenery(edge, id, z0, rand, w)
    const border = group(root)
    for (let s of [-1, 1]) {
      const x = w * s
      box(border, dark, x, -0.29, z0 + 11, 0.52, 0.85, 22)
      box(border, gray, x, 0.14, z0 + 11, 0.41, 0.12, 22)
      for (let j = 0; j < 11; j++) {
        const z = z0 + 1 + j * 2
        box(border, black, x, 0.15, z, 0.53, 0.44, 0.28)
        box(border, j % 2 ? '*' + map.color : steel, x, 0.41, z, 0.45, 0.071, 0.22)
        if (j % 2) {
          box(border, id === 0 ? 0x966c38 : gray, x, 0.33, z, 0.22, 1.26, 0.25)
          box(border, '*' + map.color, x, 1, z, 0.226, 0.08, 0.255)
        }
      }
      rod(border, steel, [x, 0.74, z0], [x, 0.74, z0 + 22], 0.046)
      if (id === 2)
        for (let j = 0; j < 3; j++)
          rod(
            border,
            j === 1 ? '*#ff6325' : gray,
            [x + s * (0.6 + j * 0.57), -0.16, z0],
            [x + s * (0.6 + j * 0.57), -0.16, z0 + 22],
            0.226,
          )
    }
    for (const [x, z, a, b, low] of map.cells) {
      if (z < z0 || z > z0 + 22) continue
      const h = low ? 1.25 : 2.08,
        color = low ? 0xcd6825 : [0x556d55, 0x3778aa, 0x92342a][id]
      box(border, black, x, h / 2, z, a, h, b)
      box(border, color, x, h * 0.52, z, a + 0.035, h * 0.79, b + 0.035)
      box(border, color, x, h, z, a - 0.34, 0.045, b - 0.32)
      for (let s of [-1, 1]) {
        for (let t of [-1, 1])
          box(border, gray, x + s * (a / 2 - 0.12), h / 2, z + t * (b / 2 - 0.09), 0.27, h + 0.05, 0.24)
        box(border, dark, x + s * 0.32 * a, h * 0.52, z, 0.14, h + 0.071, b + 0.103)
        box(
          border,
          low ? '*#ffffac' : '*' + map.color,
          x,
          h * 0.78,
          z + s * b * 0.516,
          a * 0.33,
          0.078,
          0.032,
        )
        box(border, dark, x, h + 0.04, z + s * b * 0.28, a * 0.44, 0.024, 0.123)
      }
    }
    pack(border)
    fadeObstacle(border)
    sceneryParts.push({ edge, border, z: z0 + 11 })
  }
  const locks = gates.map((z, i) => checkpoint(root, w, z, sockets[id][i]))
  const end = group(root)
  for (const s of [-1, 1]) {
    box(end, dark, s * 5.8, 3, -65, 6.72, 7.4, 4)
    box(end, gray, s * 3.69, 3.43, -62.94, 2.44, 7, 0.48)
    box(end, '*' + map.color, s * 2.62, 2.03, -62.62, 0.19, 4.06, 0.24)
  }
  box(end, gray, 0, 5.66, -64, 10, 3.17, 2.75)
  box(end, '*' + map.color, 0, 4.03, -62.64, 5.35, 0.15, 0.24)
  box(end, black, 0, 1.86, -66, 5.7, 4.22, 1)
  pack(end)
  const pollen = new Float32Array(510 * 3)
  for (let i = 0; i < pollen.length; i += 3) pollen.set([rand(-11, 11), rand(0.24, 11), rand(-20, 20)], i)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.BufferAttribute(pollen, 3))
  const flecks = new T.Points(
    dust,
    new T.PointsMaterial({
      size: id === 1 ? 0.069 : 0.052,
      color: [0xd3f444, 0xffffff, 0xff7624][id],
      opacity: 0.78,
      transparent: true,
      depthWrite: false,
    }),
  )
  root.add(flecks)
  return {
    root,
    outside,
    id: id + 3,
    fixtures: [],
    fans: [],
    cutaway,
    reflect() {},
    update(run, view, t, fps) {
      const q = run.route,
        p = run.p
      dome.position.copy(view.cam.position)
      liquidMap.offset.y = t * 0.063
      liquidMap.offset.x = Math.sin(t * 0.9) * 0.036
      flecks.position.set(
        Math.sin(t * 1.23) * 1.65,
        id === 1 ? -((t * 1.45) % 4) : Math.sin(t) * 0.6,
        p.z - 6,
      )
      const light = view.light
      light.target.position.z = p.z - 2
      light.position.z = p.z + 3
      for (const part of sceneryParts) {
        const dz = part.z - p.z
        part.edge.visible = part.border.visible = fps || Math.abs(dz) < 26
      }
      for (const [j, l] of locks.entries()) {
        l.fence.visible = j >= q.cleared
        l.lane.visible = j < q.cleared
        l.wheel.rotation.z = t * 1.4
        if (j === q.gate && l.fence.visible)
          view.halo(q.core.x, 1.43, q.z + 1.47, 3.17, '#ff7722', q.core.hit ? 0.97 : 0.48)
      }
      for (const o of q.vents) {
        const a = o.active
        view.marker(o.x, o.z, o.r, a ? '#9effff' : '#288fff', Math.min(1, o.phase / 2.52))
        if (a)
          for (let i = 0; i < 14; i++) {
            const x = o.x + Math.sin(i * 5) * o.r * 0.78,
              z = o.z + Math.cos(i * 4) * o.r * 0.77
            view.trails.put(
              x,
              0.08,
              z,
              x + 0.09,
              1.13 + Math.sin(i + t * 14) * 0.48,
              z,
              '#a0faff',
              0.44,
              0.67,
              0.016,
            )
          }
      }
      for (const b of q.beams) {
        const charging = b.wait > 0
        const y = charging ? 0.06 : b.y
        for (const offset of [-0.04, 0.04])
          view.trails.put(
            -w,
            y + offset,
            b.z,
            w,
            y + offset,
            b.z,
            charging ? '#ff9322' : '#ff1141',
            charging ? 0.077 : 0.175,
            1.31,
            0.011,
          )
        if (!charging) view.trails.put(-w, 0.03, b.z, w, 0.03, b.z, '#ff2b19', 0.47, 0.58, 0.009)
      }
    },
  }
}
