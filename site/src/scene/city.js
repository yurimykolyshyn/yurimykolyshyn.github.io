import * as THREE from 'three'
import { HASH, FOG } from './glsl.js'

export const SP = 16 // city block pitch; street centre lines run at SP * (i + 0.5)

/* ---------- LED ad atlas: 4 x 2 posters ---------- */
export function adAtlas() {
  const cw = 320, ch = 480
  const c = document.createElement('canvas'); c.width = cw * 4; c.height = ch * 2
  const g = c.getContext('2d')
  const T = Math.PI * 2
  const bg = (a, b) => { const l = g.createLinearGradient(0, 0, 0, ch); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, cw, ch) }
  const text = (t, y, size, col, font = 'Oswald') => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col
    do { g.font = `700 ${size}px "${font}", Impact, sans-serif`; size -= 4 } while (g.measureText(t).width > cw - 36 && size > 12)
    g.fillText(t, cw / 2, y)
  }
  const line = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round' }
  const posters = [
    () => { // ramen
      bg('#3a0716', '#ff2a4d')
      line(7, '#ffd9a0'); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(92 + i * 27, 215); g.bezierCurveTo(70 + i * 27, 165, 124 + i * 27, 130, 98 + i * 27, 78); g.stroke() }
      g.fillStyle = '#fff3df'; g.beginPath(); g.arc(160, 215, 112, 0, Math.PI); g.fill()
      g.fillStyle = '#ffb000'; g.fillRect(44, 203, 232, 18)
      line(8, '#2b0510'); g.beginPath(); g.moveTo(190, 205); g.lineTo(290, 60); g.moveTo(212, 205); g.lineTo(306, 82); g.stroke()
      text('ЛОКШИНА', 385, 92, '#fff'); text('24 / 7', 444, 44, '#ffd447')
    },
    () => { // eye
      bg('#02151c', '#045a6b')
      g.fillStyle = '#d9fbff'; g.beginPath(); g.ellipse(160, 180, 130, 70, 0, 0, T); g.fill()
      for (let i = 0; i < 44; i++) { const a = i / 44 * T; line(5, i % 2 ? '#05d9e8' : '#0a6f8d'); g.beginPath(); g.moveTo(160 + Math.cos(a) * 26, 180 + Math.sin(a) * 26); g.lineTo(160 + Math.cos(a) * 62, 180 + Math.sin(a) * 62); g.stroke() }
      g.fillStyle = '#00090d'; g.beginPath(); g.arc(160, 180, 27, 0, T); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(174, 165, 9, 0, T); g.fill()
      text('БАЧИТИ', 348, 90, '#fff'); text('МАЙБУТНЄ', 430, 70, '#05d9e8')
    },
    () => { // wheat field
      bg('#0b3fa8', '#1a6be0'); g.fillStyle = '#ffc400'; g.fillRect(0, 300, cw, 180)
      for (let k = 0; k < 5; k++) {
        const x = 50 + k * 55; line(6, '#ffd95a'); g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 110 + (k % 2) * 34); g.stroke()
        g.fillStyle = '#ffd95a'; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 11, 110 + (k % 2) * 34 + i * 24, 7, 15, s * 0.5, 0, T); g.fill() }
      }
      text('АГРО', 388, 110, '#0b2f7a')
    },
    () => { // chip
      bg('#06080f', '#123a7a')
      line(7, '#39c7ff'); for (let i = 0; i < 7; i++) { const q = 86 + i * 25; g.beginPath(); g.moveTo(q, 40); g.lineTo(q, 320); g.moveTo(20, q + 20); g.lineTo(300, q + 20); g.stroke() }
      g.fillStyle = '#0a1220'; g.fillRect(70, 90, 180, 180); line(8, '#8fe6ff'); g.strokeRect(70, 90, 180, 180)
      text('2049', 182, 78, '#8fe6ff'); text('ДУМАЙ', 384, 92, '#fff'); text('ШВИДШЕ', 446, 52, '#39c7ff')
    },
    () => { // coffee
      bg('#1c0d05', '#a5480c')
      g.fillStyle = '#ffe9cf'; g.beginPath(); g.moveTo(80, 160); g.lineTo(240, 160); g.lineTo(218, 306); g.lineTo(102, 306); g.fill()
      line(14, '#ffe9cf'); g.beginPath(); g.arc(238, 220, 34, -1.3, 1.4); g.stroke()
      line(9, '#ffb000'); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(120 + i * 40, 140); g.bezierCurveTo(96 + i * 40, 104, 144 + i * 40, 84, 120 + i * 40, 46); g.stroke() }
      text('КАВА', 378, 112, '#fff'); text('НА ДАХУ', 446, 44, '#ffb000')
    },
    () => { // moon tours
      bg('#0c0524', '#5b1fb8')
      g.fillStyle = '#efe6ff'; g.beginPath(); g.arc(160, 170, 96, 0, T); g.fill()
      g.fillStyle = '#c3aef0'; for (const [x, y, r] of [[128, 140, 22], [196, 190, 28], [150, 220, 14], [190, 120, 11]]) { g.beginPath(); g.arc(x, y, r, 0, T); g.fill() }
      line(8, '#ff2a6d'); g.beginPath(); g.ellipse(160, 170, 146, 34, -0.4, 0, T); g.stroke()
      text('МІСЯЦЬ', 352, 96, '#fff'); text('рейс щодня', 430, 46, '#ff7bb0', 'Exo 2')
    },
    () => { // equaliser / club
      bg('#16000c', '#3d0030')
      for (let i = 0; i < 9; i++) { const n = 3 + ((i * 7) % 9); for (let k = 0; k < n; k++) { g.fillStyle = k > 7 ? '#ff2a6d' : k > 4 ? '#ffb000' : '#39ff9f'; g.fillRect(26 + i * 31, 300 - k * 25, 23, 17) } }
      text('НЕОН', 376, 116, '#ff2a6d'); text('БАР · ПІДВАЛ', 446, 40, '#fff')
    },
    () => { // data / hiring scout
      bg('#001a12', '#00694a')
      g.font = '600 24px "JetBrains Mono", monospace'; g.textAlign = 'left'
      for (let y = 0; y < 11; y++) for (let x = 0; x < 12; x++) { g.fillStyle = `rgba(57,255,159,${0.2 + ((x * 7 + y * 13) % 10) / 12})`; g.fillText('01ЄЇҐ7Ж'[(x * 5 + y * 3) % 7], 18 + x * 25, 34 + y * 27) }
      g.fillStyle = '#00130d'; g.fillRect(30, 118, 260, 84); text('ШУКАЄМО', 161, 70, '#39ff9f')
      text('ІДЕЇ', 390, 128, '#fff')
    },
  ]
  posters.forEach((draw, i) => {
    g.save(); g.translate((i % 4) * cw, Math.floor(i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); draw(); g.restore()
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

/* ---------- facades ---------- */
export function facadeMaterial(uniforms, ads, detail) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uAds: { value: ads } },
    defines: detail ? { DETAIL: 1 } : {},
    vertexShader: /* glsl */ `
      attribute float aSeed; attribute float aBase;
      varying vec3 vW, vN, vL, vDim; varying float vSeed, vBase;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normal; vL = position; vSeed = aSeed; vBase = aBase;
        vDim = vec3(instanceMatrix[0][0], instanceMatrix[1][1], instanceMatrix[2][2]);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform sampler2D uAds;
      varying vec3 vW, vN, vL, vDim; varying float vSeed, vBase;
      ${HASH}${FOG}
      // what you see through a lit window: a small box room, traced analytically
      vec3 room(vec2 p, vec2 size, vec3 rd, vec3 wc, vec2 id){
        float D = 2.8;
        vec3 r = vec3(abs(rd.x) < 1e-3 ? 1e-3 : rd.x, abs(rd.y) < 1e-3 ? 1e-3 : rd.y, max(rd.z, 1e-3));
        float tx = ((r.x > 0.0 ? size.x : 0.0) - p.x) / r.x;
        float ty = ((r.y > 0.0 ? size.y : 0.0) - p.y) / r.y;
        float tz = D / r.z;
        float t = min(tx, min(ty, tz));
        vec3 h = vec3(p, 0.0) + r * t;
        vec2 q = h.xy / size;
        vec3 c;
        if (t == tz) {
          c = wc * (0.55 + 0.2 * q.y);
          float a = h1(id + 5.0);
          c *= 1.0 - 0.75 * step(q.y, 0.18 + 0.34 * h1(vec2(floor(q.x * 3.0), a * 30.0))); // furniture
          float pic = step(0.6, a) * bx(q.x, 0.55, 0.85, 0.01) * bx(q.y, 0.52, 0.78, 0.01);
          c = mix(c, neon(a) * 0.9, pic);
        } else if (t == ty) {
          c = r.y > 0.0 ? wc * (0.7 + 1.6 * bx(q.x, 0.3, 0.7, 0.03) * bx(h.z, 0.9, 1.7, 0.05)) : wc * 0.16;
        } else c = wc * 0.38;
        c *= 1.0 - 0.18 * h.z / D * 2.0;
        // someone still at work
        if (h1(id + 9.0) > 0.78) {
          vec2 s = (p + r.xy * (0.8 / r.z)) / size - vec2(0.3 + 0.4 * h1(id + 11.0) + 0.05 * sin(uTime * 0.3 + id.x), 0.0);
          s.x *= size.x / size.y;
          float body = max(1.0 - smoothstep(0.075, 0.09, length(s - vec2(0.0, 0.62))), bx(s.x, -0.13, 0.13, 0.02) * step(s.y, 0.52));
          c *= 1.0 - 0.88 * body;
        }
        return c;
      }
      void main(){
        vec3 n = normalize(vN);
        vec3 toP = vW - uCam; float dist = length(toP); vec3 v = toP / dist;
        vec3 sky = uFog * 2.4 + vec3(0.02, 0.026, 0.034);
        vec3 alb = mix(vec3(0.10, 0.115, 0.14), vec3(0.17, 0.135, 0.11), fract(vSeed * 5.37)) * (0.55 + 0.7 * fract(vSeed * 29.3));
        vec3 col;
        if (abs(n.y) < 0.5) {
          bool xf = abs(n.x) > 0.5;
          float side = xf ? sign(n.x) : sign(n.z);
          float W = xf ? vDim.z : vDim.x;
          float lx = ((xf ? vL.z : vL.x) + 0.5) * W, y = max(vW.y, 0.0);
          float fid = (xf ? 17.0 : 0.0) + side * 5.0 + vSeed * 911.0;
          float style = floor(fract(vSeed * 13.7) * 4.0);
          vec4 R; vec2 cs;
          if (style < 0.5) { cs = vec2(1.35, 1.6); R = vec4(0.2, 0.8, 0.26, 0.8); }       // punched windows
          else if (style < 1.5) { cs = vec2(1.0, 1.75); R = vec4(0.1, 0.9, 0.1, 0.9); }     // curtain wall
          else if (style < 2.5) { cs = vec2(2.7, 1.55); R = vec4(0.03, 0.97, 0.36, 0.82); } // ribbon windows
          else { cs = vec2(2.0, 2.1); R = vec4(0.24, 0.76, 0.3, 0.72); }                    // concrete block
          cs.x = W / floor(W / cs.x + 0.5);
          vec2 g = vec2(lx, y) / cs, cell = floor(g), f = g - cell, fw = fwidth(vec2(lx, y)) / cs;
          float far = clamp(max(fw.x, fw.y) * 1.4 - 0.45, 0.0, 1.0), near = 1.0 - far;
          float win = mix(bx(f.x, R.x, R.y, fw.x * 0.6) * bx(f.y, R.z, R.w, fw.y * 0.6), (R.y - R.x) * (R.w - R.z), far);

          // wall: stains, panel seams, floor ledges, ribs
          alb *= 0.5 + 0.8 * vnoise(vec2(lx * 1.6 + fid, y * 0.14)) * (0.75 + 0.5 * vnoise(vec2(lx, y) * 2.3 + fid));
          float seam = 1.0 - bx(f.x, 0.02, 0.98, fw.x * 0.6) * bx(f.y, 0.02, 0.98, fw.y * 0.6);
          alb *= 1.0 - 0.55 * seam * near;
          alb *= 1.0 + 1.1 * near * bx(f.y, R.z - 0.11, R.z - 0.03, fw.y * 0.6) * (style > 1.5 && style < 2.5 ? 1.0 : bx(f.x, R.x - 0.06, R.y + 0.06, fw.x));
          if (style > 0.5 && style < 1.5) alb *= 1.0 + 1.6 * near * (1.0 - bx(f.x, 0.06, 0.94, fw.x));
          float face = 0.75 + 0.75 * max(0.0, dot(n, vec3(0.5, 0.0, 0.86)));
          vec3 light = sky * 1.55 * face * (0.45 + 0.55 * smoothstep(0.0, 26.0, y)) + vec3(1.0, 0.46, 0.18) * 0.42 * exp(-y * 0.085);
          float edge = max(0.0, min(lx, W - lx));
          light *= 0.8 + 0.2 * smoothstep(0.0, 1.5, edge);
          col = alb * light;

          // dark glass picks up the haze
          vec3 rf = reflect(v, n);
          float fr = 0.12 + 0.88 * pow(max(0.0, 1.0 - abs(dot(v, n))), 4.0);
          vec3 glass = sky * fr * (0.4 + 1.5 * smoothstep(-0.3, 0.5, rf.y)) + neon(vSeed + cell.y * 0.013) * 0.012 * vnoise(cell * 0.35 + fid);

          float busy = step(0.86, h1(vec2(cell.y, fid)));
          float r = h1(cell + fid);
          float dens = 0.70 + 0.2 * fract(vSeed * 41.0) - 0.4 * busy;
          float lit = step(dens, r);
          lit *= 1.0 - 0.85 * step(0.994, h1(cell + floor(uTime * 2.0 + vSeed * 9.0)));
          float k = h1(cell * 1.7 + fid);
          vec3 wc = mix(vec3(1.0, 0.50, 0.17), vec3(0.62, 0.88, 1.0), step(0.58, k));
          wc = mix(wc, vec3(1.0, 0.78, 0.48), step(0.8, k));
          wc = mix(wc, neon(k), step(0.95, h1(cell * 3.1 + fid)));
          float I = 0.3 + 0.75 * h1(cell + 2.0);
          vec3 lw = wc * 0.55;
          #ifdef DETAIL
          float close = 1.0 - smoothstep(60.0, 150.0, dist);
          if (close > 0.0 && lit > 0.5) {
            vec3 rd = vec3(xf ? v.z : v.x, v.y, abs(dot(v, n)));
            vec3 ic = room(f * cs, cs, rd, wc, cell + fid);
            float bl = h1(cell + fid + 21.0);
            float drop = 0.35 + 0.5 * h1(cell + fid + 23.0);
            float slat = 0.55 + 0.45 * sin(f.y * 62.0);
            ic = mix(ic, wc * (0.2 + 0.28 * mix(slat, 0.5, clamp(fw.y * 14.0, 0.0, 1.0))), step(0.55, bl) * smoothstep(drop - 0.01, drop + 0.01, f.y));
            float mull = style > 1.5 && style < 2.5 ? min(abs(f.x - 0.34), abs(f.x - 0.67)) : abs(f.x - 0.5);
            ic *= 0.15 + 0.85 * smoothstep(0.012, 0.012 + fw.x * 1.2 + 0.006, mull * (style > 0.5 && style < 1.5 ? 9.0 : 1.0));
            lw = mix(lw, ic * 1.15, close);
          }
          #endif
          col = mix(col, glass + lw * I * lit, win);
          // light spilling on the wall around a lit window
          col += wc * lit * I * 0.05 * near * (1.0 - win) * exp(-4.0 * length(max(abs(f - 0.5) - 0.3, 0.0)));

          // ground-floor shops
          if (vBase < 0.5 && y < 3.5) {
            float sw = W / floor(W / 3.4 + 0.5), sx = lx / sw, id = floor(sx), s = sx - id;
            float sh = h1(vec2(id, fid + 3.0)), wS = fwidth(lx) / sw, wY = fwidth(y);
            vec3 sc = mix(neon(sh * 3.7), vec3(1.0, 0.72, 0.42), 0.35);
            float open = step(0.3, sh);
            float glassA = bx(s, 0.07, 0.93, wS) * bx(y, 0.35, 2.35, wY);
            float shelf = 0.35 + 0.65 * step(0.42, h1(floor(vec2(s * 11.0, y * 4.2)) + id * 7.0)) * (0.6 + 0.4 * step(0.2, fract(y * 2.1)));
            float door = bx(s, 0.42, 0.58, wS);
            vec3 inside = sc * (0.35 + 0.9 * smoothstep(0.2, 2.4, y)) * mix(shelf, 1.0, door);
            float shut = 0.6 + 0.4 * sin(y * 38.0);
            col = mix(alb * light * 0.8, open > 0.5 ? inside * 0.95 : alb * light * shut * 1.4, glassA);
            float band = bx(s, 0.05, 0.95, wS) * bx(y, 2.55, 3.3, wY);
            vec2 gl = floor(vec2(s * 20.0, (y - 2.55) * 9.0));
            float glyph = step(0.42, h1(gl + id * 13.0 + fid)) * bx(s, 0.14, 0.86, wS) * bx(y, 2.7, 3.15, wY) * step(0.5, mod(gl.x, 3.0));
            col = mix(col, sc * (0.12 + 1.9 * mix(glyph, 0.35, clamp(wS * 9.0, 0.0, 1.0))) * (0.25 + 0.75 * open), band);
          }

          // neon edge strips with their glow on the wall
          if (vSeed > 0.8) {
            vec3 nc = neon(vSeed);
            float w1 = fwidth(edge);
            col += nc * (2.6 * (1.0 - smoothstep(0.07, 0.12 + w1, edge)) + 0.16 * exp(-edge * 1.3));
          } else if (vSeed > 0.68) { // glowing floor bands
            float yb = abs(fract(y / 14.0 + vSeed * 3.0) - 0.5) * 14.0;
            vec3 nc = neon(vSeed);
            col += nc * (2.0 * (1.0 - smoothstep(0.08, 0.13 + fwidth(y), yb)) + 0.1 * exp(-yb * 1.2));
          }

          // LED billboards wrapped on the facade
          float ph = W * 0.8 * 1.5;
          if (vSeed < 0.13 && vDim.y > ph * 1.5) {
            float ax = (lx / W - 0.1) / 0.8, ay = (y - vBase - vDim.y * 0.62) / ph + 0.5;
            float aw = fwidth(ax);
            float frame = bx(ax, -0.035, 1.035, aw) * bx(ay, -0.025, 1.025, aw);
            float pan = bx(ax, 0.0, 1.0, aw) * bx(ay, 0.0, 1.0, aw);
            if (frame > 0.0) {
              float sx = (side > 0.0) == xf ? 1.0 - ax : ax;
              float id = floor(fract(vSeed * 173.0 + (xf ? 0.5 : 0.0) + floor(uTime / 9.0 + vSeed * 20.0) * 0.375) * 8.0);
              float gl = step(0.985, h1(vec2(floor(uTime * 8.0), vSeed * 50.0)));
              sx += gl * (h1(vec2(floor(ay * 22.0), floor(uTime * 8.0))) - 0.5) * 0.16;
              vec2 auv = vec2((mod(id, 4.0) + clamp(sx, 0.01, 0.99)) / 4.0, 1.0 - (floor(id / 4.0) + 1.0 - clamp(ay, 0.01, 0.99)) / 2.0);
              vec3 ad = texture2D(uAds, auv).rgb;
              vec2 px = vec2(ax * W * 0.8, ay * ph) * 7.0; vec2 pf = abs(fract(px) - 0.5);
              float led = mix(1.35 * (1.0 - smoothstep(0.3, 0.46, max(pf.x, pf.y))), 0.85, clamp(fwidth(px.x) * 1.6, 0.0, 1.0));
              float roll = 0.86 + 0.14 * sin(ay * 9.0 + uTime * 2.2);
              col = mix(col, vec3(0.012), frame);
              col = mix(col, ad * led * roll * 1.35, pan);
            }
          }
        } else {
          // rooftops: gravel, puddles, parapet, helipads
          vec2 l = (vL.xz + 0.5) * vDim.xz; float e = min(min(l.x, vDim.x - l.x), min(l.y, vDim.z - l.y));
          float gr = vnoise(vW.xz * 6.0), pd = smoothstep(0.5, 0.62, fbm(vW.xz * 0.45 + vSeed * 20.0));
          col = alb * sky * (2.0 + 1.3 * gr);
          float fr = 0.15 + 0.85 * pow(max(0.0, 1.0 - abs(v.y)), 3.0);
          col = mix(col, sky * fr * 1.8, pd * 0.8);
          col *= 0.55 + 0.45 * smoothstep(0.0, 1.4, e);
          float aa = fwidth(e);
          float par = 1.0 - smoothstep(0.28, 0.28 + aa, e);
          col = mix(col, alb * sky * 4.5, par);
          vec3 rim = vSeed > 0.68 ? neon(vSeed) * 1.5 : vec3(0.0);
          col += rim * (1.0 - smoothstep(0.05, 0.12 + aa, e));
          if (vSeed > 0.3 && vSeed < 0.4 && min(vDim.x, vDim.z) > 8.0) {
            vec2 c = l - vDim.xz * 0.5; float r = length(c), w1 = fwidth(r);
            float mark = bx(r, 2.7, 2.95, w1) + bx(abs(c.x), 0.6, 0.9, w1) * step(abs(c.y), 1.3) + bx(c.y, -0.15, 0.15, w1) * step(abs(c.x), 0.8);
            col += vec3(1.0, 0.7, 0.15) * mark * 0.55;
          }
        }
        gl_FragColor = vec4(applyFog(clamp(col, 0.0, 4.0), vW), 1.0);
      }`,
  })
}

