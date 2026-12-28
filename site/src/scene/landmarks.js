import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A themed hologram floating above every billboard. Geometry only, no assets.
const T = Math.PI * 2
const box = (x, y, z, ...seg) => new THREE.BoxGeometry(x, y, z, ...seg)
const cyl = (a, b, h, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open)

export function holoMaterial(uniforms, color) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) }, uShow: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN, vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uShow; uniform vec3 uColor; varying vec3 vN, vV, vW;
      void main(){
        float f = pow(max(0.0, 1.0 - abs(dot(normalize(vN), vV))), 1.8);
        float scan = 0.62 + 0.38 * sin(vW.y * 9.0 - uTime * 5.0);
        float sweep = smoothstep(1.2, 0.0, abs(fract(vW.y * 0.045 - uTime * 0.22) - 0.5) * 22.0);
        float fl = 0.9 + 0.1 * sin(uTime * 41.0) * sin(uTime * 17.0);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.12) * (0.10 + f * 1.1 + sweep * 0.5) * scan * fl * uShow, 1.0);
      }`,
  })
}

class Kit {
  constructor(mat, line) { this.g = new THREE.Group(); this.mat = mat; this.line = line }
  add(geo, p = [0, 0, 0], r = [0, 0, 0], { edges = 28, parent = this.g } = {}) {
    const m = new THREE.Mesh(geo, this.mat); m.position.set(...p); m.rotation.set(...r)
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edges), this.line))
    parent.add(m); return m
  }
  path(pts, closed = false, parent = this.g) {
    const v = pts.map(p => new THREE.Vector3(...p)); if (closed) v.push(v[0].clone())
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), this.line); parent.add(l); return l
  }
  // every group collapses to one mesh and one line set, so a detailed model costs two draw calls
  bake() {
    const keep = new Set(this.waves || []), groups = []
    this.g.traverse(o => { if (o.isGroup) groups.push(o) })
    for (const g of groups) {
      const tri = [], seg = []
      for (const o of [...g.children]) {
        if (o.isGroup || keep.has(o)) continue
        o.updateMatrix()
        if (o.isMesh) {
          const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix)
          for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n)
          tri.push(q)
          for (const e of o.children) seg.push(...e.geometry.clone().applyMatrix4(o.matrix).attributes.position.array)
        } else {
          const p = o.geometry.attributes.position.array
          for (let i = 0; i + 5 < p.length; i += 3) seg.push(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5])
        }
        g.remove(o)
      }
      if (tri.length) g.add(new THREE.Mesh(mergeGeometries(tri), this.mat))
      if (seg.length) g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)), this.line))
    }
  }
  ring(r, y = 0, n = 64, parent = this.g) { return this.path(Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * T) * r, y, Math.sin(i / n * T) * r]), false, parent) }
}

const BUILD = {
  stats(k) { // six-axis character chart
    const val = [0.72, 0.95, 0.85, 0.66, 0.78, 0.58], hex = (r, z) => Array.from({ length: 6 }, (_, i) => { const q = r * (r === 0 ? val[i] : 1); return [Math.cos(i / 6 * T + T / 12) * q, Math.sin(i / 6 * T + T / 12) * q, z] })
    for (const r of [2.6, 5.2, 7.8]) k.path(hex(r, 0), true)
    hex(7.8, 0).forEach(p => k.path([[0, 0, 0], p]))
    const sh = new THREE.Shape(val.map((v, i) => new THREE.Vector2(Math.cos(i / 6 * T + T / 12) * 7.8 * v, Math.sin(i / 6 * T + T / 12) * 7.8 * v)))
    k.add(new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 1 }), [0, 0, -0.55])
    val.forEach((v, i) => k.add(new THREE.OctahedronGeometry(0.55), [Math.cos(i / 6 * T + T / 12) * 7.8 * v, Math.sin(i / 6 * T + T / 12) * 7.8 * v, 0]))
    k.swing = 0.55
  },
  perks(k) { // twelve skills, one graph
    const ico = new THREE.IcosahedronGeometry(7), seen = new Map(), p = ico.attributes.position
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); seen.set(v.toArray().map(n => n.toFixed(1)).join(), v) }
    const vs = [...seen.values()]
    vs.forEach((v, i) => { k.add(new THREE.OctahedronGeometry(i % 3 ? 0.8 : 1.15), v.toArray()); k.path([[0, 0, 0], v.toArray()]) })
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (vs[i].distanceTo(vs[j]) < 7.6) k.path([vs[i].toArray(), vs[j].toArray()])
    k.add(new THREE.IcosahedronGeometry(2.2, 1)); k.tilt = 0.4
  },
  'level-1'(k) { // the hardware shop: CRT, tower, keyboard, stacked boxes
    k.add(box(8, 6.4, 1.6), [-1.6, 1.4, 1.4]); k.add(box(6.6, 5, 0.3), [-1.6, 1.4, 2.3])
    k.add(new THREE.CylinderGeometry(2.4, 4.6, 3.6, 4, 1).rotateY(T / 8), [-1.6, 1.4, -1.2], [-Math.PI / 2, 0, 0])
    k.add(cyl(1.6, 2.4, 1), [-1.6, -2.4, 0.6]); k.add(box(3, 9, 6.4), [5.4, 1.3, -0.6])
    for (let i = 0; i < 3; i++) k.add(box(2.4, 0.9, 0.25), [5.4, 4.6 - i * 1.3, 2.7])
    k.add(box(8, 0.5, 2.6), [-1.6, -3, 5]); for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) k.add(box(0.56, 0.3, 0.56), [-5 + i * 0.75, -2.65, 4.2 + r * 0.75], [0, 0, 0], { edges: 0 })
    for (const [i, h] of [3.6, 2.4, 1.6].entries()) k.path([[-4.4, h, 2.5], [-4.4 + 5 - i * 1.4, h, 2.5]])
  },
  'level-2'(k) { // bare silicon
    k.add(box(11, 0.7, 11)); k.add(box(6, 0.9, 6), [0, 0.8, 0]); k.add(box(3, 0.3, 3), [0, 1.4, 0])
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const q = -4.6 + i * 0.836; k.add(box(0.36, 0.25, 1.3), [q, -0.3, s * 6.1], [0, 0, 0], { edges: 0 }); k.add(box(1.3, 0.25, 0.36), [s * 6.1, -0.3, q], [0, 0, 0], { edges: 0 }) }
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const q = -2.6 + i * 0.86; k.path([[q, 0.4, s * 3], [q, 0.4, s * 3.8], [q * 1.5, 0.4, s * 5.3]]); k.path([[s * 3, 0.4, q], [s * 3.8, 0.4, q], [s * 5.3, 0.4, q * 1.5]]) }
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) k.add(box(0.5, 0.2, 0.5), [-1.05 + x * 0.7, 1.65, -1.05 + z * 0.7], [0, 0, 0], { edges: 0 })
    k.tilt = 0.75
  },
  'level-3'(k) { // hardware security: padlock with a fingerprint
    k.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-4.6, -5], [4.6, -5], [5, -4.6], [5, 1.6], [4.6, 2], [-4.6, 2], [-5, 1.6], [-5, -4.6]].map(p => new THREE.Vector2(...p))), { depth: 3, bevelEnabled: false }), [0, 0, -1.5])
    k.add(new THREE.TorusGeometry(3.1, 0.75, 10, 28, Math.PI), [0, 3.6, 0], [0, 0, 0], { edges: 0 })
    for (const s of [-1, 1]) k.add(cyl(0.75, 0.75, 1.8, 12, true), [s * 3.1, 2.8, 0], [0, 0, 0], { edges: 0 })
    for (const z of [1.56, -1.56]) for (let i = 1; i <= 6; i++) { const a0 = 0.5 + (i % 3) * 0.35, a1 = T - 0.4 - (i % 2) * 0.7; k.path(Array.from({ length: 26 }, (_, j) => { const a = -Math.PI / 2 + a0 + (a1 - a0) * j / 25; return [Math.cos(a) * i * 0.36, -1.5 + Math.sin(a) * i * 0.48, z] })) }
    k.swing = 0.6
  },
  'level-4'(k) { // connected car on its route
    const car = new THREE.Shape([[-6.4, 0], [-6.4, 1.5], [-5.2, 2], [-3.4, 2.2], [-1.6, 3.9], [2.2, 3.9], [4.2, 2.3], [6, 1.9], [6.5, 1], [6.4, 0]].map(p => new THREE.Vector2(...p)))
    k.add(new THREE.ExtrudeGeometry(car, { depth: 4.6, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.35, bevelSegments: 1 }), [0, -3.2, -2.3])
    for (const x of [-3.9, 3.9]) for (const z of [-2.5, 2.5]) { k.add(cyl(1.25, 1.25, 0.8, 20), [x, -3.2, z], [Math.PI / 2, 0, 0]); k.add(cyl(0.5, 0.5, 0.95, 8), [x, -3.2, z], [Math.PI / 2, 0, 0]) }
    k.ring(9, -4.5); k.ring(9.6, -4.5)
    k.pin = new THREE.Group(); k.g.add(k.pin)
    k.add(new THREE.SphereGeometry(1.5, 16, 12), [0, 6, 0], [0, 0, 0], { edges: 0, parent: k.pin }); k.add(new THREE.ConeGeometry(1.42, 3, 16, 1, true), [0, 4, 0], [Math.PI, 0, 0], { edges: 0, parent: k.pin })
    for (const r of [2.4, 3.6]) k.path(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 4 + i / 12 * Math.PI / 2; return [Math.cos(a) * r, 6 + Math.sin(a) * r, 0] }), false, k.pin)
  },
  'level-5'(k) { // agri-food: wheat with a scout drone above it
    const grain = new THREE.SphereGeometry(0.42, 8, 6).scale(0.62, 1.35, 0.62)
    for (let s = 0; s < 9; s++) {
      const x = (s - 4) * 1.75, z = Math.sin(s * 2.4) * 2.4, h = 7 + Math.sin(s * 1.7) * 1.2, lean = Math.sin(s * 3.1) * 0.12
      const st = new THREE.Group(); st.position.set(x, -6, z); st.rotation.z = lean; k.g.add(st)
      k.add(cyl(0.07, 0.1, h, 5), [0, h / 2, 0], [0, 0, 0], { edges: 0, parent: st })
      for (let i = 0; i < 6; i++) for (const q of [-1, 1]) k.add(grain, [q * 0.34, h - 2.6 + i * 0.52, (i % 2 - 0.5) * 0.3], [0, 0, -q * 0.45], { edges: 0, parent: st })
      k.path([[0, h, 0], [0.1, h + 1.8, 0]], false, st); k.path([[0, 2.4, 0], [0.9, 3.8, 0.2], [1.7, 3.6, 0.3]], false, st)
    }
    const d = (k.drone = new THREE.Group()); d.position.y = 6.6; k.g.add(d)
    k.add(box(2.6, 0.8, 1.8), [0, 0, 0], [0, 0, 0], { parent: d }); k.add(new THREE.SphereGeometry(0.5, 10, 8), [0, -0.6, 0.7], [0, 0, 0], { edges: 0, parent: d })
    k.rotors = []
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      k.path([[x * 1.1, 0.2, z * 0.8], [x * 3.2, 0.6, z * 2.2]], false, d)
      const r = new THREE.Group(); r.position.set(x * 3.2, 0.8, z * 2.2); d.add(r); k.ring(1.5, 0, 24, r); k.add(box(2.8, 0.05, 0.25), [0, 0, 0], [0, 0, 0], { edges: 0, parent: r }); k.rotors.push(r)
    }
  },
  achievements(k) { // the cup
    const pr = [[0, -6.4], [3.4, -6.4], [3.4, -5.4], [1.5, -4.8], [0.8, -3.6], [0.8, -2], [1.8, -1.2], [3.6, 0.6], [4.4, 3], [4.6, 5.8], [4.3, 5.8], [4, 3.2], [3.2, 1], [0, -0.6]]
    k.add(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), 28), [0, 0, 0], [0, 0, 0], { edges: 40 })
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(2, 0.32, 8, 20, Math.PI * 1.1), [s * 4.4, 3.2, 0], [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2], { edges: 0 })
    k.ring(4.6, 5.8); k.ring(3.4, -5.4)
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.75 : 1.8, a = Math.PI / 2 + i / 10 * T; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r) }))
    k.add(new THREE.ExtrudeGeometry(star, { depth: 0.5, bevelEnabled: false }), [0, 8, -0.25])
  },
  radar(k) { // tracking dish
    const pr = Array.from({ length: 12 }, (_, i) => new THREE.Vector2(i / 11 * 6.6, (i / 11) ** 2 * 2.8))
    const h = (k.head = new THREE.Group()); h.rotation.x = 0.95; h.position.y = 1.6; k.g.add(h)
    k.add(new THREE.LatheGeometry(pr, 28), [0, 0, 0], [0, 0, 0], { edges: 0, parent: h })
    for (const i of [4, 7, 11]) k.ring(pr[i].x, pr[i].y, 48, h)
    for (let i = 0; i < 12; i++) k.path(pr.map(p => [Math.cos(i / 12 * T) * p.x, p.y, Math.sin(i / 12 * T) * p.x]), false, h)
    for (let i = 0; i < 3; i++) k.path([[Math.cos(i / 3 * T) * 5, 1.7, Math.sin(i / 3 * T) * 5], [0, 6, 0]], false, h)
    k.add(new THREE.SphereGeometry(0.6, 10, 8), [0, 6, 0], [0, 0, 0], { edges: 0, parent: h })
    k.add(cyl(0.7, 1.4, 5.6, 8), [0, -2.6, 0]); k.add(cyl(3.2, 3.6, 0.9, 8), [0, -5.8, 0])
    k.waves = [0, 1, 2].map(() => k.ring(1, -6.2)); k.waveMax = 13
  },
  contact(k) { // "send a signal": the mast is transmitting
    const lv = [[3.4, -8], [2.5, -4], [1.7, 0], [1, 4], [0.45, 8]], c = (r, y, i) => [Math.cos(i / 4 * T + T / 8) * r, y, Math.sin(i / 4 * T + T / 8) * r]
    for (let i = 0; i < 4; i++) {
      k.path(lv.map(([r, y]) => c(r, y, i)))
      lv.forEach(([r, y], j) => { k.path([c(r, y, i), c(r, y, i + 1)]); if (lv[j + 1]) { k.path([c(r, y, i), c(...lv[j + 1], i + 1)]); k.path([c(r, y, i + 1), c(...lv[j + 1], i)]) } })
    }
    k.add(cyl(0.12, 0.2, 4, 6), [0, 10, 0], [0, 0, 0], { edges: 0 }); k.add(new THREE.SphereGeometry(0.7, 12, 10), [0, 12.2, 0], [0, 0, 0], { edges: 0 })
    for (const s of [0, 1, 2]) k.add(new THREE.SphereGeometry(1.3, 14, 8, 0, T, 0, 1.2), [Math.cos(s * 2.1) * 1.6, 3 + s * 1.6, Math.sin(s * 2.1) * 1.6], [Math.PI / 2, 0, -s * 2.1], { edges: 0 })
    k.waves = [0, 1, 2, 3].map(() => k.ring(1, 12.2)); k.waveMax = 17
  },
}

export function buildLandmarks(uniforms, stations) {
  const out = []
  stations.forEach((s, i) => {
    const make = BUILD[s.id]; if (!make) return
    const mat = holoMaterial(uniforms, s.color)
    const line = new THREE.LineBasicMaterial({ color: new THREE.Color(s.color).lerp(new THREE.Color('#fff'), 0.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    const k = new Kit(mat, line); make(k); k.bake()
    const root = new THREE.Group(); root.add(k.g)
    root.position.set(s.look.x, s.look.y + (s.id === 'contact' ? 17.5 : 20), s.look.z - 2)
    if (s.id === 'contact') root.scale.setScalar(0.85)
    // projector cone rising from the top of the billboard
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(9, 1.2, 13, 40, 1, true), new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uColor: mat.uniforms.uColor, uShow: mat.uniforms.uShow }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uShow; uniform vec3 uColor; varying vec2 vUv; void main(){ float a = pow(max(0.0, 1.0 - vUv.y), 2.0) * 0.20 * (0.75 + 0.25 * sin(vUv.x * 80.0 + uTime * 1.5)); gl_FragColor = vec4(uColor * a * uShow, 1.0); }`,
    }))
    cone.position.y = -5.2; root.add(cone)
    root.visible = false
    out.push({ i, root, k, mat, line, base: Math.atan2(s.pos.x - s.look.x, s.pos.z - s.look.z) })
  })
  return out
}

