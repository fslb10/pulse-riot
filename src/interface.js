import { routes } from './routes.js'
import { ops, colors, accents, guns, mods, zones } from './config.js'
const paths = {
  jump: 'M4 11L12 3L20 11M12 3V17M4 21H20',
  fast: 'M2 3H8L15 12L8 21H2L9 12ZM11 3H17L24 12L17 21H11L18 12Z',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  user: 'M3 21v-2q0-5 6-5h6q6 0 6 5v2M17 7a5 5 0 1 1-10 0a5 5 0 1 1 10 0Z',
  cup: 'M6 3H18V8Q18 15 12 16Q6 15 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17',
  pad: 'M8 6H16Q20 5 21 11L22 17Q22 22 16 16H8Q2 22 2 17L3 11Q4 5 8 6ZM6 11H10M8 9V13M15 12h.3M18 10h.3',
  full: 'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15',
  small: 'M3 9H9V3M15 3V9H21M9 21V15H3M21 15H15V21',
  sound: 'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  mute: 'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9',
  settings:
    'M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5ZM15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0',
  top: 'M12 2 23 8 12 14 1 8ZM2 13L12 18L22 13M2 17L12 22L22 17',
  eye: 'M1 12Q12-4 23 12Q12 28 1 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  close: 'M5 5L19 19M5 19L19 5',
  pause: 'M6 4H10V20H6ZM14 4H18V20H14Z',
  nova: 'M12 1V23M1 12H23M4 4 20 20M4 20 20 4M12 6 18 12 12 18 6 12Z',
  bolt: 'M14 2 4 14H11L10 22L20 9H13Z',
  shield: 'M12 2 21 5Q21 18 12 22Q3 18 3 5ZM12 7V16',
  med: 'M9 2H15V9H22V15H15V22H9V15H2V9H9Z',
  arc: 'M2 19L8 4L10 16L15 7L17 18L22 4',
  blade: 'M3 20L9 14 7 12 22 2 12 17 10 15 4 21ZM5 10L14 19',
  hornet: 'M2 9H12L17 5H32L39 1H63L70 5V9H44V11H70V17H44V19H67V23H41L32 16H23L19 22H13L16 15H10L2 18Z',
  disc: 'M1 9H15L19 6H38Q49 -3 60 8H70V11H50V14H70V17H59Q47 28 37 16H27L23 22H15L17 15H11L1 18Z',
  coil: 'M1 8H17V5H36L39 8H43V3H48V8H54V3H59V9L71 4V9L60 13L71 16V21L58 16H40L36 19H29L26 15H21L16 22H11L13 15H1Z',
  flame: 'M1 10H16L19 5H30V8H50L54 3H63L70 7V18L63 21H54L50 16H42V22H27V16H22L17 22H11L14 16H1Z',
  rifle:
    'M1 10H14L19 5H39L41 8H63V10H71V15H62V14H43L46 21H37L34 15H25L22 22H15L16 15H10L3 19H1ZM26 7V3H39V7Z',
  scatter: 'M1 12L17 7H55V5H70V16H30L35 21H27L22 16H15L4 21H1ZM36 16H58V19H36Z',
  rail: 'M1 9H13L16 6H38L46 9H70V11H45V13H70V15H36L33 19H28L25 15H20L17 22H11L12 15H8L1 18ZM16 2H34V5H16Z',
  blast: 'M1 8H11L15 5H45V3H61V6H70V18H61V21H45V17H25L21 22H13L16 16H10L1 18Z',
}
export function ico(name) {
  const wide = guns.some((g) => g.icon === name),
    fill = wide || ['pause', 'fast'].includes(name)
  return `<svg aria-hidden="true" viewBox="0 0 ${wide ? 72 : 24} 24"><path d="${paths[name]}" ${fill ? 'fill="currentColor" stroke="none"' : ''}/></svg>`
}
export const skillIcon = ['nova', 'shield', 'arc', 'blade']
export const $ = (q) => document.querySelector(q)
export const num = (n, l = 2) => String(n).padStart(l, '0')
export const face = (i, on = false) =>
  `<div class="face ${on ? 'on' : ''}" style="background-position:${(i % 2) * 100}% ${i > 1 ? 100 : 0}%"></div>`
const btn = (go, label, key = '', cls = '') =>
  `<button class="${cls}" data-go="${go}">${key ? ico(key) : ''}${label}</button>`
const header = (tag, title, close = true) =>
  `${close ? '<button class="close" data-go="back" aria-label="Back">' + ico('close') + '</button>' : ''}<h3>${tag}</h3><h1>${title}</h1>`
