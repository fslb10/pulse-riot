// Limit the amount of simulation to catch up after a long stall. Normal slow
// frames still advance the same 120 Hz physics clock as a fast display.
export const step = 1 / 120
export const frameTime = (seconds) => Math.min(0.25, Math.max(0, seconds))

const budgets = [480 * 270, 704 * 396, 1152 * 648, 1440 * 810, 1920 * 1080]
export function rendererType(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
  if (!name) return 'WebGL'
  if (/swiftshader|llvmpipe|softpipe|software|basic render|lavapipe|\bwarp\b/i.test(name)) return 'Software'
  return /radeon|nvidia|intel|adreno|mali|apple|geforce|amd\b/i.test(name) ? 'GPU' : 'WebGL'
}

export class Graphics {
  constructor(type) {
    this.type = type
    this.software = type === 'Software'
  }
  configure(mode) {
    if (this.mode === mode) return
    this.mode = mode
    this.level = mode === 'high' ? 4 : this.software ? (mode === 'low' ? 0 : 1) : mode === 'low' ? 2 : 4
    this.ceiling = this.level
    this.recovering = false
    this.reset()
  }
  reset() {
    this.seconds = this.frames = this.slow = this.fast = 0
    this.warmup = 0.65
    this.fps = 0
  }
  get high() {
    return this.level >= 3
  }
  ratio(w, h, dpr) {
    return Math.min(dpr, 1.5, Math.sqrt(budgets[this.level] / (w * h)))
  }
  // Sample real presentation intervals, independent of the physics limit.
  // Avoid quality changes on an isolated shader compile or a single slow frame.
  sample(dt) {
    if (this.warmup > 0) {
      this.warmup -= dt
      return false
    }
    if (dt <= 0) return false
    this.seconds += dt
    this.frames++
    if (this.seconds < 0.65) return false
    this.fps = this.frames / this.seconds
    this.seconds = this.frames = 0
    if (this.mode !== 'auto') return false
    // At a steady 30 Hz, avoid chasing a display cap with ever smaller buffers.
    const target = this.level > 2 ? 43 : 27
    this.slow = this.fps < target ? this.slow + 1 : 0
    this.fast = this.fps >= 56 ? this.fast + 1 : 0
    if (this.level > 0 && (this.slow >= 2 || this.fps < target * 0.56)) {
      if (this.recovering) this.ceiling = this.level - 1
      this.recovering = false
      this.level = Math.max(
        0,
        this.fps < 15 ? Math.min(this.level - 1, 1) : this.level - (this.fps < 27 ? 2 : 1),
      )
    } else if (this.fast >= 14 && this.level < this.ceiling) {
      // Recover detail after sustained headroom. Don't retry a level that
      // immediately sent the frame rate back down.
      this.level++
      this.recovering = true
    } else {
      if (this.fast >= 5) this.recovering = false
      return false
    }
    this.slow = this.fast = 0
    this.warmup = 0.55
    return true
  }
  label(canvas) {
    const fps = this.fps ? Math.round(this.fps) : '…'
    return `${fps} FPS · ${this.type} · ${canvas.width}×${canvas.height} · ${this.mode}`
  }
}
