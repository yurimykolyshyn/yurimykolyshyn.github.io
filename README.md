# Yuri Mykolyshyn — Technology Scout

A 3D neon-noir game-style landing page / interactive CV, in English and Ukrainian.

**Live:** https://yurimykolyshyn.github.io/ · Ukrainian: https://yurimykolyshyn.github.io/#uk

- Three.js city, rain, traffic and a point-cloud hologram built from the photo
- React Bits components: DecryptedText, GlitchText, CountUp, FaultyTerminal, LetterGlitch, ScrambledText, ClickSpark
- Scroll (or ↑ / ↓) to fly between stops; EN / УКР switch in the HUD
- CV as PDF: [English](cv/Yuri_Mykolyshyn_CV_EN.pdf) · [Українською](cv/Yuri_Mykolyshyn_CV_UA.pdf)

## Build

`index.html` in the repo root is the built, self-contained page. To rebuild it from source:

```bash
cd site
npm install
npm run build      # writes site/dist/index.html
cp dist/index.html ../index.html
```
