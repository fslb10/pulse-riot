import * as T from 'three'
import {
  group,
  box,
  cyl,
  ball,
  plate,
  rod,
  ring,
  pack,
  gunModel,
  steel,
  black,
  dark,
  gray,
  hot,
} from './mesh.js'
import { colors, accents, guns, TAU, clamp } from './config.js'
const alloy = 0x708496,
  bronze = 0xcd6b3a
const registry = new Map()
function label(text, color, background, number = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 144
  const c = canvas.getContext('2d')
  c.fillStyle = background
  c.fillRect(0, 0, 384, 144)
  if (number) {
    c.fillStyle = color
    c.font = 'italic 900 102px Display,Arial'
    c.fillText(text, 16, 109)
    c.font = '900 83px Tech,Arial'
    c.fillText('∞', 263, 104)
    for (let j = 0; j < 15; j++) c.fillRect(17 + 23 * j, 124, 17, 7)
    c.fillRect(17, 5, 341, 4)
    c.fillStyle = '#c3feff'
    c.fillRect(237, 27, 4, 73)
  } else {
    c.fillStyle = color
    c.font = '900 58px Tech,Arial'
    c.fillText(text, 8, 110)
    c.fillRect(7, 12, 102, 18)
    for (let j = 0; j < 15; j++) c.fillRect(131 + 15 * j, 12, j % 3 === 0 ? 11 : 5, 22)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshBasicMaterial({ map })
}
function star() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  const light = c.createRadialGradient(128, 128, 0, 128, 128, 126)
  for (const [t, a] of [
    [0, 1],
    [0.16, 0.82],
    [0.36, 0.32],
    [0.62, 0.1],
    [1, 0],
  ])
    light.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = light
  c.fillRect(0, 0, 256, 256)
  c.translate(128, 128)
  for (let j = 0; j < 12; j++) {
    c.rotate(0.524)
    c.fillStyle = light
    c.beginPath()
    c.moveTo(0, 12)
    c.lineTo(j % 3 === 0 ? 126 : 68, 0)
    c.lineTo(0, -12)
    c.fill()
  }
  c.fillStyle = 'white'
  for (let j = 0; j < 8; j++) {
    c.rotate(0.785)
    c.beginPath()
    c.moveTo(0, 5)
    c.lineTo(j % 2 ? 83 : 39, 0)
    c.lineTo(0, -6)
    c.fill()
  }
  return new T.CanvasTexture(canvas)
}
let flashTex
function display(g, id) {
  const tint = guns[id].c,
    screen = group(g, 0, 0.224, 0.006)
  screen.rotation.x = -0.5
  screen.scale.setScalar(0.846)
  plate(screen, gray, 0, 0, 0, 0.268, 0.13, 0.064, 0.016)
  plate(screen, black, 0, 0, 0.031, 0.253, 0.12, 0.021, 0.006)
  const lcd = new T.Mesh(
    new T.PlaneGeometry(0.219, 0.084),
    label(['PX1', 'S07', 'RL9', 'BX4', 'HN5', 'RC6', 'AC7', 'IF8'][id], tint, '#031222', true),
  )
  lcd.position.z = 0.043
  screen.add(lcd)
  for (const s of [-1, 1]) {
    cyl(screen, alloy, s * 0.117, 0.042, 0.044, 0.007, 0.006, 0.007, Math.PI / 2)
    cyl(screen, alloy, s * 0.117, -0.042, 0.044, 0.007, 0.006, 0.007, Math.PI / 2)
    box(screen, hot, s * 0.117, 0, 0.044, 0.005, 0.041, 0.005)
  }
  pack(screen)
  const tag = new T.Mesh(
    new T.PlaneGeometry(0.215, 0.067),
    label(['PULSE', 'BURST', 'LANCE', 'BLAST', 'SWARM', 'DISK', 'ARC', 'FIRE'][id], '#101827', '#ffa72d'),
  )
  tag.position.set(-0.163, 0.11, -0.25)
  tag.rotation.y = -Math.PI / 2
  g.add(tag)
}
function casing(id) {
  const g = gunModel(id),
    c = guns[id].c,
    neon = '*' + c
  const n = [0.84, 0.692, 1.04, 0.74, 0.78, 0.71, 0.82, 0.729][id],
    r = [0.145, 0.16, 0.151, 0.257, 0.26, 0.22, 0.17, 0.19][id]
  const paint = [0xc8d1cf, 0xff9224, 0x9e87dd, 0xfa4822, 0x96c83f, 0xe54498, 0x508aed, 0xfe6321][id]
  display(g, id)
  for (const s of [-1, 1]) {
    plate(g, 0x293242, 0.136 * s, 0.052, -0.21, 0.036, 0.167, 0.346, 0.012)
    plate(g, paint, 0.141 * s, 0.111, -0.223, 0.041, 0.081, 0.321, 0.009)
    for (let i = 0; i < 5; i++)
      box(g, neon, s * 0.157, 0.023, -0.323 + i * 0.049, 0.009, 0.062, 0.021, -0.291)
    for (let j = 0; j < 3; j++) {
      const z = -0.084 - j * 0.175
      cyl(g, black, s * 0.158, 0.143, z, 0.014, 0.019, 0.014, 0, 0, Math.PI / 2)
      cyl(g, alloy, s * 0.167, 0.143, z, 0.008, 0.006, 0.008, 0, 0, Math.PI / 2)
    }
    plate(g, bronze, s * 0.134, 0.149, -0.389, 0.056, 0.038, 0.051, 0.008)
    for (let j = 0; j < 6; j++)
      box(g, j % 3 ? gray : steel, s * 0.122, 0.18, -0.22 - j * 0.028, 0.049, 0.027, 0.012)
    plate(g, black, s * 0.119, 0.17, -0.558, 0.049, 0.031, 0.21, 0.009)
    for (let j = 0; j < 4; j++) box(g, steel, s * 0.12, 0.194, -0.482 - 0.041 * j, 0.042, 0.013, 0.014)
    plate(g, gray, s * 0.113, 0.211, -0.454, 0.046, 0.09, 0.105, 0.009, -0.28, 0, s * 0.16)
    box(g, black, s * 0.117, 0.219, -0.394, 0.032, 0.059, 0.028, -0.28, 0, s * 0.16)
    box(g, neon, s * 0.118, 0.221, -0.375, 0.014, 0.019, 0.014, -0.31)
    for (let j = 0; j < 5; j++) {
      box(g, j === 0 ? hot : steel, s * 0.077, 0.202, -0.088 - j * 0.031, 0.023, 0.012, 0.016, 0, 0.14 * s)
    }
  }
  const coil = group(g, 0, 0.013, -n)
  if (id !== 1 && id < 4) {
    for (const z of [-0.092, 0.132]) {
      ring(g, black, 0, 0.013, z - n, r, 0.022)
      ring(g, steel, 0, 0.013, z - n + 0.021, r, 0.011)
    }
    for (let j = 0; j < 12; j++) {
      const a = (TAU * j) / 12
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r
      box(coil, j % 3 ? dark : paint, x, y, 0, 0.036, 0.061, 0.181, 0, 0, a)
      box(coil, j % 3 ? neon : alloy, x * 1.14, y * 1.14, 0.022, 0.012, 0.024, 0.096, 0, 0, a)
    }
    pack(coil)
  } else if (id === 1) {
    for (let s of [-1, 1])
      for (let j = 0; j < 4; j++)
        ring(g, j === 2 ? neon : steel, 0.092 * s, 0.02, -0.683 - j * 0.051, 0.108, 0.009)
  }
  if (id === 2) {
    for (let j = 0; j < 4; j++) ring(g, j === 1 ? neon : steel, 0, 0.208, -0.122 - j * 0.066, 0.093, 0.009)
    box(g, black, 0, 0.212, -0.058, 0.123, 0.019, 0.017)
  }
  pack(g)
  flashTex ??= star()
  const flash = new T.Sprite(
    new T.SpriteMaterial({
      map: flashTex,
      color: c,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  // The flash is short and sits below the sight line in hand-camera space.
  flash.position.set(-0.054, 0.12, -n - 0.341)
  flash.renderOrder = 12
  g.add(flash)
  const glove = group(g)
  const cuff = [-0.183, -0.131, -0.552],
    elbow = [-0.393, -0.299, -0.131]
  const at = (k) => cuff.map((pt, i) => pt + (elbow[i] - pt) * k)
  rod(glove, dark, cuff, elbow, 0.093, 0.13)
  for (let j = 0; j < 5; j++) rod(glove, 0x35404d, at(0.113 * j), at(0.113 * j + 0.061), 0.106 + j * 0.004)
  rod(glove, black, at(0.28), at(0.63), 0.121)
  rod(glove, alloy, at(0.316), at(0.36), 0.125)
  rod(glove, 0x1a2537, at(0.67), at(0.89), 0.141)
  plate(glove, black, -0.156, -0.079, -0.606, 0.153, 0.163, 0.189, 0.053, -0.16)
  for (let i = 0; i < 4; i++) {
    const z = -0.559 - i * 0.052
    plate(glove, dark, -0.175, -0.025, z, 0.1, 0.108, 0.049, 0.018, 0.11, 0, 0.14)
    plate(glove, alloy, -0.219, -0.013, z, 0.022, 0.049, 0.043, 0.007, 0, 0, 0.18)
    box(glove, 0x203141, -0.233, -0.012, z, 0.009, 0.016, 0.031)
  }
  rod(glove, black, [-0.194, -0.056, -0.52], [-0.187, 0.027, -0.512], 0.046)
  plate(glove, 0x202b39, -0.181, 0.026, -0.528, 0.086, 0.082, 0.113, 0.028, -0.32, -0.12, 0.3)
  box(glove, gray, -0.216, 0.039, -0.514, 0.021, 0.036, 0.062, -0.32, -0.12, 0.3)
  pack(glove)
  const armor = group(glove)
  return { root: g, armor, flash, coil, at }
}
export function handGear(id, kit) {
  if (!registry.has(id)) registry.set(id, casing(id))
  const rig = registry.get(id),
    { armor, at } = rig
  const code = kit.armor + ':' + kit.trim
  if (code !== rig.code) {
    for (const m of armor.children) m.geometry.dispose()
    armor.clear()
    rig.code = code
    rod(armor, colors[kit.armor], at(0.42), at(0.612), 0.132)
    rod(armor, accents[kit.trim], at(0.531), at(0.571), 0.135)
    pack(armor)
  }
  return rig
}
export function animateGear(gear, id, kick, time, dt) {
  const x = clamp((kick - 0.54) * 2.17, 0, 1),
    r = [0.28, 0.41, 0.31, 0.52, 0.37, 0.29, 0.43, 0.54][id]
  gear.coil.rotation.z += dt * (0.5 + kick * 13)
  gear.flash.visible = x > 0.001
  gear.flash.scale.setScalar(r * (0.4 + 0.6 * x))
  gear.flash.material.rotation = time * 36
  gear.flash.material.opacity = x * 0.82
}
