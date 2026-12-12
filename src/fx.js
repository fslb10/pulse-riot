import * as T from 'three'
import { clamp, dist, TAU, rand } from './config.js'

// One batch for the energy trails and hot fragments. Project the endpoints
// separately so a round coming towards the eye contracts to a small glint.
// Radius is in world units with a hard screen-space limit.
const vertex = `
 attribute vec3 lead,tail,shade;
 attribute vec3 spec;
 uniform vec2 screen;
 varying vec2 coord;
 varying vec3 tint;
 varying vec3 shape;
 void main(){
  vec4 h=projectionMatrix*viewMatrix*vec4(lead,1.);
  vec4 t=projectionMatrix*viewMatrix*vec4(tail,1.);
  if(max(h.w,t.w)<.14){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(t.w<.14)t=mix(t,h,(.14-t.w)/(h.w-t.w));
  if(h.w<.14)h=mix(h,t,(.14-h.w)/(t.w-h.w));
  vec2 delta=(h.xy/h.w-t.xy/t.w)*screen*.5;
  float len=length(delta);
  vec2 axis=len<.01?vec2(1.,0.):delta/len;
  vec2 side=vec2(-axis.y,axis.x);
  float r=clamp(spec.x*screen.y*.5*projectionMatrix[1][1]/h.w,.87,spec.z*screen.y);
  vec4 node=position.x>0.?h:t;
  vec2 shift=(position.x*axis+position.y*side)*r*4.;
  node.xy+=shift*2.*node.w/screen;
  coord=vec2((position.x>0.?0.:-len)/r+position.x*4.,position.y*4.);
  shape=vec3(len/r,spec.y,smoothstep(.18,.94,h.w));
  tint=shade;gl_Position=node;
 }`
const frag = `
 varying vec2 coord;
 varying vec3 tint,shape;
 void main(){
  float along=clamp(1.+coord.x/max(.1,shape.x),0.,1.);
  float w=.16+.68*along;
  float d=length(vec2(coord.x-clamp(coord.x,-shape.x,0.),coord.y));
  float trail=(1.-smoothstep(.06,w+.27,d))*(.18+.82*along);
  float head=length(coord);
  float core=1.-smoothstep(.1,.85,head);
  float flare=exp(-head*1.15);
  vec3 c=tint*(trail*1.38+exp(-d*1.17)*along*.57+flare*.86);
  c+=vec3(1.,.94,.77)*max(core,smoothstep(.54,.92,trail));
  gl_FragColor=vec4(c*shape.y*shape.z,1.);
  #include <colorspace_fragment>
 }`
