import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { HASH, FOG, LIT } from './glsl.js'
import { part, merge } from './props.js'
import { SP } from './city.js'

/* ---------- wet asphalt with real reflections ---------- */
export function buildGround(uniforms, { zc, len, mirror, width = 1024, height = 512 }) {
  const geo = new THREE.PlaneGeometry(900, len)
  const vertexShader = /* glsl */ `
    uniform mat4 textureMatrix; varying vec3 vW; varying vec4 vR;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`
  const fragmentShader = /* glsl */ `
    uniform float uTime, uMirror, uLod; uniform sampler2D tDiffuse; uniform vec3 color;
    varying vec3 vW; varying vec4 vR;
    ${HASH}${FOG}
    vec2 ripple(vec2 p, float s){ // expanding rain rings, one per cell
      vec2 q = p * s, id = floor(q), f = fract(q) - 0.5;
      float r0 = h1(id + s), t = fract(uTime * 0.9 + r0), l = length(f - (vec2(h1(id + 3.0), h1(id + 7.0)) - 0.5) * 0.4);
      float w = sin((l - t * 0.42) * 60.0) * smoothstep(0.05, 0.0, abs(l - t * 0.42)) * (1.0 - t);
      return normalize(f + 1e-4) * w;
    }
    void main(){
      vec3 toP = vW - uCam; float dist = length(toP); vec3 v = toP / dist;
      vec2 g = vW.xz / ${SP}.0;
      vec2 blk = floor(g + 0.5), l = (g - blk) * ${SP}.0, a = abs(l); // l: metres from the block centre
      vec2 fw = fwidth(vW.xz); float aa = max(fw.x, fw.y);
      float detail = 1.0 - smoothstep(0.12, 0.6, aa);
      float sZ = smoothstep(6.4 - aa, 6.4 + aa, a.x), sX = smoothstep(6.4 - aa, 6.4 + aa, a.y);
      float street = max(sZ, sX), cross_ = sZ * sX;

      // paving
      vec2 tl = abs(fract(vW.xz / 1.0) - 0.5);
      float tile = 1.0 - smoothstep(0.46 - aa, 0.49, max(tl.x, tl.y));
      float tn = h1(floor(vW.xz + 0.5));
      vec3 pave = vec3(0.034, 0.038, 0.044) * mix(1.0, (0.7 + 0.6 * tn) * (0.55 + 0.45 * tile), detail);
      vec3 asph = vec3(0.016, 0.018, 0.022) * (0.7 + 0.6 * vnoise(vW.xz * 7.0) * detail + 0.5 * vnoise(vW.xz * 0.6));
      vec3 col = mix(pave, asph, street);
      // markings
      float mk = 0.0;
      float cz = 8.0 - a.x, cx = 8.0 - a.y;
      mk += bx(cz, -1.0, 0.07, aa * 0.7) * sZ * (1.0 - sX) * step(0.45, fract(vW.z * 0.4)) * step(a.y, 4.6);
      mk += bx(cx, -1.0, 0.07, aa * 0.7) * sX * (1.0 - sZ) * step(0.45, fract(vW.x * 0.4)) * step(a.x, 4.6);
      mk += sZ * (1.0 - sX) * bx(a.y, 5.1, 6.1, aa) * step(0.5, fract(vW.x * 1.8));
      mk += sX * (1.0 - sZ) * bx(a.x, 5.1, 6.1, aa) * step(0.5, fract(vW.z * 1.8));
      col += vec3(0.075, 0.072, 0.066) * mk * mix(0.45, 0.6 + 0.4 * vnoise(vW.xz * 2.0), detail);
      float kerb = bx(max(a.x, a.y), 6.22, 6.4, aa) * (1.0 - step(6.4, min(a.x, a.y)));
      col += vec3(0.05, 0.05, 0.055) * kerb;

      // water
      float pd = smoothstep(0.42, 0.62, fbm(vW.xz * 0.13 + 3.0) + 0.10 * street);
      float wet = mix(0.35, 1.0, pd);
      vec2 rp = vec2(0.0);
      float near = 1.0 - smoothstep(25.0, 85.0, dist);
      if (near > 0.0) rp = (ripple(vW.xz, 0.9) + ripple(vW.xz + 4.3, 1.7)) * near * pd;
      float fres = 0.05 + 0.95 * pow(1.0 - clamp(-v.y, 0.0, 1.0), 3.0);
      vec2 grain = vec2(vnoise(vW.xz * 3.1), vnoise(vW.zx * 3.1 + 9.0)) - 0.5;
      if (uMirror > 0.5) {
        vec2 uv = vR.xy / vR.w + rp * 0.02 + grain * mix(0.018, 0.003, pd);
        float lod = mix(uLod, 0.6, pd);
        vec3 r = textureLod(tDiffuse, uv, lod).rgb * 0.4
               + textureLod(tDiffuse, uv + vec2(0.0, 0.012), lod + 0.5).rgb * 0.25
               + textureLod(tDiffuse, uv - vec2(0.0, 0.012), lod + 0.5).rgb * 0.2
               + textureLod(tDiffuse, uv + vec2(0.0, 0.035), lod + 1.2).rgb * 0.15;
        col = col * (1.0 - 0.5 * wet) + min(r, vec3(4.0)) * mix(0.16, 0.8, pd) * mix(0.42, 1.0, fres);
      } else {
        // no mirror pass on phones: smear neon in the puddles instead
        vec2 c = floor(vW.xz / vec2(5.0, 9.0));
        float sm = vnoise(vec2(vW.x * 0.9, vW.z * 0.12) + c);
        col += (uFog * 1.6 + neon(h1(c)) * 0.16 * smoothstep(0.55, 0.9, sm)) * pd * mix(0.4, 1.0, fres) + rp.x * uFog;
      }

      // pools under the street lamps (same grid as the lamp posts)
      float px = l.x < 0.0 ? l.x + ${SP}.0 : l.x;
      float pool = exp(-0.32 * ((px - 7.0) * (px - 7.0) + l.y * l.y));
      col += vec3(1.0, 0.55, 0.22) * pool * 0.16 * (0.5 + 0.5 * tn);

      // street traffic: head and tail lights sliding along both lanes
      float lz = sign(8.0 - px) , id = floor(g.x);
      float tz = fract((vW.z * lz + uTime * 13.0) / 21.0 + h1(vec2(id, lz)) * 5.0);
      float carZ = sZ * bx(abs(px - 8.0), 0.35, 1.05, 0.12 + aa) * smoothstep(0.80, 0.985, tz) * step(tz, 0.985);
      col += mix(vec3(1.0, 0.07, 0.05), vec3(1.0, 0.9, 0.75), step(0.0, lz)) * carZ * 1.5;
      float pz = l.y < 0.0 ? l.y + ${SP}.0 : l.y, lx = sign(8.0 - pz);
      float tx = fract((vW.x * lx + uTime * 11.0) / 23.0 + h1(vec2(floor(g.y), lx + 4.0)) * 5.0);
      float carX = sX * bx(abs(pz - 8.0), 0.35, 1.05, 0.12 + aa) * smoothstep(0.80, 0.985, tx) * step(tx, 0.985);
      col += mix(vec3(1.0, 0.07, 0.05), vec3(1.0, 0.9, 0.75), step(0.0, lx)) * carX * 1.2;

      gl_FragColor = vec4(applyFog(col, vW), 1.0);
    }`
  let mesh
  if (mirror) {
    mesh = new Reflector(geo, {
      textureWidth: width, textureHeight: height, multisample: 0, clipBias: 0.002,
      shader: { name: 'WetStreet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader, fragmentShader },
    })
    const tex = mesh.getRenderTarget().texture
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter
  } else {
    mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() } }, vertexShader, fragmentShader }))
  }
  Object.assign(mesh.material.uniforms, uniforms, { uMirror: { value: mirror ? 1 : 0 }, uLod: { value: 4 } })
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(0, 0, zc)
  mesh.frustumCulled = false
  return mesh
}

