import * as THREE from 'three'
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ChromaticAberrationEffect,
  NoiseEffect, VignetteEffect, ToneMappingEffect, ToneMappingMode, BlendFunction,
} from 'postprocessing'
import { SP, adAtlas, facadeMaterial, buildSky } from './city.js'
import { Batch } from './props.js'
import { buildGround, lampPosts, market, crowd, steam, spinners } from './street.js'
import { buildLandmarks, updateLandmarks } from './landmarks.js'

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
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.25 : 1.5))
    r.setSize(window.innerWidth, window.innerHeight, false)
    this.scene = new THREE.Scene()
    this.batch = new Batch()
    this.camera = new THREE.PerspectiveCamera(this.mobile ? 70 : 58, window.innerWidth / window.innerHeight, 0.5, 1600)
    this.camera.layers.enable(1) // layer 1: seen directly, skipped by the street reflection
    progress(0.1, 'renderer online')

    // canvas-drawn posters and signs need the webfonts first
    try { await Promise.all(['700 120px "Oswald"', '700 120px "Oswald"', '600 40px "Exo 2"', '600 24px "JetBrains Mono"'].map((f, i) => document.fonts.load(f, i ? 'АБВ' : 'ABC'))) } catch { /* fonts optional */ }
    this.layoutStations()
    this.sky = buildSky(this.uniforms); this.scene.add(this.sky)
    this.buildCity(); progress(0.3, 'city grid generated')
    this.buildStreet()
    this.buildRain()
    this.buildTraffic()
    this.buildSearchlights(); progress(0.45, 'atmosphere calibrated')
    this.buildSigns(); progress(0.65, 'neon signs lit')
    this.landmarks = buildLandmarks(this.uniforms, this.stations)
    this.landmarks.forEach(l => this.scene.add(l.root))
    this.batch.build(this.uniforms).forEach(m => this.scene.add(m)); this.batch = null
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
    const corridor = [...this.pathSamples]
    // keep the line of sight from each stop to its sign clear
    this.stations.forEach(s => {
      for (let k = 0; k <= 12; k++) corridor.push(s.pos.clone().lerp(s.look, k / 12))
    })
    const zMin = this.stations.at(-1).pos.z - 260
    const keep = []
    this.lots = [] // blocks under the route: low shops, markets, people
    for (let xi = -14; xi <= 14; xi++) {
      for (let zi = 7; zi * SP >= zMin; zi--) {
        const bx = xi * SP, bz = zi * SP
        const cx = bx + rr(-0.4, 0.4), cz = bz + rr(-0.4, 0.4)
        let dmin = Infinity, near = corridor[0]
        for (let k = 0; k < corridor.length; k += 2) {
          const p = corridor[k], d = (p.x - cx) ** 2 + (p.z - cz) ** 2
          if (d < dmin) { dmin = d; near = p }
        }
        dmin = Math.sqrt(dmin)
        const plaza = Math.hypot(cx, cz + 72) < 40 // hologram plaza
        if (dmin < 20 || plaza || this.stations.some(s => Math.hypot(s.look.x - cx, s.look.z - cz) < 24)) {
          this.lots.push({ x: bx, z: bz, dmin, y: near.y, plaza })
          continue
        }
        const mega = rand() < 0.09
        const h = mega ? rr(110, 230) : rr(14, 75) * (dmin < 40 ? rr(0.7, 1.6) : 1)
        const w = rr(7.6, 11), d = rr(7.6, 11)
        const seed = rand(), t = { x: cx, z: cz, dmin, near }
        // towers step back as they rise
        if (h > 34 && rand() < 0.62) {
          const a = h * rr(0.45, 0.72), k1 = rr(0.72, 0.86), b = mega || rand() < 0.4 ? h * rr(0.82, 0.92) : h
          keep.push({ ...t, w, d, h: a, y: 0, seed, step: true }, { ...t, w: w * k1, d: d * k1, h: b - a, y: a, seed, top: b === h })
          if (b < h) keep.push({ ...t, w: w * k1 * 0.66, d: d * k1 * 0.66, h: h - b, y: b, seed: rand(), top: true })
        } else keep.push({ ...t, w, d, h, y: 0, seed, top: true })
      }
    }
    if (this.mobile) keep.splice(0, keep.length, ...keep.filter(b => b.dmin < 95))
    this.mapData = keep.filter(b => b.y === 0)
    for (const b of keep) this.dress(b)

    // low shops tucked under the flight path
    for (const l of this.lots) {
      if (l.plaza || this.stations.some(s => Math.hypot(s.look.x - l.x, s.look.z - l.z) < 14) || rand() > 0.5) continue
      const b = { x: l.x, z: l.z, w: rr(7, 11), d: rr(7, 11), h: Math.min(rr(4.2, 9), l.y * 0.42), y: 0, seed: 0.14 + rand() * 0.86, dmin: l.dmin, near: l, top: true, low: true }
      l.built = true
      keep.push(b); this.dress(b)
    }

    // the route runs towards -z: drawing near blocks first lets the depth test skip hidden facades
    keep.sort((a, b) => b.z - a.z)
    const geo = new THREE.BoxGeometry(1, 1, 1)
    geo.translate(0, 0.5, 0)
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from(keep, b => b.seed), 1))
    geo.setAttribute('aBase', new THREE.InstancedBufferAttribute(Float32Array.from(keep, b => b.y), 1))
    const mesh = new THREE.InstancedMesh(geo, facadeMaterial(this.uniforms, adAtlas(), !this.mobile), keep.length)
    const m = new THREE.Matrix4()
    keep.forEach((b, i) => {
      m.makeScale(b.w, b.h, b.d)
      m.setPosition(b.x, b.y, b.z)
      mesh.setMatrixAt(i, m)
    })
    mesh.frustumCulled = false
    this.scene.add(mesh)
    this.towers = keep
  }

  // rooftop plant, antennas, facade clutter
  dress(b) {
    const B = this.batch, top = b.y + b.h, hw = b.w / 2, hd = b.d / 2
    if (b.dmin > (this.mobile ? 60 : 130)) return
    const metal = ['#2a3138', '#343a40', '#3b352e', '#20272d']
    const pick = a => a[Math.floor(rand() * a.length)]
    if (b.step || b.top) { // cornice
      const o = { c: '#2b3238' }
      B.add('box', b.x, top + 0.1, b.z + hd, b.w + 0.5, 0.5, 0.35, o); B.add('box', b.x, top + 0.1, b.z - hd, b.w + 0.5, 0.5, 0.35, o)
      B.add('box', b.x + hw, top + 0.1, b.z, 0.35, 0.5, b.d + 0.5, o); B.add('box', b.x - hw, top + 0.1, b.z, 0.35, 0.5, b.d + 0.5, o)
    }
    if (b.top) {
      const pad = b.seed > 0.3 && b.seed < 0.4 && Math.min(b.w, b.d) > 8
      const n = pad ? 2 : 3 + Math.floor(rand() * 4)
      for (let i = 0; i < n; i++) {
        const s = rr(0.8, 2.2), h = rr(0.6, 1.9), x = b.x + rr(-1, 1) * (hw - 1.4) * (pad ? 1 : 0.9), z = b.z + (pad ? (i ? 1 : -1) * (hd - 1) : rr(-1, 1) * (hd - 1.4))
        B.add('box', x, top + h / 2, z, s, h, s * rr(0.6, 1.2), { c: pick(metal) })
        if (rand() < 0.5) B.add('cyl', x, top + h + 0.12, z, s * 0.7, 0.24, s * 0.7, { c: '#14191d' })
        if (rand() < 0.3) B.add('box', x, top + h * 0.6, z + s * 0.62, s * 0.5, 0.12, 0.05, { c: pick(NEON), em: 1.6 })
      }
      if (!pad && rand() < 0.28 && b.w > 6) { // water tank
        const x = b.x + rr(-0.4, 0.4) * hw, z = b.z + rr(-0.4, 0.4) * hd
        for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add('box', x + i * 0.6, top + 0.8, z + k * 0.6, 0.1, 1.6, 0.1, { c: '#241d18' })
        B.add('cyl', x, top + 2.5, z, 1.9, 2, 1.9, { c: '#4a3627' }); B.add('cyl', x, top + 3.6, z, 1.5, 0.25, 1.5, { c: '#2b2019' })
      }
      if (b.h + b.y > 40 || rand() < 0.3) { // mast with a warning light
        const h = Math.min(18, rr(4, 7) + (b.y + b.h) * 0.06), x = b.x + rr(-0.5, 0.5) * hw, z = b.z + rr(-0.5, 0.5) * hd
        B.add('box', x, top + h / 2, z, 0.14, h, 0.14, { c: '#39424a' })
        for (let i = 1; i < 4; i++) B.add('box', x, top + h * (0.45 + i * 0.14), z, 1.5 - i * 0.3, 0.06, 0.06, { c: '#39424a', ry: i })
        B.add('box', x, top + h, z, 0.28, 0.28, 0.28, { c: '#ff1a1a', em: 6, blink: 0.1 + rand() })
      }
      if (!this.mobile && rand() < 0.35) { // satellite dish
        const x = b.x + rr(-0.7, 0.7) * hw, z = b.z + hd * 0.7
        B.add('box', x, top + 0.6, z, 0.1, 1.2, 0.1, { c: '#39424a' }); B.add('cyl', x, top + 1.3, z, 1.3, 0.12, 1.3, { c: '#737d86', rx: 1.0, ry: rr(-1, 1) })
      }
    }
    if (this.mobile || b.dmin > 62 || b.low) return
    // facade side facing the route gets the most clutter
    const n = 5 + Math.floor(rand() * 7)
    for (let i = 0; i < n; i++) {
      const onX = rand() < 0.5, sx = Math.sign(b.near.x - b.x) || 1, y = b.y + rr(3.6, Math.min(b.h - 1, 70))
      if (y > top - 1) continue
      const x = onX ? b.x + sx * (hw + 0.28) : b.x + rr(-0.85, 0.85) * hw, z = onX ? b.z + rr(-0.85, 0.85) * hd : b.z + hd + 0.28
      B.add('box', x, y, z, onX ? 0.55 : 0.95, 0.62, onX ? 0.95 : 0.55, { c: '#4a5157' }) // AC unit
      B.add('box', x + (onX ? sx * 0.29 : 0), y, z + (onX ? 0 : 0.29), onX ? 0.02 : 0.6, 0.42, onX ? 0.6 : 0.02, { c: '#0c0f12' })
    }
    if (b.y === 0) {
      const sx = Math.sign(b.near.x - b.x) || 1
      for (let i = 0; i < 2; i++) { // riser pipes
        const z = b.z + rr(-0.9, 0.9) * hd
        B.add('cyl', b.x + sx * (hw + 0.16), b.h / 2, z, 0.2, b.h, 0.2, { c: '#3a322a' })
        for (let y = 5; y < b.h; y += 7) B.add('cyl', b.x + sx * (hw + 0.16), y, z, 0.32, 0.18, 0.32, { c: '#20262c' })
      }
      if (rand() < 0.3 && b.h > 18) for (let y = 5; y < Math.min(b.h - 3, 46); y += 3.2) { // fire escape
        const x = b.x + sx * (hw + 0.65), z = b.z + hd * 0.3
        B.add('box', x, y, z, 1.2, 0.1, 3.2, { c: '#4a535c' }); B.add('box', x + sx * 0.58, y + 0.55, z, 0.06, 0.06, 3.2, { c: '#66717b' }); B.add('box', x + sx * 0.58, y + 0.28, z, 0.04, 0.04, 3.2, { c: '#66717b' })
        B.add('box', x, y + 1.6, z, 0.3, 0.05, 4.1, { c: '#3c454d', rx: (y / 3.2) % 2 < 1 ? 0.9 : -0.9 })
      }
    }
  }

  buildStreet() {
    const zEnd = this.stations.at(-1).pos.z, B = this.batch
    const near = (x, z, r) => this.pathSamples.some((p, i) => i % 6 === 0 && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r)
    this.ground = buildGround(this.uniforms, { zc: zEnd / 2 - 80, len: -zEnd + 700, mirror: !this.mobile, width: 1024, height: 512 })
    this.ground.layers.set(1)
    this.scene.add(this.ground)

    const posts = [], folk = []
    for (let xi = -9; xi <= 9; xi++) for (let zi = 6; zi * SP > zEnd - 180; zi--) {
      if (Math.hypot(xi * SP, zi * SP + 72) < 34) continue
      if (near(xi * SP, zi * SP, this.mobile ? 40 : 75)) posts.push([xi * SP, zi * SP])
    }
    lampPosts(B, posts)
    const step = this.mobile ? 2 : 1
    this.lots.forEach((l, i) => {
      if (l.plaza) return
      if (!l.built && i % step === 0) market(B, l.x, l.z, rr, rand)
      for (let k = 0; k < 4 / step; k++) folk.push([l.x + (rand() < 0.5 ? -1 : 1) * rr(5.4, 6.2), l.z + rr(-8, 8)])
    })
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = rr(30, 37); folk.push([Math.cos(a) * r, -72 + Math.sin(a) * r]) } // onlookers around the hologram
    this.scene.add(crowd(this.uniforms, folk, rr, rand))

    const vents = []
    for (let i = 0; i < (this.mobile ? 10 : 34); i++) {
      const p = this.curve.getPointAt(rand())
      vents.push({ x: (Math.round(p.x / SP + rr(-1.5, 1.5)) + 0.5) * SP, y: 0, z: p.z + rr(-30, 30), w: rr(5, 9), h: rr(9, 20), k: 1, seed: rand() })
    }
    if (!this.mobile) for (let i = 0; i < 20; i++) { // slow haze banks between the towers
      const p = this.curve.getPointAt(rand())
      vents.push({ x: p.x + (rand() < 0.5 ? -1 : 1) * rr(26, 70), y: rr(0, 10), z: p.z + rr(-40, 40), w: rr(50, 90), h: rr(20, 38), k: 0.12, seed: rand() })
    }
    const st = steam(this.uniforms, vents); st.layers.set(1)
    this.scene.add(st)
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
    rain.frustumCulled = false; rain.layers.set(1); rain.renderOrder = 6
    this.scene.add(rain)
  }

  buildTraffic() {
    const n = this.mobile ? 60 : 170
    const zEnd = this.stations.at(-1).pos.z - 200
    const tints = []
    this.cars = Array.from({ length: n }, () => {
      const dir = rand() < 0.5 ? 1 : -1, axis = rand() < 0.25 ? 'x' : 'z'
      const lane = (Math.round(rr(-11, 11)) + 0.5) * SP + dir * 1.6 // fly above the streets, not through towers
      tints.push(new THREE.Color(NEON[Math.floor(rand() * NEON.length)]))
      return {
        x: axis === 'z' ? lane : rr(-180, 180), z: axis === 'z' ? rr(zEnd, 100) : (Math.round(rr(zEnd, 60) / SP) + 0.5) * SP + dir * 1.6,
        y: rr(12, 92), dir, v: rr(18, 52) * dir, axis, s: rr(0.85, 1.25),
      }
    })
    const { mesh, beam } = spinners(this.uniforms, n, tints)
    this.traffic = mesh
    this.trafficZ = [zEnd, 100]
    this.scene.add(mesh, beam)
  }

  buildSearchlights() {
    const geo = new THREE.ConeGeometry(9, 220, 24, 1, true)
    geo.translate(0, -110, 0)
    geo.rotateX(Math.PI) // apex at the origin, opening upward
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffd7a0') } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y / 220.0; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float core = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); float a = pow(max(0.0, 1.0 - vY), 1.6) * 0.075 * core; gl_FragColor = vec4(uColor * a, 1.0); }`,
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
    const k = this.mobile ? 1 : 2
    c.width = w * k; c.height = h * k
    const g = c.getContext('2d')
    g.scale(k, k)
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
    t.anisotropy = 8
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
      this.scene.add(back, mesh)
      this.billboard(s, mesh.quaternion)
      this.signs.push({ mesh, mat, base: 1.6, seed: rand() * 100, station: s, first: s === this.stations[1] })
    })
    // vertical Cyrillic signs bolted to the corners of towers along the route
    const cache = {}
    const hosts = this.towers.filter(b => b.y === 0 && b.h > 15 && b.dmin < 46 && !b.low)
    for (let i = 0; i < (this.mobile ? 26 : 64) && hosts.length; i++) {
      const b = hosts.splice(Math.floor(rand() * hosts.length), 1)[0]
      const word = CYR_WORDS[i % CYR_WORDS.length]
      const color = NEON[i % NEON.length]
      const key = word + color
      cache[key] ||= this.verticalTexture(word, color)
      const { t, aspect } = cache[key]
      const hgt = Math.min(rr(8, 14), b.h * 0.6), wid = hgt * aspect
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
      mat.color.setScalar(1.3)
      const sx = Math.sign(b.near.x - b.x) || 1
      const x = b.x + sx * (b.w / 2 + wid / 2 + 0.5), y = rr(5 + hgt / 2, Math.max(6 + hgt / 2, Math.min(b.h - hgt / 2 - 1, b.near.y + 22))), z = b.z + b.d * rr(0.1, 0.42)
      this.batch.add('box', x, y, z, wid + 0.25, hgt + 0.25, 0.4, { c: '#11161b' })
      for (const q of [-0.36, 0.36]) this.batch.add('box', x - sx * (wid / 2 + 0.3), y + q * hgt, z, 0.8, 0.14, 0.14, { c: '#39424a' })
      for (const f of [1, -1]) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wid, hgt), mat)
        mesh.position.set(x, y, z + f * 0.22); if (f < 0) mesh.rotation.y = Math.PI
        this.scene.add(mesh)
      }
      this.signs.push({ mat, base: 1.3, seed: rand() * 100 })
    }
  }

  // steel around a stop's sign: casing, catwalk, floodlights, lattice legs
  billboard(s, q) {
    const B = this.batch, c = s.look
    const at = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(c)
    const put = (kind, x, y, z, sx, sy, sz, o) => { const p = at(x, y, z); B.add(kind, p.x, p.y, p.z, sx, sy, sz, { ...o, q }) }
    put('box', 0, 0, -1.2, 36.4, 15.4, 1.6, { c: '#1a2026' })
    for (const y of [-7.75, 7.75]) put('box', 0, y, -0.5, 37, 0.5, 2.2, { c: '#3a434b' })
    for (const x of [-18.3, 18.3]) put('box', x, 0, -0.5, 0.5, 16, 2.2, { c: '#3a434b' })
    for (const y of [-7.45, 7.45]) put('box', 0, y, 0.5, 35.6, 0.1, 0.1, { c: s.color, em: 1.8 })
    put('box', 0, -9, 1.1, 36, 0.14, 2, { c: '#2a3138' }) // catwalk
    for (const y of [-8.3, -7.9]) put('box', 0, y, 2.05, 36, 0.06, 0.06, { c: '#56606a' })
    for (let x = -18; x <= 18; x += 3) put('box', x, -8.45, 2.05, 0.07, 1.1, 0.07, { c: '#56606a' })
    for (let x = -15; x <= 15; x += 6) { // floodlights on arms
      put('box', x, 8.5, 1.3, 0.12, 0.12, 3, { c: '#39424a' }); put('box', x, 8.35, 2.9, 1.0, 0.24, 0.5, { c: '#14191d' }); put('box', x, 8.2, 2.9, 0.8, 0.06, 0.36, { c: '#ffe8c4', em: 4 })
    }
    for (const x of [-16.8, 16.8]) put('box', x, 8.6, -1.2, 0.3, 0.3, 0.3, { c: '#ff1a1a', em: 5, blink: 0.3 + rand() })
    // legs: two lattice towers down to the street
    const yb = -c.y
    for (const x of [-9, 9]) {
      const k = [[-1.1, -2.6], [1.1, -2.6], [1.1, -0.6], [-1.1, -0.6]].map(([a, b]) => [x + a, b])
      k.forEach(([a, b]) => B.bar(at(a, yb, b), at(a, -7.6, b), 0.26, { c: '#333c44' }))
      for (let y = yb; y < -8; y += 3.4) {
        const y1 = Math.min(y + 3.4, -7.6)
        k.forEach(([a, b], i) => { const [a2, b2] = k[(i + 1) % 4]; B.bar(at(a, y, b), at(a2, y1, b2), 0.1, { c: '#46505a' }); B.bar(at(a, y1, b), at(a2, y1, b2), 0.12, { c: '#46505a' }) })
      }
    }
  }

  /* ---------- the subject: point-cloud hologram ---------- */
  async buildHologram() {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = this.photo })
    const S = img.width
    const c = document.createElement('canvas'); c.width = c.height = S
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const data = g.getImageData(0, 0, S, S).data
    const step = S / (this.mobile ? 130 : 230)
    const height = 46
    const k = height / S
    // rough depth: a head ellipsoid on top of a torso ellipsoid
    const relief = (u, v) => {
      const hx = (u - 0.48) / 0.16, hy = (v - 0.22) / 0.2, tx = (u - 0.5) / 0.52, ty = (v - 0.78) / 0.46
      return Math.sqrt(Math.max(0, 1 - hx * hx - hy * hy)) * 6 + Math.sqrt(Math.max(0, 1 - tx * tx - ty * ty)) * 5
    }
    const pos = [], col = [], start = [], seed = []
    for (let y = 0; y < S; y += step) {
      for (let x = 0; x < S; x += step) {
        const ix = (Math.floor(y) * S + Math.floor(x)) * 4
        const R = data[ix], G = data[ix + 1], B = data[ix + 2]
        const dx = x / S - 0.5, dy = y / S - 0.5
        if ((dx / 0.49) ** 4 + (dy / 0.49) ** 4 > 1) continue // rounded-square frame
        const lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255
        if (lum < 0.1) continue // masked edge and the deepest shadows
        pos.push((x - S / 2) * k, (S - y) * k, relief(x / S, y / S) + (lum - 0.5) * 1.2 + rr(-0.12, 0.12))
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
      uSize: { value: this.mobile ? 0.56 : 0.32 },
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
          a *= 0.25 + 0.75 * smoothstep(0.12, 0.45, dot(vColor, vec3(0.299, 0.587, 0.114)));
          float lum = dot(vColor, vec3(0.299, 0.587, 0.114));
          float l = pow(max(lum, 0.0), 1.35);
          float t = l / (0.35 + l); // soft highlight roll-off so the white shirt doesn't swallow the face
          vec3 holo = vec3(0.2, 0.9, 1.0) * (0.05 + t * 2.2);
          vec3 col = mix(vColor * (0.15 + t * 1.8), holo, 0.55);
          col += vec3(1.0, 0.16, 0.45) * pow(max(0.0, 1.0 - lum), 4.0) * 0.25;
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
    // the photo sheet follows the same relief as the dots, so the face does not double up
    const reliefPlane = new THREE.PlaneGeometry(S * k, S * k, 90, 90), rp = reliefPlane.attributes.position, ru = reliefPlane.attributes.uv
    for (let i = 0; i < rp.count; i++) rp.setZ(i, relief(ru.getX(i), 1 - ru.getY(i)))
    const plane = new THREE.Mesh(
      reliefPlane,
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, // premultiplied: glows, and dims the city behind him so the face reads
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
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
            float a = circle * smoothstep(0.08, 0.4, lum) * smoothstep(1.2, 2.0, uAssemble);
            float body = circle * smoothstep(0.04, 0.14, lum) * smoothstep(1.2, 2.0, uAssemble);
            gl_FragColor = vec4(col * scan * a * 0.6, body * 0.72);
          }`,
      }),
    )
    plane.position.set(0, 2 + S * k / 2, 0.1)
    plane.renderOrder = 1; pts.renderOrder = 2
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
        fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ float a = pow(max(0.0, 1.0 - vUv.y), 2.5) * 0.18; a *= 0.7 + 0.3 * sin(vUv.x * 60.0 + uTime * 2.0); gl_FragColor = vec4(vec3(0.1,0.8,1.0) * a, 1.0); }`,
      }),
    )
    beam.position.y = 30
    holo.add(beam)
    this.scene.add(holo)
  }

  buildPost() {
    const composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType, multisampling: this.mobile || this.renderer.getPixelRatio() >= 1.5 ? 0 : 4 })
    this.quality = 0; this.slow = { n: 0, sum: 0 }
    composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new BloomEffect({ intensity: 1.15, luminanceThreshold: 0.22, luminanceSmoothing: 0.3, mipmapBlur: true, radius: 0.68 })
    const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY })
    noise.blendMode.opacity.value = 0.14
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

  // too slow for this machine? trade detail for smoothness, one step at a time
  adapt(raw) {
    if (!this.started || this.freeze || document.hidden || raw > 0.6 || this.quality >= 4) return
    const s = this.slow
    s.sum += raw; s.n++
    if (s.n < 45) return
    const avg = s.sum / s.n; s.n = s.sum = 0
    if (avg < 1 / 38) { s.bad = 0; return }
    if ((s.bad = (s.bad || 0) + 1) < 2) return
    s.bad = 0
    this.quality++
    const pr = this.renderer.getPixelRatio()
    if (this.quality === 1) { if (this.composer.multisampling) this.composer.multisampling = 0; else this.setRatio(Math.max(0.9, pr * 0.85)) }
    if (this.quality === 2) this.setRatio(Math.max(0.9, pr * 0.8))
    if (this.quality === 3) this.setMirror(false)
    if (this.quality === 4) this.setRatio(Math.max(0.75, pr * 0.8))
  }
  setRatio(pr) { this.renderer.setPixelRatio(pr); if (this.holoU) this.holoU.uPix.value = pr; this.resize() }
  setMirror(on) {
    if (!this.ground.getRenderTarget) return
    this.mirrorPass ||= this.ground.onBeforeRender
    this.ground.onBeforeRender = on ? this.mirrorPass : () => {}
    this.ground.material.uniforms.uMirror.value = on ? 1 : 0
  }

  fogFor(f) {
    const pal = this.stations.map(s => new THREE.Color(s.color))
    const i = Math.floor(f), t = f - i
    const a = pal[Math.max(0, Math.min(pal.length - 1, i))], b = pal[Math.max(0, Math.min(pal.length - 1, i + 1))]
    return a.clone().lerp(b, t)
  }

  loop() {
    this.raf = requestAnimationFrame(this.loop)
    const raw = this.clock.getDelta(), dt = Math.min(raw, 0.05)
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
    this.sky.position.copy(this.camera.position)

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

    updateLandmarks(this.landmarks, f, t, this.reduced)

    // neon flicker
    for (const s of this.signs) {
      const fl = Math.sin(t * 2 + s.seed) > 0.985 || (Math.sin(t * 31 + s.seed * 7) > 0.97 && Math.sin(t * 0.7 + s.seed) > 0.6)
      // the first billboard stays dark until the camera leaves the hologram in front of it
      const vis = s.first ? Math.max(0, Math.min(1, (f - 0.2) * 3)) : 1
      s.mat.color.setScalar((fl && !this.reduced ? s.base * 0.25 : s.base) * vis)
    }
    // traffic
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
    const [z0, z1] = this.trafficZ
    this.cars.forEach((c, k) => {
      if (c.axis === 'z') {
        c.z += c.v * dt
        if (c.z > z1) c.z = z0; if (c.z < z0) c.z = z1
        q.setFromAxisAngle(up, c.dir > 0 ? 0 : Math.PI)
      } else {
        c.x += c.v * dt
        if (c.x > 200) c.x = -200; if (c.x < -200) c.x = 200
        q.setFromAxisAngle(up, c.dir * Math.PI / 2)
      }
      p.set(c.x, c.y + Math.sin(t + k) * 0.4, c.z)
      m.compose(p, q, sc.setScalar(c.s))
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
    this.adapt(raw)
    this.onFrame?.({ f, pos: this.camera.position, speed })
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    this.composer?.dispose()
    this.renderer?.dispose()
  }
}
