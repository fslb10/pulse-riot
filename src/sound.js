import { clamp, dist, rand, TAU } from './config.js'

// Short one-shots are rendered once to PCM. Each layer has its own attack,
// pitch curve and release. Playback reuses the samples, even for large volleys.
function bank(ctx) {
  const cache = {},
    rate = 32000
  let seed = 15269
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 2147483648 - 1
  function render(name, length, compose) {
    const b = ctx.createBuffer(1, Math.ceil(length * rate), rate),
      a = b.getChannelData(0)
    function layer(start, dur, amp, attack, decay, sample) {
      const first = Math.floor(start * rate),
        n = Math.min(a.length - first, Math.round(rate * dur))
      for (let j = 0; j < n; j++) {
        const k = j / n,
          t = j / rate
        a[j + first] += amp * Math.min(1, t / attack, (dur - t) * 450) * Math.exp(-decay * k) * sample(t, k)
      }
    }
    // Band shaped transient with a moving low-pass cutoff.
    function air(time, dur, amp, from, to, low = 60, attack = 0.001, decay = 5) {
      const h = 1 - Math.exp((-TAU * low) / rate)
      let lp = 0,
        bass = 0
      layer(time, dur, amp, attack, decay, (_, k) => {
        const f = from + (to - from) * Math.min(1, k * 2.4)
        lp += (random() - lp) * Math.min(0.99, (TAU * f) / rate)
        bass += (lp - bass) * h
        return lp - bass
      })
    }
    function sine(time, dur, amp, from, to, decay = 5, attack = 0.001, fm = 0) {
      let ph = 0
      layer(time, dur, amp, attack, decay, (t, k) => {
        ph += (TAU * (to + (from - to) * Math.exp(-k * 9))) / rate
        return Math.sin(ph + fm * Math.sin(ph * 2.41) * Math.exp(-k * 6))
      })
    }
    function snap(at = 0, amp = 1) {
      air(at, 0.034, 0.84 * amp, 7200, 2800, 1200)
      sine(at + 0.004, 0.046, 0.23 * amp, 1740, 916, 6, 0.001, 2.2)
      air(at + 0.011, 0.053, 0.65 * amp, 4400, 620, 280)
    }
    function thud(at, level, tone, duration = 0.32) {
      sine(at, duration, level, tone * 3.9, tone, 6, 0.0015, 0.34)
      air(at, duration * 1.3, level * 1.37, 1080, 139, 21, 0.003, 5)
    }
    compose({ air, sine, snap, thud })
    for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.42)
    cache[name] = b
  }
  render(0, 0.45, ({ air, sine, snap, thud }) => {
    snap()
    thud(0, 0.83, 83, 0.225)
    air(0, 0.19, 0.95, 5300, 380, 173, 0.001, 4)
    sine(0.002, 0.118, 0.27, 2100, 305, 5, 0.001, 1.5)
    sine(0.012, 0.163, 0.19, 610, 138, 4, 0.001, 1.3)
    snap(0.058, 0.24)
    air(0.05, 0.385, 0.53, 1650, 274, 90, 0.027)
  })
  render(1, 0.8, ({ air, snap, thud }) => {
    thud(0, 1.1, 61, 0.43)
    for (let i = 0; i < 6; i++) {
      snap(i * 0.009, 0.74)
      air(0.007 * i, 0.348, 0.91, 3690 - i * 180, 391, 92, 0.002, 5)
    }
    air(0.024, 0.7, 1.36, 1290, 278, 59, 0.026, 4)
    snap(0.237, 0.41)
    snap(0.319, 0.46)
    thud(0.316, 0.28, 149, 0.128)
  })
  render(2, 0.86, ({ sine, air, snap, thud }) => {
    snap()
    thud(0.007, 0.93, 60, 0.42)
    air(0.004, 0.34, 0.92, 8130, 712, 110)
    for (let i = 0; i < 3; i++) sine(0.003 * i, 0.486, 0.186, 2710 + i * 150, 219 + i * 43, 5, 0.001, 0.88)
    sine(0.028, 0.711, 0.145, 920, 630, 5, 0.003, 0.86)
    air(0.07, 0.63, 0.59, 1850, 750, 200, 0.019)
  })
  render(3, 0.895, ({ snap, thud, air, sine }) => {
    thud(0, 1.16, 47, 0.59)
    snap(0, 0.76)
    snap(0.052, 0.71)
    air(0, 0.56, 1.24, 2600, 181, 54, 0.003)
    sine(0.017, 0.318, 0.52, 402, 47, 4, 0.008, 1.8)
    air(0.088, 0.66, 1.1, 700, 135, 50, 0.024, 3.8)
  })
  render('enemy', 0.45, ({ air, sine, thud }) => {
    thud(0.001, 0.63, 132, 0.175)
    air(0, 0.244, 0.99, 3630, 510, 331)
    sine(0.002, 0.192, 0.34, 1302, 395, 6, 0.003, 2.5)
    air(0.046, 0.39, 0.66, 1270, 236, 107)
  })
  render('hit', 0.186, ({ sine, air }) => {
    sine(0, 0.086, 0.42, 1950, 872, 6, 0.001, 1.2)
    air(0.002, 0.119, 0.98, 5870, 960, 700)
    sine(0.009, 0.14, 0.39, 384, 203)
  })
  render('surface', 0.359, ({ air, sine }) => {
    air(0, 0.144, 0.77, 5208, 840, 508)
    sine(0.004, 0.165, 0.32, 2454, 1510, 5, 0.001, 1.48)
    sine(0.02, 0.274, 0.203, 2427, 1934)
  })
  render('down', 0.376, ({ snap, sine, thud, air }) => {
    snap(0.016, 0.74)
    thud(0, 0.85, 118, 0.25)
    air(0, 0.29, 0.91, 3031, 422, 150)
    sine(0.028, 0.156, 0.29, 785, 618, 5, 0.008)
    sine(0.068, 0.25, 0.26, 1244, 1244, 5, 0.004)
  })
  render('boom', 1.65, ({ thud, air, snap }) => {
    snap()
    thud(0.002, 1.15, 41, 0.83)
    air(0, 0.61, 1.1, 5380, 292, 68, 0.003, 6)
    air(0.019, 1.56, 2.4, 892, 172, 25, 0.012, 4.2)
    for (let i = 0; i < 13; i++) {
      let t = 0.018 + Math.pow(i / 13, 1.6) * 0.72
      thud(t, 0.49 / (1 + 0.28 * i), 49 + i * 4, 0.38)
      snap(t, 0.58 / (1 + 0.25 * i))
    }
  })
  render('hurt', 0.52, ({ air, sine, thud }) => {
    thud(0, 0.84, 71, 0.41)
    air(0, 0.27, 1, 5400, 500, 480)
    for (let k = 0; k < 4; k++) sine(k * 0.031, 0.29, 0.19, 1760 + k * 410, 512 + k * 61, 5, 0.002, 1.36)
  })
  render('dash', 0.476, ({ air, sine }) => {
    air(0, 0.42, 1.42, 1300, 7000, 270, 0.055, 5)
    air(0.014, 0.34, 1.17, 2840, 310, 70, 0.04)
    sine(0.009, 0.27, 0.48, 377, 59, 3.9, 0.026, 0.78)
  })
  render('pass', 0.23, ({ air, sine }) => {
    air(0, 0.18, 1.16, 1680, 8220, 571, 0.061, 3)
    sine(0.014, 0.197, 0.14, 1830, 521, 3, 0.043)
  })
  render('nova', 1.26, ({ air, sine, thud }) => {
    air(0, 0.92, 1.41, 7280, 210, 190, 0.019)
    thud(0.036, 0.94, 43, 0.896)
    for (const q of [1, 1.5, 2, 2.98]) sine(0, 1.16, 0.24, 76 * q, 195 * q, 4, 0.046, 0.87)
  })
  render('jump', 0.27, ({ air, thud }) => {
    thud(0.006, 0.54, 125, 0.115)
    air(0, 0.266, 0.98, 870, 5200, 164, 0.028, 3.8)
  })
  render('land', 0.39, ({ air, thud, snap }) => {
    thud(0.003, 0.71, 71, 0.27)
    snap(0.008, 0.31)
    air(0.024, 0.312, 0.81, 1783, 396)
  })
  render('step', 0.19, ({ air, snap, thud }) => {
    snap(0.003, 0.41)
    thud(0, 0.64, 102, 0.113)
    air(0.032, 0.141, 0.44, 2015, 519, 194)
  })
  render('equip', 0.273, ({ snap, thud, air }) => {
    snap(0, 0.79)
    air(0, 0.2, 0.7, 1266, 5270, 496, 0.016)
    snap(0.093, 0.86)
    thud(0.097, 0.78, 145, 0.146)
  })
  render('warn', 0.369, ({ sine }) => {
    for (let i = 0; i < 2; i++) sine(i * 0.106, 0.143, 0.44, 402, 844, 3, 0.006, 1)
  })
  render('ui', 0.114, ({ sine, air }) => {
    sine(0, 0.098, 0.51, 910, 725)
    air(0, 0.05, 0.38, 5264, 1430, 1325)
  })
  render('kick', 0.322, ({ sine, air }) => {
    sine(0, 0.31, 1, 229, 47, 4, 0.001)
    air(0, 0.025, 0.48, 5200, 500)
  })
  render('snare', 0.323, ({ air, sine }) => {
    air(0, 0.297, 1.18, 6870, 1840, 763, 0.001, 5.5)
    sine(0, 0.154, 0.6, 354, 185)
    air(0.017, 0.16, 0.81, 6410, 2114, 400)
  })
  render('hat', 0.146, ({ air }) => air(0, 0.138, 1.1, 8402, 6900, 4912, 0.001, 6.2))
  render(4, 0.56, ({ air, sine, thud }) => {
    thud(0, 0.6, 76, 0.26)
    for (let j = 0; j < 3; j++) {
      air(0.046 * j, 0.32, 0.76, 560, 4150, 151, 0.006, 3.8)
      sine(0.046 * j, 0.19, 0.29, 222 + j * 47, 1161 + j * 113, 4, 0.008, 0.41)
    }
  })
  render(5, 0.38, ({ snap, sine, thud }) => {
    snap(0, 0.64)
    thud(0, 0.73, 114, 0.12)
    sine(0.004, 0.29, 0.48, 1347, 167, 4, 0.001, 1.8)
    sine(0.05, 0.29, 0.23, 231, 1021, 4, 0.004, 1.25)
  })
  render(6, 0.48, ({ air, snap, sine }) => {
    for (let j = 0; j < 4; j++) {
      snap(j * 0.024, 0.48)
      sine(0.024 * j, 0.173, 0.35, 790 + j * 132, 102, 5, 0.001, 4.9)
    }
    air(0, 0.424, 1.05, 7513, 761, 313, 0.004, 5)
  })
  render(7, 0.26, ({ air, thud }) => {
    thud(0, 0.32, 57, 0.16)
    air(0, 0.252, 1.7, 1980, 290, 53, 0.021, 2.6)
    air(0.01, 0.159, 0.6, 4380, 710, 155, 0.018, 3)
  })
  return cache
}

