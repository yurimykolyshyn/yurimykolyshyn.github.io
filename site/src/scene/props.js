import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HASH, FOG, LIT } from './glsl.js'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3()
const lin = c => (c instanceof THREE.Color ? c : new THREE.Color(c))

/** Collects thousands of small boxes and cylinders and draws them as instanced meshes. */
export class Batch {
  constructor() { this.box = []; this.cyl = [] }
  /** em: glow strength (0 = lit by the scene), blink: 0 none, >0 blink phase */
  add(kind, x, y, z, sx, sy, sz, { c = '#1b2026', em = 0, blink = 0, ry = 0, rx = 0, rz = 0, q = null } = {}) {
    if (q) Q.copy(q); else Q.setFromEuler(E.set(rx, ry, rz, 'YXZ'))
    this[kind].push({ m: new THREE.Matrix4().compose(P.set(x, y, z), Q, S.set(sx, sy, sz)), c: lin(c), em, blink })
  }
  /** straight bar between two points */
  bar(a, b, t, o = {}) {
    const d = P.clone().subVectors(b, a), len = d.length()
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    this.add('box', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, t, len, t, { ...o, q })
  }
  build(uniforms) {
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aCol; attribute vec2 aFx;
        varying vec3 vW, vN, vCol, vL, vS; varying vec2 vFx;
        void main(){
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          mat3 im = mat3(instanceMatrix);
          vec3 s2 = vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
          vN = normalize(im * (normal / s2)); vS = sqrt(s2); vL = position; vW = w.xyz; vCol = aCol; vFx = aFx;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; varying vec3 vW, vN, vCol, vL, vS; varying vec2 vFx;
        ${HASH}${FOG}${LIT}
        void main(){
          vec3 n = normalize(vN), v = normalize(vW - uCam);
          float grime = 0.65 + 0.6 * vnoise(vW.xy * 1.3 + vW.z * 1.7);
          vec3 c = litProp(vCol * grime, n, vW, v);
          float on = vFx.y > 0.0 ? smoothstep(0.55, 0.8, sin(uTime * 2.6 + vFx.y * 40.0) * 0.5 + 0.5) : 1.0;
          c = mix(c, vCol * vFx.x * (0.08 + 0.92 * on), step(0.001, vFx.x));
          gl_FragColor = vec4(applyFog(c, vW), 1.0);
        }`,
    })
    const out = []
    for (const [kind, proto] of [['box', new THREE.BoxGeometry(1, 1, 1)], ['cyl', new THREE.CylinderGeometry(0.5, 0.5, 1, 10)]]) {
      // cut the route into slices so off-screen detail is culled; unlit parts skip the street reflection
      const slices = new Map()
      for (const o of this[kind]) {
        const key = Math.round(o.m.elements[14] / 80) + (o.em > 0 ? 'e' : '')
        if (!slices.has(key)) slices.set(key, [])
        slices.get(key).push(o)
      }
      for (const [key, list] of slices) {
      const geo = proto.clone()
      const col = new Float32Array(list.length * 3), fx = new Float32Array(list.length * 2)
      const mesh = new THREE.InstancedMesh(geo, mat, list.length)
      list.forEach((o, i) => { mesh.setMatrixAt(i, o.m); o.c.toArray(col, i * 3); fx[i * 2] = o.em; fx[i * 2 + 1] = o.blink })
      geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3))
      geo.setAttribute('aFx', new THREE.InstancedBufferAttribute(fx, 2))
      mesh.computeBoundingSphere()
      if (!key.endsWith('e')) mesh.layers.set(1)
      out.push(mesh)
      }
    }
    this.box = this.cyl = null
    return out
  }
}

/** One coloured part of a merged model. em > 0 glows; tint = true takes the instance colour. */
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], em = 0, tint = false } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  M.compose(P.set(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], 'XYZ')), S.set(...s))
  g.applyMatrix4(M)
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  const n = g.attributes.position.count, c = lin(color), col = new Float32Array(n * 3), fx = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { c.toArray(col, i * 3); fx[i * 2] = em; fx[i * 2 + 1] = tint ? 1 : 0 }
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3))
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 2))
  return g
}
export const merge = parts => mergeGeometries(parts)