export class Trails {
  constructor(scene) {
    const geo = (this.geo = new T.InstancedBufferGeometry())
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    for (const n of ['lead', 'tail', 'shade', 'spec'])
      geo.setAttribute(
        n,
        new T.InstancedBufferAttribute(new Float32Array(1536 * 3), 3).setUsage(T.DynamicDrawUsage),
      )
    this.screen = new T.Vector2()
    const m = new T.ShaderMaterial({
      uniforms: { screen: { value: this.screen } },
      vertexShader: vertex,
      fragmentShader: frag,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const mesh = new T.Mesh(geo, m)
    mesh.frustumCulled = false
    mesh.renderOrder = 6
    mesh.name = 'Plasma and sparks'
    scene.add(mesh)
    this.col = new T.Color()
  }
  begin(canvas) {
    this.screen.set(canvas.width, canvas.height)
    this.geo.instanceCount = 0
  }
  put(x, y, z, tx, ty, tz, color, width, power = 1, limit = 0.011) {
    const i = this.geo.instanceCount
    if (i >= 1536 || power <= 0) return
    const a = this.geo.attributes
    a.lead.setXYZ(i, x, y, z)
    a.tail.setXYZ(i, tx, ty, tz)
    this.col.set(color)
    a.shade.setXYZ(i, this.col.r, this.col.g, this.col.b)
    a.spec.setXYZ(i, width, power, limit)
    this.geo.instanceCount++
  }
  end() {
    for (const a of Object.values(this.geo.attributes))
      if (a.isInstancedBufferAttribute) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, Math.max(3, 3 * this.geo.instanceCount))
        a.needsUpdate = true
      }
  }
  projectile(b, p, fps, time) {
    let { x, y, z, dx, dy, dz, id, mine } = b
    const d = dist(b, p),
      speed = Math.hypot(dx, dy, dz)
    if (!speed || (fps && mine && d < 0.96)) return
    const rail = id === 2,
      blast = id === 3,
      fan = id === 1
    const len = mine ? (rail ? 4.7 : blast ? 1.41 : fan ? 1.19 : 1.87) : 1.08
    const r = mine ? (rail ? 0.105 : blast ? 0.155 : fan ? 0.069 : 0.091) : b.id === -3 ? 0.174 : 0.138
    const k = Math.min(b.age, len / speed, fps && mine ? Math.max(0, d - 0.68) / speed : 1)
    let tx = x - dx * k,
      ty = y - dy * k,
      tz = z - dz * k
    if (fps && mine && id >= 0) {
      const rx = Math.cos(p.angle),
        rz = Math.sin(p.angle)
      const fall = 0.142
      const a = clamp(1 - d / 5, 0, 1),
        q = clamp(1 - (d - k * speed) / 6, 0, 1)
      x += rx * 0.175 * a
      z += rz * 0.175 * a
      y -= fall * a
      tx += rx * 0.194 * q
      tz += rz * 0.194 * q
      ty -= fall * q
    }
    const c = !mine ? (id === -3 ? '#ff2576' : '#ff3510') : b.c
    this.put(x, y, z, tx, ty, tz, c, r * (fps && mine ? 0.58 : 1), 1.26, mine ? 0.0068 : 0.014)
    if (id === 5) {
      // A rotating, flattened plasma disk, with one bright leading edge.
      for (let i = 0; i < 9; i++) {
        const a = (i * TAU) / 9 + time * 9,
          b = a + TAU / 9
        const rim = (v) => [x + Math.sin(v) * 0.34, y + Math.cos(v) * 0.058, z + Math.cos(v) * 0.34]
        this.put(...rim(a), ...rim(b), i < 2 ? '#fff1bf' : c, 0.069, 1.22, 0.008)
      }
    }
    if (id === 7) {
      const width = (0.125 + (0.49 * b.age) / 0.31) * (fps ? 0.72 : 1)
      this.put(x, y, z, tx, ty, tz, '#ff3210', width, 1.25, 0.002)
      this.put(x, y + width * 0.39, z, tx, ty, tz, '#ffc64a', width * 0.51, 0.86, 0.004)
    }
    if (id === 6) {
      for (let j = 0; j < 3; j++)
        this.put(
          x,
          y,
          z,
          tx + 0.23 * Math.sin(j * 3 + time * 72),
          ty + 0.28 * Math.cos(j + time * 58),
          tz,
          c,
          0.068,
          1,
          0.013,
        )
    }
    if (rail || blast || id === -3 || id === 4) {
      const a = time * 26 + z * 0.76,
        offset = r * 1.24
      const sx = (Math.sin(a) * dz * offset) / speed,
        sy = Math.cos(a) * offset,
        sz = (-Math.sin(a) * dx * offset) / speed
      for (const side of [-1, 1])
        this.put(x, y, z, tx + sx * side, ty + sy * side, tz + sz * side, c, r * 0.39, 0.94, 0.008)
    }
    if (!mine) {
      // Amber point within a red trail, distinct from allied cyan/white.
      this.put(
        x,
        y,
        z,
        x - dx * k * 0.19,
        y - dy * k * 0.19,
        z - dz * k * 0.19,
        '#ff950e',
        r * 0.76,
        1.07,
        0.009,
      )
    }
  }
}

