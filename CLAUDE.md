# CLAUDE.md

@AGENTS.md

## Guidance for Claude When Refining This Project & the `deck-3d` Skill

### 1. Refining 3D Scenes & Page Polish
- **3D scenes live in `src/gl/ihc-scenes.js`** and are registered in `src/slides/index.js`.
- **Upgrading procedural primitives to Blender `.glb` hero assets (optional):**
  - Write a procedural script at `scripts/build-models.py` and run `blender --background --python scripts/build-models.py`.
  - Keep every `.glb` **< 250 KB** (clean bevels, Principled BSDF materials, applied transforms, no bloated image textures; name accent materials `Accent*` to work with `tintModel` in `src/gl/cine.js`).
  - Save models to `src/assets/models/` and import with `?url`, then load via `loadModel(url, onReady)` from `src/gl/core.js`.
- **3D typography & framing guardrails:**
  - `drawCardFace` (`src/gl/cine.js`) allocates `keyW = 230px`; keep row `key` strings **≤ 7 characters** (or widen `keyW` cleanly in `cine.js` if longer keys are needed).
  - Keep dark 3D centerpieces between `y = 1.9` and `y = 2.6` (with camera `ty ≈ 2.25–2.35`) so they never collide with the top `.kick` + `<h2>` header or bottom `.cine-caption` / `#foot`.
  - Keep click steps synchronized: every `data-max` / `data-s` count in `index.html` must match `[clique]` markers in `data-notes` (`npm run check -- --write` enforces this and refreshes `script.md`).
- **Custom neighbor transitions:** register in `src/passagens/index.js` if adding slide-to-slide morph transitions.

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
Then visually inspect `dist/apresentacao.pdf` (1600×900 final states) and/or Playwright screenshots of modified WebGL and `?nogl` Plan B slides to confirm zero clipping, zero overlap, crisp contrast, and clean framing.
