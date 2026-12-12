import * as T from 'three'
import {
  box,
  plate,
  ball,
  cyl,
  rod,
  ring,
  group,
  pack,
  gunModel,
  dark,
  gray,
  steel,
  black,
  red,
  cyan,
  white,
} from './mesh.js'
import { ops, colors, accents, TAU, clamp } from './config.js'

const sides = [-1, 1],
  cloth = 0x243342,
  buckle = 0x7d8789,
  rubber = 0x0d1523
const v = (...p) => new T.Vector3(...p)
function bone(g, name, ...pos) {
  const a = group(g, ...pos)
  a.name = name
  return a
}
// Rings describe the cross sections of fitted clothing, limbs and facial forms.
function shape(g, c, rows, n = 12) {
  const positions = [],
    uv = [],
    ids = []
  rows.forEach(([h, x, r, z = 0, offset = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = j * n + i,
        k = j * n + ((i + 1) % n)
      positions.push(offset + x * Math.sin(a), h, z - r * Math.cos(a))
      uv.push(i / n, j / rows.length)
      if (j) ids.push(b - n, b, k, k, k - n, b - n)
    }
  })
  for (let i = 2; i < n; i++) {
    let b = (rows.length - 1) * n
    ids.push(0, i - 1, i, b, b + i, b + i - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, new T.MeshPhongMaterial({ color: c }))
  g.add(m)
  return m
}
function tuft(h, col, x, y, z, ex, ey, ez, r) {
  const A = v(x, y, z),
    B = v(ex, ey, ez),
    d = B.sub(A),
    l = d.length()
  const m = shape(
    h,
    col,
    [
      [0, r * 0.51, r * 0.55],
      [l * 0.3, r, r * 0.83, -0.012],
      [l * 0.66, r * 0.67, r * 0.58, -0.023],
      [l, 0.001, 0.001, 0.014],
    ],
    7,
  )
  m.position.copy(A)
  m.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize())
}
const skin = [0xffc098, 0xc2855b, 0x975435, 0xffb98d],
  occlusion = 0x422421
