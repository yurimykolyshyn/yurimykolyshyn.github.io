import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import holo from './assets/holo.jpg'
import avatar from './assets/avatar.jpg'
import scanPhoto from './assets/scan.jpg'
import { World } from './scene/World.js'
import { Sound } from './scene/audio.js'
import { content, stations, LANGS } from './data.js'
import DecryptedText from './rb/DecryptedText.jsx'
import GlitchText from './rb/GlitchText.jsx'
import CountUp from './rb/CountUp.jsx'
import FaultyTerminal from './rb/FaultyTerminal.jsx'
import LetterGlitch from './rb/LetterGlitch.jsx'
import ScrambledText from './rb/ScrambledText.jsx'
import ClickSpark from './rb/ClickSpark.jsx'

const YEARS = { 'level-1': 2001, 'level-2': 2004, 'level-3': 2017, 'level-4': 2018, 'level-5': 2020 }
const isMobile = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const initialLang = () => {
  const h = location.hash.slice(1)
  if (h === 'uk' || h === 'en') return h
  try { const s = localStorage.getItem('ym-lang'); if (s === 'uk' || s === 'en') return s } catch { /* storage blocked */ }
  return (navigator.language || '').toLowerCase().startsWith('uk') ? 'uk' : 'en'
}

/* ---------------- icons ---------------- */
const ICON = {
  scan: 'M3 12h4M17 12h4M12 3v4M12 17v4M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  rocket: 'M5 19c1-4 3-7 7-11 3-3 6-4 8-4 0 2-1 5-4 8-4 4-7 6-11 7zM9 15l-3-3M14 7a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0',
  pipe: 'M3 7h6l3 5h9M3 17h6l3-5M18 9l3 3-3 3',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  scale: 'M12 4v16M5 20h14M4 9l3-5 3 5a3 3 0 0 1-6 0zM14 9l3-5 3 5a3 3 0 0 1-6 0zM7 4h10',
  net: 'M12 5a2 2 0 1 0 0 .01M5 18a2 2 0 1 0 0 .01M19 18a2 2 0 1 0 0 .01M12 7v5M12 12l-6 5M12 12l6 5',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  team: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M2 20c0-3 3-5 6-5s6 2 6 5M16 15c3 0 6 2 6 5',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14',
  hand: 'M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9V4a1.5 1.5 0 0 1 3 0v5M13 9V5.5a1.5 1.5 0 0 1 3 0V12M16 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L7 14',
  check: 'M4 12l5 5L20 6',
  trophy: 'M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z',
  sound: 'M4 9v6h4l5 4V5L8 9H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
  mute: 'M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  in: 'M5 9v10M5 5v.01M10 19v-6a3 3 0 0 1 6 0v6M10 10v9',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M12 10v7M9 14l3 3 3-3',
}
const Icon = ({ n, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICON[n]} />
  </svg>
)

/* ---------------- minimap ---------------- */
function Minimap({ worldRef, frameRef, label }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    let raf, bg
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const w = worldRef.current
      if (!w?.mapData) return
      const S = cv.width
      const g = cv.getContext('2d')
      const fr = frameRef.current
      if (!fr) return
      const scale = 0.55
      const cx = fr.pos.x, cz = fr.pos.z
      if (!bg) {
        bg = document.createElement('canvas'); bg.width = 520; bg.height = 1600
        const b = bg.getContext('2d')
        b.fillStyle = 'rgba(5,217,232,0.22)'
        for (const k of w.mapData) b.fillRect(k.x + 260 - k.w / 2, -k.z + 160 - k.d / 2, k.w, k.d)
        b.strokeStyle = 'rgba(255,42,109,0.9)'; b.lineWidth = 2; b.setLineDash([6, 6]); b.beginPath()
        w.pathSamples.forEach((p, i) => (i ? b.lineTo(p.x + 260, -p.z + 160) : b.moveTo(p.x + 260, -p.z + 160)))
        b.stroke(); b.setLineDash([])
        w.stations.forEach(s => { b.fillStyle = s.color; b.beginPath(); b.arc(s.pos.x + 260, -s.pos.z + 160, 4, 0, 7); b.fill() })
      }
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, S, S)
      g.save()
      g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip()
      g.fillStyle = 'rgba(2,6,9,0.75)'; g.fillRect(0, 0, S, S)
      g.translate(S / 2, S / 2); g.scale(scale * (S / 140), scale * (S / 140))
      g.drawImage(bg, -(cx + 260), -(-cz + 160))
      g.restore()
      // player
      g.fillStyle = '#fff'; g.shadowColor = '#05d9e8'; g.shadowBlur = 10
      g.beginPath(); g.moveTo(S / 2, S / 2 - 7); g.lineTo(S / 2 + 5, S / 2 + 6); g.lineTo(S / 2 - 5, S / 2 + 6); g.closePath(); g.fill()
      g.shadowBlur = 0
      // sweep
      const a = performance.now() / 900
      const grd = g.createConicGradient ? g.createConicGradient(a, S / 2, S / 2) : null
      if (grd) {
        grd.addColorStop(0, 'rgba(57,255,159,0.35)'); grd.addColorStop(0.12, 'rgba(57,255,159,0)'); grd.addColorStop(1, 'rgba(57,255,159,0)')
        g.fillStyle = grd; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.fill()
      }
      g.strokeStyle = 'rgba(5,217,232,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.stroke()
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [worldRef, frameRef])
  return <canvas ref={ref} width="280" height="280" className="minimap" aria-label={label} role="img" />
}