/* ---------- sky ---------- */
export function buildSky(uniforms) {
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uFog; varying vec3 vD;
      ${HASH}
      void main(){
        vec3 d = normalize(vD); float h = d.y;
        vec3 col = mix(uFog * 1.35, uFog * 0.35 + vec3(0.002, 0.003, 0.006), smoothstep(-0.02, 0.75, h));
        col += vec3(0.05, 0.02, 0.008) * exp(-max(h, 0.0) * 9.0);
        // low cloud deck lit from below by the city
        vec2 p = d.xz / (max(h, 0.0) + 0.16);
        float c = fbm(p * 1.1 + vec2(uTime * 0.012, uTime * 0.02));
        float c2 = fbm(p * 2.7 - vec2(uTime * 0.02, 0.0) + c * 1.5);
        float cl = smoothstep(0.32, 0.85, c * 0.65 + c2 * 0.5) * smoothstep(0.02, 0.3, h);
        col = mix(col, uFog * 1.5 + vec3(0.02, 0.016, 0.022), cl * 0.75);
        // moon behind the deck
        float m = dot(d, normalize(vec3(-0.42, 0.44, -1.0)));
        float disc = smoothstep(0.9972, 0.9978, m);
        float crater = 0.72 + 0.4 * vnoise(d.xy * 120.0);
        col += vec3(0.85, 0.8, 0.72) * (disc * crater * 0.42 * (1.0 - cl * 0.8) + 0.06 * exp(-(1.0 - m) * 60.0));
        // distant towers on the horizon
        float az = atan(d.x, -d.z);
        for (int i = 0; i < 2; i++) {
          float fi = float(i), n = 70.0 + fi * 55.0, id = floor(az * n / 3.14159 + fi * 0.4), f = fract(az * n / 3.14159 + fi * 0.4);
          float hh = (0.05 + 0.17 * pow(h1(vec2(id, 3.0 + fi)), 2.2)) * (1.25 - fi * 0.35);
          hh *= mix(1.0, 0.7, step(0.7, f));
          float b = step(h, hh) * smoothstep(-0.12, -0.03, h);
          vec3 bc = uFog * (0.95 - fi * 0.32) + vec3(0.03, 0.012, 0.005) * exp(-max(h, 0.0) * 14.0);
          vec2 wc = floor(vec2(f * 7.0, h * 260.0));
          bc += mix(vec3(1.0, 0.6, 0.3), vec3(0.5, 0.85, 1.0), h1(wc.yx + id)) * step(0.93, h1(wc + id * 3.0)) * 0.075 * smoothstep(0.0, 0.09, h);
          bc += vec3(1.0, 0.08, 0.06) * step(hh - 0.004, h) * step(abs(f - 0.35), 0.06) * step(0.6, h1(vec2(id, 8.0))) * 1.2;
          col = mix(col, bc, b);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), mat)
  mesh.frustumCulled = false; mesh.renderOrder = 1 // after the city, so only visible sky is shaded
  return mesh
}
