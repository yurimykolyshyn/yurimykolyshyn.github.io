import * as THREE from 'three'
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ChromaticAberrationEffect,
  NoiseEffect, VignetteEffect, ToneMappingEffect, ToneMappingMode, BlendFunction,
} from 'postprocessing'

const GLSL_HASH = /* glsl */ `
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`
const FOG = /* glsl */ `
uniform vec3 uFog; uniform float uFogDen; uniform vec3 uCam;
vec3 applyFog(vec3 c, vec3 w){
  float d = length(w - uCam);
  float f = 1.0 - exp(-uFogDen * uFogDen * d * d);
  // haze glows warmer near the street
  vec3 fc = uFog * (1.0 + 0.6 * (1.0 - smoothstep(0.0, 60.0, w.y)));
  return mix(c, fc, clamp(f, 0.0, 1.0));
}
`

const rand = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 })()
const rr = (a, b) => a + (b - a) * rand()
const smooth = t => t * t * (3 - 2 * t)

const CYR_WORDS = ['КАВА', 'НЕОН', 'ГОТЕЛЬ', 'БАР', 'ДАНІ', 'АГРО', 'ЛЬВІВ', 'КИЇВ', 'МЕТРО', 'ЛАБ', 'СТАРТАП', 'ХМАРА', 'ПІЛОТ', 'КОД', 'ІДЕЯ', 'СКАУТ', 'ЧИП', 'ЛОКШИНА', 'РАМЕН', 'ВОЛЯ']
const NEON = ['#05d9e8', '#ff2a6d', '#ffb000', '#9d6bff', '#39ff9f', '#ff5e1a']

export class World {
  constructor(canvas, { photo, stations, lang = 'en', mobile = false, reduced = false }) {
    this.canvas = canvas
    this.lang = lang
    this.photo = photo
    this.stationsData = stations
    this.mobile = mobile
    this.reduced = reduced
    this.target = 0 // station float wanted
    this.current = 0
    this.pointer = new THREE.Vector2()
    this.pointerS = new THREE.Vector2()
    this.assemble = 0
    this.started = false
    this.clock = {
      last: performance.now() / 1000, elapsedTime: 0,
      getDelta() { const n = performance.now() / 1000, d = n - this.last; this.last = n; this.elapsedTime += d; return d },
    }
    this.signs = []
    this.uniforms = {
      uTime: { value: 0 },
      uFog: { value: new THREE.Color('#06121a') },
      uFogDen: { value: 0.0042 },
      uCam: { value: new THREE.Vector3() },
    }
    this.onFrame = null
  }

