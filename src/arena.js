import { deck, panel, sky, tex, wetFloor } from './surface.js'
import * as T from 'three'
import {
  simple,
  group,
  box,
  pack,
  plate,
  cyl,
  ring,
  dark,
  gray,
  black,
  steel,
  white,
  hot,
  cyan,
} from './mesh.js'
import { zones, rand, TAU } from './config.js'
function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function map(c, noise = 0) {
  if (noise) {
    const w = c.canvas.width,
      h = c.canvas.height,
      a = c.getImageData(0, 0, w, h)
    for (let i = 0; i < a.data.length; i += 4) {
      const v = rand(-noise, noise)
      for (let j = 0; j < 3; j++) a.data[i + j] += v
    }
    c.putImageData(a, 0, 0)
  }
  const t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function rect(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function light(c, x, y, w, h, color) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const a = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  a.addColorStop(0, color)
  a.addColorStop(1, color.slice(0, 7) + '00')
  rect(c, a, -1, -1, 2, 2)
  c.restore()
}
function stripe(c, x, y, w, h, highlight = '#e4b24a') {
  rect(c, '#111921', x, y, w, h)
  for (let i = 0; i < w - h; i += h * 1.45) {
    c.beginPath()
    c.moveTo(x + i, y + h)
    c.lineTo(x + i + h * 0.58, y)
    c.lineTo(x + i + h * 1.28, y)
    c.lineTo(x + i + h * 0.7, y + h)
    c.fillStyle = highlight
    c.fill()
  }
}
function stencil(c, txt, x, y, size, col = '#e4f5f588') {
  c.font = `900 ${size}px Display,Impact,Arial`
  c.fillStyle = col
  c.fillText(txt.toUpperCase(), x, y)
}
function vent(c, x, y, w, h, space = 8) {
  rect(c, '#97a6a6', x, y, w, h)
  rect(c, '#202932', x + 1, y + 1, w - 2, h - 2)
  rect(c, '#101820', x + 4, y + 4, w - 8, h - 8)
  for (let k = 6; k < h - 6; k += space) {
    rect(c, '#3a464e', x + 6, y + k, w - 12, space * 0.56)
    rect(c, '#71838a', x + 6, y + k, w - 12, 1)
  }
}
function floorTexture(stage) {
  const z = zones[stage],
    unit = 70,
    W = unit * 28,
    H = unit * 20,
    c = canvas(W, H)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) c.drawImage(deck, i * 392, j * 400, 392, 400)
  rect(c, z.floor + '27', 0, 0, W, H)
  // Staggered service trenches and inset guide lights are painted into one map.
  for (let s of [-1, 1]) {
    for (let y of [115, 1015]) {
      const x = W * 0.5 + s * 412
      for (let k = 0; k < 3; k++) {
        const v = y + k * 95
        rect(c, '#121f2be0', x - 19, v, 38, 89)
        rect(c, '#7c94a2b5', x - 15, v + 3, 30, 83)
        rect(c, '#070e1a', x - 13, v + 4, 26, 81)
        for (let j = 0; j < 13; j++) rect(c, '#375166bf', x - 11, v + 8 + j * 6, 22, 3)
        rect(c, '#051221', x + 27 * s - 5, v + 9, 10, 71)
        rect(c, jointColor(stage, s), x + 27 * s - 2, v + 15, 4, 58)
      }
    }
    for (const k of [-1, 1]) {
      c.save()
      c.translate(W / 2 + s * 804, H / 2 + k * 211)
      c.rotate(s > 0 ? Math.PI : 0)
      rect(c, '#263439b0', -43, -54, 114, 102)
      stripe(c, -41, -50, 110, 13, '#e49f45')
      stripe(c, -41, 31, 110, 13, '#e49f45')
      stencil(c, '0' + (stage + 1), -14, 21, 63, '#b2c4c8aa')
      c.restore()
    }
  }
  function jointColor(id, s) {
    return id === 2 || s > 0 ? '#fec56d' : '#74f5ff'
  }
  for (let y = 0; y < H; y += 100)
    for (let x = 0; x < W; x += 98) {
      rect(c, 'rgba(4,13,23,' + rand(0, 0.167) + ')', x, y, 98, 100)
      rect(c, '#111c27b3', x, y, 98, 1.6)
      rect(c, '#0b1521ac', x, y, 1.5, 100)
      rect(c, '#ccefff46', x + 2, y + 2, 96, 1)
      rect(c, '#ccefff33', x + 2, y + 2, 1, 98)
      if ((y / 100) % 3 === 0) for (let k of [5, 91]) rect(c, '#0c1c26a8', x + k, y + 6, 2.8, 2.8)
    }
  for (const r of [62, 70]) {
    c.lineWidth = r === 62 ? 4 : 1.5
    c.strokeStyle = '#dab27099'
    c.strokeRect(r, r, W - 2 * r, H - 2 * r)
  }
  for (let i of [0, 1]) {
    stripe(c, W / 2 - 185, i ? H - 58 : 33, 370, 25)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 4; j++) vent(c, W / 2 + s * 582 - 29, H / 2 - 183 + j * 92, 58, 92)
      vent(c, W / 2 + s * 352 - 31, i ? H - 290 : 220, 62, 63)
      for (let j = 0; j < 2; j++) rect(c, '#f1de9a99', W / 2 + s * 202, 52 + i * (H - 114) + j * 6, 52, 1)
    }
  }
  c.save()
  c.translate(W / 2, H / 2)
  const r = stage === 2 ? 432 : stage === 0 ? 274 : 350
  for (const [off, tint, wide] of [
    [0, '#0618226b', stage ? 45 : 9],
    [6, '#b9c8c950', 2],
    [-12, '#041c2b77', 2],
    [-29, '#d5d9c455', 2],
  ]) {
    c.beginPath()
    c.arc(0, 0, r + off, 0, TAU)
    c.lineWidth = wide
    c.strokeStyle = tint
    c.stroke()
  }
  for (let i = 0; i < 96; i++) {
    c.rotate(TAU / 96)
    if (i % 12 < 5 && stage) rect(c, i % 12 === 0 ? z.color : '#ddd7af93', 0, r - 10, 12, 19)
    else rect(c, '#cde2db6a', 0, r - 6, 2, i % 4 === 0 ? 19 : 7)
  }
  if (stage === 1)
    for (let i = 0; i < 12; i++) {
      c.rotate(TAU / 12)
      rect(c, '#09162348', -4, -202, 8, 125)
    }
  if (stage !== 1) {
    c.transform(1, 0, -0.23, 1, 0, 0)
    for (let i = 0; i < 3; i++) rect(c, '#c5d7d32b', -99 + i * 73, -74, 51, 149)
  }
  c.restore()
  // Flush radial guides around the lift, with four painted break points.
  c.save()
  c.translate(W / 2, H / 2)
  c.rotate(-Math.PI * 0.5)
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI * 0.5)
    c.beginPath()
    c.arc(0, 0, r + 0.5, -0.26, 0.26)
    c.lineWidth = 16
    c.strokeStyle = '#071a26c9'
    c.stroke()
    for (let j = -5; j <= 5; j++) {
      c.save()
      c.rotate(j * 0.045)
      rect(c, j === 0 ? '#fff4bc' : j % 3 === 0 ? '#e5a647ae' : '#7692a398', r - 4, -3, 8, 6)
      c.restore()
    }
    c.save()
    c.translate(r + 12, 0)
    c.rotate(Math.PI * 0.5)
    c.strokeStyle = '#ddeccc9a'
    c.lineWidth = 3
    for (let j = 0; j < 2; j++) {
      c.beginPath()
      c.moveTo(-11, -18 - j * 9)
      c.lineTo(0, -10 - j * 9)
      c.lineTo(11, -18 - j * 9)
      c.stroke()
    }
    c.restore()
  }
  c.restore()
  stencil(c, z.code, 1197, 207, 130)
  rect(c, '#ecefd86e', 1201, 218, 217, 3)
  stencil(c, z.name, 1202, 259, 37)
  stencil(c, 'CAUTION   /   KEEP CLEAR', 260, 1104, 26)
  for (const [x, y, w, h] of z.cover) {
    const u = (14 + x) * unit,
      v = (10 + y) * unit
    c.strokeStyle = '#dec38892'
    c.lineWidth = 4
    c.strokeRect(u - w * 35 - 11, v - h * 35 - 11, w * unit + 22, h * unit + 22)
    c.shadowBlur = 35
    c.shadowColor = '#000d'
    rect(c, '#15202a', u - w * 35, v - h * 35, w * unit, h * unit)
    c.shadowBlur = 0
    stripe(c, u - w * 35 + 6, v + h * 35 + 1, w * unit - 8, 10)
  }
  for (let j = 0; j < 96; j++) {
    const x = rand(0, W),
      y = rand(0, H)
    c.save()
    c.translate(x, y)
    c.rotate(rand(0, TAU))
    for (let i = 0; i < 5; i++) {
      const off = rand(-12, 12)
      rect(c, '#080d1e54', -9, off, rand(10, 67), 1.2)
      rect(c, '#c6e5ef34', -9, off + 1, rand(12, 68), 0.68)
    }
    c.restore()
  }
  for (let i = 0; i < 1450; i++) {
    const d = rand(12, 119)
    light(c, rand(0, W), rand(0, H), d, d * rand(0.2, 1), i % 4 ? '#0108141f' : '#d7e8ee1c')
  }
  for (let i = 0; i < 4200; i++)
    rect(c, i % 2 ? '#07101a37' : '#f9efe22a', rand(0, W), rand(0, H), rand(0.6, 9), rand(0.6, 2))
  for (let j of [0, 1]) {
    for (let i = 0; i < 120; i++) {
      let a = 0.021 * (1 - i / 120)
      c.strokeStyle = 'rgba(1,10,17,' + a + ')'
      c.strokeRect(i, i, W - 2 * i, H - 2 * i)
    }
    for (let x of [390, W / 2, 1570]) light(c, x, j * H, 291, 300, z.color + '70')
    for (let y of [350, H - 350]) light(c, W * j, y, 280, 258, '#ff9b5655')
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const x = W / 2 + s * 763,
        y = j ? H - 130 : 110
      light(c, x, y, 217, 220, stage === 2 ? '#ff591679' : '#24caff5b')
      for (let i = 0; i < 12; i++) rect(c, '#d6dfcf59', x - 112 + i * 20, y, 12, 5)
    }
  return map(c, 6)
}
function wallTexture(id) {
  const c = canvas(2160, 720)
  c.drawImage(panel, 0, 0, 2160, 720)
  if (id) {
    c.globalCompositeOperation = 'color'
    rect(c, id === 1 ? '#4185ebad' : '#d84618c2', 0, 59, 2160, 137)
    c.globalCompositeOperation = 'source-over'
  }
  return map(c)
}
function plane(g, tex, x, y, z, w, h, rx = 0) {
  if (simple) tex.anisotropy = 1
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    simple
      ? new T.MeshBasicMaterial({ map: tex })
      : new T.MeshPhongMaterial({ map: tex, shininess: 15, specular: 0x1b242c }),
  )
  g.add(m)
  m.position.set(x, y, z)
  m.rotation.x = rx
  m.receiveShadow = true
  return m
}
export function cutout() {
  const cutaway = new T.Vector4(),
    coatings = new Map()
  function fadeObstacle(prop) {
    prop.traverse((o) => {
      if (!o.isMesh) return
      const base = o.material
      if (!coatings.has(base)) {
        const m = base.clone()
        m.customProgramCacheKey = () => base.customProgramCacheKey() + '-reveal'
        m.onBeforeCompile = (shader, r) => {
          base.onBeforeCompile(shader, r)
          shader.uniforms.playerMask = { value: cutaway }
          shader.fragmentShader =
            'uniform vec4 playerMask;\n' +
            shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
            if (playerMask.z>0. && 1./gl_FragCoord.w<playerMask.w){
              vec2 gap=(gl_FragCoord.xy-playerMask.xy)/playerMask.z;
              float edge=smoothstep(.54,1.,length(gap*vec2(1.,.87)));
              float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
              if(threshold>(.105+.895*edge))discard;
            }
            #include <opaque_fragment>`,
            )
        }
        coatings.set(base, m)
      }
      o.material = coatings.get(base)
    })
  }
  return { cutaway, fadeObstacle }
}
export function arena(id) {
  const g = group(),
    zone = zones[id],
    col = zone.color,
    lit = '*' + col
  const floor = floorTexture(id),
    wall = wallTexture(id)
  const base = plane(g, floor, 0, 0, 0, 28, 20, -Math.PI / 2),
    reflect = simple ? () => {} : wetFloor(base, id)
  const ramps = group(g)
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      const x = 5.89 * s,
        z = j * 6.36
      for (let n = -1; n <= 1; n++) {
        const y = z + n * 1.36
        box(ramps, s < 0 ? lit : '*#ffb34c', x + s * 0.386, 0.018, y, 0.039, 0.019, 0.81)
        for (const a of [-1, 1]) box(ramps, steel, x + a * 0.254, 0.019, y, 0.018, 0.023, 1.18)
      }
      box(ramps, black, s * 13.68, 0.042, j * 5, 0.35, 0.11, 7.33)
      for (let k = 0; k < 17; k++) {
        box(ramps, gray, s * 13.68, 0.082, j * (1.52 + k * 0.441), 0.39, 0.08, 0.19)
        box(
          ramps,
          k % 5 === 0 ? '*#ff8432' : lit,
          s * 13.64,
          0.14,
          j * (1.52 + k * 0.441),
          0.145,
          0.035,
          0.053,
        )
      }
    }
  pack(ramps)
  const outside = group(g)
  if (id !== 1) {
    const backdrop = tex(sky)
    backdrop.repeat.set(2, 1)
    backdrop.wrapT = T.ClampToEdgeWrapping
    const dome = new T.SphereGeometry(61, simple ? 32 : 88, simple ? 20 : 64)
    const uv = dome.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      const h = uv.getY(i) - 0.5
      uv.setY(i, h < 0 ? 0.36 + h * 0.71 : 0.36 + 0.64 * (1 - (1 - 2 * h) ** 2))
    }
    const bg = new T.Mesh(
      dome,
      new T.MeshBasicMaterial({
        map: backdrop,
        side: T.BackSide,
        fog: false,
        color: id ? 0xeb9374 : 0xe6f9ff,
      }),
    )
    // Blend to a planar patch of storm clouds at the zenith, avoiding the
    // longitudinal pinch at the pole of the spherical panorama.
    bg.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 skyDir;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nskyDir=position;')
      shader.fragmentShader =
        'varying vec3 skyDir;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 ray=normalize(skyDir);
        vec2 cloudUV=vec2(.514,.836)+ray.xz*vec2(.319,.169);
        vec3 zenith=diffuse*texture2D(map,cloudUV).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,zenith,smoothstep(.435,.806,ray.y));
      `,
        )
    }
    bg.position.y = 1.85
    outside.add(bg)
    for (let i = 0; i < 40; i++) {
      const a = (TAU * i) / 40,
        d = rand(26, 39),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        h = rand(0.6, 7.6)
      box(outside, 0x172638, x, h / 2 - 7, z, 3, h + 14, 3)
      for (let j = 0; j < 6; j++)
        box(outside, j % 3 ? '*#5e9bba' : '*#e87532', x, h - 1.2 - j * 0.58, z, 3.02, 0.069, 3.02)
      box(outside, black, x, h + 0.86, z, 0.086, 2.2, 0.086)
      box(outside, redLight, x, h + 1.96, z, 0.134, 0.122, 0.134)
    }
    pack(outside)
    outside.traverse((m) => (m.castShadow = false))
  }
  const decor = group(g)
  const logo = canvas(768, 152)
  rect(logo, '#061019', 0, 0, 768, 152)
  rect(logo, col, 4, 5, 181, 142)
  stencil(logo, zone.code, 18, 106, 83, '#051621')
  stencil(logo, zone.name, 212, 105, 80, '#d6ffff')
  const sign = map(logo),
    fixtures = []
  const ceiling = group(g),
    walls = [],
    fans = [],
    rail = group(g)
  box(rail, black, 0, 0.06, 10.44, 29.42, 0.77, 0.88)
  for (const z of [10.08, 10.53, 10.82]) box(rail, gray, 0, 0.488, z, 29.4, 0.081, 0.062)
  for (let k = -7; k <= 7; k++) {
    box(rail, dark, k * 2, 0.51, 10.47, 0.19, 0.21, 0.89)
    if (k % 2 === 0)
      for (let j = 0; j < 5; j++)
        box(
          rail,
          k % 4 === 0 ? steel : 0xfca623,
          k * 2 + 0.64 + j * 0.12,
          0.457,
          10.3,
          0.063,
          0.037,
          0.239,
          0,
          -0.43,
        )
  }
  pack(rail)
  for (let i = 0; i < 4; i++) {
    const w = i % 2 ? 20 : 28,
      depth = i % 2 ? 14 : 10
    const p = group(g, Math.sin((i * Math.PI) / 2) * depth, 0, -Math.cos((i * Math.PI) / 2) * depth)
    p.rotation.y = (-i * Math.PI) / 2
    walls.push(p)
    const open = id !== 1 && (i % 2 === 0 || (id === 0 && i === 1))
    if (open) {
      for (let s of sides) {
        const len = w * 0.5 - 2.51,
          x = s * (len * 0.5 + 2.51)
        box(p, black, x, 0.42, -0.37, len, 0.84, 0.78)
        const v = plane(p, wall, x, 0.43, 0.035, len, 0.8)
        v.material.color.set(0x8294a2)
        for (let j = 0; j <= len; j += 1.64) {
          const u = s * (j + 2.59)
          box(p, gray, u, 0.707, -0.037, 0.135, 1.46, 0.197)
          box(p, lit, u, 1.421, -0.037, 0.14, 0.071, 0.199)
        }
        for (const h of [0.94, 1.34]) box(p, gray, x, h, -0.088, len, 0.059, 0.099)
        box(p, lit, x, 0.761, 0.059, len, 0.027, 0.036)
        const tower = s * (w * 0.5 - 1.04)
        box(p, dark, tower, 2.85, -0.62, 1.4, 5.72, 1.47)
        for (let j = 0; j < 3; j++)
          cyl(p, j === 1 ? 0x89411f : steel, tower + s * (j - 1) * 0.303, 2.53, 0.14, 0.122, 4.83)
        for (let j = 0; j < 9; j++) box(p, gray, tower, 0.56 + j * 0.553, 0.228, 1.21, 0.103, 0.128)
        box(p, lit, tower, 5.3, 0.16, 1.056, 0.209, 0.19)
        for (let j = 0; j < 4; j++)
          box(p, '*#fff3db', tower + (j - 1.5) * 0.28, 5.68, 0.172, 0.231, 0.226, 0.19)
        if (id === 2)
          for (let j = 0; j < 3; j++) {
            const u = s * (j * 2.9 + 4.3)
            cyl(p, gray, u, 1, -2, 0.79, 8 + j)
            for (let l = 0; l < 5; l++) cyl(p, l % 2 ? lit : dark, u, l + 1, -2, 0.83, 0.13)
            cyl(p, '*#ff671c', u, 5 + j * 0.5, -2, 0.7, 0.93)
          }
      }
      box(p, dark, 0, 1.962, -0.43, 5.3, 3.924, 0.809)
      for (const s of sides) {
        box(p, gray, s * 2.46, 1.88, 0.021, 0.39, 3.8, 0.25)
        box(p, lit, s * 2.33, 1.69, 0.197, 0.064, 3.183, 0.16)
      }
    } else {
      for (let s of sides) {
        const w2 = w / 2 - 2.4
        const m = plane(p, wall, s * (w2 * 0.5 + 2.4), 2, 0, w2, 4)
        if (!simple) {
          m.material.bumpMap = wall
          m.material.bumpScale = 0.13
          m.material.emissiveMap = wall
          m.material.emissive.setRGB(0.13, 0.22, 0.25)
        }
      }
      box(p, dark, 0, 2, -0.37, w + 0.5, 4.27, 0.704)
      for (let y of [0.11, 3.84, 4.17]) box(p, y === 4.17 ? gray : black, 0, y, 0.04, w, 0.17, 0.3)
      for (let s of [-1, 1]) {
        for (let x of [2.73, w * 0.351, w * 0.487]) {
          box(p, black, x * s, 2, 0.097, 0.248, 3.9, 0.267)
          box(p, gray, x * s, 2, 0.226, 0.13, 3.81, 0.084)
          for (let y of [0.38, 3.59]) box(p, steel, x * s, y, 0.251, 0.199, 0.199, 0.149)
        }
        cyl(p, 0x824831, s * 3, 2, 0.087, 0.072, 3.7)
        const x = s * w * 0.246
        box(p, dark, x, 3.57, 0.149, 4, 0.245, 0.457)
        box(p, '*#c7ffff', x, 3.49, 0.383, 3.42, 0.099, 0.034)
        box(p, lit, x, 3.422, 0.23, 3.59, 0.035, 0.191)
        box(p, black, s * 2.39, 1.8, 0.174, 0.381, 3.6, 0.421)
        box(p, lit, s * 2.297, 1.69, 0.391, 0.066, 3.245, 0.038)
        for (let k of [-1, 1]) box(p, hot, s * 2.466, 1.69 + k * 1.33, 0.395, 0.153, 0.211, 0.032)
      }
    }
    const signBoard = plane(p, sign, 0, 3.834, 0.473, 4.41, 0.751)
    if (!simple) {
      signBoard.material.emissiveMap = sign
      signBoard.material.emissive.setRGB(0.46, 0.56, 0.62)
    }
    box(p, dark, 0, 3.82, 0.275, 4.65, 0.838, 0.32)
    box(p, black, 0, 1.72, 0.072, 4.7, 3.44, 0.12)
    for (let j = 0; j < 14; j++) box(p, 0x263441, 0, 0.12 + j * 0.221, 0.141, 4.367, 0.206, 0.116)
    box(p, dark, 0, 3.37, 0.211, 4.61, 0.481, 0.39)
    box(p, redLight, 0, 3.381, 0.417, 2.02, 0.095, 0.029)
    for (let k = -4; k <= 4; k++) box(p, 0xf2a530, k * 0.44, 0.151, 0.203, 0.231, 0.242, 0.015, 0, 0, -0.45)
    for (const s of sides) {
      box(p, black, s * 0.13, 1.48, 0.207, 0.126, 2.86, 0.029)
      box(p, steel, s * 2, 1.48, 0.207, 0.113, 2.86, 0.029)
      for (let j = 0; j < 3; j++)
        box(p, 0xd58518, s * (1.82 - j * 0.11), 1.48, 0.211, 0.062, 0.68, 0.022, 0, 0, 0.33)
    }
    // Layered blast door frames, overhead cables, inset hazard lights.
    for (const s of sides) {
      box(p, dark, s * 1.96, 1.68, 0.247, 0.28, 3.31, 0.221)
      box(p, steel, s * 1.85, 1.69, 0.354, 0.051, 3.21, 0.035)
      for (let j = 0; j < 4; j++) {
        box(p, black, s * 1.971, 0.46 + j * 0.75, 0.385, 0.309, 0.284, 0.116)
        box(p, j === 1 ? lit : hot, s * 1.97, 0.46 + j * 0.75, 0.454, 0.207, 0.078, 0.082)
      }
      for (let j = 0; j < 6; j++) {
        const h = j * 0.491 + 0.236
        box(p, gray, s * 1.11, h, 0.205, 1.28, 0.024, 0.018)
        box(p, black, s * 1.635, h - 0.023, 0.22, 0.2, 0.128, 0.072)
      }
      for (let k = 0; k < 3; k++) box(p, steel, s * 1.5, 3.395, 0.431, 0.621, 0.047, 0.066, 0, 0, 0.15 * k)
      const flood = s * (w * 0.5 - 1.19)
      box(p, black, flood, 2.79, 0.39, 1.03, 0.31, 0.226)
      for (let k = 0; k < 4; k++)
        box(p, '*#ffdb8b', flood - 0.343 + k * 0.226, 2.79, 0.532, 0.171, 0.139, 0.061)
      if (i !== 2) {
        const pt = new T.Vector3(flood, 2.74, 0.67)
        p.localToWorld(pt)
        pt.amber = true
        fixtures.push(pt)
      }
    }
    pack(p)
    if (i !== 2)
      for (const s of sides) {
        const loc = new T.Vector3(w * 0.31 * s, open ? 1.34 : 3.57, 0.47)
        p.localToWorld(loc)
        fixtures.push(loc)
      }
  }
  // A local cutaway reveals the operative behind tall props. Dithering leaves
  // the visible fragments in the depth buffer and keeps edges easy to follow.
  const { cutaway, fadeObstacle } = cutout()
  for (const [x, z, w, h, type] of zone.cover) {
    let p = group(g, x, 0, z),
      c = type === 1 ? 0xb45b27 : gray,
      H = type ? 1.86 : 2.075
    plate(p, black, 0, H / 2, 0, w, H, h, 0.075)
    plate(p, c, 0, H * 0.55, 0, w + 0.033, H * 0.8, h + 0.033, 0.078)
    box(p, c, 0, H - 0.029, 0, w * 0.914, 0.167, h * 0.918)
    for (let s of [-1, 1]) {
      for (let t of [-1, 1]) {
        box(p, dark, s * (w / 2 - 0.069), H / 2, t * (h / 2 - 0.07), 0.23, H + 0.2, 0.228)
        cyl(p, steel, s * (w / 2 - 0.069), H + 0.103, t * (h / 2 - 0.07), 0.053, 0.016)
      }
      for (let j = 0; j < 6; j++) {
        box(
          p,
          type ? 0x87451f : black,
          0,
          0.518 + j * 0.185,
          s * (h / 2 + 0.018),
          w - 0.512,
          type ? 0.037 : 0.112,
          0.071,
        )
        box(
          p,
          type ? 0x87451f : black,
          s * (w / 2 + 0.018),
          0.518 + j * 0.185,
          0,
          0.071,
          type ? 0.037 : 0.112,
          h - 0.517,
        )
      }
      box(p, black, s * (w * 0.5 - 0.37), H + 0.063, 0, 0.132, 0.057, h * 0.92)
    }
    for (const s of sides) {
      for (const flank of sides) {
        const angle = flank > 0 ? 0 : Math.PI
        const x = s * (w / 2 - 0.236),
          z = flank * (h / 2 - 0.246)
        box(p, 0x29373e, x, H + 0.082, z, 0.294, 0.046, 0.24)
        cyl(p, steel, x, H + 0.117, z, 0.045, 0.032)
        box(p, black, x, H + 0.14, z, 0.056, 0.012, 0.014, 0, angle + 0.92)
        box(p, dark, x, H * 0.52, flank * (h / 2 + 0.035), 0.101, H * 0.96, 0.075)
        box(p, steel, x, H * 0.52, flank * (h / 2 + 0.039), 0.191, H * 0.061, 0.079)
      }
      box(p, dark, s * (w / 2 - 0.282), H + 0.084, 0, 0.093, 0.037, 0.43)
      box(p, type ? '*#ffb228' : lit, s * (w / 2 - 0.282), H + 0.112, 0, 0.052, 0.026, 0.291)
    }
    if (type) {
      p.scale.y = 0.642
      for (let k = 0; k < 6; k++)
        box(p, k % 2 ? 0xffcc51 : black, -0.32, H + 0.063, -0.472 + k * 0.169, 0.301, 0.021, 0.152, 0, -0.43)
      for (let s of [-1, 1]) {
        box(p, dark, 0.39, H * 0.69, s * (h / 2 + 0.056), 0.749, 0.35, 0.069)
        for (let j = 0; j < 4; j++)
          box(p, 0xffbe35, 0.19 + j * 0.128, H * 0.69, s * (h / 2 + 0.095), 0.076, 0.177, 0.017, 0, 0, -0.39)
        box(p, 0xdeb17b, -0.41, H * 0.47, s * (h / 2 + 0.056), 0.424, 0.298, 0.02)
        for (let j = 0; j < 7; j++)
          box(p, black, -0.55 + j * 0.046, H * 0.47, s * (h / 2 + 0.072), 0.021, 0.183, 0.008)
      }
      box(p, white, 0.223, H + 0.062, 0.086, 0.311, 0.022, 0.695)
      for (let i = 0; i < 7; i++) box(p, dark, 0.223, H + 0.082, 0.14 + i * 0.029, 0.219, 0.019, 0.017)
    } else {
      for (let k of [-1, 1]) {
        let zz = k * h * 0.212
        cyl(p, black, 0, H + 0.072, zz, 0.527, 0.076)
        const f = group(g, x, H + 0.124, z + zz)
        fans.push(f)
        for (let i = 0; i < 5; i++) {
          let a = (i * TAU) / 5
          box(f, gray, 0.24 * Math.cos(a), 0, 0.24 * Math.sin(a), 0.427, 0.023, 0.178, 0, -a - 0.44)
        }
        pack(f)
        for (let j = 1; j <= 3; j++) ring(p, dark, 0, H + 0.163, zz, j * 0.165, 0.021, Math.PI / 2)
        cyl(p, steel, 0, H + 0.18, zz, 0.089, 0.049)
      }
      box(p, cyan, 0, H - 0.207, h / 2 + 0.041, w * 0.58, 0.057, 0.044)
    }
    for (const side of sides) {
      for (let j = 0; j < 3; j++) {
        box(
          p,
          type ? 0x523024 : 0x182534,
          (w * 0.5 - 0.215) * side,
          H + 0.066,
          (j - 1) * h * 0.255,
          0.071,
          0.042,
          0.152,
        )
        box(p, type ? 0xfeb72f : steel, side * (w * 0.5 - 0.191), 1.516, 0, 0.145, 0.151, h * 0.784)
      }
      if (!type) {
        const inlet = plane(p, wall, 0, 1.026, side * (h * 0.5 + 0.074), w - 0.275, 1.26)
        if (side < 0) inlet.rotation.y = Math.PI
      }
    }
    pack(p)
    fadeObstacle(p)
  }
  for (const f of fans) fadeObstacle(f)
  box(ceiling, dark, 0, 4.84, 0, 29, 0.34, 22)
  for (let i = -12; i <= 12; i += 4) {
    box(ceiling, gray, i, 4.503, 0, 0.193, 0.347, 20)
    for (let s of [-1, 1])
      for (let z of [-6, 0, 6]) {
        box(ceiling, black, i + s * 0.34, 4.437, z, 0.421, 0.22, 3.7)
        box(ceiling, i % 8 ? '*#d4ffff' : lit, i + s * 0.34, 4.321, z, 0.241, 0.03, 3.45)
      }
  }
  for (let z = -9; z <= 9; z += 6) box(ceiling, gray, 0, 4.239, z, 28, 0.21, 0.254)
  pack(ceiling)
  return { root: g, ceiling, walls, fans, rail, outside, reflect, fixtures, id, cutaway }
}
const redLight = '*#ff3146'
const sides = [-1, 1]
