import { outdoors } from './outdoors.js'
import { drops } from './config.js'
import { Graphics, rendererType } from './performance.js'
import { handGear, animateGear } from './armory.js'
import { Trails, Plumes } from './fx.js'
import { hero, trooper } from './actors.js'
import { Finish } from './surface.js'
import * as T from 'three'
import { arena } from './arena.js'
import { useSimpleMeshes, group, robot, dispose } from './mesh.js'
import { clamp, TAU, rand, guns, colors, dist } from './config.js'
const v = new T.Vector3(),
  origin = new T.Vector3(0, 0, 0)
const shadowGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const disc = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
  circle = new T.RingGeometry(0.964, 1, 64).rotateX(-Math.PI / 2)
const square = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
function texture(scuffed = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.32, '#ffffff83')
  grad.addColorStop(0.72, '#ffffff24')
  grad.addColorStop(1, '#ffffff00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  if (scuffed) {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = '#ffffff59'
      ctx.beginPath()
      const a = rand(0, TAU)
      ctx.ellipse(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20, rand(18, 39), rand(6, 14), a, 0, TAU)
      ctx.fill()
    }
  }
  return new T.CanvasTexture(c)
}
function lightScene(scene) {
  const fill = new T.HemisphereLight(0xcfe1ff, 0x7e6d82, 1.09)
  fill.name = 'LGT_Fill_Sky'
  scene.add(fill)
  const sun = new T.DirectionalLight(0xffe1c5, 2.26)
  sun.position.set(-11, 15, 5)
  sun.name = 'LGT_Key_Flood'
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 0.1, far: 52 })
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.021
  sun.shadow.radius = 2
  scene.add(sun)
  const rim = new T.DirectionalLight(0x62daff, 2.43)
  rim.position.set(3, 7, -11)
  rim.name = 'LGT_Rim_Sign'
  scene.add(rim)
  return sun
}
export class View {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({
      canvas,
      // High already multisamples its scene target. The final quad needs no MSAA.
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.graphics = new Graphics(rendererType(this.r.getContext()))
    if (this.graphics.software) useSimpleMeshes()
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = T.PCFSoftShadowMap
    this.r.autoClear = false
    this.finish = new Finish(this.r)
    this.fallen = []
    this.cameraState = { x: 0, z: 0, k: 0 }
    this.wind = 0
    this.s = new T.Scene()
    this.s.background = new T.Color(0x041019)
    this.s.fog = new T.FogExp2(0x061624, 0.011)
    this.cam = new T.PerspectiveCamera(36, 1, 0.04, 95)
    this.light = lightScene(this.s)
    this.s.add(this.light.target)
    this.ground = new T.Plane(new T.Vector3(0, 1, 0), -1.1)
    this.ray = new T.Raycaster()
    this.handScene = new T.Scene()
    this.handCam = new T.PerspectiveCamera(59, 1, 0.01, 8)
    lightScene(this.handScene).castShadow = false
    this.rooms = []
    this.actors = new Map()
    this.stage = group(this.s)
    this.pool = []
    this.particles = []
    this.traces = []
    this.smudge = texture(true)
    this.glow = texture()
    this.shake = 0
    this.time = 0
    this.preview = new T.Scene()
    lightScene(this.preview)
    this.pcam = new T.PerspectiveCamera(32, 1, 0.08, 30)
    this.pcam.position.set(0, 1.42, 4.65)
    this.pcam.lookAt(0, 1.09, 0)
    this.color = new T.Color()
    this.mx = new T.Matrix4()
    this.dot = new T.Object3D()
    this.sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1200)
    this.sparks.frustumCulled = false
    this.s.add(this.sparks)
    this.trails = new Trails(this.s)
    this.plumes = new Plumes(this.s)
    this.fires = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshBasicMaterial(), 320)
    this.fires.frustumCulled = false
    this.s.add(this.fires)
    this.muzzle = new T.PointLight(0x21ffff, 0, 4)
    this.s.add(this.muzzle)
    this.flare = new T.PointLight(0xff933b, 0, 6)
    this.s.add(this.flare)
    this.muzzle.name = 'LGT_Pulse'
    this.flare.name = 'LGT_Burst'
    const lights = group(this.s)
    lights.name = 'LGT_Practicals'
    this.reflections = [0, 1, 2].map((i) => {
      const l = new T.PointLight(i === 0 ? 0x46e5ff : i === 1 ? 0xff8624 : 0x69e9ff, 13, 8)
      l.name = ['LGT_Key_West', 'LGT_Accent_East', 'LGT_Rim_Back'][i]
      l.position.set(
        ...[
          [-6.34, 3.49, -4.6],
          [6.31, 3.074, 4.43],
          [0, 3.2, -8.42],
        ][i],
      )
      lights.add(l)
      return l
    })
    this.tracerLight = new T.PointLight(0xff4932, 0, 4.1)
    this.tracerLight.name = 'LGT_Trail'
    lights.add(this.tracerLight)
    this.flash = new T.PointLight(0x42e4ff, 0, 2.4)
    this.handScene.add(this.flash)
    this.flash.name = 'LGT_PulseHand'
    this.rain = group(this.s)
    const lineGeo = new T.BufferGeometry(),
      xyz = new Float32Array(1000 * 6)
    for (let i = 0; i < xyz.length; i += 6) {
      const x = rand(-16, 16),
        z = rand(-12, 12),
        y = rand(0, 11)
      xyz.set([x, y, z, x + 0.067, y - 0.33, z + 0.013], i)
    }
    lineGeo.setAttribute('position', new T.BufferAttribute(xyz, 3))
    for (let i = 0; i < 2; i++) {
      const lines = new T.LineSegments(
        lineGeo,
        new T.LineBasicMaterial({ color: 0x88d4ff, transparent: true, opacity: 0.14, depthWrite: false }),
      )
      this.rain.add(lines)
    }
  }
  resize(opt) {
    this.w = innerWidth
    this.h = innerHeight
    this.aspect = this.w / this.h
    this.graphics.configure(opt.graphics)
    const ratio = this.graphics.ratio(this.w, this.h, devicePixelRatio)
    this.r.setDrawingBufferSize(this.w, this.h, ratio)
    this.quality = this.graphics.high
    this.r.shadowMap.enabled = this.quality
    for (const light of this.reflections) light.visible = this.quality
    this.tracerLight.visible = this.quality
    for (let cam of [this.handCam, this.cam]) {
      cam.aspect = this.aspect
      cam.updateProjectionMatrix()
    }
  }
  showOp(id, kit) {
    if (this.model) {
      this.model.gun.clear()
      dispose(this.model.root)
    }
    this.model = hero(id, kit)
    this.model.equip(kit.gun)
    this.preview.add(this.model.root)
    this.model.gun.rotation.x = -0.29
    this.model.gun.scale.setScalar(0.8)
    this.rot = Math.PI + 0.56
    this.dragged = false
  }
  drawOp(t, el) {
    if (!el) return
    const b = el.getBoundingClientRect()
    const cam = this.pcam
    cam.aspect = b.width / b.height
    cam.updateProjectionMatrix()
    this.model.root.rotation.y = this.rot + (this.dragged ? 0 : 0.22 * Math.sin(t * 0.92))
    this.model.pose(t, null, true)
    this.r.setClearColor(0x000000, 0)
    this.r.clear()
    this.r.setViewport(b.x, this.h - b.bottom, b.width, b.height)
    this.r.render(this.preview, cam)
    this.r.setViewport(0, 0, this.w, this.h)
  }
  room(run) {
    if (this.roomRef) this.roomRef.root.removeFromParent()
    const index = run.room + (run.route ? 3 : 0)
    const stage = (this.roomRef = this.rooms[index] ??= run.route ? outdoors(run.room) : arena(run.room))
    this.light.target.position.z = 0
    this.light.position.z = 5
    this.s.background.set(run.route ? [0x8acbcc, 0x96cff7, 0xfd9451][run.room] : 0x041019)
    this.s.add(stage.root)
    for (let f of this.fallen) f.m.removeFromParent()
    this.fallen = []
    this.cameraState = { x: 0, z: run.p.z, k: 0 }
    this.s.fog.color.set([0x133448, 0x152239, 0x492018][run.room])
    this.s.fog.density = run.route ? 0.01 : 0.008
    if (run.route) this.s.fog.color.set([0x79c5bd, 0x88b7e8, 0xf48456][run.room])
    this.reflections[0].color.set([0x4fdaff, 0x76b1ff, 0xff6922][run.room])
    this.reflections[1].color.set([0xff7823, 0x8062ff, 0xff7123][run.room])
    this.reflections[2].color.set(run.zone.color)
    this.ventTime = 0
    this.light.color.set([0xffe9ce, 0xcdeaff, 0xffb985][run.room])
    this.s.children
      .find((m) => m.isDirectionalLight && m !== this.light)
      .color.set([0x53dbff, 0x6fbeff, 0xff7039][run.room])
    if (this.player) {
      this.player.gun.clear()
      dispose(this.player.root)
    }
    for (let m of this.actors.values()) m.removeFromParent()
    this.actors.clear()
    this.player = hero(run.id, run.kit)
    this.s.add(this.player.root)
    this.gun = -1
    this.shake = 0
    this.particles = []
    this.traces = []
    this.scars = []
    this.plumes.reset()
    this.wake = []
    for (let b of this.pool) b.visible = false
    this.ft = 0
  }
  aim(p, mx, my) {
    this.ray.setFromCamera({ x: (2 * mx) / this.w - 1, y: 1 - (2 * my) / this.h }, this.cam)
    this.ground.constant = -1.34
    if (this.ray.ray.intersectPlane(this.ground, v)) p.angle = Math.atan2(v.x - p.x, p.z - v.z)
  }
  camera(p, fps, shake, dt = 1 / 60, boss = false) {
    const cam = this.cam,
      a = this.aspect,
      c = this.cameraState,
      rate = 1 - Math.exp(-dt * 13)
    const j = shake ? Math.min(0.135, this.shake) : 0,
      dx = j * Math.sin(this.time * 107),
      dy = j * Math.sin(this.time * 121 + 1)
    c.wide = (c.wide || 0) + ((boss ? 1 : 0) - (c.wide || 0)) * (1 - Math.exp(-dt * 3.5))
    c.x += (p.x - c.x) * rate
    c.z += (p.z - c.z) * rate
    c.k += (clamp(p.dash * 9, 0, 1) - c.k) * rate
    cam.rotation.order = 'YXZ'
    if (fps) {
      cam.fov = (a < 1 ? 93 : 73) + c.k * 7
      cam.rotation.set(p.pitch + p.kick * 0.004, -p.angle, dx * 0.021 - c.k * 0.02)
      const gait = p.grounded ? p.pace : 0
      cam.position.set(
        p.x + dx * 0.19,
        p.y + 0.149 + Math.cos(p.phase * 2) * 0.019 * gait + dy * 0.2 - p.land * 0.058 - c.k * 0.107,
        p.z,
      )
    } else {
      const pitch = 0.926,
        fov = 0.603,
        h = clamp(12.48 / a, 7.67, 12.25)
      const d = (h + c.k * 0.2 + c.wide * 0.88) / Math.tan(fov * 0.5)
      const xcoef = clamp(1 - a * 0.314, 0.37, 0.92)
      cam.fov = (fov * 180) / Math.PI
      cam.position.set(
        (p.x * 0.21 + c.x * 0.79) * xcoef + dx,
        d * Math.sin(pitch) + dy + p.lift * 0.24,
        (this.roomRef.update
          ? p.z * 0.24 + c.z * 0.76 - 4.32
          : (p.z * 0.23 + c.z * 0.77) * (0.431 - c.wide * 0.106) + 0.87 - 0.39 * c.wide) +
          Math.cos(pitch) * d,
      )
      cam.rotation.set(-pitch, 0, 0)
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  project(pos, y = pos.y) {
    v.set(pos.x, y, pos.z).project(this.cam)
    return {
      x: (v.x + 1) * 0.5 * this.w,
      y: (1 - v.y) * 0.5 * this.h,
      visible: v.z < 1 && v.z > 0 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1,
    }
  }
  make(geo, x, y, z, w, d, color, alpha, tex = null, add = false, angle = 0) {
    let o = this.pool[this.index]
    if (!o) {
      const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
      o = new T.Mesh(geo, mat)
      this.stage.add(o)
      this.pool.push(o)
    }
    this.index++
    o.visible = true
    o.geometry = geo
    const m = o.material
    if (!!m.map !== !!tex) m.needsUpdate = true
    m.map = tex
    m.opacity = alpha
    m.color.set(color)
    m.blending = add ? T.AdditiveBlending : T.NormalBlending
    o.scale.set(w, 1, d)
    o.position.set(x, y, z)
    o.rotation.set(0, angle, 0)
    o.renderOrder = tex && !add ? 1 : 2
    return o
  }
  halo(x, y, z, w, c, alpha) {
    if (this.fps) {
      const d = Math.hypot(this.cam.position.x - x, this.cam.position.y - y, this.cam.position.z - z)
      w = Math.min(w, d * 0.52)
      alpha *= clamp((d - 0.46) / 1.31, 0, 1)
    }
    const m = this.make(shadowGeo, x, y, z, w, w, c, alpha, this.glow, true)
    m.quaternion.copy(this.cam.quaternion)
    m.rotateX(Math.PI / 2)
  }
  marker(x, z, r, col, progress) {
    this.make(disc, x, 0.023, z, r, r, col, 0.11 + 0.19 * progress)
    this.make(circle, x, 0.027, z, r, r, col, 0.96)
    this.make(circle, x, 0.028, z, r * progress, r * progress, col, 0.74)
  }
  spark(o, c, n, power = 1) {
    if (n > 2) {
      this.traces.push({
        type: 'impact',
        x: o.x,
        y: o.y,
        z: o.z,
        c,
        life: 0.125,
        max: 0.125,
        r: power * (n > 5 ? 0.56 : 0.38),
      })
      if (this.quality && n >= 4) this.plumes.puff(o, 0.41 * power, 1)
    }
    if (this.particles.length > 850) return
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU),
        s = rand(2, 10.5) * power,
        y = rand(0.5, 6) * power
      this.particles.push({
        x: o.x,
        y: o.y,
        z: o.z,
        dx: s * Math.sin(a),
        dy: y,
        dz: s * Math.cos(a),
        c: i % 2 ? c : '#fff8d4',
        life: rand(0.105, 0.44),
        sz: rand(0.021, 0.052) * power,
      })
    }
  }
  down(e) {
    const m = this.actors.get(e)
    if (m) {
      this.actors.delete(e)
      this.fallen.push({ m, e, time: 0, sign: Math.random() > 0.5 ? 1 : -1 })
    }
    this.shake = Math.max(this.shake, 0.043)
    this.spark(e, '#ffb23b', 14, 0.81)
    this.traces.push({
      type: 'flash',
      x: e.x,
      y: e.y,
      z: e.z,
      r: 0.46,
      c: '#ffad48',
      life: 0.083,
      max: 0.083,
    })
    this.flare.position.set(e.x, e.y, e.z)
    this.flare.intensity = 5
  }
  boom(o, size) {
    this.flare.position.set(o.x, o.y + 0.52, o.z)
    this.flare.intensity = 13 * size
    this.shake = Math.max(this.shake, 0.098 * size)
    this.scars.push({ x: o.x, z: o.z, sz: 2.85 * size, a: rand(0, TAU) })
    if (this.scars.length > 32) this.scars.shift()
    this.spark(o, '#ff8328', 32, size)
    this.traces.push({ type: 'flash', ...o, r: size, c: '#ffdf80', life: 0.119, max: 0.119 })
    this.traces.push({ type: 'wave', ...o, r: 1.85 * size, c: '#ff9632', life: 0.28, max: 0.28 })
    const count = this.quality ? 13 : 5
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = rand(0.14, 0.76) * size
      this.plumes.puff(
        { x: o.x + Math.sin(a) * r, z: o.z + Math.cos(a) * r, y: o.y + rand(0, 0.55) },
        size * rand(0.77, 1.48),
      )
    }
  }
  trace(type, o, r, c) {
    const life = type === 'wave' ? 0.43 : 0.22
    this.traces.push({ type, ...o, r, c, life, max: life })
  }
  instance(m, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    const o = this.dot
    if (m.count >= m.instanceMatrix.count) return
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    m.setMatrixAt(m.count, o.matrix)
    m.setColorAt(m.count++, this.color.set(c))
  }
  line(a, b, c, w) {
    let x = b.x - a.x,
      y = b.y - a.y,
      z = b.z - a.z
    this.instance(
      this.sparks,
      a.x + x * 0.5,
      a.y + y * 0.5,
      a.z + z * 0.5,
      w,
      w,
      Math.hypot(x, y, z),
      c,
      -Math.atan2(y, Math.hypot(x, z)),
      Math.atan2(x, z),
    )
  }
  effects(dt) {
    for (let q of this.traces) {
      q.life -= dt
      const f = Math.max(0, q.life / q.max)
      if (q.type === 'flash' || q.type === 'impact') {
        const w = q.r * f,
          long = q.type === 'flash'
        const y = q.y + (long ? 0.23 : 0)
        const n = long ? 10 : 6
        for (let j = 0; j < n; j++) {
          const a = (j * TAU) / n + q.z
          const d = w * (j % 2 ? 0.95 : 1.76)
          this.trails.put(
            q.x,
            y,
            q.z,
            q.x + d * Math.sin(a),
            y + d * 0.56 * Math.cos(a * 3 + q.x),
            q.z + d * Math.cos(a),
            q.c,
            0.09 * w,
            f * 1.42,
            0.008,
          )
        }
        this.halo(q.x, y, q.z, w * 3.7, q.c, 0.88 * f)
      } else if (q.type === 'wave') {
        let r = q.r * (1 - f * f)
        this.make(circle, q.x, 0.123, q.z, r, r, q.c, f, null, true)
        this.make(circle, q.x, 0.11, q.z, r * 0.93, r * 0.93, q.c, f * 0.67, null, true)
        this.make(shadowGeo, q.x, 0.14, q.z, r * 2, r * 2, q.c, f * 0.41, this.glow, true)
        if (q.r >= 2.2) {
          for (let j = 0; j < 42; j++) {
            const a = (j * TAU) / 42 + f * 0.52,
              b = a + 0.115,
              x = q.x + Math.cos(a) * r,
              z = q.z + Math.sin(a) * r
            const y = 0.245 + 0.183 * Math.cos(j * 7.9) * f
            this.trails.put(
              x,
              y,
              z,
              q.x + Math.cos(b) * r,
              y + 0.074,
              q.z + Math.sin(b) * r,
              q.c,
              0.064 + f * 0.064,
              f + 0.27,
              0.006,
            )
            if (j % 2 === 0)
              this.trails.put(
                x,
                y,
                z,
                x + 0.12,
                y + f * (0.31 + 0.54 * Math.abs(Math.sin(j))),
                z,
                q.c,
                0.059,
                f,
                0.005,
              )
          }
        }
      } else {
        let a = q
        for (let j = 1; j <= 6; j++) {
          const b =
            j === 6
              ? q.r
              : {
                  x: q.x + ((q.r.x - q.x) * j) / 6 + rand(-0.2, 0.2),
                  z: q.z + ((q.r.z - q.z) * j) / 6 + rand(-0.2, 0.2),
                  y: q.y + ((q.r.y - q.y) * j) / 6 + rand(-0.2, 0.2),
                }
          this.line(a, b, q.c, 0.079 * f)
          a = b
        }
      }
    }
    this.traces = this.traces.filter((q) => q.life > 0)
    for (const q of this.particles) {
      q.life -= dt
      q.x += q.dx * dt
      q.z += q.dz * dt
      q.y += q.dy * dt
      q.dy -= 24 * dt
      if (q.y < 0) {
        q.y = 0.022
        q.dy *= -0.45
        q.dx *= 0.73
        q.dz *= 0.73
      }
      const len = Math.min(0.047, q.life * 0.36)
      this.trails.put(
        q.x,
        q.y,
        q.z,
        q.x - q.dx * len,
        q.y - q.dy * len,
        q.z - q.dz * len,
        q.c,
        q.sz,
        Math.min(1.35, q.life * 7),
        0.004,
      )
    }
    this.particles = this.particles.filter((q) => q.life > 0)
  }
  draw(run, opt, dt) {
    this.index = 0
    this.time += dt
    const p = run.p,
      stage = this.roomRef,
      fps = opt.fps,
      t = this.time,
      model = this.player
    this.shake = Math.max(0, this.shake - dt * 0.66)
    this.fps = fps
    if (run.route) this.s.fog.density = fps ? 0.028 : 0.01
    this.camera(p, fps, opt.shake, dt, run.wave % 3 === 0)
    this.trails.begin(this.r.domElement)
    this.flare.intensity *= Math.exp(-dt * 13)
    if (!run.route) stage.ceiling.visible = fps && stage.id === 1
    stage.outside.visible = fps
    if (fps) stage.cutaway.z = 0
    else {
      const depth = -v.set(p.x, p.lift + run.op.height * 0.41, p.z).applyMatrix4(this.cam.matrixWorldInverse)
        .z
      v.applyMatrix4(this.cam.projectionMatrix)
      const { width, height } = this.r.domElement
      const radius = (height * 0.5 * this.cam.projectionMatrix.elements[5]) / depth
      stage.cutaway.set((v.x + 1) * width * 0.5, (v.y + 1) * height * 0.5, radius * 1.07, depth + 0.12)
    }
    this.rain.visible = stage.id === 0 && this.quality
    this.wind = (this.wind + dt * 11) % 11
    this.rain.position.y = -this.wind
    this.rain.children[1].position.y = 11
    this.rain.position.x = 0.2 * this.wind - 1
    for (let f of stage.fixtures) {
      this.halo(
        f.x,
        f.y,
        f.z,
        f.amber ? 3.2 : 3.7,
        f.amber ? '#ff982e' : run.zone.color,
        f.amber ? 0.52 : 0.256,
      )
      if (f.amber && fps)
        this.trails.put(f.x - 0.98, f.y, f.z, f.x + 0.98, f.y, f.z, '#ffc975', 0.041, 0.58, 0.004)
    }
    this.ventTime += dt
    if (!run.route && this.quality && this.ventTime > 0.113) {
      this.ventTime = 0
      const x = (Math.random() > 0.5 ? 1 : -1) * 8.31,
        z = rand(-2.4, 2.4)
      this.plumes.puff({ x, y: 0.136, z }, rand(0.67, 1.24), stage.id === 2 ? 1 : 2)
    }
    this.reflections[0].intensity = this.quality ? 17.4 : 0
    this.reflections[1].intensity = this.quality ? 17.9 + 1.31 * Math.cos(t * 6) : 0
    this.reflections[2].intensity = this.quality ? 11 : 0
    if (run.route) stage.update(run, this, t, fps)
    else {
      stage.rail.visible = !fps
      stage.walls[2].visible = fps
    }
    for (let f of stage.fans) f.rotation.y += dt * 3
    if (p.gun !== this.gun) {
      this.gun = p.gun
      model.equip(p.gun)
      this.handScene.remove(this.weapon || new T.Group())
      this.gear = handGear(p.gun, run.kit)
      this.weapon = this.gear.root
      this.handScene.add(this.weapon)
      this.swap = 0.161
    }
    this.swap = Math.max(0, this.swap - dt)
    model.root.visible = !fps
    model.root.position.set(p.x, p.lift, p.z)
    model.root.rotation.y = -p.aimYaw
    model.pose(t, p)
    this.fires.count = this.sparks.count = 0
    const shadow = (o, r) => this.make(shadowGeo, o.x, 0.019, o.z, r, r, 0x01030a, 0.89, this.glow)
    for (let o of this.scars)
      this.make(shadowGeo, o.x, 0.013, o.z, o.sz, o.sz, 0x030911, 0.88, this.smudge, false, o.a)
    if (!fps) {
      shadow(p, 2.56)
      // Keep both trails on the path the player took, including wall slides.
      const path = this.wake
      if (p.dash > 0.028) path.push({ x: p.x, z: p.z, y: p.lift, t, dx: p.dx, dz: p.dz })
      while (path.length && t - path[0].t > 0.129) path.shift()
      for (let j = 1; j < path.length; j++) {
        for (let s of [-1, 1]) {
          const pt = (o) => ({
            x: o.x + o.dz * 0.258 * s,
            z: o.z - o.dx * 0.258 * s,
            y: o.y + 0.55 + s * 0.156,
          })
          const a = path[j - 1],
            b = path[j]
          if (dist(a, b) > 0.015)
            this.line(pt(a), pt(b), s > 0 ? run.op.c : '#baffff', 0.053 * (1 - (t - b.t) / 0.13))
        }
      }
      this.make(circle, p.x, p.grounded ? p.lift + 0.058 : 0.044, p.z, 0.79, 0.79, '#55ffff', 0.85)
      this.make(shadowGeo, p.x, 0.056, p.z, 3.61, 3.61, '#28dffd', 0.3, this.glow, true)
      if (p.fort > 0 || p.ghost > 0) {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 8; j++) {
            const orbit = (a) => [
              p.x + 1.03 * Math.sin(a),
              p.lift + 0.86 + 0.54 * Math.sin(a * 2 + t * 4.8),
              p.z + 1.03 * Math.cos(a),
            ]
            const a = (i * TAU) / 3 + t * 4 + j * 0.143
            this.trails.put(...orbit(a + 0.143), ...orbit(a), run.op.c, 0.054, (j + 1) * 0.118)
          }
      }
      if (p.inv > 0) this.halo(p.x, p.lift + 0.9, p.z, 2.53, run.op.c, 0.16 + 0.11 * Math.cos(t * 24))
    }
    const gc = guns[p.gun].c,
      mx = p.x + Math.sin(p.angle) * 1.56 + 0.19 * Math.cos(p.angle),
      mz = p.z - Math.cos(p.angle) * 1.56 + 0.19 * Math.sin(p.angle)
    this.muzzle.color.set(gc)
    this.muzzle.position.set(mx, p.y, mz)
    this.muzzle.intensity = p.kick ** 4 * 4
    this.flash.position.set(0.17, -0.069, -1.16)
    this.flash.color.set(gc)
    this.flash.intensity = p.kick ** 4 * 0.185
    for (const f of this.fallen) {
      f.time += dt
      const { m, e, time } = f,
        k = clamp(time / 0.371, 0, 1),
        a = k * k * (3 - 2 * k)
      m.rotation.x = 1.47 * a
      m.rotation.z = a * 0.17 * f.sign
      m.position.x += e.kx * 0.45 * Math.exp(-time * 9) * dt
      m.position.z += e.kz * 0.45 * Math.exp(-time * 9) * dt
      m.position.y = 0.167 * a + 0.179 * Math.sin(k * Math.PI) - Math.max(0, time - 0.91) * 1.28
      m.motion.torso.rotation.x = 0.28 * a
      if (time > 1.47) m.removeFromParent()
    }
    this.fallen = this.fallen.filter((f) => f.time < 1.47)
    if (p.kick > 0.5 && !fps) {
      const power = (p.kick - 0.5) * 2
      this.halo(mx, p.y, mz, 1.92, gc, power)
      for (let j = -2; j <= 2; j++) {
        const a = p.angle + j * 0.48,
          len = power * (j === 0 ? 0.93 : 0.43)
        this.trails.put(
          mx,
          p.y,
          mz,
          mx + Math.sin(a) * len,
          p.y + Math.sin(j * 4 + t * 40) * 0.151,
          mz - Math.cos(a) * len,
          gc,
          0.107,
          power * 1.7,
        )
      }
    }
    for (let [e, m] of this.actors)
      if (e.hp <= 0) {
        m.removeFromParent()
        this.actors.delete(e)
      }
    for (const e of run.foes) {
      if (e.core) continue
      if (e.burn > 0) this.halo(e.x, e.y - 0.2, e.z, 1.84, '#ff4c18', 0.62)
      let m = this.actors.get(e)
      if (!m) {
        m = e.boss ? robot(e.type) : trooper(e)
        this.actors.set(e, m)
        this.s.add(m)
      }
      if (!e.boss) {
        m.position.set(e.x, Math.min(0, e.age * 5 - 0.55), e.z)
        m.rotation.y = -e.facing
        m.motion.pose(t, e)
        if (e.windup > 0) {
          this.halo(
            e.x + Math.cos(e.facing) * e.fist * 0.34,
            e.y,
            e.z + Math.sin(e.facing) * e.fist * 0.34,
            0.97,
            '#ff5024',
            0.88,
          )
          this.make(circle, e.x, 0.043, e.z, 0.82, 0.82, '#ff5738', 0.91)
        }
        if (e.aim > 0 || e.recoil > 0.44) {
          const l = e.type === 2 ? 1.32 : 1.11
          const x = e.x + Math.sin(e.facing) * l,
            z = e.z - Math.cos(e.facing) * l
          this.halo(x, e.y, z, e.aim > 0 ? 0.76 : 1.52, e.aim > 0 ? '#ff3b10' : '#ffbd4b', 0.94)
        }
      } else {
        m.position.set(e.x, e.y + Math.sin(e.age * 14) * 0.021, e.z)
        m.rotation.y = -e.a
        m.rotation.z = e.hit > 0 ? 0.115 : Math.sin(t * 3 + e.x) * 0.025
        const wheel = m.getObjectByName('spin')
        if (wheel) wheel.rotation.z += dt * 1.87
        if (e.type === 4 || e.type === 6) {
          const stride = Math.sin(e.age * (e.boss ? 7 : 10)) * 0.265
          m.getObjectByName('leftFoot').rotation.x = stride
          m.getObjectByName('rightFoot').rotation.x = -stride
        }
      }
      if (e.boss) {
        const ringSize = e.r * (1.28 + 0.046 * Math.sin(t * 4))
        for (let j = 0; j < 19; j++) {
          const a = t * 1.37 + (j * TAU) / 19,
            k = 0.23,
            xx = Math.sin(a) * ringSize,
            zz = Math.cos(a) * ringSize
          const y = e.type === 5 ? 0.46 + 0.21 * Math.cos(3 * a + t) : 0.067
          this.trails.put(
            e.x + xx,
            y,
            e.z + zz,
            e.x + Math.sin(a + k) * ringSize,
            y,
            e.z + Math.cos(a + k) * ringSize,
            e.type === 5 ? '#a757ff' : '#ff501f',
            0.044,
            0.67,
          )
        }
        if (this.quality && e.hp / e.max < 0.38 && this.time > (m.smokeAt || 0)) {
          m.smokeAt = this.time + 0.083
          this.plumes.puff({ x: e.x + 0.41, y: e.y + 0.46, z: e.z + 0.12 }, 1.28, 1)
          this.spark(e, '#ffc342', 2, 0.87)
        }
      }
      shadow(e, e.r * 4.46)
      if (e.hit > 0) this.halo(e.x, e.y + 0.13, e.z, e.r * 3, '#ff9341', e.hit * 4)
      if (e.tele > 0) {
        const x = Math.sin(e.a),
          z = -Math.cos(e.a),
          l = 10
        this.make(
          square,
          e.x + (x * l) / 2,
          0.044,
          e.z + (z * l) / 2,
          e.r * 2,
          l,
          '#ff301c',
          0.28 + Math.sin(t * 30) * 0.09,
          null,
          false,
          -e.a,
        )
        for (let a of [-1, 1])
          this.make(
            square,
            e.x + (x * l) / 2 + z * a * e.r,
            0.048,
            e.z + (z * l) / 2 - x * a * e.r,
            0.041,
            l,
            '#ff562f',
            0.98,
            null,
            false,
            -e.a,
          )
        this.halo(e.x, e.y, e.z, 4, '#ff1913', 0.91)
      }
    }
    for (let o of run.pending)
      if (o.wait < 0.79) this.marker(o.x, o.z, o.type > 3 ? 2 : 1, '#ff4264', 1 - o.wait / 0.79)
    for (const o of run.rings) {
      const color = o.wait > 0 ? '#ffb73d' : '#ff3217'
      for (let j = 0; j < 4; j++)
        this.make(circle, o.x, 0.09 + j * 0.087, o.z, o.r + j * 0.046, o.r + j * 0.046, color, 0.88)
    }
    for (let o of run.hazards) {
      const k = 1 - o.wait / o.total
      this.marker(o.x, o.z, o.r, '#ff3616', k)
      const x = o.from.x + (o.x - o.from.x) * k,
        z = o.from.z + (o.z - o.from.z) * k,
        y = o.from.y * (1 - k) + 11.2 * k * (1 - k) + 0.09
      this.instance(this.fires, x, y, z, 0.131, 0.154, 0.131, '#ff5d1a', 0, t)
      this.halo(x, y, z, 1.04, '#ff4115', 1)
    }
    for (const o of run.items) {
      const y = 0.84 + 0.11 * Math.sin(t * 4 + o.z),
        c = drops[o.kind].c
      this.make(circle, o.x, 0.04, o.z, 0.65, 0.65, c, 0.78)
      this.halo(o.x, y, o.z, 2.11, c, 0.42)
      for (let s of [-1, 1]) {
        this.instance(this.sparks, o.x, y + s * 0.23, o.z, 0.62, 0.12, 0.52, c, 0, t)
        this.instance(this.sparks, o.x, y, o.z, 0.49, 0.37, 0.48, '#081525', 0, t)
      }
    }
    if (run.drone) {
      const { x, y, z } = run.drone
      this.instance(this.fires, x, y, z, 0.28, 0.21, 0.32, '#d4ff4d', 0, t)
      for (const s of [-1, 1])
        this.instance(this.sparks, x + s * 0.36, y, z, 0.31, 0.114, 0.41, '#79fc53', 0, 0, s * 0.53)
      this.halo(x, y, z, 1.56, '#81ff38', 0.49)
    }
    if (p.guard && !fps)
      for (let i = 0; i < p.guard; i++) {
        const a = i * 2.094 + t * 2.6
        this.instance(
          this.sparks,
          p.x + Math.sin(a),
          p.y - 0.29,
          p.z + Math.cos(a),
          0.57,
          0.85,
          0.087,
          '#4bdfff',
          0,
          a,
        )
      }
    let lightShot = null,
      nearest = 12
    for (const shot of run.shots) {
      const range = dist(shot, p)
      if (this.quality && (!shot.mine || shot.id === 3) && range < nearest) {
        lightShot = shot
        nearest = range
      }
      this.trails.projectile(shot, p, fps, t)
      const w = shot.mine ? 1.3 : 1.9
      this.make(
        shadowGeo,
        shot.x,
        0.038,
        shot.z,
        w,
        w,
        shot.c,
        0.414 / Math.max(1, shot.y * 0.85),
        this.glow,
        true,
      )
    }
    if (lightShot) {
      this.tracerLight.position.set(lightShot.x, lightShot.y, lightShot.z)
      this.tracerLight.color.set(lightShot.c)
      this.tracerLight.intensity = lightShot.mine ? 4.3 : 2.14
    } else this.tracerLight.intensity *= Math.exp(-dt * 21)
    this.effects(dt)
    this.trails.end()
    this.plumes.draw(this.cam, dt)
    for (let m of [this.sparks, this.fires]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    for (let j = this.index; j < this.pool.length; j++) this.pool[j].visible = false
    if (fps) this.wake = []
    this.rain.visible = false
    stage.reflect(this.r, this.s, this.cam, this.graphics.level === 4, t)
    this.rain.visible = stage.id === 0 && this.quality
    this.finish.begin(this.quality)
    this.r.clear()
    this.r.render(this.s, this.cam)
    if (fps) {
      const a = Math.min(1, this.aspect),
        bob = Math.sin(p.phase) * p.pace * 0.016
      animateGear(this.gear, p.gun, p.kick, t, dt)
      const draw = this.swap / 0.161
      const recoil = p.kick * p.kick * [0.71, 1.26, 1, 1.28, 0.74, 0.61, 0.85, 0.33][p.gun]
      this.weapon.scale.setScalar(0.567)
      this.weapon.position.set(
        0.275 * a + bob * 0.58 - 0.009 * p.leanX,
        -0.262 -
          draw * draw * 0.21 +
          Math.cos(p.phase * 2) * p.pace * 0.009 -
          0.004 * Math.sin(t * 3) -
          p.land * 0.046 -
          0.05 * this.cameraState.k,
        -0.407 + recoil * 0.048,
      )
      this.weapon.rotation.set(
        0.041 + recoil * 0.071 - 0.12 * this.cameraState.k - draw * 0.224,
        0.178 * a,
        0.014 + bob - 0.166 * this.cameraState.k - draw * 0.32 + 0.028 * recoil,
      )
      this.r.clearDepth()
      this.r.render(this.handScene, this.handCam)
    }
    this.finish.end()
  }
}