/* ---------------- radar ---------------- */
function Radar({ domains }) {
  const PERIOD = 8
  const blips = domains.map((d, i) => {
    const ang = (i / domains.length) * 360 + (i % 3) * 9
    const r = 0.34 + (i % 3) * 0.2
    const rad = ((ang - 90) * Math.PI) / 180
    return { d, ang, x: 50 + Math.cos(rad) * r * 46, y: 50 + Math.sin(rad) * r * 46, delay: (ang / 360) * PERIOD }
  })
  return (
    <div className="radar-wrap">
      <div className="radar" style={{ '--period': `${PERIOD}s` }}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {[46, 34, 22, 10].map(r => <circle key={r} cx="50" cy="50" r={r} className="rg" />)}
          <path d="M50 4V96M4 50H96" className="rg" />
          {blips.map((b, i) => (
            <g key={i} style={{ animationDelay: `${b.delay}s` }} className="blip">
              <circle cx={b.x} cy={b.y} r="1.6" />
              <circle cx={b.x} cy={b.y} r="1.6" className="ping" />
              <text x={b.x + 2.6} y={b.y + 1}>{String(i + 1).padStart(2, '0')}</text>
            </g>
          ))}
        </svg>
        <div className="sweep" />
      </div>
      <ol className="domains">
        {blips.map((b, i) => (
          <li key={i} style={{ animationDelay: `${b.delay}s` }}>
            <span className="dn">{String(i + 1).padStart(2, '0')}</span>{b.d}
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ---------------- panels ---------------- */
const Frame = ({ children, className = '', color }) => (
  <div className={`frame ${className}`} style={color ? { '--c': color } : undefined}>
    <i className="cn tl" /><i className="cn tr" /><i className="cn bl" /><i className="cn br" />
    {children}
  </div>
)

const Heading = ({ kicker, children }) => (
  <header className="ph">
    {kicker && <p className="kicker">{kicker}</p>}
    <h2><DecryptedText text={children} animateOn="view" sequential speed={28} revealDirection="start" encryptedClassName="enc" /></h2>
  </header>
)

function Mission({ m, ui }) {
  return (
    <Frame color={m.color} className="mission">
      <div className="lvl-row">
        <span className="lvl">{ui.level} {m.level}</span>
        {m.current ? <span className="tag live">{ui.current}</span> : <span className="tag">{ui.done}</span>}
        <span className="period">{m.period}</span>
      </div>
      <h2 className="company">
        <GlitchText speed={0.6} offset={6} intensity={0.35} trigger="hover" shadowColors={[m.color, '#05d9e8']}>{m.company}</GlitchText>
      </h2>
      <p className="role">{m.role}</p>
      <p className="place">{m.place}</p>
      <p className="brief">{m.brief}</p>
      <h3 className="sub">{ui.objectives}</h3>
      <ul className="obj">
        {m.objectives.map((o, i) => <li key={i}><Icon n="check" s={16} />{o}</li>)}
      </ul>
      <div className="loot" aria-label={ui.loot}>
        {m.loot.map(l => <span key={l}>{l}</span>)}
      </div>
    </Frame>
  )
}

function LangSwitch({ lang, setLang, label, className = '' }) {
  return (
    <div className={`lang ${className}`} role="group" aria-label={label}>
      {LANGS.map(([code, name]) => (
        <button key={code} className={lang === code ? 'on' : ''} aria-pressed={lang === code} lang={code} onClick={() => setLang(code)}>{name}</button>
      ))}
    </div>
  )
}

/* ---------------- app ---------------- */
export default function App() {
  const canvasRef = useRef(null)
  const worldRef = useRef(null)
  const soundRef = useRef(new Sound())
  const frameRef = useRef(null)
  const sectionRefs = useRef([])
  const anchors = useRef([])
  const [lang, setLangState] = useState(initialLang)
  const [load, setLoad] = useState({ p: 0, msg: 'booting' })
  const [ready, setReady] = useState(false)
  const [started, setStarted] = useState(false)
  const [noGL, setNoGL] = useState(false)
  const [st, setSt] = useState(0)
  const [prog, setProg] = useState(0)
  const [sound, setSound] = useState(false)
  const [toasts, setToasts] = useState([])
  const [copied, setCopied] = useState('')
  const seen = useRef(new Set([0]))

  const C = content[lang]
  const { profile, ui } = C

  // language: document attributes, memory, shareable #uk / #en link
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = ui.docTitle
    try { localStorage.setItem('ym-lang', lang) } catch { /* storage blocked */ }
    try { history.replaceState(null, '', `#${lang}`) } catch { /* sandboxed */ }
  }, [lang, ui.docTitle])

  // keep the visitor at the same stop when the text reflows in another language
  const stRef = useRef(0); stRef.current = st
  const firstLang = useRef(true)
  useLayoutEffect(() => {
    if (firstLang.current) { firstLang.current = false; return }
    const el = sectionRefs.current[stRef.current]
    if (el && stRef.current > 0) el.scrollIntoView({ behavior: 'auto', block: 'center' })
  }, [lang])

  // a #uk / #en link opened on a page that is already running
  useEffect(() => {
    const hc = () => { const h = location.hash.slice(1); if (h === 'uk' || h === 'en') setLangRef.current(h) }
    window.addEventListener('hashchange', hc)
    return () => window.removeEventListener('hashchange', hc)
  }, [])

  // boot the world
  useEffect(() => {
    const w = new World(canvasRef.current, { photo: holo, stations, mobile: isMobile(), reduced: reducedMotion() })
    worldRef.current = w
    if (import.meta.env.DEV) window.__w = w
    w.onFrame = fr => { frameRef.current = fr }
    w.init((p, msg) => setLoad({ p, msg }))
      .then(() => setReady(true))
      .catch(err => { console.error(err); setNoGL(true); setReady(true) })
    return () => w.dispose()
  }, [])

  // scroll → station float
  const measure = useCallback(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const els = sectionRefs.current
    anchors.current = els.map((el, i) => {
      if (!el) return 0
      if (i === 0) return 0
      if (i === els.length - 1) return max
      return Math.min(max, el.offsetTop + el.offsetHeight / 2 - window.innerHeight / 2)
    })
  }, [])

  useEffect(() => {
    measure()
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = window.scrollY, A = anchors.current
        let f = 0
        for (let i = 0; i < A.length - 1; i++) {
          if (y >= A[i] && y <= A[i + 1]) { f = i + (y - A[i]) / Math.max(1, A[i + 1] - A[i]); break }
          if (y > A[i + 1]) f = i + 1
        }
        worldRef.current?.setTarget(f)
        setProg(f / (stations.length - 1))
        setSt(Math.round(f))
      })
    }
    const ro = new ResizeObserver(() => { measure(); onScroll() })
    ro.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); ro.disconnect() }
  }, [measure])

  // pointer
  useEffect(() => {
    const mv = e => worldRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1, e.pointerType !== 'mouse')
    window.addEventListener('pointermove', mv)
    return () => window.removeEventListener('pointermove', mv)
  }, [])

  const toast = useCallback((title, text, color = '#ffb000') => {
    const id = Math.random()
    setToasts(t => [...t.slice(-2), { id, title, text, color }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200)
  }, [])

  const setLang = useCallback(code => {
    if (code === lang) return
    setLangState(code)
    worldRef.current?.glitch(2)
    soundRef.current.blip(660)
    if (started) toast(...content[code].ui.tLang, '#05d9e8')
  }, [lang, started, toast])
  const setLangRef = useRef(setLang); setLangRef.current = setLang

  // station change: sound, glitch, achievements
  const uiRef = useRef(ui); uiRef.current = ui
  const cRef = useRef(C); cRef.current = C
  useEffect(() => {
    if (!started) return
    const s = stations[st]
    const U = uiRef.current
    soundRef.current.chord(st)
    soundRef.current.blip(440 + st * 60)
    worldRef.current?.glitch(1)
    if (!seen.current.has(st)) {
      seen.current.add(st)
      if (s.id.startsWith('level-')) {
        const m = cRef.current.missions.find(x => `level-${x.level}` === s.id)
        toast(m.current ? U.tCurrent : U.tLevel, `${m.company} — ${m.role.split('→').pop().trim()}`, m.color)
      } else if (s.id === 'achievements') toast(...U.tAch, '#ffb000')
      else if (s.id === 'radar') toast(...U.tRadar, '#39ff9f')
      else if (s.id === 'perks') toast(...U.tPerks, '#ffb000')
    }
  }, [st, started, toast])

  const go = useCallback(i => {
    const el = sectionRefs.current[Math.max(0, Math.min(stations.length - 1, i))]
    el?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: i === 0 ? 'start' : 'center' })
  }, [])

  // keyboard: jump between stops
  useEffect(() => {
    const kd = e => {
      if (!started || e.target.closest?.('input,textarea,select')) return
      if (['ArrowDown', 'PageDown', 's', 'S'].includes(e.key)) { e.preventDefault(); go(st + 1) }
      if (['ArrowUp', 'PageUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); go(st - 1) }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [st, started, go])

  const begin = withSound => {
    setStarted(true)
    worldRef.current?.start()
    if (withSound) { soundRef.current.start(); setSound(true) }
    setTimeout(() => { measure(); toast(...uiRef.current.tReady, '#05d9e8') }, 900)
  }
  useEffect(() => { document.documentElement.classList.toggle('locked', !started) }, [started])

  const toggleSound = () => {
    const s = soundRef.current
    if (!s.ctx) { s.start(); setSound(true); return }
    s.setOn(!s.on); setSound(s.on)
  }

  const copy = async (what, text) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 1800) } catch { setCopied('') }
  }

  const reg = i => el => (sectionRefs.current[i] = el)
  const station = stations[st]
  const year = YEARS[station.id] ?? 2026
  const idx = id => stations.findIndex(s => s.id === id)
  const [, objective] = C.stationText[station.id]

  const bootValues = [profile.name, profile.title, profile.city]
  const bootLines = ui.boot.map(([k, v], i) => [k, v ?? bootValues[i]])

  return (
    <ClickSpark sparkColor={['#05d9e8', '#ff2a6d', '#ffb000']} sparkSize={10} sparkRadius={26} sparkCount={10} glow={0.8} ring>
      <canvas ref={canvasRef} className={`scene ${noGL ? 'off' : ''}`} aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* ---------- boot ---------- */}
      <div className={`boot ${started ? 'gone' : ''}`} aria-hidden={started}>
        <div className="boot-bg">
          <FaultyTerminal tint="#05d9e8" brightness={0.55} scale={1.4} gridMul={[2, 1]} digitSize={1.3} glitchAmount={1} flickerAmount={1} scanlineIntensity={0.6} curvature={0.15} mouseReact pageLoadAnimation dither={0} chromaticAberration={0.5} />
        </div>
        <div className="boot-card">
          <LangSwitch lang={lang} setLang={setLang} label={ui.lang} className="boot-lang" />
          <div className="scan">
            <img src={scanPhoto} alt={profile.name} />
            <i className="scanline" /><i className="reticle" />
          </div>
          <div className="boot-text" key={lang}>
            <p className="kicker">{ui.bootKicker}</p>
            <dl>
              {bootLines.map(([k, v], i) => (
                <div key={i}><dt>{k}</dt><dd><DecryptedText text={v} animateOn="view" sequential speed={22 + i * 6} encryptedClassName="enc" /></dd></div>
              ))}
            </dl>
            <div className="bar" role="progressbar" aria-valuenow={Math.round(load.p * 100)} aria-valuemin="0" aria-valuemax="100">
              <span style={{ width: `${load.p * 100}%` }} />
            </div>
            <p className="load-msg">{ready ? (noGL ? ui.noGL : ui.ready) : `${Math.round(load.p * 100)}% · ${ui.load[load.msg] ?? load.msg}`}</p>
            <div className="boot-actions">
              <button className="btn primary" disabled={!ready} onClick={() => begin(true)}>
                <Icon n="sound" s={18} /> {ui.pressStart}
              </button>
              <button className="btn ghost" disabled={!ready} onClick={() => begin(false)}>{ui.startMuted}</button>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- HUD ---------- */}
      <div className={`hud ${started ? 'on' : ''} ${st === 0 ? 'at-start' : ''}`}>
        <div className="hud-tl">
          <img src={avatar} alt="" className="ava" />
          <div>
            <p className="hud-name">{profile.name}</p>
            <p className="hud-class">{ui.hudClass} · {year}</p>
            <div className="xp" aria-label={`${ui.progress} ${Math.round(prog * 100)}%`}><span style={{ width: `${prog * 100}%` }} /></div>
          </div>
        </div>
        <div className="hud-tr">
          <Minimap worldRef={worldRef} frameRef={frameRef} label={ui.minimap} />
          <p className="coords">50.45°N 30.52°E</p>
        </div>
        <nav className="rail" aria-label={ui.sections}>
          {stations.map((s, i) => (
            <button key={s.id} className={i === st ? 'on' : seen.current.has(i) ? 'seen' : ''} onClick={() => go(i)} style={{ '--c': s.color }}>
              <span className="dot" /><span className="lbl">{C.stationText[s.id][0]}</span>
            </button>
          ))}
        </nav>
        <div className="hud-bl">
          <p className="obj-k">{ui.objective}</p>
          <p className="obj-v" key={station.id + lang}>{objective}</p>
        </div>
        <div className="hud-br">
          <span className="keys"><kbd>↑</kbd><kbd>↓</kbd> {ui.fly}</span>
          <LangSwitch lang={lang} setLang={setLang} label={ui.lang} />
          <button className="snd" onClick={toggleSound} aria-label={sound ? ui.soundOff : ui.soundOn} aria-pressed={sound}>
            <Icon n={sound ? 'sound' : 'mute'} s={18} />
          </button>
        </div>
        <div className="toasts" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className="toast" style={{ '--c': t.color }}>
              <Icon n="trophy" s={22} />
              <div><p className="tt">{t.title}</p><p className="tx">{t.text}</p></div>
            </div>
          ))}
        </div>
      </div>

      {/* ---------- content ---------- */}
      <main className="content" key={lang}>
        <section ref={reg(0)} className="sec hero left" id="start">
          <div className="hero-inner">
            <p className="kicker">{ui.heroKicker}</p>
            <h1 className="name" aria-label={profile.name}>
              <GlitchText speed={0.35} offset={5} intensity={0.22} shadowColors={['#ff2a6d', '#05d9e8']} mode="slices">{profile.first}</GlitchText>
              <GlitchText speed={0.3} offset={5} intensity={0.22} shadowColors={['#05d9e8', '#ff2a6d']} mode="slices">{profile.last}</GlitchText>
            </h1>
            <p className="roles">
              {profile.roles.map((r, i) => (
                <span key={r}><DecryptedText text={r} animateOn="view" sequential speed={30 + i * 10} encryptedClassName="enc" /></span>
              ))}
            </p>
            <p className="hero-meta">{ui.heroMeta}</p>
            <div className="hero-cta">
              <button className="btn primary" onClick={() => go(1)}>{ui.heroStart}</button>
              <button className="btn ghost" onClick={() => go(stations.length - 1)}>{ui.heroSkip}</button>
            </div>
          </div>
        </section>

        <section ref={reg(idx('stats'))} className="sec right" id="stats">
          <Frame color="#ff2a6d">
            <Heading kicker={ui.statsKicker}>{ui.statsTitle}</Heading>
            <div className="summary">
              <ScrambledText radius={90} duration={1} speed={0.4} scrambleChars=".:/#" intro={false}>{profile.summary[0]}</ScrambledText>
              <p>{profile.summary[1]}</p>
            </div>
            <div className="stats">
              {C.stats.map(s => (
                <div className="stat" key={s.label}>
                  <p className="num"><CountUp to={s.to} duration={2.2} />{s.suffix}</p>
                  <p className="sl">{s.label}</p>
                </div>
              ))}
            </div>
          </Frame>
        </section>

        <section ref={reg(idx('perks'))} className="sec left" id="perks">
          <Frame color="#ffb000">
            <Heading kicker={ui.perksKicker}>{ui.perksTitle}</Heading>
            <ul className="perks">
              {C.perks.map(([p, ic]) => (
                <li key={p}><span className="pi"><Icon n={ic} s={22} /></span><span>{p}</span></li>
              ))}
            </ul>
          </Frame>
        </section>

        {C.missions.map(m => (
          <section key={m.level} ref={reg(idx(`level-${m.level}`))} className={`sec ${stations[idx(`level-${m.level}`)].side}`} id={`level-${m.level}`}>
            <Mission m={m} ui={ui} />
          </section>
        ))}

        <section ref={reg(idx('achievements'))} className="sec right wide" id="achievements">
          <Frame color="#ffb000">
            <Heading kicker={ui.achKicker}>{ui.achTitle}</Heading>
            <ul className="ach">
              {C.achievements.map(a => (
                <li key={a.name} className={a.rare ? 'rare' : ''}>
                  <span className="ai"><Icon n="trophy" s={24} /></span>
                  <div>
                    <p className="an">{a.name} <span className="ay">{a.year}</span></p>
                    <p className="at">{a.text}</p>
                    {a.rare && <p className="rare-tag">{ui.rare}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Frame>
        </section>

        <section ref={reg(idx('radar'))} className="sec left wide" id="radar">
          <Frame color="#39ff9f">
            <Heading kicker={ui.radarKicker}>{ui.radarTitle}</Heading>
            <Radar domains={C.domains} />
          </Frame>
        </section>

        <section ref={reg(idx('contact'))} className="sec right" id="contact">
          <Frame color="#ff2a6d" className="contact">
            <div className="lg" aria-hidden="true">
              <LetterGlitch glitchColors={['#2b0a1a', '#ff2a6d', '#05d9e8']} baseOpacity={0.12} glitchAmount={0.4} speed={0.6} fontSize={13} centerFade={0.6} interactive={false} intro={false} />
            </div>
            <div className="contact-in">
              <Heading kicker={ui.contactKicker}>{ui.contactTitle}</Heading>
              <p className="lead">{ui.lead}</p>
              <div className="links">
                <a className="btn primary" href={`mailto:${profile.email}`}><Icon n="mail" s={18} /> {profile.email}</a>
                <button className="btn ghost" onClick={() => copy('email', profile.email)}><Icon n="copy" s={18} /> {copied === 'email' ? ui.copied : ui.copyEmail}</button>
                <a className="btn ghost" href={`tel:${profile.phoneHref}`}><Icon n="phone" s={18} /> {profile.phone}</a>
                <button className="btn ghost" onClick={() => copy('phone', profile.phone)}><Icon n="copy" s={18} /> {copied === 'phone' ? ui.copied : ui.copyPhone}</button>
                <a className="btn ghost" href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer"><Icon n="in" s={18} /> {profile.linkedin}</a>
                <a className="btn cv" href={profile.cv[lang]} target="_blank" rel="noopener"><Icon n="doc" s={18} /> {ui.cv}</a>
                <a className="btn ghost" href={profile.cv[lang === 'uk' ? 'en' : 'uk']} target="_blank" rel="noopener" lang={lang === 'uk' ? 'en' : 'uk'}><Icon n="doc" s={18} /> {ui.cvAlt}</a>
              </div>
              <dl className="bio">
                <div><dt>{ui.bio.base}</dt><dd>{profile.city}</dd></div>
                <div><dt>{ui.bio.phone}</dt><dd>{profile.phone}</dd></div>
                <div><dt>{ui.bio.education}</dt><dd>{C.education.degree} — {C.education.school}, {C.education.years}</dd></div>
                <div><dt>{ui.bio.languages}</dt><dd>{C.education.languages}</dd></div>
                <div><dt>{ui.bio.honours}</dt><dd>{C.education.honours}</dd></div>
              </dl>
            </div>
          </Frame>
          <footer className="foot">{ui.footer}</footer>
        </section>
      </main>
    </ClickSpark>
  )
}