  async init(progress = () => {}) {
    const r = (this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true,
    }))
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.25 : 1.6))
    r.setSize(window.innerWidth, window.innerHeight, false)
    this.scene = new THREE.Scene()
    this.scene.background = this.uniforms.uFog.value
    this.camera = new THREE.PerspectiveCamera(this.mobile ? 70 : 58, window.innerWidth / window.innerHeight, 0.5, 1600)
    progress(0.1, 'renderer online')

    this.layoutStations()
    this.buildCity(); progress(0.3, 'city grid generated')
    this.buildGround()
    this.buildRain()
    this.buildTraffic()
    this.buildSearchlights(); progress(0.45, 'atmosphere calibrated')
    try { await Promise.all(['700 120px "Oswald"', '700 120px "Oswald"', '600 40px "Exo 2"'].map((f, i) => document.fonts.load(f, i ? 'АБВ' : 'ABC'))) } catch { /* fonts optional */ }
    this.buildSigns(); progress(0.65, 'neon signs lit')
    await this.buildHologram(); progress(0.85, 'subject hologram encoded')
    this.buildPost(); progress(1, 'ready')

    this.resize = this.resize.bind(this)
    window.addEventListener('resize', this.resize)
    this.resize()
    this.loop = this.loop.bind(this)
    this.raf = requestAnimationFrame(this.loop)
  }

  /* ---------- layout ---------- */
  layoutStations() {
    const N = this.stationsData.length
    this.stations = this.stationsData.map((s, i) => {
      const last = i === N - 1
      const x = i === 0 ? 0 : Math.sin(i * 1.35) * 42
      const y = 16 + i * 4.2 + (last ? 26 : 0)
      const z = -i * 92
      const pos = new THREE.Vector3(x, y, z)
      const sideSign = s.side === 'left' ? 1 : -1 // sign sits opposite the text panel
      const look = i === 0
        ? new THREE.Vector3(0, 26, -70)
        : new THREE.Vector3(x + sideSign * 14, y + (last ? -2 : 4), z - 62)
      return { ...s, pos, look, sideSign }
    })
    const pts = this.stations.map(s => s.pos)
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
    this.pathSamples = this.curve.getPoints(400)
  }

  /* ---------- buildings ---------- */
  buildCity() {
    const spacing = 13
    const keep = []
    const corridor = [...this.pathSamples]
    // keep the line of sight from each stop to its sign clear
    this.stations.forEach(s => {
      for (let k = 0; k <= 12; k++) corridor.push(s.pos.clone().lerp(s.look, k / 12))
    })
    const zMin = this.stations.at(-1).pos.z - 260
    for (let x = -230; x <= 230; x += spacing) {
      for (let z = 120; z >= zMin; z -= spacing) {
        const cx = x + rr(-2, 2), cz = z + rr(-2, 2)
        let dmin = Infinity
        for (let k = 0; k < corridor.length; k += 2) {
          const p = corridor[k]
          const d = (p.x - cx) ** 2 + (p.z - cz) ** 2
          if (d < dmin) dmin = d
        }
        dmin = Math.sqrt(dmin)
        if (dmin < 20) continue
        if (Math.hypot(cx, cz + 72) < 40) continue // hologram plaza
        if (this.stations.some(s => Math.hypot(s.look.x - cx, s.look.z - cz) < 24)) continue
        const mega = rand() < 0.07
        let hgt = mega ? rr(110, 230) : rr(14, 75) * (dmin < 40 ? rr(0.7, 1.6) : 1)
        // clear space near the sign stops so buildings never block them
        const w = rr(6, 10.5), d = rr(6, 10.5)
        keep.push({ x: cx, z: cz, w, d, h: hgt, seed: rand() })
        if (rand() < 0.25 && hgt > 40) keep.push({ x: cx, z: cz, w: w * 0.55, d: d * 0.55, h: hgt + rr(8, 30), seed: rand() })
      }
    }
    if (this.mobile) keep.splice(0, keep.length, ...keep.filter((_, i) => i % 3 !== 0))
    this.mapData = keep

    const geo = new THREE.BoxGeometry(1, 1, 1)
    geo.translate(0, 0.5, 0)
    const seeds = new Float32Array(keep.length)
    keep.forEach((b, i) => (seeds[i] = b.seed))
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vSeed;
        void main(){
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vW = w.xyz; vN = normal; vL = position; vSeed = aSeed;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vSeed;
        ${GLSL_HASH}
        ${FOG}
        vec3 neon(float s){
          s = fract(s * 7.13);
          if (s < 0.2) return vec3(0.02, 0.85, 0.91);
          if (s < 0.4) return vec3(1.0, 0.16, 0.43);
          if (s < 0.6) return vec3(1.0, 0.69, 0.0);
          if (s < 0.8) return vec3(0.62, 0.42, 1.0);
          return vec3(0.22, 1.0, 0.62);
        }
        void main(){
          vec3 n = normalize(vN);
          bool side = abs(n.y) < 0.5;
          bool xFace = abs(n.x) > 0.5;
          float u = xFace ? vW.z : vW.x;
          float lu = (xFace ? vL.z : vL.x) + 0.5;
          vec3 col = vec3(0.012, 0.018, 0.026) + vec3(0.02, 0.03, 0.045) * (n.y > 0.5 ? 1.0 : 0.0);
          if (side) {
            vec2 g = vec2(u / 1.15, vW.y / 1.6);
            vec2 cell = floor(g); vec2 f = fract(g);
            float win = step(0.25, f.x) * step(f.x, 0.75) * step(0.32, f.y) * step(f.y, 0.72);
            float r = h1(cell + vSeed * 91.0 + (xFace ? 17.0 : 0.0));
            float dens = 0.62 + 0.25 * h1(vec2(vSeed, 3.0));
            float lit = step(dens, r) * win;
            lit *= 1.0 - 0.85 * step(0.992, h1(cell + floor(uTime * 2.0 + vSeed * 9.0)));
            vec3 wc = mix(vec3(1.0, 0.52, 0.16), vec3(0.55, 0.9, 1.0), step(0.55, h1(cell * 1.7 + vSeed)));
            wc = mix(wc, vec3(1.0, 0.25, 0.55), step(0.95, h1(cell * 3.1 + vSeed)));
            col += wc * lit * (0.3 + 0.55 * h1(cell + 2.0));
            // neon edge strips
            if (vSeed > 0.78) {
              float e = smoothstep(0.035, 0.0, min(lu, 1.0 - lu));
              col += neon(vSeed) * e * 2.2;
            }
            // giant holo ad panels
            if (vSeed < 0.09) {
              float yb = vL.y;
              float panel = step(0.15, lu) * step(lu, 0.85) * step(0.55, yb) * step(yb, 0.8);
              float stripes = 0.55 + 0.45 * sin(vW.y * 2.0 - uTime * 3.0 + vSeed * 40.0);
              float pulse = 0.6 + 0.4 * sin(uTime * 1.3 + vSeed * 60.0);
              col = mix(col, neon(vSeed * 3.3) * (1.4 * stripes * pulse), panel * 0.95);
            }
          } else {
            // rooftop rim
            float e = smoothstep(0.03, 0.0, min(min(vL.x + 0.5, 0.5 - vL.x), min(vL.z + 0.5, 0.5 - vL.z)));
            col += (vSeed > 0.6 ? neon(vSeed) * 1.4 : vec3(0.9, 0.1, 0.1) * step(0.5, sin(uTime * 3.0 + vSeed * 20.0))) * e;
          }
          col = applyFog(col, vW);
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
    const mesh = new THREE.InstancedMesh(geo, mat, keep.length)
    const m = new THREE.Matrix4()
    keep.forEach((b, i) => {
      m.makeScale(b.w, b.h, b.d)
      m.setPosition(b.x, 0, b.z)
      mesh.setMatrixAt(i, m)
    })
    mesh.frustumCulled = false
    this.scene.add(mesh)
  }

  buildGround() {
    const zc = this.stations.at(-1).pos.z / 2
    const geo = new THREE.PlaneGeometry(700, 1600)
    geo.rotateX(-Math.PI / 2)
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; varying vec3 vW;
        ${GLSL_HASH}
        ${FOG}
        void main(){
          vec2 g = vW.xz / 13.0;
          vec2 f = abs(fract(g) - 0.5);
          float street = smoothstep(0.06, 0.0, min(f.x, f.y) - 0.0);
          // moving traffic dashes along the streets
          float dz = step(0.6, fract(vW.z * 0.08 + uTime * 0.9 + floor(g.x) * 0.37)) * smoothstep(0.03, 0.0, f.x);
          float dx = step(0.6, fract(vW.x * 0.08 - uTime * 0.7 + floor(g.y) * 0.51)) * smoothstep(0.03, 0.0, f.y);
          vec3 col = vec3(0.01, 0.012, 0.016);
          col += vec3(1.0, 0.45, 0.12) * street * 0.25;
          col += vec3(1.0, 0.2, 0.1) * dz * 1.2 + vec3(0.9, 0.95, 1.0) * dx * 0.9;
          // wet puddle sheen
          col += vec3(0.03, 0.07, 0.09) * h1(floor(vW.xz * 0.5));
          gl_FragColor = vec4(applyFog(col, vW), 1.0);
        }`,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(0, 0, zc)
    this.scene.add(mesh)
  }

  buildRain() {
    const count = this.mobile ? 2500 : 9000
    const off = new Float32Array(count * 2 * 3)
    const end = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const x = rr(-90, 90), y = rr(-70, 70), z = rr(-90, 90)
      for (let k = 0; k < 2; k++) {
        off.set([x, y, z], (i * 2 + k) * 3)
        end[i * 2 + k] = k
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(off, 3))
    geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1))
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uSpeed: { value: this.reduced ? 18 : 75 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime; uniform vec3 uCam; uniform float uSpeed; attribute float aEnd; varying float vA;
        void main(){
          vec3 p = position;
          p.xz = mod(p.xz - uCam.xz + 90.0, 180.0) - 90.0 + uCam.xz;
          p.y = mod(p.y - uTime * uSpeed - uCam.y + 70.0, 140.0) - 70.0 + uCam.y;
          p += aEnd * vec3(-0.35, -2.6, 0.12);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vA = (1.0 - smoothstep(20.0, 90.0, -mv.z)) * (0.35 + 0.65 * aEnd);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(0.55,0.75,0.9) * vA * 0.55, 1.0); }`,
    })
    const rain = new THREE.LineSegments(geo, mat)
    rain.frustumCulled = false
    this.scene.add(rain)
  }

  buildTraffic() {
    const n = this.mobile ? 70 : 180
    const geo = new THREE.BoxGeometry(0.9, 0.45, 2.6)
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false })
    const mesh = new THREE.InstancedMesh(geo, mat, n)
    const zEnd = this.stations.at(-1).pos.z - 200
    this.cars = Array.from({ length: n }, (_, i) => {
      const dir = rand() < 0.5 ? 1 : -1
      const lane = {
        x: rr(-180, 180), y: rr(22, 95), z: rr(zEnd, 100), dir,
        v: rr(25, 70) * dir, axis: rand() < 0.25 ? 'x' : 'z',
      }
      const c = new THREE.Color(dir > 0 ? '#ff2338' : '#fff4dc').multiplyScalar(dir > 0 ? 3 : 2.2)
      if (rand() < 0.15) c.set('#05d9e8').multiplyScalar(3)
      mesh.setColorAt(i, c)
      return lane
    })
    mesh.frustumCulled = false
    this.traffic = mesh
    this.trafficZ = [zEnd, 100]
    this.scene.add(mesh)
  }

  buildSearchlights() {
    const geo = new THREE.ConeGeometry(9, 220, 24, 1, true)
    geo.translate(0, -110, 0)
    geo.rotateX(Math.PI) // apex at the origin, opening upward
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffd7a0') } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y / 220.0; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(1.0 - abs(dot(vN, vV)), 2.0); float a = (1.0 - vY) * 0.09 * (0.3 + edge); gl_FragColor = vec4(uColor * a, 1.0); }`,
    })
    this.lights = []
    const zEnd = this.stations.at(-1).pos.z
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(rr(-140, 140), 0, rr(zEnd - 100, 40))
      m.userData = { a: rr(0, 6), s: rr(0.15, 0.4) }
      this.lights.push(m)
      this.scene.add(m)
    }
  }

  /* ---------- neon signage ---------- */
  signTexture(text, sub, color, w = 1024, h = 400) {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const g = c.getContext('2d')
    g.clearRect(0, 0, w, h)
    g.strokeStyle = color; g.lineWidth = 6; g.shadowColor = color; g.shadowBlur = 24
    g.strokeRect(14, 14, w - 28, h - 28)
    g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60)
    let size = 230
    g.font = `700 ${size}px "Oswald", Impact, sans-serif`
    while (g.measureText(text).width > w - 120 && size > 60) { size -= 8; g.font = `700 ${size}px "Oswald", Impact, sans-serif` }
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#ffffff'; g.shadowBlur = 40
    g.fillText(text, w / 2, h * 0.43)
    g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.fillText(text, w / 2, h * 0.43)
    let subSize = 56
    g.font = `600 ${subSize}px "Exo 2", sans-serif`
    while (g.measureText(sub).width > w - 140 && subSize > 30) { subSize -= 4; g.font = `600 ${subSize}px "Exo 2", sans-serif` }
    g.fillStyle = color; g.shadowBlur = 18
    g.fillText(sub, w / 2, h * 0.8)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }

  verticalTexture(word, color) {
    const ch = Array.from(word)
    const c = document.createElement('canvas')
    c.width = 128; c.height = 110 * ch.length + 40
    const g = c.getContext('2d')
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(8, 8, 112, c.height - 16)
    g.strokeStyle = color; g.lineWidth = 4; g.shadowColor = color; g.shadowBlur = 16
    g.strokeRect(8, 8, 112, c.height - 16)
    g.font = '700 84px "Oswald", sans-serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color
    ch.forEach((l, i) => g.fillText(l, 64, 70 + i * 110))
    g.fillStyle = '#fff'; g.shadowBlur = 0; g.globalAlpha = 0.6
    ch.forEach((l, i) => g.fillText(l, 64, 70 + i * 110))
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return { t, aspect: c.width / c.height }
  }

  // redraw the language line on the stop signs
  setLang(lang) {
    if (lang === this.lang) return
    this.lang = lang
    for (const sg of this.signs) {
      if (!sg.station) continue
      const old = sg.mat.map
      sg.mat.map = this.signTexture(sg.station.sign, sg.station.label[lang], sg.station.color)
      sg.mat.needsUpdate = true
      old.dispose()
    }
  }

  buildSigns() {
    // one big sign per stop
    this.stations.forEach((s, i) => {
      if (i === 0) return // the hologram is the first stop's sign
      const tex = this.signTexture(s.sign, s.label[this.lang], s.color)
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 13.3), mat)
      mesh.position.copy(s.look)
      mesh.lookAt(s.pos.x, s.look.y, s.pos.z)
      mat.color.setScalar(1.6)
      // dark backing so it reads like a physical billboard
      const back = new THREE.Mesh(new THREE.PlaneGeometry(36, 15), new THREE.MeshBasicMaterial({ color: '#020406' }))
      back.position.copy(mesh.position)
      back.quaternion.copy(mesh.quaternion)
      back.translateZ(-0.3)
      // support pylon
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.2, s.look.y, 1.2), new THREE.MeshBasicMaterial({ color: '#05080b' }))
      pylon.position.set(s.look.x, s.look.y / 2 - 6, s.look.z)
      this.scene.add(back, mesh, pylon)
      this.signs.push({ mesh, mat, base: 1.6, seed: rand() * 100, station: s })
    })
    // decorative vertical Cyrillic signs along the route
    const cache = {}
    for (let i = 0; i < (this.mobile ? 24 : 54); i++) {
      const word = CYR_WORDS[i % CYR_WORDS.length]
      const color = NEON[i % NEON.length]
      const key = word + color
      cache[key] ||= this.verticalTexture(word, color)
      const { t, aspect } = cache[key]
      const hgt = rr(9, 16)
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
      mat.color.setScalar(1.3)
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(hgt * aspect, hgt), mat)
      const p = this.curve.getPointAt(rand())
      const side = rand() < 0.5 ? -1 : 1
      mesh.position.set(p.x + side * rr(20, 34), rr(8, p.y + 30), p.z + rr(-30, 30))
      mesh.rotation.y = side * Math.PI / 2 + rr(-0.4, 0.4)
      this.scene.add(mesh)
      this.signs.push({ mesh, mat, base: 1.3, seed: rand() * 100 })
    }
  }

  /* ---------- the subject: point-cloud hologram ---------- */
  async buildHologram() {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = this.photo })
    const S = img.width
    const c = document.createElement('canvas'); c.width = c.height = S
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const data = g.getImageData(0, 0, S, S).data
    const step = S / (this.mobile ? 120 : 160)
    const height = 46
    const k = height / S
    const pos = [], col = [], start = [], seed = []
    for (let y = 0; y < S; y += step) {
      for (let x = 0; x < S; x += step) {
        const ix = (Math.floor(y) * S + Math.floor(x)) * 4
        const R = data[ix], G = data[ix + 1], B = data[ix + 2]
        const dx = x / S - 0.5, dy = y / S - 0.5
        if ((dx / 0.49) ** 4 + (dy / 0.49) ** 4 > 1) continue // rounded-square frame
        const lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255
        if (lum < 0.1) continue // masked edge and the deepest shadows
        // rough depth: a head ellipsoid on top of a torso ellipsoid
        const hx = (x / S - 0.47) / 0.16, hy = (y / S - 0.24) / 0.2
        const tx = (x / S - 0.5) / 0.48, ty = (y / S - 0.75) / 0.4
        const head = Math.sqrt(Math.max(0, 1 - hx * hx - hy * hy))
        const torso = Math.sqrt(Math.max(0, 1 - tx * tx - ty * ty))
        pos.push((x - S / 2) * k, (S - y) * k, head * 8 + torso * 5 + (lum - 0.5) * 2 + rr(-0.15, 0.15))
        col.push(R / 255, G / 255, B / 255)
        const a = rr(0, Math.PI * 2), rad = rr(30, 120)
        start.push(Math.cos(a) * rad, rr(-30, 110), Math.sin(a) * rad)
        seed.push(rand())
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3))
    geo.setAttribute('aStart', new THREE.Float32BufferAttribute(start, 3))
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
    this.holoU = {
      uTime: this.uniforms.uTime,
      uAssemble: { value: 0 },
      uSize: { value: this.mobile ? 0.7 : 0.6 },
      uGlitch: { value: 0 },
      uMouse: { value: new THREE.Vector2(999, 999) },
      uPix: { value: this.renderer.getPixelRatio() },
    }
    const mat = new THREE.ShaderMaterial({
      uniforms: this.holoU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uAssemble, uSize, uGlitch, uPix; uniform vec2 uMouse;
        attribute vec3 aColor; attribute vec3 aStart; attribute float aSeed;
        varying vec3 vColor; varying float vA; varying float vY;
        float hh(float n){ return fract(sin(n) * 43758.5453); }
        void main(){
          float k = clamp((uAssemble - aSeed * 0.6) / 0.6, 0.0, 1.0);
          k = k * k * (3.0 - 2.0 * k);
          vec3 p = mix(aStart, position, k);
          p.z += sin(uTime * 1.7 + position.y * 0.35) * 0.25;
          float row = floor(position.y * 0.9);
          float band = step(0.965, hh(row * 12.9898 + floor(uTime * 9.0)));
          p.x += band * uGlitch * (hh(aSeed * 91.0) - 0.3) * 5.0;
          vec2 d = p.xy - uMouse; float dist = length(d);
          float push = max(0.0, 7.0 - dist);
          p.xy += normalize(d + 1e-4) * push * 0.9;
          p.z += push * 1.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * uPix * (340.0 / -mv.z) * (0.7 + aSeed * 0.6);
          gl_Position = projectionMatrix * mv;
          vColor = aColor; vA = k; vY = position.y;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vColor; varying float vA; varying float vY;
        void main(){
          vec2 c = gl_PointCoord - 0.5; float r = length(c);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.05, r);
          // the curtain behind him stays a faint glow, the person reads bright
          a *= 0.22 + 0.78 * smoothstep(0.32, 0.58, dot(vColor, vec3(0.299, 0.587, 0.114)));
          float lum = dot(vColor, vec3(0.299, 0.587, 0.114));
          float l = pow(lum, 1.35);
          float t = l / (0.35 + l); // soft highlight roll-off so the white shirt doesn't swallow the face
          vec3 holo = vec3(0.2, 0.9, 1.0) * (0.05 + t * 2.2);
          vec3 col = mix(vColor * (0.15 + t * 1.8), holo, 0.55);
          col += vec3(1.0, 0.16, 0.45) * pow(1.0 - lum, 4.0) * 0.25;
          float scan = 0.65 + 0.35 * step(0.45, fract(vY * 1.3 - uTime * 1.6));
          float sweep = smoothstep(2.0, 0.0, abs(vY - mod(uTime * 14.0, 80.0) + 15.0));
          float flick = 0.88 + 0.12 * sin(uTime * 37.0) * sin(uTime * 13.0);
          gl_FragColor = vec4(col * a * scan * flick * (0.75 + sweep * 1.6), 1.0) * vA;
        }`,
    })
    const pts = new THREE.Points(geo, mat)
    const holo = new THREE.Group()
    pts.position.set(-S * k / 2 + S * k / 2, 2, 0)
    holo.add(pts)
    holo.position.set(0, 0, -72)
    this.holoPts = pts
    this.holo = holo

    const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.colorSpace = THREE.SRGBColorSpace
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(S * k, S * k),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uMap: { value: tex }, uTime: this.uniforms.uTime, uAssemble: this.holoU.uAssemble, uGlitch: this.holoU.uGlitch },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; uniform float uTime, uAssemble, uGlitch; varying vec2 vUv;
          float hh(float n){ return fract(sin(n) * 43758.5453); }
          void main(){
            vec2 uv = vUv;
            float row = floor(uv.y * 60.0);
            uv.x += (step(0.93, hh(row + floor(uTime * 12.0))) * (hh(row * 3.1) - 0.5)) * 0.06 * uGlitch;
            vec3 c = texture2D(uMap, uv).rgb;
            vec2 q = (vUv - 0.5) / 0.49; float circle = step(q.x*q.x*q.x*q.x + q.y*q.y*q.y*q.y, 1.0);
            float lum = dot(c, vec3(0.299, 0.587, 0.114));
            float r = texture2D(uMap, uv + vec2(0.004, 0.0)).r;
            float tl = lum / (0.4 + lum) * 1.4;
            vec3 col = vec3(r * 0.5, tl * 0.95, tl * 1.1) * vec3(0.55, 1.0, 1.15);
            float scan = 0.55 + 0.45 * sin(vUv.y * 420.0 - uTime * 6.0);
            float a = circle * smoothstep(0.3, 0.62, lum) * smoothstep(1.2, 2.0, uAssemble);
            gl_FragColor = vec4(col * scan * a * 0.55, 1.0);
          }`,
      }),
    )
    plane.position.set(0, 2 + S * k / 2, 2.5)
    holo.add(plane)

    // projector base: rings + light column
    const ringMat = (color, o) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    this.rings = []
    ;[[22, 23, '#05d9e8', 0.9], [25.5, 26, '#ff2a6d', 0.8], [29, 29.3, '#05d9e8', 0.5]].forEach(([a, b, c, o], i) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(a, b, 96, 1, 0, Math.PI * (1.2 + i * 0.3)), ringMat(c, o))
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.4 + i * 0.2
      holo.add(ring); this.rings.push(ring)
    })
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(22, 24, 66, 48, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uTime: this.uniforms.uTime },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.5) * 0.18; a *= 0.7 + 0.3 * sin(vUv.x * 60.0 + uTime * 2.0); gl_FragColor = vec4(vec3(0.1,0.8,1.0) * a, 1.0); }`,
      }),
    )
    beam.position.y = 30
    holo.add(beam)
    this.scene.add(holo)
  }

  buildPost() {
    const composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType })
    composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new BloomEffect({ intensity: 1.15, luminanceThreshold: 0.22, luminanceSmoothing: 0.3, mipmapBlur: true, radius: 0.68 })
    const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY })
    noise.blendMode.opacity.value = 0.22
    const vig = new VignetteEffect({ darkness: 0.62, offset: 0.28 })
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX })
    composer.addPass(new EffectPass(this.camera, this.bloom, tone, noise, vig))
    this.ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0009, 0.0006), radialModulation: true, modulationOffset: 0.25 })
    composer.addPass(new EffectPass(this.camera, this.ca))
    this.composer = composer
  }

  /* ---------- runtime ---------- */
  start() { this.started = true; this.startTime = this.clock.elapsedTime }
  setTarget(f) { this.target = f }
  setPointer(x, y, touch = false) { this.pointer.set(x, y); this.pointerActive = !touch }
  glitch(amount = 1) { this.glitchUntil = this.clock.elapsedTime + 0.35 * amount }

  resize() {
    const w = window.innerWidth, h = window.innerHeight
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.narrow = w < 820
  }

  fogFor(f) {
    const pal = this.stations.map(s => new THREE.Color(s.color))
    const i = Math.floor(f), t = f - i
    const a = pal[Math.max(0, Math.min(pal.length - 1, i))], b = pal[Math.max(0, Math.min(pal.length - 1, i + 1))]
    return a.clone().lerp(b, t)
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime
    this.uniforms.uTime.value = t
    const N = this.stations.length

    // smooth scroll follow, like a spinner gliding between stops
    const ease = this.reduced ? 1 : 1 - Math.pow(0.0015, dt)
    const prev = this.current
    this.current += (this.target - this.current) * ease
    const speed = (this.current - prev) / Math.max(dt, 1e-3)
    const f = Math.max(0, Math.min(N - 1, this.current))
    const i = Math.min(N - 2, Math.floor(f)), frac = smooth(f - i)

    const pos = this.curve.getPoint(f / (N - 1))
    const look = this.stations[i].look.clone().lerp(this.stations[i + 1].look, frac)
    this.pointerS.lerp(this.pointer, 1 - Math.pow(0.02, dt))
    const idle = this.reduced ? 0 : 1
    pos.x += this.pointerS.x * 2.5 + Math.sin(t * 0.5) * 0.6 * idle
    pos.y += this.pointerS.y * 1.6 + Math.sin(t * 0.7) * 0.5 * idle
    this.camera.position.copy(pos)
    this.camera.lookAt(look)
    // bank into turns
    const ahead = this.curve.getPoint(Math.min(1, f / (N - 1) + 0.01))
    const lateral = (ahead.x - pos.x) * 0.012
    this.camera.rotateZ(-lateral * Math.min(1, Math.abs(speed)) * 2 - this.pointerS.x * 0.03)
    this.uniforms.uCam.value.copy(this.camera.position)

    // shift the frame so the scene sits beside the text panel
    const shiftOf = s => s.sideSign * (s.wide ? 0.27 : 0.2)
    const side = shiftOf(this.stations[i]) * (1 - frac) + shiftOf(this.stations[i + 1]) * frac
    const W = window.innerWidth, H = window.innerHeight
    if (this.narrow) this.camera.clearViewOffset()
    else this.camera.setViewOffset(W, H, -side * W, 0, W, H)

    // atmosphere follows the stop's colour
    const fc = this.fogFor(f)
    const base = new THREE.Color('#05090d')
    this.uniforms.uFog.value.copy(base.lerp(fc, 0.075))

    // hologram
    if (this.holo) {
      if (this.started) this.assemble = Math.min(2, (t - this.startTime) * (this.reduced ? 3 : 0.6))
      this.holoU.uAssemble.value = this.assemble
      const g = (this.glitchUntil && t < this.glitchUntil) ? 1 : 0.15 + 0.85 * Math.max(0, Math.min(1, Math.abs(speed) * 0.6))
      this.holoU.uGlitch.value = this.reduced ? 0 : g
      this.holo.rotation.y = Math.sin(t * 0.25) * 0.12 + this.pointerS.x * 0.15
      this.rings.forEach((r, k) => (r.rotation.z = t * (0.2 + k * 0.15) * (k % 2 ? -1 : 1)))
      // pointer → hologram plane
      if (!this.pointerActive || f > 1.2) this.holoU.uMouse.value.set(999, 999)
      else {
        const ray = new THREE.Raycaster()
        ray.setFromCamera(this.pointer, this.camera)
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 72 - 6)
        const hit = new THREE.Vector3()
        if (ray.ray.intersectPlane(plane, hit)) {
          this.holoPts.worldToLocal(hit)
          this.holoU.uMouse.value.set(hit.x, hit.y)
        }
      }
    }

    // neon flicker
    for (const s of this.signs) {
      const fl = Math.sin(t * 2 + s.seed) > 0.985 || (Math.sin(t * 31 + s.seed * 7) > 0.97 && Math.sin(t * 0.7 + s.seed) > 0.6)
      s.mat.color.setScalar(fl && !this.reduced ? s.base * 0.25 : s.base)
    }
    // traffic
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3()
    const [z0, z1] = this.trafficZ
    this.cars.forEach((c, k) => {
      if (c.axis === 'z') {
        c.z += c.v * dt
        if (c.z > z1) c.z = z0; if (c.z < z0) c.z = z1
        q.identity()
      } else {
        c.x += c.v * dt
        if (c.x > 200) c.x = -200; if (c.x < -200) c.x = 200
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)
      }
      p.set(c.x, c.y + Math.sin(t + k) * 0.4, c.z)
      m.compose(p, q, sc)
      this.traffic.setMatrixAt(k, m)
    })
    this.traffic.instanceMatrix.needsUpdate = true
    for (const l of this.lights) {
      const a = l.userData.a + t * l.userData.s
      l.rotation.set(Math.sin(a) * 0.35, 0, Math.cos(a * 0.8) * 0.35)
    }
    this.bloom.intensity = 1.1 + Math.min(1.0, Math.abs(speed) * 0.45)
    this.ca.offset.set(0.0007 + Math.min(0.004, Math.abs(speed) * 0.002), 0.0005)

    this.composer.render(dt)
    this.onFrame?.({ f, pos: this.camera.position, speed })
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    this.composer?.dispose()
    this.renderer?.dispose()
  }
}
