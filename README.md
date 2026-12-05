# slides-IHC

**Live:** https://rafaleel.github.io/slides-IHC/

Offline single-file 2D + 3D slide deck (in Brazilian Portuguese) for an HCI course presentation on accessibility in generative AI platforms, based on De Souza, Silveira & Monteiro (IHC 2025), https://doi.org/10.5753/ihc_estendido.2025.13268.

## Built from deck-3d-template

A reusable starter template for **single-file, 100% offline, hybrid 2D + 3D WebGL presentations** built with Three.js, GSAP, KaTeX, Fontsource, Vite (`vite-plugin-singlefile`), and Playwright.

## Features

- **Fixed 16:9 stage (`1600×900`)** scaled cleanly to any desktop or mobile viewport.
- **Hybrid Light ↔ Dark visual language**:
  - Editorial cream slides (`#f4f1ea`) with crisp typography, cards, and offline KaTeX math.
  - Fullscreen cinematic dark 3D scenes (`#0b0f14`) powered by Three.js WebGL2, `EffectComposer` + `UnrealBloomPass`, `RoomEnvironment` PBR IBL, `2× CanvasTexture` cards, and custom GLSL shaders.
- **Zero-CDN single-file output**: `npm run build` bundles JS, CSS, self-hosted fonts (`Atkinson Hyperlegible Next`, `JetBrains Mono`), KaTeX, and `.glb` models into a single `dist/index.html` (`< 8 MB`).
- **Automatic Plan B (2D fallback)**: `?nogl`, the `E` key, the lobby "View in 2D" button, or WebGL context loss seamlessly reveals the legible 2D version.
- **Lobby experience**: navigable preview, numbered thumbnails with progressive unlock on first visit, collapsible left technology-stack sidebar, fullscreen mode, and downloadable PDF (`dist/apresentacao.pdf`).
- **Speaker workflow & QA**: click-synchronized speaker notes (`data-notes`, `data-max`, `data-t`), `check.mjs` validator, and Playwright QA for both WebGL and `--nogl`.

## Quick Start

```bash
npm install
npm run dev       # Local dev server
npm run check     # Validate slide IDs and click counts against data-notes
npm run build     # Build single-file dist/index.html + PDF + thumbnails
npm run qa        # Run Playwright QA in both WebGL and --nogl Plan B modes
```

## Project Structure

```text
├── index.html               # Lobby + slides (<section class="slide" id="...">)
├── check.mjs                # Validates slide IDs, steps vs clicks, and writes script.md
├── export.mjs               # Generates dist/apresentacao.pdf and dist/miniaturas/*.jpg
├── vite.config.js           # Single-file Vite config + dev middleware for exported assets
├── scripts/
│   ├── browser.mjs          # Shared Playwright Chromium launcher with WebGL flags
│   ├── build-models.py      # Procedural Blender (bpy) -> compact .glb exporter template
│   └── qa/run.mjs           # Automated QA suite (WebGL + --nogl)
└── src/
    ├── main.js              # Bootstraps fonts, KaTeX, deck engine, lobby, and WebGL
    ├── engine.js            # Navigation, timelines, transitions, keyboard/touch, fullscreen
    ├── lobby.js             # Thumbnail strip (progressive unlock) + left stack drawer
    ├── audio.js             # Subtle Web Audio feedback (muted by default)
    ├── katex-render.js      # Offline KaTeX renderer for [data-katex]
    ├── styles.css           # Editorial tokens, 16:9 stage, Plan B, lobby, and mobile layout
    ├── slides/index.js      # Maps slide `id` -> custom timeline/3D builder
    ├── passagens/index.js   # Registry for custom slide-to-slide 3D/2D transitions
    ├── assets/models/       # Compact Blender .glb assets (< 250 KB each)
    └── gl/
        ├── core.js          # Shared WebGL renderer, PBR env, GLTF cache, portal shader
        ├── cine.js          # Dark cinematic set, bloom, glass cards, particle flows, camera
        ├── transitions.js   # Fullscreen GLSL wipe/shutter/portal transition overlay
        ├── placa.js         # Crisp 2x CanvasTexture 3D cards
        ├── leve.js          # Light mobile graphics profile detector
        └── demo-scenes.js   # Starter cover + dark cinematic demo scenes
```

## Adding a New Slide

1. Add a `<section class="slide" id="my-slide" data-max="2" data-t="0:45" data-notes="...">` inside `#stage` in `index.html`.
2. For standard 2D editorial slides, add `data-s="1"`, `data-s="2"`, etc. to elements that reveal on click.
3. For custom 3D WebGL slides, register a builder function under `my-slide` in `src/slides/index.js` using `createGLStage` (`src/gl/core.js`) and `createCineSet` (`src/gl/cine.js`), and always provide a legible 2D fallback (`.plan-b-only` or base HTML).
4. Run `npm run check && npm run build && npm run qa`.

## Publishing to GitHub Pages

Copy `dist/index.html`, `dist/apresentacao.pdf`, and `dist/miniaturas/` (plus an empty `.nojekyll` file) to the `main` branch of your GitHub Pages repository.
