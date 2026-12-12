import { weather } from './surface.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { colors, accents, guns, ops, TAU } from './config.js'
export const dark = 0x121d2b,
  black = 0x08111d,
  gray = 0x415264,
  steel = 0x8596a5,
  white = 0xe7eff5,
  cyan = '*#43ffff',
  red = '*#ff1a36',
  hot = 0xff5316
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
export let simple = false
const cube = new T.BoxGeometry(),
  point = new T.ConeGeometry(1, 1, 7),
  toroid = new Map()
let sphere = new T.SphereGeometry(1, 16, 10),
  cylinder = new T.CylinderGeometry(1, 1, 1, 12)
const cache = new Map(),
  paints = [
    weather(new T.MeshPhongMaterial({ vertexColors: true, shininess: 31, specular: 0x364557 })),
    new T.MeshBasicMaterial({ vertexColors: true }),
  ]
// Selected once per WebGL context, before any models are batched. A software
// rasterizer can shade the two directional lights per vertex instead of per pixel.
export function useSimpleMeshes() {
  simple = true
  sphere = new T.SphereGeometry(1, 8, 5)
  cylinder = new T.CylinderGeometry(1, 1, 1, 7)
  const lit = new T.MeshBasicMaterial({ vertexColors: true })
  lit.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `
      #include <color_vertex>
      vec3 N = normalize(mat3(modelMatrix)*normal);
      vColor.rgb *= vec3(.35,.39,.48)
        + vec3(.9,.8,.69)*max(0.,dot(N,normalize(vec3(-11.,15.,5.))))
        + vec3(.15,.43,.59)*max(0.,dot(N,normalize(vec3(3.,7.,-11.))));
    `,
    )
  }
  paints[0] = lit
}
function part(g, geo, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const l = typeof c === 'string' && c[0] === '*'
  if (!cache.has(c))
    cache.set(c, l ? new T.MeshBasicMaterial({ color: c.slice(1) }) : new T.MeshPhongMaterial({ color: c }))
  const o = new T.Mesh(geo, cache.get(c))
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.rotation.set(rx, ry, rz)
  g.add(o)
  return o
}
export const box = (g, c, x, y, z, w, h, d, ...r) => part(g, cube, c, x, y, z, w, h, d, ...r)
export const plate = (g, c, x, y, z, w, h, d, r = 0.03, ...rot) =>
  simple
    ? box(g, c, x, y, z, w, h, d, ...rot)
    : part(g, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, 1, 1, 1, ...rot)