// A tileable turbulence field for rolling flame and drifting smoke.
function turbulence() {
  const n = 128,
    values = new Float32Array(n * n),
    bytes = new Uint8Array(n * n)
  let seed = 7177
  for (let scale = 4; scale <= n; scale *= 2) {
    const grid = Float32Array.from(
      { length: scale * scale },
      () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296,
    )
    const gridAt = (x, y) => grid[(y % scale) * scale + (x % scale)]
    for (let i = 0; i < n * n; i++) {
      const u = ((i % n) * scale) / n,
        v = (((i / n) | 0) * scale) / n,
        x = u | 0,
        y = v | 0
      let a = u - x,
        b = v - y
      a *= a * (3 - 2 * a)
      b *= b * (3 - 2 * b)
      values[i] +=
        Math.pow(4 / scale, 0.74) *
        ((gridAt(x, y) * (1 - a) + gridAt(x + 1, y) * a) * (1 - b) +
          (gridAt(x, y + 1) * (1 - a) + gridAt(x + 1, y + 1) * a) * b -
          0.5)
    }
  }
  for (let i = 0; i < n * n; i++) bytes[i] = clamp(127 + values[i] * 191, 0, 255)
  const t = new T.DataTexture(bytes, n, n, T.RedFormat)
  t.magFilter = t.minFilter = T.LinearFilter
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.needsUpdate = true
  return t
}
export class Plumes {
  constructor(scene) {
    this.active = []
    this.pool = []
    this.scene = scene
    this.tex = turbulence()
    this.base = new T.PlaneGeometry(1, 1)
  }
  puff(o, power, kind = 0) {
    if (this.active.length >= 76) return
    const m = this.pool.pop() || this.create()
    m.visible = true
    m.position.set(o.x, o.y, o.z)
    const a = rand(0, TAU),
      speed = rand(0.24, 0.79) * power
    const life = kind === 0 ? rand(0.65, 1.07) : kind === 1 ? rand(0.25, 0.46) : rand(0.5, 0.96)
    m.material.uniforms.params.value.set(0, rand(0, 5), kind)
    this.active.push({
      m,
      scale: power,
      life,
      age: 0,
      x: Math.cos(a) * speed,
      y: rand(0.46, 1.32) * power,
      z: Math.sin(a) * speed,
    })
  }
  create() {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { params: { value: new T.Vector3() }, noiseField: { value: this.tex }, fade: { value: 1 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 params;uniform sampler2D noiseField;uniform float fade;varying vec2 v;
    void main(){
      float age=params.x;
      vec2 uv=v-.5,p=uv*.84+params.y;
      float a=texture2D(noiseField,p+vec2(.04,-.28)*age).r;
      float b=texture2D(noiseField,p*2.24+vec2(-.25,.14)*age+a*.27).r;
      float n=.68*a+.32*b;
      float f=length(uv)*2.+(n-.5)*.73;
      float density=(1.-smoothstep(.21,.92,f))*smoothstep(0.,.14,age+.07);
      float fire=params.z<.5?1.-smoothstep(.12,.62,age+.26*f+(b-.45)*.42):0.;
      vec3 flame=mix(vec3(.94,.075,.002),vec3(1.,.83,.23),smoothstep(.24,.87,fire));
      vec3 ash=mix(vec3(.025,.035,.054),vec3(.206,.249,.32),n*n);
      if(params.z>1.5)ash=mix(vec3(.066,.173,.24),vec3(.57,.73,.77),n);
      vec3 col=mix(ash,flame,fire);
      float opacity=(params.z<.5?.91:params.z>1.5?.36:.44);
      gl_FragColor=vec4(col,opacity*density*(1.-age)*fade);
      #include <colorspace_fragment>
    }`,
    })
    const m = new T.Mesh(this.base, mat)
    m.renderOrder = 3
    this.scene.add(m)
    return m
  }
  reset() {
    for (const { m } of this.active) {
      m.visible = false
      this.pool.push(m)
    }
    this.active = []
  }
  draw(cam, dt) {
    for (const q of this.active) {
      const { m } = q
      q.age += dt
      if (q.age >= q.life) {
        m.visible = false
        this.pool.push(m)
        continue
      }
      const k = q.age / q.life
      m.position.x += dt * q.x
      m.position.z += dt * q.z
      m.position.y += dt * q.y
      m.quaternion.copy(cam.quaternion)
      m.scale.setScalar(q.scale * (0.48 + 1.8 * Math.sqrt(k)))
      m.material.uniforms.params.value.x = k
      m.material.uniforms.fade.value = clamp((m.position.distanceTo(cam.position) - 1.07) / 2.3, 0, 1)
    }
    this.active = this.active.filter((q) => q.m.visible)
  }
}