function face(torso, n, hostile, type, col, trim, hat) {
  const h = bone(torso, 'head', 0, 0.766, -0.032),
    hero = !hostile
  const flesh = skin[n],
    hair = hostile ? 0x241919 : [0xeaf5ff, 0x21191d, 0x2b1b28, 0xab7fef][n]
  const strong = hostile || n === 1
  shape(
    h,
    flesh,
    [
      [-0.174, 0.058, 0.058, -0.057],
      [-0.123, strong ? 0.123 : 0.103, 0.104, -0.024],
      [-0.045, 0.141, 0.143, -0.004],
      [0.047, 0.151, 0.15, 0.001],
      [0.125, 0.141, 0.139, 0.009],
      [0.184, 0.088, 0.095, 0.02],
    ],
    18,
  )
  for (let s of sides) {
    ball(h, flesh, 0.137 * s, -0.018, 0.009, 0.027, 0.044, 0.032)
    const eye = s * 0.061
    ball(h, occlusion, eye, -0.001, -0.135, 0.039, 0.021, 0.009, 0, -s * 0.31)
    ball(h, white, eye, -0.005, -0.138, 0.035, hostile ? 0.013 : 0.016, 0.009, 0, -s * 0.31)
    ball(h, black, eye, -0.002, -0.146, 0.016, 0.019, 0.006)
    ball(h, hostile ? 0x713d1e : 0x1cadde, eye, -0.006, -0.151, 0.009, 0.013, 0.004)
    ball(h, white, eye - 0.004, 0.001, -0.155, 0.004)
    box(
      h,
      0x301e24,
      s * 0.065,
      0.026,
      -0.14,
      0.089,
      strong ? 0.022 : 0.013,
      0.013,
      0.03,
      -s * 0.34,
      s * (hostile ? 0.31 : 0.185),
    )
    if (hostile) {
      for (let j = 0; j < 2; j++) {
        const z = -0.127 + j * 0.006
        box(
          h,
          0x4e4136,
          s * (0.081 + 0.004 * j),
          -0.04 - 0.021 * j,
          z,
          0.067 - j * 0.009,
          0.013,
          0.01,
          0,
          -s * 0.55,
          s * 0.17,
        )
      }
      box(h, hair, s * 0.135, 0.018, -0.055, 0.011, 0.092, 0.046, -0.06, -s * 0.3)
    }
    if (hero || type === 2) {
      cyl(h, black, s * 0.151, 0.009, 0.023, 0.067, 0.051, 0.067, 0, 0, Math.PI / 2)
      cyl(h, buckle, s * 0.177, 0.01, 0.022, 0.049, 0.012, 0.049, 0, 0, Math.PI / 2)
      cyl(h, cloth, s * 0.184, 0.01, 0.022, 0.04, 0.015, 0.04, 0, 0, Math.PI / 2)
      box(h, hostile ? red : cyan, s * 0.195, 0.013, 0.022, 0.009, 0.048, 0.018, 0.36)
    }
  }
  shape(
    h,
    flesh,
    [
      [-0.067, 0.021, 0.014, -0.149],
      [-0.05, 0.018, 0.023, -0.149],
      [0.023, 0.011, 0.008, -0.142],
    ],
    7,
  )
  box(h, 0x522923, 0, -0.101, -0.136, 0.061, 0.009, 0.012)
  if (type === 1) {
    for (const s of sides)
      box(h, 0x422421, s * 0.034, -0.104, -0.131, 0.021, 0.008, 0.01, 0, -s * 0.29, -s * 0.32)
    if (n !== 1)
      shape(
        h,
        hair,
        [
          [-0.179, 0.062, 0.049, -0.062],
          [-0.155, 0.094, 0.079, -0.056],
          [-0.139, 0.11, 0.059, -0.048],
        ],
        14,
      )
    ball(h, hair, 0, 0.15, 0.024, 0.146, 0.097, 0.142)
  }
  if ((hostile && type !== 1) || (!hostile && n === 1)) {
    shape(
      h,
      hair,
      [
        [-0.19, 0.072, 0.062, -0.053],
        [-0.159, 0.112, 0.101, -0.044],
        [-0.095, 0.14, 0.114, -0.021],
        [-0.076, 0.134, 0.083, -0.006],
      ],
      14,
    )
    for (let s of sides) box(h, hair, 0.035 * s, -0.084, -0.139, 0.074, 0.02, 0.016, 0, -s * 0.15, -s * 0.176)
  }
  if (hostile) {
    ball(h, hair, 0, 0.096, 0.033, 0.162, 0.122, 0.158)
    if (type === 0) {
      cyl(h, black, 0, 0.068, 0, 0.17, 0.048, 0.165)
      ball(h, col, -0.018, 0.113, 0.007, 0.189, 0.087, 0.172, 0, 0, 0.165)
      plate(h, 0xffcd64, 0.063, 0.089, -0.155, 0.034, 0.042, 0.01, 0.004)
    } else if (type === 1) {
      for (let i = -3; i <= 3; i++)
        tuft(h, hair, i * 0.039, 0.1, 0, i * 0.053, 0.221 + 0.033 * Math.sin(i * 4), 0.091, 0.054)
      cyl(h, col, 0, 0.065, 0.002, 0.163, 0.073, 0.171)
      for (let s of sides) tuft(h, col, 0, 0.088, 0.169, s * 0.15, -0.079, 0.463, 0.044)
    } else if (type === 2) {
      shape(h, col, [
        [0.026, 0.194, 0.196],
        [0.11, 0.185, 0.192],
        [0.183, 0.152, 0.171],
        [0.23, 0.08, 0.081],
      ])
      box(h, black, 0, 0.041, -0.173, 0.28, 0.023, 0.144)
      box(h, 0xffc733, 0, 0.234, 0.008, 0.047, 0.009, 0.184)
    } else {
      cyl(h, col, 0, 0.116, 0.031, 0.167, 0.122, 0.16)
      plate(h, col, 0, 0.068, -0.151, 0.273, 0.027, 0.213, 0.013)
      plate(h, black, 0, -0.007, -0.121, 0.255, 0.069, 0.082, 0.022)
      box(h, red, 0, -0.009, -0.163, 0.198, 0.014, 0.01)
    }
  } else if (hat === 2) {
    plate(h, col, 0, 0.021, 0.016, 0.37, 0.379, 0.363, 0.102)
    plate(h, black, 0, 0, -0.113, 0.382, 0.174, 0.232, 0.072)
    plate(h, '*' + trim, 0, 0.013, -0.14, 0.39, 0.047, 0.185, 0.021)
    plate(h, gray, 0, -0.104, -0.137, 0.162, 0.114, 0.178, 0.028)
    for (let k = -1; k <= 1; k++) box(h, black, k * 0.031, -0.112, -0.228, 0.017, 0.066, 0.011)
    box(h, trim, 0, 0.21, 0.01, 0.044, 0.019, 0.22)
  } else {
    ball(h, hair, 0, 0.097, 0.042, 0.176, 0.155, 0.176)
    if (n === 0 || n === 3) {
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.026,
          r = 0.048 + 0.011 * Math.cos(i * 4),
          dx = n === 3 ? 0.079 : -0.049
        tuft(
          h,
          i % 3 ? hair : n === 0 ? 0xc9daef : 0x8960c1,
          x,
          0.195 + 0.014 * Math.cos(i),
          -0.003,
          x * 1.19 + dx,
          0.017 + 0.047 * Math.sin(i * 3.47),
          -0.21 + 0.37 * Math.abs(x),
          r,
        )
        tuft(h, hair, x, 0.15, 0.035, x * 1.39, 0.065 + Math.sin(i) * 0.075, 0.228, 0.058)
      }
      for (let s of sides) tuft(h, hair, s * 0.114, 0.12, -0.074, s * 0.157, -0.114, -0.105, 0.055)
      if (n === 0) {
        const tail = bone(h, 'tail', 0, 0.167, 0.147)
        ball(tail, trim, 0, 0, 0, 0.078, 0.076, 0.083)
        for (let i = -3; i <= 3; i++) {
          tuft(tail, hair, 0, 0, 0.014, i * 0.033, 0.154, 0.253, 0.082)
          tuft(
            tail,
            i % 2 ? 0xc4d7ec : hair,
            i * 0.023,
            0.085,
            0.162,
            i * 0.062,
            -0.21 + 0.073 * Math.cos(i),
            0.468 + 0.089 * Math.cos(i * 4),
            0.085,
          )
        }
        pack(tail)
      } else {
        shape(h, dark, [
          [-0.185, 0.087, 0.124, -0.032],
          [-0.11, 0.142, 0.15, -0.023],
          [-0.058, 0.148, 0.158, -0.018],
        ])
        for (let s of sides)
          box(h, '*' + trim, s * 0.071, -0.117, -0.158, 0.081, 0.012, 0.009, 0, -s * 0.45, s * 0.52)
      }
    } else if (n === 1) {
      plate(h, hair, 0, 0.163, 0.009, 0.29, 0.127, 0.289, 0.041)
      for (let s of sides) box(h, steel, s * 0.14, 0.081, 0.008, 0.022, 0.068, 0.108)
    } else
      for (let s of sides)
        for (let j = 0; j < 13; j++) {
          ball(
            h,
            hair,
            s * 0.169 + 0.068 * Math.sin(j),
            0.168 + 0.06 * Math.cos(j),
            0.124 + 0.061 * Math.sin(j * 3),
            0.083,
          )
        }
    if (hat === 1 || n === 2) {
      plate(h, black, 0, 0.005, -0.12, 0.291, 0.082, 0.11, 0.029)
      plate(h, '*' + (hat === 1 ? trim : '#aaff2d'), 0, 0.009, -0.139, 0.303, 0.046, 0.092, 0.021)
      box(h, white, 0.073, 0.018, -0.185, 0.014, 0.045, 0.008, 0, 0, -0.37)
    }
  }
  pack(h)
  h.scale.setScalar(hostile ? 1.01 : 1.115)
}
function body(n, kit, type = -1) {
  const host = type >= 0,
    heavy = host ? type === 2 : n === 1,
    runner = type === 1
  const fabric = host ? [0x5a393b, 0x344034, 0x423b2c, 0x3e354d][type] : cloth
  const col = host ? [0xd22f20, 0xf04b16, 0xdf951c, 0x9553c6][type] : colors[kit.armor]
  const trim = host ? 0xff3923 : accents[kit.trim],
    unit = host ? red : cyan
  const core = group(),
    chest = bone(core, 'chest'),
    belt = bone(core, 'belt')
  const w = heavy ? 1.29 : host ? 1.06 : 1
  shape(chest, host ? fabric : dark, [
    [-0.074, 0.156, 0.111],
    [0.084, 0.17, 0.107],
    [0.197, 0.165, 0.12],
    [0.421, 0.247, 0.146],
    [0.508, 0.244, 0.134],
    [0.589, 0.098, 0.094],
  ])
  shape(chest, runner ? skin[n] : host ? 0x322d2c : col, [
    [0.262, 0.19, 0.147],
    [0.407, 0.253, 0.164],
    [0.487, 0.257, 0.147],
    [0.554, 0.18, 0.119],
  ])
  cyl(chest, skin[n], 0, 0.615, 0, 0.081, 0.211)
  for (let j = 0; j < 3; j++)
    plate(chest, host ? dark : gray, 0, 0.138 + j * 0.055, -0.1, 0.296, 0.051, 0.068, 0.012)
  for (let s of sides) {
    box(chest, black, s * 0.161, 0.398, -0.138, 0.047, 0.321, 0.064, 0, 0, -s * 0.138)
    box(chest, buckle, s * 0.151, 0.466, -0.174, 0.055, 0.04, 0.016)
    plate(chest, dark, s * 0.117, 0.294, -0.165, 0.116, 0.142, 0.063, 0.015)
    box(chest, gray, s * 0.117, 0.318, -0.202, 0.106, 0.041, 0.02)
    plate(chest, host ? col : dark, s * 0.186, 0.087, 0.017, 0.099, 0.136, 0.145, 0.02)
    plate(chest, heavy ? col : dark, s * 0.145, 0.423, 0.119, 0.134, 0.295, 0.107, 0.026)
    for (let j = 0; j < 3; j++) box(chest, buckle, s * 0.139, 0.471 - j * 0.034, 0.176, 0.094, 0.011, 0.016)
  }
  plate(chest, black, 0, 0.342, 0.159, 0.283, 0.357, 0.121, 0.034)
  plate(chest, col, 0, 0.372, 0.219, 0.234, 0.199, 0.058, 0.017)
  for (let k = -1; k <= 1; k++) box(chest, unit, k * 0.047, 0.372, 0.253, 0.026, 0.1, 0.009, 0, 0, -0.213)
  if (host) {
    for (let i = 0; i < 8; i++)
      cyl(chest, 0xb3924e, -0.178 + i * 0.049, 0.519 - i * 0.032, -0.195, 0.011, 0.087, 0.011, 0, 0, -0.57)
  } else {
    plate(chest, dark, 0, 0.434, -0.171, 0.179, 0.081, 0.036, 0.011)
    for (let i = -1; i <= 1; i++) box(chest, cyan, i * 0.034, 0.436, -0.191, 0.015, 0.045, 0.009, 0, 0, -0.24)
  }
  cyl(chest, host ? col : trim, 0, 0.579, 0.003, 0.167, 0.092, 0.144)
  if ((!host && (n === 0 || n === 3)) || runner) {
    const scarf = bone(chest, 'scarf', 0, 0.584, 0.101)
    for (let s of sides) {
      rod(scarf, trim, [0, 0, 0], [s * 0.107, -0.045, 0.282], 0.057, 0.021)
      rod(scarf, trim, [s * 0.105, -0.041, 0.261], [s * 0.212, -0.207, 0.615 + s * 0.115], 0.067, 0.025, true)
    }
    pack(scarf)
  }
  face(chest, n, host, type, col, trim, kit.hat)
  const carry = bone(chest, 'carry', 0.126, 0.426, -0.266)
  for (const s of sides) {
    const a = [s * 0.25, 0.477, 0.008],
      b = [s * 0.335, 0.222, s === 1 ? -0.132 : -0.19],
      d = s === 1 ? [0.134, 0.323, -0.321] : [0.064, 0.351, -0.548]
    const g = runner ? bone(chest, 'fist' + s, ...a) : chest
    if (runner) {
      b.splice(0, 3, s * 0.064, -0.302, -0.066)
      d.splice(0, 3, -s * 0.093, 0.129, -0.274)
    }
    const start = runner ? [0, 0, 0] : a
    const bare = host || n === 1
    rod(g, bare ? skin[n] : dark, start, b, 0.079)
    ball(
      g,
      bare ? skin[n] : cloth,
      s * (runner ? 0.043 : 0.292),
      runner ? -0.138 : 0.371,
      -0.048,
      0.087,
      0.128,
      0.091,
      -0.52,
    )
    ball(g, bare ? skin[n] : dark, ...b, 0.078)
    const fore = runner ? bone(g, 'elbow' + s, ...b) : g
    const root = runner ? [0, 0, 0] : b
    rod(fore, bare ? skin[n] : rubber, root, d, 0.072)
    const point = (t) => root.map((n, i) => n + (d[i] - n) * t)
    rod(fore, runner ? cloth : col, point(0.18), point(0.72), 0.082, 0.076)
    rod(fore, runner ? col : rubber, point(0.58), point(0.68), 0.082)
    rod(fore, black, point(0.79), point(0.96), 0.075)
    plate(fore, black, ...d, 0.136, 0.153, 0.14, 0.046, 0, -s * 0.17)
    for (let f = 0; f < 4; f++) {
      const y = d[1] - 0.052 + f * 0.035
      plate(fore, 0x283444, d[0], y, d[2] - 0.057, 0.108, 0.032, 0.055, 0.012)
      if (runner) plate(fore, 0xb0462e, d[0] + s * 0.041, y, d[2] - 0.073, 0.038, 0.022, 0.031, 0.007)
    }
    ball(fore, rubber, d[0] - s * 0.062, d[1] + 0.012, d[2] - 0.011, 0.04, 0.057, 0.042, -0.36)
    if (runner) {
      rod(g, 0x514833, [s * 0.038, -0.121, -0.035], [s * 0.047, -0.166, -0.04], 0.097)
      pack(fore)
    }
    const pad = heavy ? 0.141 : 0.104
    ball(chest, col, s * 0.265, 0.484, 0.008, pad, pad * 0.96, pad * 1.13)
    plate(chest, col, s * 0.302, 0.498, 0.008, pad * 1.35, pad * 1.28, pad * 2, 0.039, 0.1, 0.02, s * 0.31)
    box(
      chest,
      host ? 0xffdf99 : trim,
      s * (heavy ? 0.394 : 0.373),
      0.504,
      0.001,
      0.02,
      0.077,
      0.025,
      0.2,
      0,
      s * 0.31,
    )
    const crest = heavy ? 0.391 : 0.37
    plate(chest, black, s * crest, 0.497, 0.008, 0.02, 0.091, 0.114, 0.006, 0, 0, s * 0.31)
    for (let j = 0; j < 2; j++)
      box(
        chest,
        j === 0 ? unit : trim,
        s * (crest + 0.01),
        0.474 + 0.035 * j,
        0.005,
        0.021,
        0.016,
        0.079,
        -0.26,
        0,
        s * 0.31,
      )
    if (!runner) {
      const offset = heavy ? 0.135 : 0.103
      box(chest, host ? fabric : gray, s * 0.272, 0.492, -offset, 0.11, 0.07, 0.028, 0.135, 0, s * 0.22)
      box(
        chest,
        host ? 0xfda23b : trim,
        s * 0.276,
        0.487,
        -offset - 0.017,
        0.061,
        0.016,
        0.016,
        0.12,
        0,
        s * 0.22,
      )
    }
    if (runner) pack(g)
  }
  if (host && !runner) {
    const long = [0.778, 0.44, 0.814, 0.75][type]
    plate(carry, black, 0, 0, -long * 0.32, 0.141, 0.127, long * 0.81, 0.017)
    plate(carry, gray, 0, 0.031, -0.15, 0.149, 0.11, 0.32, 0.022)
    box(carry, col, 0, 0.099, -0.163, 0.101, 0.025, 0.242)
    box(carry, red, 0, 0.107, -0.162, 0.034, 0.014, 0.116)
    box(carry, black, 0, -0.097, -0.129, 0.083, 0.18, 0.079, 0.27)
    cyl(carry, black, 0, 0, -long * 0.858, heavy ? 0.093 : 0.046, 0.322, heavy ? 0.093 : 0.046, Math.PI / 2)
    cyl(
      carry,
      red,
      0,
      0,
      -long * 0.858 - 0.162,
      heavy ? 0.062 : 0.031,
      0.006,
      heavy ? 0.062 : 0.031,
      Math.PI / 2,
    )
    if (heavy)
      for (let i = 0; i < 6; i++)
        cyl(
          carry,
          steel,
          Math.cos((i * TAU) / 6) * 0.069,
          Math.sin((i * TAU) / 6) * 0.069,
          -0.586,
          0.018,
          0.544,
          0.018,
          Math.PI / 2,
        )
    pack(carry)
  }
  // Gear silhouettes identify the squad even when seen from above.
  if (host) {
    if (!runner) {
      plate(chest, fabric, -0.197, 0.391, 0.152, 0.135, 0.31, 0.132, 0.026)
      rod(chest, black, [-0.223, 0.52, 0.177], [-0.255, 0.76, 0.192], 0.011)
      box(chest, unit, -0.22, 0.57, 0.182, 0.023, 0.015, 0.024)
      for (let j = 0; j < 3; j++) box(chest, black, -0.223, 0.421 + j * 0.031, 0.216, 0.082, 0.014, 0.016)
    }
    if (type === 3)
      for (const s of sides) {
        cyl(chest, 0x653674, s * 0.104, 0.436, 0.226, 0.067, 0.283)
        for (const y of [0.342, 0.536]) cyl(chest, 0xf8ae52, s * 0.104, y, 0.226, 0.071, 0.03)
      }
    if (type === 2)
      for (const s of sides) {
        plate(chest, gray, s * 0.27, 0.562, 0.02, 0.227, 0.064, 0.234, 0.014, 0, 0, -s * 0.16)
        for (let k = 0; k < 3; k++)
          box(
            chest,
            k === 1 ? col : black,
            s * 0.255,
            0.597,
            0.071 - k * 0.057,
            0.147,
            0.012,
            0.031,
            0,
            0,
            -s * 0.16,
          )
      }
    for (let i = 0; i < 4; i++) {
      plate(belt, cloth, (i - 1.5) * 0.076, 0.071, -0.113, 0.061, 0.112, 0.07, 0.007, 0, -(i - 1.5) * 0.15)
      box(belt, buckle, (i - 1.5) * 0.076, 0.084, -0.151, 0.036, 0.013, 0.01)
    }
  } else {
    for (const s of sides) {
      plate(chest, black, s * 0.134, 0.373, 0.202, 0.112, 0.328, 0.106, 0.031, -0.163, 0, -s * 0.14)
      plate(chest, col, s * 0.139, 0.401, 0.246, 0.095, 0.208, 0.056, 0.022, -0.163, 0, -s * 0.14)
      for (let j = 0; j < 3; j++)
        box(
          chest,
          j === 0 ? unit : trim,
          s * 0.138,
          0.456 - j * 0.039,
          0.278,
          0.069,
          0.016,
          0.026,
          0.134,
          0,
          -s * 0.14,
        )
      plate(chest, col, s * 0.129, 0.281, -0.142, 0.102, 0.087, 0.069, 0.015, 0.071, 0, s * 0.31)
      box(chest, trim, s * 0.121, 0.284, -0.181, 0.069, 0.013, 0.019, 0, 0, s * 0.31)
      box(chest, black, s * 0.154, 0.516, -0.127, 0.092, 0.067, 0.062, -0.29, 0, s * 0.3)
      box(chest, unit, s * 0.154, 0.518, -0.171, 0.052, 0.017, 0.015, 0, 0, s * 0.3)
    }
    if (n === 2)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.092
        cyl(chest, black, x, 0.473, 0.264, 0.042, 0.203)
        cyl(chest, '*' + trim, x, 0.548, 0.264, 0.043, 0.045)
        cyl(chest, steel, x, 0.593, 0.264, 0.034, 0.029)
      }
    if (n === 1)
      for (const s of sides) {
        plate(chest, black, s * 0.278, 0.573, 0.008, 0.261, 0.095, 0.304, 0.022, 0, 0, -s * 0.18)
        plate(chest, col, s * 0.277, 0.604, 0.008, 0.239, 0.057, 0.269, 0.021, 0, 0, -s * 0.18)
        box(chest, trim, s * 0.273, 0.636, 0.015, 0.042, 0.011, 0.235, 0, 0, -s * 0.18)
      }
  }
  pack(chest)
  chest.scale.x = w
  plate(belt, fabric, 0, 0.013, 0, 0.357, 0.205, 0.232, 0.074)
  cyl(belt, black, 0, 0.107, 0, 0.207, 0.067, 0.151)
  plate(belt, buckle, 0, 0.108, -0.141, 0.12, 0.059, 0.033, 0.007)
  for (let s of sides) {
    const thigh = bone(core, 'hip' + s),
      shin = bone(core, 'shin' + s),
      boot = bone(core, 'boot' + s)
    shape(thigh, fabric, [
      [-0.411, 0.074, 0.079],
      [-0.342, 0.089, 0.109],
      [-0.299, 0.105, 0.112],
      [-0.135, 0.112, 0.125],
      [-0.047, 0.108, 0.117],
      [0.055, 0.076, 0.085],
    ])
    cyl(thigh, rubber, 0, -0.222, 0, 0.112, 0.036, 0.13)
    cyl(thigh, rubber, 0, -0.112, 0, 0.118, 0.031, 0.131)
    plate(thigh, host ? cloth : col, s * 0.103, -0.174, 0, 0.064, 0.154, 0.155, 0.012)
    box(thigh, host ? black : trim, s * 0.137, -0.139, 0, 0.009, 0.029, 0.103)
    ball(shin, fabric, 0, 0.005, 0, 0.082, 0.103, 0.091)
    plate(shin, host ? dark : col, 0, 0.008, -0.075, 0.146, 0.158, 0.088, 0.032, 0.061)
    shape(shin, rubber, [
      [-0.412, 0.067, 0.079],
      [-0.289, 0.068, 0.076],
      [-0.12, 0.098, 0.105],
      [0, 0.075, 0.073],
    ])
    cyl(shin, host ? fabric : gray, 0, -0.131, 0, 0.097, 0.106, 0.103)
    for (let j = 0; j < 3; j++)
      box(shin, host ? 0x4f4d4a : trim, 0, -0.154 - j * 0.044, -0.09, 0.102, 0.018, 0.016)
    plate(boot, black, 0, -0.007, -0.048, 0.171, 0.176, 0.294, 0.035)
    plate(boot, host ? cloth : col, 0, -0.032, -0.144, 0.182, 0.101, 0.16, 0.022)
    plate(boot, rubber, 0, -0.091, -0.061, 0.19, 0.044, 0.339, 0.014)
    box(boot, trim, 0, -0.069, 0.098, 0.127, 0.027, 0.022)
    for (const edge of [-1, 1])
      box(shin, host ? buckle : gray, edge * 0.053, 0.008, -0.122, 0.014, 0.089, 0.014, 0.061, 0, 0)
    plate(shin, host ? cloth : col, 0, -0.213, -0.079, 0.136, 0.154, 0.052, 0.012, -0.13)
    box(shin, host ? rubber : trim, 0, -0.17, -0.109, 0.097, 0.021, 0.015, -0.13)
    for (let j = 0; j < 3; j++)
      box(boot, steel, 0, 0.035 + j * 0.021, -0.138 + j * 0.026, 0.104, 0.009, 0.012, 0.17, -0.012, 0)
    for (const s of sides) box(boot, black, s * 0.088, -0.038, -0.115, 0.021, 0.056, 0.076, -0.16)
    for (const part of [thigh, shin, boot]) pack(part)
  }
  pack(belt)
  return core
}

