// Procedural soundtrack: rain bed + slow analog pad + UI blips. No audio files.
export class Sound {
  constructor() { this.ctx = null; this.on = false }

  start() {
    if (this.ctx) { this.ctx.resume(); this.setOn(true); return }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = (this.ctx = new AC())
    const master = (this.master = ctx.createGain())
    master.gain.value = 0
    master.connect(ctx.destination)

    // reverb from a generated impulse
    const len = ctx.sampleRate * 4
    const imp = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
    const verb = ctx.createConvolver(); verb.buffer = imp
    const wet = ctx.createGain(); wet.gain.value = 0.55
    verb.connect(wet).connect(master)

    // rain: filtered noise
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    let last = 0
    for (let i = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; nd[i] = last * 3 + w * 0.15 }
    const rain = ctx.createBufferSource(); rain.buffer = nb; rain.loop = true
    const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1400; rf.Q.value = 0.4
    const rg = ctx.createGain(); rg.gain.value = 0.32
    rain.connect(rf).connect(rg).connect(master)
    rain.start()

    // pad: detuned saws through a slowly breathing low-pass
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 6
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05
    const lfoG = ctx.createGain(); lfoG.gain.value = 420
    lfo.connect(lfoG).connect(lp.frequency); lfo.start()
    const padG = ctx.createGain(); padG.gain.value = 0.05
    lp.connect(padG); padG.connect(master); padG.connect(verb)
    this.pad = []
    ;[55, 82.41, 110, 130.81, 164.81].forEach((f, i) => {
      for (const det of [-7, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + i
        o.connect(lp); o.start(); this.pad.push(o)
      }
    })
    this.verb = verb
    this.setOn(true)
  }

  // shift the chord a little at every stop
  chord(index) {
    if (!this.ctx) return
    const roots = [55, 49, 58.27, 43.65, 55, 65.41, 49, 58.27, 61.74, 41.2, 55]
    const r = roots[index % roots.length]
    const ratios = [1, 1.5, 2, 2.378, 3]
    const now = this.ctx.currentTime
    this.pad.forEach((o, i) => o.frequency.setTargetAtTime(r * ratios[Math.floor(i / 2)], now, 1.2))
  }

  blip(freq = 880) {
    if (!this.ctx || !this.on) return
    const ctx = this.ctx, now = ctx.currentTime
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'square'; o.frequency.setValueAtTime(freq, now); o.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.08)
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.05, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
    o.connect(g); g.connect(this.master); g.connect(this.verb)
    o.start(now); o.stop(now + 0.3)
  }

  setOn(v) {
    this.on = v
    if (!this.ctx) return
    this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.6)
  }
}