export const ball = (g, c, x, y, z, w, h = w, d = w, ...r) => part(g, sphere, c, x, y, z, w, h, d, ...r)
export const cyl = (g, c, x, y, z, w, h, d = w, ...r) => part(g, cylinder, c, x, y, z, w, h, d, ...r)
export function ring(g, c, x, y, z, r, t = 0.03, rx = 0, ry = 0, rz = 0) {
  if (!toroid.has(t / r)) toroid.set(t / r, new T.TorusGeometry(1, t / r, simple ? 4 : 6, simple ? 14 : 32))
  return part(g, toroid.get(t / r), c, x, y, z, r, r, r, rx, ry, rz)
}
export function rod(g, c, a, b, r, s = r, taper = false) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    mid = A.clone().lerp(B, 0.5)
  const m = part(g, taper ? point : cylinder, c, ...mid, r, A.distanceTo(B), s)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return m
}
// Batch the rigid pieces that share a pivot into lit and luminous geometry.
export function pack(g) {
  const parts = [[], []]
  for (const m of [...g.children]) {
    if (!m.isMesh || m.material.map || m.material.vertexColors) continue
    m.updateMatrix()
    const a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    a.applyMatrix4(m.matrix)
    const count = a.attributes.position.count,
      arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) m.material.color.toArray(arr, i * 3)
    a.setAttribute('color', new T.BufferAttribute(arr, 3))
    parts[+!!m.material.isMeshBasicMaterial].push(a)
    g.remove(m)
  }
  parts.forEach((list, i) => {
    if (!list.length) return
    const m = new T.Mesh(mergeGeometries(list), paints[i])
    m.castShadow = !i
    m.receiveShadow = !i
    g.add(m)
  })
  return g
}
export function dispose(g) {
  g?.traverse((m) => {
    if (m.isMesh && m.material?.vertexColors) m.geometry.dispose()
  })
  g?.removeFromParent()
}
export function blaster(id) {
  const g = group(),
    c = guns[id].c,
    neon = '*' + c,
    body = [white, 0xff9424, 0xb5a5f7, 0xff4c22, 0x92cf28, 0xde449d, 0x5496fa, 0xfb651d][id],
    len = [0.85, 0.69, 1.14, 0.75, 0.86, 0.81, 1.03, 0.76][id]
  plate(g, black, 0, 0, -len * 0.43, 0.24, 0.24, len, 0.025)
  plate(g, body, 0, 0.06, -0.27, 0.275, 0.19, 0.56, 0.027)
  plate(g, gray, 0, 0.155, -0.23, 0.18, 0.05, 0.36, 0.012)
  box(g, black, 0, 0.181, -0.22, 0.11, 0.025, 0.28)
  box(g, neon, 0, 0.196, -0.22, 0.065, 0.008, 0.21)
  plate(g, black, 0, 0.09, 0.018, 0.203, 0.14, 0.038, 0.012)
  for (let k = -1; k < 2; k++) box(g, neon, k * 0.046, 0.097, 0.041, 0.024, 0.055, 0.006, 0, 0, -0.27)
  for (let s of [-1, 1]) {
    box(g, gray, 0.14 * s, 0.019, -0.238, 0.02, 0.125, 0.34)
    for (let i = 0; i < 5; i++) box(g, neon, 0.152 * s, 0.028, -0.34 + i * 0.052, 0.008, 0.076, 0.024, -0.26)
    box(g, body, s * 0.125, -0.05, -0.505, 0.04, 0.125, 0.21)
    box(g, black, s * 0.105, 0.116, -0.47, 0.02, 0.081, 0.036)
  }
  plate(g, dark, 0, -0.151, -0.1, 0.108, 0.22, 0.14, 0.015, 0.24)
  if (id === 4) {
    plate(g, gray, 0, 0.018, -0.614, 0.51, 0.345, 0.382)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.181,
        y = i ? -0.045 : 0.107
      cyl(g, body, x, y, -0.74, 0.111, 0.48, 0.111, Math.PI / 2)
      cyl(g, dark, x, y, -1, 0.105, 0.116, 0.105, Math.PI / 2)
      cyl(g, neon, x, y, -1.064, 0.079, 0.02, 0.079, Math.PI / 2)
      for (const j of [0, 1]) ring(g, black, x, y, -0.911 + j * 0.1, 0.115, 0.023)
    }
  } else if (id === 5) {
    for (let s of [-1, 1]) {
      plate(g, body, 0, s * 0.089, -0.808, 0.493, 0.092, 0.51)
      ring(g, neon, 0, s * 0.052, -0.858, 0.266, 0.023, Math.PI / 2)
      for (let j = 0; j < 5; j++) box(g, dark, s * 0.249, 0.015, -0.67 - 0.068 * j, 0.062, 0.243, 0.031)
    }
    cyl(g, neon, 0, 0, -0.836, 0.273, 0.057)
    cyl(g, black, 0, 0.151, -0.83, 0.147, 0.052)
    ring(g, neon, 0, 0.184, -0.83, 0.079, 0.015, Math.PI / 2)
  } else if (id === 6) {
    for (const side of [-1, 1]) {
      plate(g, body, side * 0.143, 0, -0.811, 0.085, 0.143, 0.693, 0.019)
      ball(g, neon, side * 0.143, 0, -1.18, 0.051)
      for (let j = 0; j < 5; j++)
        ring(g, j % 2 ? gray : neon, side * 0.143, 0, -0.7 - j * 0.066, 0.098, 0.015)
    }
    ball(g, '*#d9faff', 0, 0, -1, 0.084, 0.084, 0.167)
  } else if (id === 7) {
    cyl(g, black, 0, 0, -0.76, 0.182, 0.59, 0.182, Math.PI / 2)
    for (let j = 0; j < 6; j++) {
      ring(g, j % 2 ? neon : gray, 0, 0, -0.68 - j * 0.074, 0.183, 0.028)
    }
    for (let side of [-1, 1]) {
      cyl(g, body, side * 0.183, -0.042, -0.36, 0.103, 0.431, 0.103, Math.PI / 2)
      ring(g, dark, side * 0.18, -0.048, -0.201, 0.107, 0.028)
      box(g, neon, side * 0.18, -0.048, -0.117, 0.095, 0.055, 0.028)
    }
    cyl(g, '*#ffb828', 0, 0, -1.07, 0.138, 0.074, 0.138, Math.PI / 2)
  } else if (id === 1) {
    for (let s of [-1, 1]) {
      cyl(g, gray, 0.092 * s, 0.02, -0.68, 0.099, 0.43, 0.099, Math.PI / 2)
      cyl(g, black, 0.092 * s, 0.02, -0.88, 0.109, 0.11, 0.109, Math.PI / 2)
      cyl(g, neon, 0.092 * s, 0.02, -0.94, 0.078, 0.01, 0.078, Math.PI / 2)
    }
    box(g, black, 0, -0.107, -0.647, 0.34, 0.096, 0.21)
  } else if (id === 2) {
    for (let s of [-1, 1]) {
      plate(g, body, s * 0.105, 0.012, -0.91, 0.068, 0.16, 0.73, 0.014)
      box(g, neon, s * 0.068, 0.049, -0.91, 0.02, 0.07, 0.72)
    }
    cyl(g, black, 0, 0.208, -0.22, 0.09, 0.304, 0.09, Math.PI / 2)
    cyl(g, neon, 0, 0.208, -0.063, 0.064, 0.01, 0.064, Math.PI / 2)
  } else {
    const r = id === 0 ? 0.126 : 0.23
    cyl(g, dark, 0, 0.013, -len + 0.081, r, 0.58, r, Math.PI / 2)
    for (let i = 0; i < 3; i++)
      cyl(
        g,
        i === 1 ? neon : body,
        0,
        0.013,
        -len - 0.093 + i * 0.119,
        r * 1.056,
        0.084,
        r * 1.056,
        Math.PI / 2,
      )
    cyl(g, black, 0, 0.013, -len - 0.2, r * 1.1, 0.135, r * 1.1, Math.PI / 2)
    cyl(g, neon, 0, 0.013, -len - 0.271, r * 0.78, 0.02, r * 0.78, Math.PI / 2)
    cyl(g, '*#ffffff', 0, 0.013, -len - 0.283, r * 0.52, 0.012, r * 0.52, Math.PI / 2)
    if (id === 3)
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        box(g, gray, Math.sin(a) * 0.241, Math.cos(a) * 0.241 + 0.01, -0.77, 0.076, 0.067, 0.36, 0, 0, -a)
      }
  }
  // Painted serial bands, recessed panels and illuminated charge strips.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 7; j++)
      box(
        g,
        j === 4 ? neon : dark,
        0.107 * sign,
        0.161,
        -0.225 - j * 0.039,
        0.038,
        0.019,
        0.022,
        0,
        0.14 * sign,
      )
    for (let j = 0; j < 3; j++)
      box(
        g,
        j === 0 ? hot : black,
        0.103 * sign,
        0.16,
        -0.079 - j * 0.03,
        0.043,
        0.014,
        0.014,
        0,
        0.25 * sign,
      )
    plate(g, gray, 0.147 * sign, 0.023, -0.048, 0.032, 0.164, 0.085, 0.012)
    box(g, body, 0.122 * sign, 0.186, -0.107, 0.043, 0.059, 0.056)
    box(g, neon, 0.122 * sign, 0.191, -0.077, 0.025, 0.029, 0.008)
    for (let j = 0; j < 4; j++) cyl(g, steel, 0.137 * sign, 0.161, -0.019 - j * 0.148, 0.009, 0.026)
    for (let j = 0; j < 4; j++)
      box(g, gray, 0.143 * sign, 0.045, -0.459 - j * 0.026, 0.018, 0.123, 0.014, -0.27)
  }
  plate(g, black, 0, 0.184, -0.212, 0.193, 0.022, 0.381, 0.008)
  for (let j = 0; j < 10; j++) box(g, j > 7 ? hot : neon, 0, 0.198, -0.099 - j * 0.023, 0.08, 0.008, 0.014)
  for (let j = 0; j < 4; j++) box(g, gray, 0, 0.21, -0.343 - j * 0.028, 0.114, 0.025, 0.014)
  return pack(g)
}
const arsenal = []
export function gunModel(i) {
  return (arsenal[i] ??= blaster(i)).clone()
}
const bots = []
export function robot(id) {
  if (bots[id]) return bots[id].clone()
  const g = group(),
    base = group(g),
    accent = [hot, hot, 0xffad12, 0xaf66ff, 0xff811a, 0x5ee0fa, 0xff3215][id]
  base.name = 'body'
  function eye(p, x, y, z, r) {
    cyl(p, black, x, y, z, r * 1.43, 0.21, r * 1.43, Math.PI / 2)
    cyl(p, red, x, y, z - 0.124, r, 0.062, r, Math.PI / 2)
    ball(p, '*#ffebbc', x, y, z - 0.159, r * 0.51, r * 0.51, r * 0.24)
  }
  if (id === 0 || id === 3 || id === 5) {
    ball(base, dark, 0, 0, 0, 0.497, 0.483, 0.51)
    for (let s of [-1, 1]) {
      ball(base, id === 3 ? accent : white, 0.272 * s, 0.044, 0, 0.257, 0.431, 0.473, 0, 0, s * 0.133)
      plate(base, black, 0.521 * s, 0.027, 0.017, 0.123, 0.323, 0.141, 0.034)
      rod(base, accent, [s * 0.477, 0, 0.038], [s * 0.826, 0.286, 0.31], 0.118, 0.074, true)
      rod(base, gray, [s * 0.499, -0.069, 0.004], [s * 0.693, -0.292, 0.186], 0.094, 0.046, true)
    }
    plate(base, white, 0, 0.399, 0.024, 0.401, 0.173, 0.591, 0.065)
    box(base, red, 0, 0.493, 0.037, 0.091, 0.015, 0.471)
    eye(base, 0, 0.012, -0.433, 0.205)
    cyl(base, red, 0, -0.456, 0, 0.196, 0.05)
    if (id === 5 || id === 3) {
      const wheel = group(base)
      wheel.name = 'spin'
      ring(wheel, gray, 0, 0, 0.11, 0.732, 0.082)
      ring(wheel, red, 0, 0, 0.036, 0.731, 0.021)
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8,
          x = Math.sin(a),
          y = Math.cos(a)
        plate(wheel, white, x * 0.793, y * 0.793, 0.071, 0.211, 0.354, 0.281, 0.04, 0, 0, -a)
        box(wheel, accent, x * 0.812, y * 0.812, -0.079, 0.133, 0.322, 0.04, 0, 0, -a)
        if (id === 5)
          rod(
            wheel,
            accent,
            [x * 0.835, y * 0.835, 0.02],
            [x * 1.384 + y * 0.31, y * 1.384 - x * 0.31, 0.137],
            0.116,
            0.056,
            true,
          )
      }
      pack(wheel)
    }
  } else if (id === 1) {
    plate(base, dark, 0, 0, 0, 0.812, 0.407, 0.735, 0.13)
    plate(base, white, 0, 0.141, 0.05, 0.712, 0.221, 0.617, 0.09)
    box(base, red, 0, 0.26, 0.02, 0.111, 0.024, 0.514)
    for (let s of [-1, 1])
      for (let k of [-1, 0, 1]) {
        const x = s * 0.542,
          z = k * 0.361
        rod(base, gray, [0.18 * s, 0.088, z * 0.41], [x, 0.112, z], 0.069)
        rod(base, black, [x, 0.112, z], [x * 1.18, -0.429, z * 1.39], 0.095, 0.066, true)
        ball(base, accent, x, 0.112, z, 0.077)
      }
    eye(base, 0, 0, -0.336, 0.128)
  } else {
    const boss = id > 3
    plate(base, dark, 0, 0, 0, 1.34, 1.21, 1.08, 0.175)
    plate(base, accent, 0, 0.253, 0, 1.39, 0.858, 1.11, 0.138)
    plate(base, black, 0, 0.192, -0.49, 1.186, 0.531, 0.28, 0.096)
    box(base, red, 0, 0.207, -0.637, 0.88, 0.079, 0.023)
    for (let k = -2; k < 3; k++) box(base, gray, k * 0.142, 0.689, 0.11, 0.072, 0.022, 0.485)
    eye(base, 0, 0.161, -0.57, 0.17)
    for (let s of [-1, 1]) {
      const foot = group(base)
      foot.name = s === 1 ? 'leftFoot' : 'rightFoot'
      plate(foot, gray, s * 0.378, -0.71, 0, 0.417, 0.593, 0.631, 0.079)
      plate(foot, black, s * 0.399, -0.891, -0.092, 0.504, 0.296, 0.811, 0.055)
      plate(foot, accent, s * 0.39, -0.643, -0.326, 0.409, 0.447, 0.24, 0.052)
      pack(foot)
      plate(base, black, s * 0.79, -0.05, 0, 0.49, 0.89, 0.793, 0.132)
      plate(base, accent, s * 0.83, 0.212, 0.005, 0.58, 0.672, 0.837, 0.116)
      box(base, white, s * 0.863, 0.558, 0.053, 0.123, 0.018, 0.619)
      rod(base, white, [s * 0.541, 0.491, -0.24], [s * 0.79, 0.89, -0.51], 0.135, 0.095, true)
      plate(base, gray, s * 0.85, -0.295, -0.351, 0.488, 0.451, 0.697, 0.082)
      if (!boss)
        for (let j = -1; j <= 1; j++)
          box(base, black, s * 0.85 + j * 0.114, -0.301, -0.693, 0.036, 0.209, 0.051)
      for (let j = -1; j <= 1; j++) box(base, dark, s * 0.821 + j * 0.072, 0.225, -0.423, 0.035, 0.164, 0.017)
      if (boss) {
        cyl(base, black, s * 0.891, -0.132, -0.81, 0.287, 0.904, 0.287, Math.PI / 2)
        cyl(base, red, s * 0.891, -0.132, -1.26, 0.204, 0.038, 0.204, Math.PI / 2)
        plate(base, gray, s * 0.892, 0.697, 0.22, 0.674, 0.572, 0.883, 0.061)
        for (let k = 0; k < 4; k++)
          cyl(
            base,
            k % 2 === 0 ? red : black,
            s * (0.741 + 0.274 * (k % 2)),
            0.581 + Math.floor(k / 2) * 0.233,
            -0.247,
            0.098,
            0.111,
            0.098,
            Math.PI / 2,
          )
        if (id === 6) {
          rod(base, black, [s * 0.372, 0.597, 0.26], [s * 0.539, 1.487, 0.689], 0.175)
          rod(base, red, [s * 0.405, 0.815, 0.241], [s * 0.538, 1.372, 0.517], 0.067)
          rod(base, accent, [s * 1.02, 0.53, 0.187], [s * 1.875, 1.02, 0.494], 0.32, 0.209, true)
        }
      }
    }
  }
  pack(base)
  base.rotation.x = id === 5 || id === 3 ? -0.28 : 0
  g.scale.setScalar([1, 0.89, 1, 0.88, 1.34, 1.73, 1.46][id])
  bots[id] = g
  return g.clone()
}
