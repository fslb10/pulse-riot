import { frameTime, step } from './performance.js'
import { ready } from './surface.js'
import { Run } from './game.js'
import { View } from './view.js'
import { guns, ops, clamp } from './config.js'
import { portraits, init, refresh, dialog, $ } from './interface.js'
import { Hud } from './hud.js'
import { Mixer } from './sound.js'
const opt = {
  op: 0,
  campaign: true,
  veteran: false,
  chapter: 0,
  kits: ops.map((o) => ({ armor: o.armor, trim: o.trim, hat: 0, gun: 0 })),
  best: 0,
  volume: 73,
  music: 41,
  sens: 69,
  quality: true,
  showPerf: false,
  guide: true,
  reticle: 100,
  mute: false,
  fps: false,
  shake: true,
}
const storage = 'pulse-riot-01'
try {
  Object.assign(opt, JSON.parse(localStorage.getItem(storage)))
} catch {}
if (!['auto', 'low', 'high'].includes(opt.graphics)) opt.graphics = opt.quality ? 'auto' : 'low'
const meter = $('#perf')
const sound = new Mixer(opt),
  canvas = $('#scene'),
  hud = new Hud($('#fx')),
  modal = $('#modal')
let run,
  view,
  page = 'menu',
  t0 = performance.now(),
  debt = 0,
  drag,
  mode = 'mouse'
const keys = new Set(),
  control = {
    mx: innerWidth / 2,
    my: innerHeight * 0.36,
    touch: matchMedia('(pointer:coarse)').matches,
    move: [0, 0],
    look: [0, 0],
  }