export function updateLandmarks(list, f, t, reduced) {
  for (const L of list) {
    const show = Math.max(0, Math.min(1, 1.5 - Math.abs(f - L.i) * 1.25))
    L.root.visible = show > 0.01
    if (!L.root.visible) continue
    const e = show * show * (3 - 2 * show), k = L.k
    L.mat.uniforms.uShow.value = e; L.line.opacity = 0.75 * e
    k.g.scale.setScalar(0.6 + 0.4 * e)
    const tt = reduced ? 0 : t
    k.g.rotation.set(k.tilt || 0.12, L.base + (k.swing ? Math.sin(tt * 0.5) * k.swing : tt * 0.35), 0, 'XYZ')
    k.g.position.y = Math.sin(tt * 0.9) * 0.5
    if (k.pin) k.pin.position.y = Math.abs(Math.sin(tt * 1.8)) * 0.9
    if (k.drone) { k.drone.position.set(Math.sin(tt * 0.6) * 3.4, 6.6 + Math.sin(tt * 1.3) * 0.5, Math.cos(tt * 0.6) * 1.4); k.drone.rotation.z = -Math.cos(tt * 0.6) * 0.14; k.rotors.forEach((r, j) => (r.rotation.y = tt * (j % 2 ? 23 : -23))) }
    if (k.head) k.head.rotation.x = 0.95 + Math.sin(tt * 0.4) * 0.2
    k.waves?.forEach((w, j, a) => { const p = ((reduced ? 0.4 : tt * 0.3) + j / a.length) % 1; w.scale.set(1 + p * k.waveMax, 1, 1 + p * k.waveMax) })
  }
}
