import * as T from 'three'
import floorURL from '../assets/deck.webp'
import panelsURL from '../assets/bulkhead.webp'
import horizonURL from '../assets/sky.webp'
function bitmap(url) {
  const img = new Image()
  img.src = url
  return img
}
export const deck = bitmap(floorURL),
  panel = bitmap(panelsURL),
  sky = bitmap(horizonURL)
export const ready = Promise.all([deck, panel, sky].map((x) => x.decode()))
export function tex(image, srgb = true) {
  const m = new T.Texture(image)
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 4
  if (srgb) m.colorSpace = T.SRGBColorSpace
  m.needsUpdate = true
  return m
}
const detail = tex(deck, false)
export function weather(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grainMap = { value: detail }
    shader.vertexShader =
      'varying vec3 localP;varying vec3 localN;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalP=position; localN=normal;',
      )
    shader.fragmentShader =
      'varying vec3 localP;varying vec3 localN;uniform sampler2D grainMap;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
   vec3 side = abs(localN);
   vec2 coords = side.y>max(side.x,side.z)?localP.xz:(side.x>side.z?localP.yz:localP.xy);
   float fleck=texture2D(grainMap,coords*.84+.146).g;
   float seams=texture2D(grainMap,coords*.33+.319).r;
   float wear=texture2D(grainMap,coords*3.5+vec2(.425,.491)).g;
   float dust=smoothstep(.42,.74,wear);
   diffuseColor.rgb*=clamp(.89+(fleck-.37)*2.35+(seams-.34)*1.24+(wear-.4)*.84,.36,1.45);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.39,.44),dust*.42);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   vec3 reflection=reflect(-normalize(vViewPosition),normal);
   float strip=pow(max(0.,1.-abs(reflection.y-.42)),13.);
   float sheen=strip*(.064+.31*edge)*(.28+fleck);
   outgoingLight+=vec3(.25,.51,.81)*sheen;
   outgoingLight+=vec3(.121,.231,.317)*edge*max(.0,normal.y+.57)*(.67+fleck);
   outgoingLight+=vec3(.36,.23,.115)*edge*max(0.,-normal.x)*.54;
   #include <opaque_fragment>`,
        )
  }
  return mat
}
// The wet plates project a reflected camera through a perturbed surface.
export function wetFloor(mesh, id) {
  const mat = mesh.material
  const rough = tex(deck, false),
    clock = { value: 0 }
  const mirror = { value: null },
    refMatrix = { value: new T.Matrix4() },
    enabled = { value: 0 }
  mat.bumpMap = detail
  mat.bumpScale = 0.036
  mat.specular.set(0x656879)
  mat.shininess = 54
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { mirror, refMatrix, wet: { value: rough }, enabled, clock })
    shader.vertexShader =
      'varying vec4 floorUV;varying vec2 tiles;uniform mat4 refMatrix;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   floorUV=refMatrix*modelMatrix*vec4(position,1.);tiles=uv*vec2(5.,3.5);`,
      )
    shader.fragmentShader =
      'varying vec4 floorUV;varying vec2 tiles;uniform sampler2D mirror;uniform sampler2D wet;uniform float enabled;uniform float clock;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   float micro=texture2D(wet,tiles).r;
   float spots=texture2D(wet,tiles*.34).r;
   float n1=texture2D(wet,tiles*vec2(1.4,5.)).b;
   float n2=texture2D(wet,tiles*vec2(2.5,9.6)).b;
   vec2 st=floorUV.xy/floorUV.w*.5+.5+vec2(n1-.36,n2-.36)*.059;
   vec2 grid=tiles*vec2(9.,9.);
   vec2 cell=floor(grid);
   vec2 random2=fract(sin(vec2(dot(cell,vec2(121.531,41.37)),dot(cell,vec2(73.147,12.13))))*4412.23);
   vec2 offset=fract(grid)-.19-random2*.62;
   float tick=fract(clock*(.43+random2.x*.74)+random2.y*5.);
   float ring=length(offset)-tick*.4;
   float splash=(1.-smoothstep(.0,.038,abs(ring)))*(1.-tick)*step(.56,random2.x);
   vec3 reflected=texture2D(mirror,st+offset*splash*.23).rgb;
   float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   float damp=smoothstep(.18,.4,spots)*smoothstep(.18,.4,micro);
   vec2 pts=(tiles/vec2(5.,3.5)-.5)*vec2(28.,20.);
   float pool=smoothstep(.31,.46,spots*.69+micro*.31);
   float panels=sin(pts.x*1.34+pts.y*1.7);
   float bands=smoothstep(.35,.91,panels)*smoothstep(3.,9.,abs(pts.x)+abs(pts.y)*.28);
   outgoingLight*=clamp(.86+(micro-.38)*2.25,.25,1.43)*(1.-.24*bands);
   outgoingLight*=1.-pool*.21;
   vec2 g=vec2((pts.x+7.4)*.19,(pts.y+2.)*.35);
   vec2 l=vec2((pts.x-6.8)*.26,(pts.y-1.3)*.21);
   outgoingLight+=vec3(.054,.192,.315)*exp(-dot(g,g))*(.12+pool*.73);
   outgoingLight+=vec3(.33,.116,.027)*exp(-dot(l,l))*(.15+pool*.65);
   outgoingLight+=vec3(.18,.35,.52)*splash*pool*enabled*${id === 0 ? '1.0' : '0.0'};
   outgoingLight+=reflected*(.11+.31*fr)*(.25+damp*.79+pool*.27)*enabled*${id === 0 ? '1.0' : '.71'};
   #include <opaque_fragment>`,
      )
  }
  const target = new T.WebGLRenderTarget(576, 324, { generateMipmaps: false }),
    cam = new T.PerspectiveCamera(),
    look = new T.Vector3()
  mirror.value = target.texture
  return function reflect(renderer, scene, camera, active, time) {
    clock.value = time
    enabled.value = active ? 1 : 0
    if (!active) return
    cam.position.copy(camera.position)
    cam.position.y *= -1
    camera.getWorldDirection(look)
    look.y *= -1
    look.add(cam.position)
    cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    cam.up.y *= -1
    cam.lookAt(look)
    cam.updateMatrixWorld()
    cam.projectionMatrix.copy(camera.projectionMatrix)
    refMatrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    const old = renderer.getRenderTarget()
    mesh.visible = false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene, cam)
    mesh.visible = true
    renderer.shadowMap.autoUpdate = true
    renderer.setRenderTarget(old)
  }
}
export class Finish {
  constructor(renderer) {
    this.r = renderer
    this.scene = new T.Scene()
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
    this.rt = new T.WebGLRenderTarget(1, 1, { samples: 2 })
    this.down = [1, 2, 3].map(() => new T.WebGLRenderTarget(1, 1, { depthBuffer: false }))
    const vert = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
    this.uniforms = {
      src: { value: null },
      small: { value: this.down[1].texture },
      large: { value: this.down[2].texture },
      stepSize: { value: new T.Vector2() },
      cut: { value: 0 },
    }
    const material = (fs) =>
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: this.uniforms,
        vertexShader: vert,
        fragmentShader:
          'varying vec2 v;uniform sampler2D src,small,large;uniform vec2 stepSize;uniform float cut;\n' + fs,
      })
    this.extract = material(`void main(){
    vec2 a=stepSize,b=vec2(-a.x,a.y);
    vec3 k=(texture2D(src,v+a).rgb+texture2D(src,v+b).rgb+texture2D(src,v-a).rgb+texture2D(src,v-b).rgb+texture2D(src,v).rgb*2.)/6.;
    k*=mix(1.,smoothstep(.40,.89,max(max(k.r,k.g),k.b)),cut);
    gl_FragColor=vec4(k,1.);
  }`)
    this.combine = material(`void main(){
    vec3 base=texture2D(src,v).rgb;
    vec3 halo=texture2D(small,v).rgb*.23+texture2D(large,v).rgb*.32;
    vec3 color=max(vec3(0.),base+halo);
    float l=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(l),color,1.12);
    color+=vec3(.003,.005,.01)*(1.-smoothstep(.0,.26,l));
    color=pow(max(color,vec3(0.)),vec3(1.055,1.024,1.015))*vec3(1.055,1.027,1.01);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`)
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.extract)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  begin(on) {
    this.on = on
    if (!on) return
    const w = this.r.domElement.width,
      h = this.r.domElement.height
    this.rt.setSize(w, h)
    this.down.forEach((m, i) => m.setSize(Math.max(w >> (i + 1), 1), Math.max(h >> (i + 1), 1)))
    this.r.setRenderTarget(this.rt)
  }
  end() {
    if (!this.on) return
    const r = this.r,
      u = this.uniforms
    let from = this.rt
    this.quad.material = this.extract
    this.down.forEach((rt, i) => {
      u.src.value = from.texture
      u.stepSize.value.set(1.32 / from.width, 1.32 / from.height)
      u.cut.value = i ? 0 : 1
      r.setRenderTarget(rt)
      r.render(this.scene, this.camera)
      from = rt
    })
    this.quad.material = this.combine
    u.src.value = this.rt.texture
    r.setRenderTarget(null)
    r.render(this.scene, this.camera)
  }
}
