# CLAUDE.md

@AGENTS.md

## Guidance for Claude When Refining This Project & the `deck-3d` Skill

### 1. Refining 3D Scenes & Page Polish
- **Visual identity ("X-ray"):** every slide is `class="slide tema-escuro xr"`; styles live in `src/xray.css` scoped as `#stage > .slide.xr` (the id beats the template's fullscreen and Plan B paper rules). Accents: yellow `#ffd600`, lilac `#b9a2ff`, lime `#c6f24e`, coral `#ff8a7e` on `#0a0b14`. Don't bring back the template look (paper grid, light cones, portal ring, glass cards).
- **Fonts:** `Atkinson Hyperlegible Next` (latin subsets) for headings and body, `JetBrains Mono` for code. Card text >= 22px where it fits.
- **3D scenes live in `src/gl/ihc-scenes.js`** and are registered in `src/slides/index.js`. Fullscreen stages use `alpha: true`, `fov: 30` and the camera at `4.5 / tan(15°)`, so 1 world unit = 100 stage px and props line up with HTML columns. Article text stays in HTML.
- **Plan B pairing:** WebGL-only HTML gets `.xr-gl`; its 2D replacement is `.plan-b-only`, which is only allowed on slides with `.gl-stage.is-fullscreen` (QA rule). Custom builders put DOM reveals outside `if (gl)`.
- **Blender models:** edit `scripts/build-models.py`, run `blender --background --python scripts/build-models.py`; each `.glb` < 250 KB in `src/assets/models/`, tinted materials named `Accent*`.
- **Click steps:** every `data-max` / `data-s` count must match `[clique]` markers in `data-notes` (`npm run check -- --write` enforces this and refreshes `script.md`).
- **Contrast:** all text >= 4.5:1 (3:1 if large) in both modes; the only exceptions are the labeled bad samples. `npm run qa` does not check contrast or overflow: screenshot changed slides at 1600x900.
- **Real captures (`src/assets/screens/*.webp`):** `report-*` are cuts from the authors' reports (render offline, scripts disabled, never show the target URL). `old-*` are public logged-out copies from the Internet Archive: ChatGPT 2025-06-09 and Claude login 2025-06-13 (rendered), Gemini 2025-07-05 and Copilot 2025-07-31 (archived screenshots). `home-*`, `now-*` and `fix-*` were taken 2026-12-04 with a logged-in browser. Slides 3 and 8 show 2025 first and the beam wipes to today (`swapAtBeam`). Blur or crop names, avatars, history and recent files; date every image on the slide; annotate only values measured on that page; never present any of them as the pages audited on 2025-06-08.
- **Evidence:** redrawn elements come from the authors' audit reports (article footnote 2) and say so. The article claims `#8F8F8F` also on Copilot and Gemini, but their reports pass `color-contrast`; don't attribute that failure to them in new evidence.

### 2. Updating the `deck-3d` Skill
If the user asks to propagate improvements back into the reusable `deck-3d` skill:
- Skill entry point: `/home/rafael/.gemini/config/skills/deck-3d/SKILL.md`
- References:
  - `/home/rafael/.gemini/config/skills/deck-3d/references/visual-system.md`
  - `/home/rafael/.gemini/config/skills/deck-3d/references/architecture.md`
- Starter template repo (if syncing reusable engine/QA improvements): `/home/rafael/github/deck-3d-template`

### 3. Required Verification Before Finishing Any Edit
```bash
npm run check -- --write
npm run build
npm run qa
```
Then visually inspect `dist/apresentacao.pdf` (1600×900; one page per final state, plus the "then" state on slides with a then → now wipe) and/or Playwright screenshots of modified WebGL and `?nogl` Plan B slides to confirm zero clipping, zero overlap, crisp contrast, and clean framing.