const down = v(0, -1, 0)
const reach = v(),
  bend = v(),
  ankle = v(),
  hip = v(),
  knee = v(),
  tmp = v()
function rig(root, height, host = false) {
  const n = (id) => root.getObjectByName(id)
  const chest = n('chest'),
    belt = n('belt'),
    head = n('head'),
    gun = n('carry'),
    tail = n('tail'),
    scarf = n('scarf')
  const legs = sides.map((s) => ({
    s,
    upper: n('hip' + s),
    lower: n('shin' + s),
    foot: n('boot' + s),
    arm: n('fist' + s),
    elbow: n('elbow' + s),
  }))
  root.scale.setScalar(height / 1.86)
  return {
    root,
    gun,
    torso: chest,
    equip(id) {
      gun.clear()
      const model = gunModel(id)
      model.scale.setScalar(0.735)
      gun.add(model)
    },
    pose(t, data, preview = false) {
      const p = data || {},
        a = p.aimYaw ?? p.facing ?? 0,
        ph = p.phase || 0,
        pace = p.pace ?? p.gait ?? 0
      const strafe = ((p.ax || 0) * Math.cos(a) + (p.az || 0) * Math.sin(a)) * pace,
        forward = ((p.ax || 0) * Math.sin(a) - (p.az || 0) * Math.cos(a)) * pace
      const air = clamp((p.lift || 0) * 1.7, 0, 1) * (p.grounded ? 0 : 1),
        landing = p.land || 0
      const dash = clamp((p.dash || 0) * 8, 0, 1),
        hit = clamp((p.hit || 0) * 11, 0, 1),
        kick = p.kick ?? p.recoil ?? 0
      const draw = p.windup > 0 ? 1 - p.windup * 0.91 : 0
      const jab = p.lunge > 0 ? Math.sin((Math.PI * p.lunge) / 0.182) ** 0.6 : 0
      const twist = (p.fist || 0) * (0.57 * draw - 0.63 * jab)
      const step = pace * (1 - air) * (1 - dash)
      const height =
        0.867 +
        step * (0.046 * Math.cos(ph * 2) - 0.035) -
        dash * 0.226 -
        0.129 * landing -
        0.043 * air -
        0.14 * draw
      const sway = 0.047 * Math.sin(ph) * step
      belt.position.set(sway, height, 0)
      belt.rotation.y = Math.sin(ph) * 0.195 * forward
      chest.position.set(sway, height + 0.009 * Math.cos(t * 3), -0.02 + 0.032 * kick)
      chest.rotation.set(
        -0.082 - 0.168 * forward - 0.39 * dash + 0.22 * hit + 0.092 * kick + 0.15 * draw - 0.28 * jab,
        0.054 * Math.cos(ph) * step - 0.036 + twist,
        -0.19 * strafe - 0.041 * step * Math.sin(ph),
      )
      head.rotation.set(
        0.082 + 0.159 * forward + 0.165 * dash + 0.025 * Math.cos(t * 3),
        -0.082 - 0.109 * strafe - twist * 0.76,
        0.108 * strafe - 0.053 * hit,
      )
      gun.rotation.x =
        (preview ? -0.24 : 0.079 + 0.105 * forward + 0.32 * dash) + kick * 0.1 - (p.lift || 0) * 0.082
      gun.position.z = -0.266 + 0.065 * kick
      if (tail) {
        tail.rotation.x = -0.095 - 0.339 * pace + 0.115 * Math.sin(t * 6) + 0.11 * Math.cos(ph * 2) * step
        tail.rotation.y = -0.61 * strafe + 0.112 * Math.sin(t * 4)
      }
      if (scarf) {
        scarf.rotation.y = -0.69 * strafe + 0.22 * Math.cos(t * 6)
        scarf.rotation.x = 0.17 - 0.46 * pace + 0.106 * Math.sin(t * 11)
      }
      for (const { s, upper, lower, foot, arm, elbow } of legs) {
        const cycle = ph + (s > 0 ? 0 : Math.PI)
        const contact = Math.cos(cycle),
          lift = Math.max(0, -Math.sin(cycle))
        const stepLen = 0.456 * contact * (1 - dash) * (1 - air)
        hip.set(s * 0.115 + sway, height, Math.sin(ph) * s * 0.046 * forward)
        ankle.set(
          s * 0.153 + stepLen * strafe,
          0.113 + 0.29 * lift * step + 0.073 * dash + air * (s > 0 ? 0.32 : 0.179),
          -stepLen * forward + s * (0.107 * (1 - pace) + dash * 0.26 + air * 0.31),
        )
        reach.subVectors(ankle, hip)
        const l = clamp(reach.length(), 0.235, 0.828)
        reach.normalize()
        ankle.copy(hip).addScaledVector(reach, l)
        bend.set(0.21 * s + strafe * 0.28, 0, -1)
        bend.addScaledVector(reach, -reach.dot(bend)).normalize()
        knee
          .copy(hip)
          .addScaledVector(reach, l * 0.5)
          .addScaledVector(bend, Math.sqrt(0.415 ** 2 - l * l * 0.25))
        upper.position.copy(hip)
        lower.position.copy(knee)
        foot.position.copy(ankle)
        upper.quaternion.setFromUnitVectors(down, tmp.subVectors(knee, hip).normalize())
        lower.quaternion.setFromUnitVectors(down, tmp.subVectors(ankle, knee).normalize())
        foot.rotation.set(-0.62 * lift * step - 0.49 * air, -s * 0.14 - 0.27 * strafe, 0)
        if (arm) {
          const striking = p.fist === s
          const blend = Math.max(draw, jab)
          arm.rotation.x =
            (-contact * 0.68 * pace + 0.14) * (1 - blend) +
            (striking ? 1.16 * jab - 0.45 * draw : 0.32 * draw - 0.19 * jab)
          arm.rotation.y = s * (0.11 + (striking ? 0.29 * jab : 0.17 * draw))
          elbow.rotation.x = 0.26 - arm.rotation.x * 0.34 + (striking ? 0.88 * draw - 1.21 * jab : 0.49 * jab)
          elbow.rotation.y = s * 0.145
        }
      }
    },
  }
}
const library = new Map()
export function trooper(e) {
  const key = e.type * 4 + e.skin
  if (!library.has(key)) library.set(key, body(e.skin, {}, e.type))
  const m = library.get(key).clone()
  m.motion = rig(m, e.height, true)
  return m
}
export function hero(n, kit) {
  return rig(body(n, kit), ops[n].height)
}