const input = { x: 0, z: 0, fire: false, dash: false, skill: false, auto: false }
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(opt))
  } catch {}
  refresh(opt)
  sound.sync()
}
function resize() {
  hud.resize(view?.graphics.software)
  view?.resize(opt)
  if (view && opt.showPerf) meter.textContent = view.graphics.label(canvas)
}
function initView() {
  if (view) return
  view = new View(canvas)
  resize()
}
function touch(on) {
  control.touch = on
  document.body.classList.toggle('touch', on)
}
function clear() {
  keys.clear()
  control.fire = false
  control.look = [0, 0]
  control.move = [0, 0]
  input.jump = false
  input.dash = false
  input.skill = false
  drag = null
  document.querySelectorAll('.stick i').forEach((i) => (i.style.transform = ''))
}
function lock() {
  if (opt.fps && !control.touch && page === 'play' && !document.pointerLockElement) {
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {}
  }
}
function show(next, extra) {
  page = next
  clear()
  const playing = page === 'play',
    open = !playing && page !== 'menu'
  if (!playing && document.pointerLockElement) document.exitPointerLock()
  document.body.classList.toggle('play', !!run)
  document.body.classList.toggle('open', open)
  document.body.classList.toggle('dressing', next === 'loadout')
  $('#hud').hidden = !run
  canvas.hidden = !(run || next === 'loadout')
  modal.hidden = !open
  modal.className = next
  modal.innerHTML = open ? dialog(next, opt, run, extra) : ''
  if (next === 'loadout') {
    initView()
    view.showOp(opt.op, opt.kits[opt.op])
    hud.c.clearRect(0, 0, innerWidth, innerHeight)
  }
  sound.active(playing, run)
  if (playing) {
    lock()
    t0 = performance.now()
    debt = 0
    view.graphics.reset()
    meter.hidden = !opt.showPerf
    if (opt.showPerf) meter.textContent = view.graphics.label(canvas)
  }
  refresh(opt)
}
function event(name, a, b, c) {
  switch (name) {
    case 'sound':
      sound.play(a, b)
      break
    case 'room':
      view.room(a)
      hud.reset()
      view.camera(a.p, opt.fps, false)
      break
    case 'spark':
      view.spark(a, b, c)
      break
    case 'land':
      sound.play('land')
      view.trace('wave', { x: a.x, z: a.z }, 1.017, '#3fbfcf')
      break
    case 'down':
      view.down(a)
      sound.play('down', a)
      if (run.chain >= 5 && run.chain % 5 === 0) sound.play('chain')
      break
    case 'step':
      sound.play('step')
      break
    case 'boom':
      view.boom(a, b)
      sound.play(name, a)
      break
    case 'spawn':
      view.trace('wave', { x: a.x, z: a.z }, a.r * 2, '#ff483e')
      break
    case 'line':
    case 'wave':
      view.trace(name, a, b, c)
      break
    case 'hit':
      hud.hit = 0.12
      sound.play(name, a)
      break
    case 'critical':
      hud.crit = 0.145
      sound.play('critical', a)
      break
    case 'points':
      hud.kill = 0.215
      hud.points.push({ o: a, n: b, life: 0.68 })
      break
    case 'hurt':
      hud.impact = { x: a.x, z: a.z }
      hud.hurt = 0.69
      view.shake = 0.23
      sound.play(name, a)
      break
    case 'fire':
      sound.play(a)
      if (a !== 0 && a !== 7) view.shake = Math.max(view.shake, a === 3 ? 0.092 : 0.047)
      break
    case 'title':
      hud.title = { name: a, sub: b, life: 1.65 }
      break
    case 'note':
      hud.note = { name: a, col: b, life: 1.2 }
      break
    case 'upgrade':
      show('upgrade', a)
      break
    case 'end':
      sound.play(a ? 'win' : 'defeat')
      record()
      show('end', a)
      break
  }
}
function record() {
  if (run && run.score > opt.best) {
    opt.best = run.score
    save()
  }
}
async function start(loop = false) {
  await ready
  initView()
  record()
  mode = 'mouse'
  run = new Run(opt, event, loop ? run.loop + 1 : 0, loop ? run : null)
  show('play')
}
function camera() {
  opt.fps = !opt.fps
  save()
  control.fire = false
  if (opt.fps) {
    if (run) run.p.pitch = 0
    lock()
  } else if (document.pointerLockElement) document.exitPointerLock()
  if (page === 'play') {
    view.camera(run.p, opt.fps, false)
    mode = opt.fps ? 'mouse' : 'keys'
  }
}
function back() {
  if (page === 'pause') show('play')
  else show(run ? 'pause' : 'menu')
}
function pause() {
  if (page === 'play') show('pause')
}
function action(str) {
  sound.enable()
  const [a, k] = str.split(':'),
    kit = opt.kits[opt.op]
  if (a !== 'sound') sound.play('ui')
  switch (a) {
    case 'start':
    case 'retry':
      start()
      break
    case 'loop':
      start(true)
      break
    case 'menu':
      record()
      run = null
      show('menu')
      break
    case 'pause':
      pause()
      break
    case 'resume':
      show('play')
      break
    case 'back':
      back()
      break
    case 'upgrade':
      run.upgrade(+k)
      show('play')
      break
    case 'op':
    case 'gun':
    case 'armor':
    case 'trim':
    case 'hat': {
      const r = view.rot,
        was = view.dragged
      if (a === 'op') opt.op = +k
      else kit[a] = a === 'gun' ? (kit.gun + Number(k) + guns.length) % guns.length : +k
      save()
      show('loadout')
      view.rot = r
      view.dragged = was
      break
    }
    case 'difficulty':
      opt.veteran = !opt.veteran
      save()
      show('missions')
      break
    case 'chapter':
      opt.campaign = k !== 'arena'
      opt.chapter = opt.campaign ? +k : 0
      save()
      show('menu')
      break
    case 'arm':
      run.equip(+k)
      show('play')
      break
    case 'arsenal':
    case 'missions':
    case 'settings':
    case 'loadout':
    case 'controls':
      show(a)
      break
    case 'set':
      if (k === 'quality') {
        opt.graphics = { auto: 'low', low: 'high', high: 'auto' }[opt.graphics]
        opt.quality = opt.graphics !== 'low'
      } else opt[k] = !opt[k]
      save()
      resize()
      show('settings')
      break
    case 'sound':
      opt.mute = !opt.mute
      save()
      sound.play('ui')
      break
    case 'camera':
      camera()
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen?.().catch(() => {})
      break
    case 'jump':
    case 'dash':
    case 'skill':
      input[a] = true
      break
    case 'cycle':
      run.equip((run.p.gun + 1) % guns.length)
      break
  }
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#gear') && control.touch) return
  const b = e.target.closest('[data-go]')
  if (b) {
    b.blur()
    action(b.dataset.go)
  }
})
document.addEventListener('input', (e) => {
  if (e.target.dataset.set) {
    opt[e.target.dataset.set] = +e.target.value
    save()
  }
})
document.addEventListener('fullscreenchange', () => refresh(opt))
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && opt.fps && !control.touch) pause()
})
document.addEventListener('contextmenu', (e) => e.preventDefault())
addEventListener('blur', () => {
  clear()
  pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
addEventListener('pagehide', record)
addEventListener('resize', resize)
addEventListener('keydown', (e) => {
  const k = e.code
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && page === 'play')
    e.preventDefault()
  if (e.repeat) {
    if (page === 'play' && ['KeyW', 'KeyD', 'KeyA', 'KeyS', 'KeyF'].includes(k)) keys.add(k)
    return
  }
  if (k === 'Tab' && ['play', 'arsenal'].includes(page)) {
    e.preventDefault()
    show(page === 'arsenal' ? 'play' : 'arsenal')
    return
  }
  if (page === 'arsenal' && /^Digit[1-8]$/.test(k)) {
    action('arm:' + (Number(k.at(-1)) - 1))
    return
  }
  if (k === 'Escape' || k === 'KeyP') {
    if (page === 'play') pause()
    else if (['pause', 'settings', 'loadout', 'controls', 'missions', 'arsenal'].includes(page)) back()
    return
  }
  if (
    k === 'Enter' &&
    ['menu', 'loadout', 'pause', 'end'].includes(page) &&
    !document.activeElement.matches('button')
  ) {
    action(page === 'pause' ? 'resume' : 'start')
    return
  }
  if (k === 'KeyM') {
    action('sound')
    if (page === 'settings') show('settings')
    return
  }
  if (!['play', 'menu'].includes(page)) return
  if (k === 'KeyV') {
    action('camera')
    return
  }
  if (page !== 'play') return
  if (k === 'KeyG') {
    opt.showPerf = !opt.showPerf
    meter.hidden = !opt.showPerf
    meter.textContent = view.graphics.label(canvas)
    save()
    return
  }
  keys.add(k)
  if (k === 'Space') input.dash = true
  if (['ShiftLeft', 'ShiftRight', 'KeyR'].includes(k)) input.jump = true
  if (k === 'KeyQ') input.skill = true
  if (k === 'KeyE') action('cycle')
  if (k.match(/^Digit[1-8]$/)) run.equip(+k.at(-1) - 1)
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('wheel', (e) => {
  if (page === 'play') run.equip((run.p.gun + (e.deltaY < 0 ? guns.length - 1 : 1)) % guns.length)
})
addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') touch(true)
  const actionKey = e.target.closest('#gear [data-go]')
  if (actionKey && control.touch && page === 'play') {
    action(actionKey.dataset.go)
    e.preventDefault()
    return
  }
  if (e.target.closest('#mannequin')) {
    drag = e.clientX
    e.target.setPointerCapture(e.pointerId)
    return
  }
  if (e.target !== canvas || page !== 'play') return
  if (e.pointerType === 'mouse') touch(false)
  sound.enable()
  lock()
  if (e.button === 0) control.fire = true
  if (e.button === 2 && e.pointerType !== 'mouse') input.skill = true
  control.mx = e.clientX
  control.my = e.clientY
  mode = 'mouse'
})
// Mouse buttons can overlap. Pointer events report only the first down and last up.
canvas.addEventListener('mousedown', (e) => {
  if (page === 'play') {
    if (e.button === 2) input.skill = true
    if (e.button === 0) control.fire = true
  }
})
addEventListener('mouseup', (e) => {
  if (e.button === 0) control.fire = false
})
addEventListener('pointerup', (e) => {
  if (e.button === 0) control.fire = false
  drag = null
})
addEventListener('pointercancel', () => {
  control.fire = false
  drag = null
})
addEventListener('pointermove', (e) => {
  if (drag != null && page === 'loadout') {
    view.rot += (e.clientX - drag) * 0.016
    view.dragged = true
    drag = e.clientX
  }
  if (page !== 'play' || e.pointerType === 'touch') return
  if (e.movementX || e.movementY) mode = 'mouse'
  control.mx = e.clientX
  control.my = e.clientY
  if (opt.fps) {
    let q = opt.sens * 0.000036
    run.p.angle += e.movementX * q
    run.p.pitch = clamp(run.p.pitch - e.movementY * q, -1.19, 1.19)
  }
})
for (let name of ['move', 'look']) {
  const base = $('#' + name)
  let pid
  function stick(e) {
    const r = base.getBoundingClientRect(),
      x = ((e.clientX - r.left - r.width / 2) / r.width) * 2,
      y = ((e.clientY - r.top - r.height / 2) / r.height) * 2
    const raw = Math.hypot(x, y),
      d = Math.max(1, raw)
    const k = clamp((raw - 0.135) / 0.79, 0, 1) / Math.max(0.01, raw)
    control[name] = [x * k, y * k]
    base.firstElementChild.style.transform = `translate(${(x / d) * r.width * 0.33}px,${(y / d) * r.height * 0.33}px)`
  }
  base.onpointerdown = (e) => {
    base.setPointerCapture(e.pointerId)
    pid = e.pointerId
    stick(e)
  }
  base.onpointermove = (e) => {
    if (e.pointerId === pid) stick(e)
  }
  base.onlostpointercapture = () => {
    pid = null
    control[name] = [0, 0]
    base.firstElementChild.style.transform = ''
  }
}
function sample(dt) {
  const has = (k) => +keys.has(k),
    p = run.p
  let x = has('KeyD') - has('KeyA') + control.move[0],
    z = has('KeyS') - has('KeyW') + control.move[1]
  let ax = has('ArrowRight') - has('ArrowLeft') + control.look[0],
    az = has('ArrowDown') - has('ArrowUp') + control.look[1]
  input.auto = !!has('KeyF')
  input.fire = control.fire || Math.hypot(ax, az) > 0.17
  input.fps = opt.fps
  if (opt.fps) {
    p.angle += ax * dt * 3.1
    p.pitch = clamp(p.pitch - az * dt * 1.57, -1.21, 1.21)
    ;[x, z] = [Math.cos(p.angle) * x - Math.sin(p.angle) * z, Math.sin(p.angle) * x + Math.cos(p.angle) * z]
  } else if (ax || az) {
    p.angle = Math.atan2(ax, -az)
    mode = 'keys'
  } else if (mode === 'mouse' && !control.touch && !input.auto) view.aim(p, control.mx, control.my)
  const d = Math.max(1, Math.hypot(x, z))
  input.x = x / d
  input.z = z / d
  control.assist = input.auto || mode === 'keys'
  const hint =
    opt.fps && !document.pointerLockElement && !control.touch
      ? 'Click to capture mouse'
      : run.time < 5 && !control.touch
        ? run.route
          ? 'WASD  Move    /    Hold F  Auto-fire    /    1–8  Weapons    /    Shift  Jump'
          : 'Shift  Jump     /     Space  Dash     /     Q  Skill     /     F  Auto-fire'
        : ''
  if ($('#hint').textContent !== hint) $('#hint').textContent = hint
}
function frame(ms) {
  const elapsed = Math.max(0, (ms - t0) * 0.001)
  const dt = frameTime(elapsed)
  t0 = ms
  if (page === 'menu') hud.menu(ms * 0.001)
  else if (page === 'loadout') view.drawOp(ms * 0.001, $('#mannequin'))
  else if (page === 'play') {
    const graphics = view.graphics
    const previous = graphics.fps
    const changed = graphics.sample(elapsed)
    if (changed) view.resize(opt)
    if (opt.showPerf && (changed || graphics.fps !== previous)) meter.textContent = graphics.label(canvas)
    sample(dt)
    debt += dt
    while (debt + 1e-10 >= step && page === 'play') {
      run.update(step, input)
      debt -= step
    }
    view.draw(run, opt, Math.min(dt, 0.1))
    hud.draw(run, view, opt, control, dt)
    sound.tick(run)
  }
  requestAnimationFrame(frame)
}
init()
portraits().catch(() => {})
resize()
touch(control.touch)
show('menu')
requestAnimationFrame(frame)