const levels = {
  0: 0.446,
  1: 0.73,
  2: 0.61,
  3: 0.73,
  4: 0.59,
  5: 0.49,
  6: 0.54,
  7: 0.33,
  hit: 0.24,
  down: 0.39,
  boom: 0.92,
  dash: 0.61,
  pass: 0.25,
  enemy: 0.42,
  nova: 0.76,
  equip: 0.39,
  land: 0.43,
  step: 0.212,
  jump: 0.36,
  ui: 0.22,
  surface: 0.18,
  hurt: 0.59,
}
const gaps = { enemy: 0.046, surface: 0.052, hit: 0.039, down: 0.049, boom: 0.072, pass: 0.19, hurt: 0.18 }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)
export class Mixer {
  constructor(opt) {
    this.opt = opt
    this.step = 0
    this.last = {}
    this.live = false
    this.next = 0
  }
  enable() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.bus = c.createGain()
      this.fx = c.createGain()
      this.music = c.createGain()
      this.music.connect(this.bus)
      this.fx.connect(this.bus)
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -13
      limiter.ratio.value = 8
      limiter.attack.value = 0.003
      limiter.release.value = 0.158
      const master = c.createGain()
      master.gain.value = 0.746
      this.bus.connect(limiter).connect(master).connect(c.destination)
      const echo = c.createConvolver(),
        impulse = c.createBuffer(2, Math.round(c.sampleRate * 0.62), c.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const a = impulse.getChannelData(ch)
        for (let i = 0; i < a.length; i++) {
          const t = i / c.sampleRate
          a[i] = t < 0.021 ? 0 : rand(-1, 1) * Math.exp(-8 * t)
        }
        for (const t of [0.029, 0.052, 0.095, 0.146])
          a[Math.floor((t + ch * 0.006) * c.sampleRate)] = 7 * Math.exp(-8 * t)
      }
      echo.buffer = impulse
      this.roomFX = c.createGain()
      this.fx.connect(echo).connect(this.roomFX).connect(this.bus)
      this.bed = c.createGain()
      this.bed.connect(this.fx)
      this.wind = c.createBiquadFilter()
      this.wind.type = 'lowpass'
      this.wind.connect(this.bed)
      const src = c.createBufferSource(),
        buf = c.createBuffer(2, 2 * c.sampleRate, c.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const a = buf.getChannelData(ch)
        for (let i = 0; i < a.length; i++) a[i] = rand(-1, 1)
      }
      src.buffer = buf
      src.loop = true
      src.connect(this.wind)
      src.start()
      this.samples = bank(c)
      this.sync()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }
  active(playing, run) {
    this.live = playing
    this.target = run
    if (playing) {
      this.next = 0
      if (run.time < 0.02) this.step = 0
    }
    this.sync()
  }
  sync() {
    const c = this.ctx
    if (!c) return
    const set = (g, x) => g.gain.setTargetAtTime(x, c.currentTime, 0.024)
    const room = this.target?.room || 0
    set(this.bus, this.opt.mute ? 0 : 0.76)
    set(this.music, this.live ? this.opt.music / 100 : 0)
    set(this.fx, this.opt.volume / 100)
    set(this.bed, this.live ? [0.048, 0.067, 0.125][room] : 0)
    this.wind.frequency.setTargetAtTime([3600, 455, 233][room], c.currentTime, 0.08)
    set(this.roomFX, [0.32, 0.6, 0.43][room])
  }
  sample(name, amp, pan = 0, rate = 1, start = 0, music = false) {
    const c = this.ctx,
      s = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner()
    s.buffer = this.samples[name]
    s.playbackRate.value = rate
    g.gain.value = amp
    p.pan.value = clamp(pan, -1, 1)
    s.connect(g)
      .connect(p)
      .connect(music ? this.music : this.fx)
    s.start(start || c.currentTime)
  }
  note(midi, at, length, level, type = 'triangle', pan = 0, music = true, cutoff = 2050, attack = 0.008) {
    const c = this.ctx,
      o = c.createOscillator(),
      env = c.createGain(),
      p = c.createStereoPanner()
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(cutoff, at)
    filter.frequency.exponentialRampToValueAtTime(Math.max(150, cutoff * 0.26), at + length)
    o.type = type
    o.frequency.value = hz(midi)
    p.pan.value = pan
    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(level, at + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(filter)
      .connect(env)
      .connect(p)
      .connect(music ? this.music : this.fx)
    o.start(at)
    o.stop(at + length + 0.015)
  }
  play(name, pos) {
    if (!this.ctx || this.opt.mute) return
    const t = this.ctx.currentTime
    if (gaps[name] && t - (this.last[name] ?? -1) < gaps[name]) return
    this.last[name] = t
    const listener = this.target?.p
    let pan = 0,
      volume = levels[name] ?? 0.42
    if (listener && pos && pos.x != null) {
      const d = dist(listener, pos)
      const a = this.opt.fps ? listener.angle : 0
      pan =
        (0.86 * ((pos.x - listener.x) * Math.cos(a) + (pos.z - listener.z) * Math.sin(a))) / Math.max(d, 1.4)
      volume *= clamp(1.13 - d * 0.049, 0.26, 1)
    }
    if (name === 'rush') name = 'warn'
    if (this.samples[name]) {
      this.sample(name, volume, pan, rand(0.946, 1.058))
      return
    }
    const notes = {
      heal: [72, 76, 79],
      gate: [57, 69, 73, 76, 81],
      wave: [45, 52, 57],
      alarm: [38, 38, 38],
      defeat: [55, 52, 48, 45],
      win: [57, 60, 64, 67, 69, 72, 76],
      critical: [88, 91],
      chain: [72, 79, 84],
    }[name]
    if (!notes) return
    notes.forEach((m, i) =>
      this.note(
        m,
        t + i * (name === 'alarm' ? 0.215 : name === 'critical' ? 0.031 : 0.083),
        name === 'critical' ? 0.125 : 0.441,
        name === 'alarm' ? 0.38 : 0.24,
        name === 'alarm' ? 'sawtooth' : 'triangle',
        pan,
        false,
        2510,
      ),
    )
  }
  tick(run) {
    const c = this.ctx
    if (!c || this.opt.mute || !this.live) return
    for (const b of run.shots)
      if (!b.mine && !b.heard && dist(b, run.p) < 2.25) {
        b.heard = true
        this.play('pass', b)
      }
    if (!this.opt.music) return
    const boss = run.wave % 3 === 0
    const stride = 15 / (boss ? 148 : run.route ? [132, 138, 144][run.room] : 130)
    if (this.next < c.currentTime - 0.04) this.next = c.currentTime + 0.012
    while (this.next < c.currentTime + 0.09) {
      const i = this.step++ % 256,
        k = i % 16,
        bar = i >> 4,
        t = Math.max(c.currentTime, this.next)
      this.next += stride
      const root = [33, 33, 29, 31, 33, 36, 29, 31, 33, 33, 29, 28, 26, 29, 31, 28][bar]
      const drum = (s, v, pan = 0, rate = 1) => this.sample(s, v, pan, rate, t, true)
      if ([0, 6, 8, 11].includes(k) || (boss && k % 4 === 2)) drum('kick', 0.69)
      if (k === 4 || k === 12 || (bar % 4 === 3 && k === 15)) drum('snare', 0.5, k === 4 ? -0.1 : 0.1)
      if (k % 2 || boss)
        drum('hat', k % 4 === 3 ? 0.31 : 0.164, k % 4 === 1 ? 0.38 : -0.32, k % 4 === 3 ? 0.69 : 1)
      if ([0, 2, 3, 6, 8, 10, 11, 14].includes(k)) {
        const note = root + (k === 11 ? 7 : k === 3 || k === 14 ? 12 : 0)
        this.note(note, t, 0.318, 0.34, 'sine', 0, true, 1820)
        this.note(note + 0.04, t, 0.29, 0.182, 'sawtooth', -0.135, true, boss ? 1513 : 723)
      }
      if (k === 0 || k === 8) {
        for (let j = 0; j < 2; j++)
          this.note(
            root + 12 + j * 7 + j * 0.06,
            t,
            0.95,
            0.116,
            'sawtooth',
            j ? 0.55 : -0.55,
            true,
            1012,
            0.065,
          )
      }
      if ((bar % 4 >= 1 || boss) && [2, 5, 7, 10, 13, 15].includes(k)) {
        const seq = [0, 7, 12, 7, 15, 12],
          j = [2, 5, 7, 10, 13, 15].indexOf(k)
        let note =
          root +
          24 +
          (run.route
            ? [
                [0, 3, 7, 10, 12, 7],
                [12, 10, 7, 5, 3, 7],
                [0, 7, 3, 0, 12, 10],
              ][run.room][j]
            : seq[j])
        if (j === 4 && [29, 31, 36].includes(root)) note++
        this.note(note, t, 0.32, 0.191, 'triangle', 0.27, true, 3010)
        this.note(note + 0.06, t + stride * 1.5, 0.36, 0.071, 'triangle', -0.58, true, 1700)
      }
    }
  }
}
