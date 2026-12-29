# Lehra Studio (Web App)

A mobile-friendly, offline-ready Hindustani **Lehra / Nagma & Taal Companion** built with vanilla HTML, CSS, JavaScript, and the Web Audio API. Inspired by [Anish-Savkar/Lehra_App-Anish_Savkar](https://github.com/Anish-Savkar/Lehra_App-Anish_Savkar).

## Features

- **10 Classical Taals**: Teental (16), Jhaptaal (10), Ektaal (12), Rupak (7 — starts on Khali), Keherwa (8), Dadra (6), Deepchandi (14), Dhamar (14), Ada Chautaal (14), and Matta Taal (9) with vibhag markers and theka bols.
- **7 Raags**: Yaman, Bhairavi, Bhairav, Malkauns, Bageshri, Bhimpalasi, and Shivranjani with cyclically resolving lehra melodies.
- **Zero-Drift Web Audio Synth**:
  - 4 instrument timbres: Harmonium, Sarangi, Sitar Pluck, and Bansuri Flute.
  - Shimmering Tanpura 4-string drone (`Pa`, `Ma`, `Ni`, or `Sa` tuning).
  - Distinct Sam, Tali, Khali, and regular Matra cue clicks + room reverb.
  - Full pitch / scale selector (`C` to `D4`) + fine tune (`±50¢`).
- **Live Dual Visualizers**: Circular SVG Avartan Dial and Vibhag-grouped Matra Strip with clickable beat jumping.
- **Riyaaz Tools**: Tap Tempo, Laya indicator (*Ati Vilambit* → *Ati Drut*), Auto-Accelerate Riyaaz Ramp, Session Timer, Avartan Counter, and mobile Screen Wake Lock while playing.
- **Custom Audio Loop Loader**: Drop in `.wav`, `.mp3`, `.ogg`, or `.m4a` loops (including files from the desktop app) and adjust playback speed by BPM.
- **Mobile & PWA Ready**: Safe-area insets, touch-friendly controls, sticky mobile mini-player dock, iOS AudioContext unlock, Add-to-Home-Screen manifest, and Light / Dark themes persisted in `localStorage`.

## Local Development

```bash
python -m http.server 4173
```

Then open `http://localhost:4173`.