/* ---------- things that light and fill the street ---------- */
export function lampPosts(batch, spots) {
  for (const [x, z] of spots) {
    batch.add('cyl', x + 6.0, 1.7, z, 0.09, 3.4, 0.09, { c: '#20262c' })
    batch.add('box', x + 6.45, 3.4, z, 1.0, 0.07, 0.09, { c: '#20262c' })
    batch.add('box', x + 6.8, 3.33, z, 0.5, 0.06, 0.16, { c: '#ffb066', em: 5 })
  }
}

const AWN = ['#ff2a6d', '#05d9e8', '#ffb000', '#39ff9f', '#9d6bff', '#ff5e1a']
export function market(batch, x, z, rr, rand) {
  // a block of food stalls, crates and parked cars where the route flies low
  const n = 3 + Math.floor(rand() * 4)
  for (let i = 0; i < n; i++) {
    const a = rr(-4.6, 4.6), b = rr(-4.6, 4.6), ry = Math.round(rand() * 4) * Math.PI / 2, col = AWN[Math.floor(rand() * AWN.length)]
    const px = x + a, pz = z + b, s = Math.sin(ry), c = Math.cos(ry)
    batch.add('box', px, 0.55, pz, 1.9, 1.1, 1.0, { c: '#2a2622', ry })
    batch.add('box', px + s * 0.1, 1.15, pz + c * 0.1, 1.95, 0.08, 1.15, { c: '#6b5a48', ry })
    batch.add('box', px - s * 0.4, 1.7, pz - c * 0.4, 1.8, 1.0, 0.08, { c: '#ffb36b', em: 1.1, ry })
    batch.add('box', px + s * 0.35, 2.35, pz + c * 0.35, 2.3, 0.07, 1.7, { c: new THREE.Color(col).multiplyScalar(0.35), ry, rx: 0.22 })
    batch.add('box', px + s * 1.18, 2.12, pz + c * 1.18, 2.3, 0.26, 0.05, { c: col, em: 2.2, ry })
    for (const k of [-1, 1]) batch.add('cyl', px + s * 1.05 + c * k, 1.1, pz + c * 1.05 - s * k, 0.06, 2.2, 0.06, { c: '#30363c' })
    if (rand() < 0.6) batch.add('box', px + c * 1.5, 0.3, pz - s * 1.5, 0.7, 0.6, 0.6, { c: '#4a3a26', ry: ry + 0.3 })
  }
  for (let i = 0; i < 2; i++) if (rand() < 0.7) {
    const k = rand() < 0.5 ? -1 : 1, px = x + k * 5.55, pz = z + rr(-4, 4), tint = ['#5b1822', '#16323d', '#3a3f45', '#4a3a12'][Math.floor(rand() * 4)]
    batch.add('box', px, 0.42, pz, 0.95, 0.42, 2.3, { c: tint }); batch.add('box', px, 0.78, pz - 0.1, 0.82, 0.36, 1.25, { c: '#0d1418' })
    batch.add('box', px, 0.46, pz + 1.16, 0.8, 0.08, 0.04, { c: '#ff2030', em: 2.5 })
  }
}