const row = (a, b) => `<div class="row">${a}<b>${b}</b></div>`
export function dialog(page, opt, run, extra) {
  let html = '',
    cls = '',
    k = opt.op,
    op = ops[k],
    kit = opt.kits[k]
  const range = (label, key, min = 0, max = 100) =>
    `<label class="row">${label}<input type="range" data-set="${key}" min="${min}" max="${max}" value="${opt[key]}"></label>`
  const toggle = (label, key, a = 'On', b = 'Off') => row(label, btn('set:' + key, opt[key] ? a : b))
  if (page === 'arsenal') {
    cls = 'arsenal'
    html =
      header('Run paused', 'Choose a weapon') +
      `<div class="arsenal-grid">${guns.map((g, i) => `<button class="${run.p.gun === i ? 'equipped' : ''}" data-go="arm:${i}" style="--tint:${g.c}"><kbd>${i + 1}</kbd>${ico(g.icon)}<span>${g.name}<p>${g.desc}</p></span></button>`).join('')}</div>` +
      btn('resume', 'Resume', 'fast', 'primary')
  } else if (page === 'missions') {
    cls = 'missions'
    html =
      header('Campaign', 'Starting point') +
      row('Difficulty', btn('difficulty', opt.veteran ? 'Veteran' : 'Standard')) +
      routes
        .map(
          (r, i) =>
            `<button data-go="chapter:${i}" class="destination ${opt.campaign && opt.chapter === i ? 'selected' : ''}" style="--route:${r.color}"><strong>0${i + 1}</strong><span>${r.name} ${ico('right')} ${zones[i].name}<p>${r.subtitle} &nbsp; / &nbsp; ${zones[i].boss}</p></span>${ico('fast')}</button>`,
        )
        .join('') +
      `<button data-go="chapter:arena" class="destination ${!opt.campaign ? 'selected' : ''}" style="--route:#ffa630"><strong>∞</strong><span>Arena<p>Classic mode &nbsp; / &nbsp; Nine waves</p></span>${ico('fast')}</button><p>${opt.veteran ? 'Faster enemies, larger squads and 1.5× kill points.' : 'Start at any chapter and fight through to the end.'}</p>`
  } else if (page === 'settings') {
    html =
      header('System', 'Settings') +
      toggle('Camera', 'fps', 'First person', 'Overhead') +
      toggle('Sound', 'mute', 'Muted', 'On') +
      range('Effects', 'volume') +
      range('Music', 'music') +
      range('Look sensitivity', 'sens', 10, 150) +
      range('Crosshair size', 'reticle', 70, 160) +
      toggle('Aim guide', 'guide') +
      toggle('Camera shake', 'shake') +
      row('Graphics', btn('set:quality', opt.graphics[0].toUpperCase() + opt.graphics.slice(1))) +
      btn('back', 'Done', '', 'primary')
  } else if (page === 'pause') {
    html =
      header('Sector ' + num(run.room + 1) + ' &nbsp; / &nbsp; Wave ' + num(run.wave), 'Paused') +
      btn('resume', 'Resume', 'fast', 'primary') +
      btn('arsenal', 'Weapons', 'top') +
      btn('controls', 'How to play', 'pad') +
      btn('settings', 'Settings', 'settings') +
      btn('retry', 'Restart run') +
      btn('menu', 'Main menu')
  } else if (page === 'controls') {
    cls = 'controls'
    const binds = [
      ['Move', 'W A S D'],
      ['Aim / Fire', 'Mouse / Left click'],
      ['Dash', 'Space'],
      ['Jump / vault', 'Shift or R'],
      ['Fire in eight directions', 'Arrow keys'],
      ['Special', 'Q / Right click'],
      ['Switch weapon', '1–8 / Scroll / E'],
      ['Switch camera', 'V'],
      ['Auto-aim & fire', 'Hold F'],
      ['Performance display', 'G'],
      ['Weapon menu', 'Tab'],
      ['Pause', 'Esc / P'],
    ]
    html =
      header('Field guide', 'How to play') +
      `<p>Shoot the three orange gate cores and push north. Clear the arena and beat its boss to advance. Chain kills within 2.85 seconds for up to 5× points.</p><div class="binds">${binds.map(([a, b]) => `<div class="ctrl">${a}<b>${b}</b></div>`).join('')}</div><div class="info"><p><b>Combat.</b> Hold fire for continuous shots. Dash through enemies or jump onto orange crates. Red rings warn of strikes. Avoid hits to rebuild your shield.</p><p><b>Supply drops.</b> Collect + for repairs, R for rapid fire, S for spread, A for three blocks, T for slow motion or W for a wingman.</p><p><b>Touch.</b> Move with the left stick and aim and fire with the right. Tap your weapon to cycle. In first person, drag up or down to adjust your aim.</p></div>` +
      btn('back', 'Got it', '', 'primary')
  } else if (page === 'loadout') {
    cls = 'load'
    const pick = (name, prop, choices) =>
      `<div class="pick"><span class="label">${name}</span>${choices.map((a, i) => `<button class="${prop === 'hat' ? 'opt ' : ''}${kit[prop] === i ? 'on' : ''}" aria-label="${name} ${prop === 'hat' ? a : i + 1}" data-go="${prop}:${i}" style="--c:${a}">${prop === 'hat' ? a : ''}</button>`).join('')}</div>`
    const gun = guns[kit.gun]
    html =
      header('Loadout', 'Operatives') +
      `<div class="roster">${ops.map((o, i) => btn('op:' + i, face(i) + o.name, '', k === i ? 'on' : '')).join('')}</div><div id="dress"><div id="mannequin"><span>↔ &nbsp;Drag to rotate</span></div><div class="details"><div class="identity"><h2>${op.type}</h2><div>${op.height.toFixed(2)} M &nbsp; ${op.hp} HP &nbsp; ${op.speed} M/S</div></div>
  <div class="ability" style="--accent:${op.c}"><b>${ico(skillIcon[k])} ${op.special} &nbsp; / &nbsp; ${op.cd}s</b><p>${op.hint}</p></div>
  ${pick('Armor', 'armor', colors)}${pick('Accent', 'trim', accents)}${pick('Headgear', 'hat', ['Default', 'Visor', 'Helmet'])}
  <div class="weapon" style="--accent:${gun.c}"><button aria-label="Previous weapon" data-go="gun:-1">${ico('left')}</button>${ico(gun.icon)}<div><b>${kit.gun + 1} · ${gun.name}</b><p>${gun.desc}</p></div><button aria-label="Next weapon" data-go="gun:1">${ico('right')}</button></div>${btn('start', 'Start run', 'fast', 'primary')}</div></div>`
  } else if (page === 'upgrade') {
    cls = 'choose'
    html =
      header('Sector ' + num(run.room + 1) + ' complete', 'Choose an upgrade', false) +
      `<div class="cards">${extra.map((i) => btn('upgrade:' + i, mods[i][0] + '<p>' + mods[i][1] + '</p>', mods[i][2])).join('')}</div>`
  } else if (page === 'end') {
    const mins = num(Math.floor(run.time / 60)) + ':' + num(Math.floor(run.time % 60))
    html =
      header(
        run.score > 0 && run.score === opt.best ? 'Personal best' : op.name + ' / Wave ' + run.wave,
        extra ? 'Run complete' : 'Run over',
        false,
      ) +
      row('Score', num(run.score, 7)) +
      row('Best score', num(opt.best, 7)) +
      row('Enemies defeated', run.kills) +
      row('Highest chain', run.best + '×') +
      row('Time', mins) +
      (extra
        ? btn('loop', 'Overdrive +' + (run.loop + 1), 'bolt', 'primary') +
          '<p style="margin:.6rem 0">Keep your score and face tougher squads.</p>'
        : '') +
      btn('retry', 'Retry', 'fast', extra ? '' : 'primary') +
      btn('menu', 'Main menu')
  }
  return `<section class="panel ${cls}">${html}</section>`
}
export function init() {
  document.querySelectorAll('[data-ico]').forEach((el) => (el.innerHTML = ico(el.dataset.ico)))
  let s = ''
  for (let j = 0; j < 1560; j++) {
    const w = Math.random() ** 4 * 4 + 0.4,
      h = Math.random() ** 3 * 1.9 + 0.35
    s +=
      'M' +
      Math.floor(Math.random() * 570) +
      ' ' +
      Math.floor(Math.random() * 230) +
      'l' +
      w.toFixed(1) +
      ' -' +
      h.toFixed(1) +
      'h' +
      (Math.random() * 1.34).toFixed(1) +
      'l-' +
      w.toFixed(1) +
      ' ' +
      (h * 1.48).toFixed(1) +
      'Z'
  }
  $('#grit').setAttribute('d', s)
  for (const b of document.querySelectorAll('[title]')) b.setAttribute('aria-label', b.title)
}
export function refresh(opt) {
  $('#missionLabel').textContent =
    (opt.campaign ? 'Campaign  /  0' + (opt.chapter + 1) : 'Arena') + (opt.veteran ? '  •  Veteran' : '')
  $('#portraits').innerHTML = ops.map((_, i) => face(i, i === opt.op)).join('')
  $('#record b').textContent = num(opt.best, 7)
  $('#view').innerHTML =
    ico(opt.fps ? 'eye' : 'top') + (opt.fps ? 'First person' : 'Overhead') + '<kbd>V</kbd>'
  $('[data-go=sound]').innerHTML = ico(opt.mute ? 'mute' : 'sound')
  $('[data-go=full]').innerHTML = ico(document.fullscreenElement ? 'small' : 'full')
}

// Smooth downsampling for the small HUD portraits on high-density displays.
export async function portraits() {
  const atlas = new Image()
  atlas.src = getComputedStyle(document.documentElement)
    .getPropertyValue('--portraits')
    .trim()
    .replace(/^url\(["']?|["']?\)$/g, '')
  await atlas.decode()
  let n = atlas.width,
    source = atlas
  while (n > 208) {
    n = 2 * Math.round(n / 4)
    const target = document.createElement('canvas')
    target.width = target.height = n
    const ctx = target.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, n, n)
    source = target
  }
  if (source !== atlas)
    document.documentElement.style.setProperty('--portraits', 'url(' + source.toDataURL() + ')')
}