/* ---------- people under light-up umbrellas ---------- */
export function crowd(uniforms, spots, rr, rand) {
  const geo = merge([
    part(new THREE.CapsuleGeometry(0.17, 0.5, 2, 7), '#1c1f26', { p: [0, 0.48, 0] }),
    part(new THREE.SphereGeometry(0.12, 8, 6), '#5a4334', { p: [0, 0.98, 0] }),
    part(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 4), '#ffffff', { p: [0.16, 1.05, 0], em: 2.2, tint: true }),
    part(new THREE.ConeGeometry(0.55, 0.24, 10, 1, true), '#ffffff', { p: [0.16, 1.42, 0], em: 0.42, tint: true }),
  ])
  const n = spots.length
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4)
  spots.forEach(([x, z], i) => {
    a.set([x, z, rand() < 0.5 ? 1 : -1, rand() * 40], i * 4)
    const c = new THREE.Color(AWN[Math.floor(rand() * AWN.length)]); if (rand() < 0.35) c.set('#e8f4ff')
    b.set([c.r, c.g, c.b, rr(0.5, 1.1)], i * 4)
  })
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.attributes = geo.attributes; g.instanceCount = n
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4))
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime; attribute vec4 aA, aB; attribute vec3 aCol; attribute vec2 aFx;
      varying vec3 vW, vN, vCol; varying float vEm;
      void main(){
        vec3 p = position * (0.9 + 0.2 * fract(aA.w));
        float walk = mod(aA.w + uTime * aB.w, 48.0) - 24.0;
        p.y += abs(sin((uTime * aB.w + aA.w) * 5.0)) * 0.05;
        p.x *= aA.z; p.z *= aA.z;
        p.xz += aA.xy + vec2(0.0, walk * aA.z);
        vW = p; vN = normal * vec3(aA.z, 1.0, aA.z); vCol = mix(aCol, aB.rgb, aFx.y); vEm = aFx.x;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW, vN, vCol; varying float vEm;
      ${HASH}${FOG}${LIT}
      void main(){
        vec3 v = normalize(vW - uCam);
        vec3 c = vEm > 0.0 ? vCol * vEm : litProp(vCol, normalize(vN), vW, v);
        gl_FragColor = vec4(applyFog(c, vW), 1.0);
      }`,
  })
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false
  return m
}

/* ---------- steam from the grates + drifting haze banks ---------- */
export function steam(uniforms, spots) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1)
  g.index = q.index; g.attributes = { ...q.attributes }; g.instanceCount = spots.length
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => [s.x, s.y, s.z, s.seed])), 4))
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(s => [s.w, s.h, s.k])), 3))
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aP; attribute vec3 aS; varying vec2 vUv; varying vec3 vW; varying float vSeed, vK;
      void main(){
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); right.y = 0.0; right = normalize(right);
        vec3 p = aP.xyz + right * position.x * aS.x + vec3(0.0, (position.y + 0.5) * aS.y, 0.0);
        vUv = uv; vW = p; vSeed = aP.w; vK = aS.z;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv; varying vec3 vW; varying float vSeed, vK;
      ${HASH}${FOG}
      void main(){
        vec2 p = vUv * vec2(2.2, 1.6) + vec2(vSeed * 37.0, -uTime * 0.28 * vK);
        float n = fbm(p + fbm(p * 1.7 + uTime * 0.07) * 0.9);
        vec2 e = vUv - vec2(0.5, 0.0);
        float shape = smoothstep(0.5, 0.05, abs(e.x) / (0.45 + 0.55 * vUv.y)) * smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
        float d = length(vW - uCam);
        float a = smoothstep(0.35, 0.8, n) * shape * smoothstep(6.0, 26.0, d) * mix(0.16, 0.34, vK);
        vec3 c = uFog * 2.6 + vec3(0.10, 0.06, 0.035) * exp(-vW.y * 0.12);
        gl_FragColor = vec4(applyFog(c, vW), a);
      }`,
  })
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 4
  return m
}

/* ---------- flying cars ---------- */
export function spinners(uniforms, n, tints) {
  const taper = (geo, f) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...v) } geo.computeVertexNormals(); return geo }
  const hull = taper(new THREE.BoxGeometry(1.7, 0.5, 4.4, 2, 1, 6), (x, y, z) => { const t = Math.max(0, z / 2.2), b = Math.max(0, -z / 2.2); return [x * (1 - 0.45 * t * t - 0.12 * b), y * (1 - 0.6 * t) - 0.08 * t, z] })
  const cab = taper(new THREE.BoxGeometry(1.2, 0.55, 2.1, 1, 1, 4), (x, y, z) => { const t = Math.abs(z / 1.05); return [x * (y > 0 ? 0.72 : 1), y > 0 ? y * (1 - 0.8 * t * t) : y, z] })
  const geo = merge([
    part(hull, '#2c343c'), part(cab, '#0b1a22', { p: [0, 0.46, 0.1] }),
    ...[-1, 1].flatMap(s => [
      part(new THREE.CylinderGeometry(0.3, 0.36, 1.5, 8), '#39424a', { p: [s * 1.0, -0.05, -1.0], r: [Math.PI / 2, 0, 0] }),
      part(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 8), '#8fdcff', { p: [s * 1.0, -0.05, -1.78], r: [Math.PI / 2, 0, 0], em: 3 }),
      part(new THREE.CylinderGeometry(0.24, 0.27, 0.8, 8), '#39424a', { p: [s * 0.78, -0.12, 1.25], r: [Math.PI / 2, 0, 0] }),
      part(new THREE.BoxGeometry(0.4, 0.1, 0.06), '#fff0d0', { p: [s * 0.46, -0.05, 2.18], em: 9 }),
      part(new THREE.BoxGeometry(0.05, 0.42, 0.9), '#20262c', { p: [s * 0.72, 0.42, -1.75], r: [0.25, 0, 0] }),
      part(new THREE.BoxGeometry(0.05, 0.05, 3.2), '#ffffff', { p: [s * 0.8, -0.27, -0.2], em: 2.4, tint: true }),
    ]),
    part(new THREE.BoxGeometry(1.35, 0.1, 0.06), '#ff1424', { p: [0, 0.08, -2.22], em: 7 }),
    part(new THREE.BoxGeometry(0.5, 0.07, 0.14), '#ffffff', { p: [0, 0.77, -0.05], em: 3, tint: true }),
  ])
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aCol, aTint; attribute vec2 aFx; varying vec3 vW, vN, vCol; varying float vEm;
      void main(){
        vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(instanceMatrix) * normal;
        vCol = mix(aCol, aTint, aFx.y); vEm = aFx.x; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW, vN, vCol; varying float vEm;
      ${HASH}${FOG}${LIT}
      void main(){
        vec3 v = normalize(vW - uCam), n = normalize(vN);
        vec3 c = litProp(vCol, n, vW, v) + (uFog * 1.6 + 0.02) * pow(max(0.0, 1.0 - abs(dot(n, v))), 2.0);
        if (vEm > 0.0) c = vCol * vEm;
        gl_FragColor = vec4(applyFog(c, vW), 1.0);
      }`,
  })
  const mesh = new THREE.InstancedMesh(geo, mat, n)
  const tint = new Float32Array(n * 3); tints.forEach((c, i) => c.toArray(tint, i * 3))
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3))
  mesh.frustumCulled = false

  // headlight beams and tail streaks: crossed additive planes
  const quads = []
  const blade = (z0, z1, w0, w1, col, rot) => {
    const g = new THREE.BufferGeometry(), a = [], u = [], c = []
    const v = (x, z, t, s) => { const y = 0; a.push(...(rot ? [y, x, z] : [x, y, z])); u.push(t, s); c.push(...col) }
    v(-w0, z0, 0, -1); v(w0, z0, 0, 1); v(w1, z1, 1, 1); v(-w0, z0, 0, -1); v(w1, z1, 1, 1); v(-w1, z1, 1, -1)
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3))
    quads.push(g)
  }
  for (const r of [0, 1]) { blade(2.2, 15, 0.4, 2.6, [0.5, 0.45, 0.36], r); blade(-2.2, -11, 0.7, 0.12, [0.9, 0.05, 0.08], r) }
  const beam = new THREE.InstancedMesh(merge(quads), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aT; attribute vec3 aCol; varying vec2 vT; varying vec3 vC, vW; void main(){ vT = aT; vC = aCol; vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCam; varying vec2 vT; varying vec3 vC, vW; void main(){ float a = pow(max(0.0, 1.0 - vT.x), 2.0) * (1.0 - vT.y * vT.y); gl_FragColor = vec4(vC * a * 0.75 * exp(-length(vW - uCam) * 0.006), 1.0); }`,
  }), n)
  beam.instanceMatrix = mesh.instanceMatrix
  beam.frustumCulled = false; beam.renderOrder = 5
  return { mesh, beam }
}
