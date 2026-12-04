# Repository Instructions (Agents)

## Project Overview

Interactive 2D+3D offline presentation deck for the **Interação Humano-Computador (IHC)** course, built from `Rafaleel/deck-3d-template`.

- **Language:** Slide copy, lobby UI, speaker notes, and PDF are in **Brazilian Portuguese (`pt-BR`)**. Code, comments, git branches, and commits are in **English** (Conventional Commits).
- **Topic:** *Acessibilidade em Plataformas de IA Generativa: Uma Análise Comparativa entre Ferramentas Populares*.
- **Reference paper (ABNT):**
  `DE SOUZA, Arthur Diniz; SILVEIRA, Erica de Castro; MONTEIRO, Ingrid Teixeira. Acessibilidade em Plataformas de IA Generativa: Uma Análise Comparativa entre Ferramentas Populares. In: PÔSTERES E DEMONSTRAÇÕES - SIMPÓSIO BRASILEIRO SOBRE FATORES HUMANOS EM SISTEMAS COMPUTACIONAIS (IHC), 24., 2025, Belo Horizonte/MG. Anais [...]. Porto Alegre: Sociedade Brasileira de Computação, 2025. p. 170–174. DOI: https://doi.org/10.5753/ihc_estendido.2025.13268.`
- **Group members (all 4 must remain identified):** Antone Bilheri Salbego, Rafael da Silva Moral, Rodrigo Pfeiffer da Silva, Victor Bittencourt da Silva.
- **Target speaking duration:** **8 to 10 minutes** (currently calibrated to **9.0 min** across 11 main slides + 1 Q&A backup slide).

## Mandatory Professor Rubric

Every edit must preserve all required sections:
1. Topic connected to IHC semester concepts (usability, WCAG 2.2 / POUR, automated vs. user evaluation) — `#tema-ihc`
2. Context & problem — `#contexto`
3. Objective — `#objetivo`
4. Method — `#metodo`
5. Main results & discussion — `#resultados`, `#violacoes`, `#recomendacoes`
6. Final considerations & future work — `#conclusao`
7. Lessons learned — `#licoes`
8. ABNT reference & all 4 group members — `#cover`, `#referencias`

### Exact Paper Data (Do Not Alter)
- Audit date & setup: **June 8, 2025**, public landing pages, Google Chrome 125, desktop, 100% zoom, **Accessibility Insights for Web v2.46** + **axe-core 4.10** (35 WCAG 2.2 checks). No human participants (ethics committee exempt).
- **Table 1 (118 total checks):**
  - Google Gemini: 24 passed, 2 failed, 26 total (**92%**)
  - Microsoft Copilot: 27 passed, 7 failed, 34 total (**79%**)
  - Claude: 24 passed, 7 failed, 31 total (**77%**)
  - ChatGPT: 24 passed, 8 failed, 32 total (**75%**)
- **Severity:** **100% (4/4)** had at least 1 critical violation; overall **13% critical**, **54% serious**, **33% moderate**.
- **POUR distribution:** **~63%** in Perceivable (contrast) + Operable (keyboard/focus).
- **Concrete examples:** `#upload-file-btn`, `#system-hint-button` (WCAG 2.1.1); `focus-guard 28 → 1` (WCAG 2.4.3); `#8F8F8F` contrast failure (`"Chats" = 3,07:1`, secondary text `3,23:1` < `4,5:1`, WCAG 1.4.3); missing `button-name` and `aria-expanded` on `<div>` (WCAG 4.1.2); generic `"Learn more"` links.

## Architecture & Key Files

- `index.html` — All 11 main slides + 1 backup slide (`#bk-wcag`), lobby chrome, speaker notes (`data-notes` with `[clique]` markers), and durations (`data-t`).
- `src/gl/ihc-scenes.js` — Custom Three.js scenes (`buildCoverGL`, `buildContextoGL`, `buildMetodoGL`, `buildRecomendacoesGL`).
- `src/gl/cine.js` — Dark cinematic kit (`CINE_STAGE`, `createCineSet`, `createGlassCard`, `createFlow`, `moveCamera`, `applyCamera`). Note: `drawCardFace` uses fixed `keyW = 230px`, so keep card row `key` labels **≤ 7 characters** to avoid overlapping value pills.
- `src/gl/core.js` — Shared `WebGLRenderer`, `createGLStage`, `createContactShadow`, `loadModel`, `createPortalSwapMaterial`, `PALETTE`.
- `src/slides/index.js` — Maps slide `id`s to 3D builders (`cover`, `contexto`, `metodo`, `recomendacoes`).
- `src/styles.css` — Light editorial (`#f4f1ea`) and dark cinematic (`#0b0f14`) design system + Plan B (`body.no-gl`) overrides.
- `src/lobby.js` — Progressive thumbnail unlock, tech drawer, and `Ver em 2D` / `Ver em 3D` toggle.
- `script.md` — Generated speaker script (`npm run check -- --write`).
- `scripts/qa/run.mjs` — Playwright QA verifying both WebGL and `--nogl` Plan B modes across all slides.

## Slide Map & Speaker Split

| # | Slide ID | Type | Speaker | Time | Clicks |
|---|---|---|---|---|---|
| 1 | `cover` | Light editorial + 3D PBR | Antone | 0:30 | 1 |
| 2 | `tema-ihc` | Light editorial | Antone | 0:50 | 2 |
| 3 | `contexto` | Dark fullscreen 3D | Antone | 0:55 | 2 |
| 4 | `objetivo` | Light editorial | Rafael | 0:45 | 2 |
| 5 | `metodo` | Dark fullscreen 3D | Rafael | 1:25 | 2 |
| 6 | `resultados` | Light editorial + KaTeX | Rodrigo | 1:05 | 2 |
| 7 | `violacoes` | Light editorial + contrast demo | Rodrigo | 1:20 | 3 |
| 8 | `recomendacoes` | Dark fullscreen 3D | Victor | 0:50 | 2 |
| 9 | `conclusao` | Light editorial | Victor | 0:40 | 2 |
| 10 | `licoes` | Light editorial | Victor | 0:30 | 2 |
| 11 | `referencias` | Light editorial (ABNT) | Victor | 0:10 | 0 |
| B1 | `bk-wcag` | Backup (WCAG 2.2 cheat sheet) | Q&A | 0:00 | 0 |

## Non-Negotiable Engineering Rules

- Keep the bundle **100% offline in a single file** (`dist/index.html < 8 MB`). Never load fonts, scripts, or textures from external CDNs.
- Preserve **Plan B (2D fallback)**: `?nogl`, key `E`, and `webglcontextlost` must keep every slide readable without errors. Every fullscreen 3D slide must have a complete `.plan-b-only` layout.
- Keep audio **muted by default** (`M` toggles subtle feedback).
- Respect `prefers-reduced-motion` on animations, transitions, and lobby UI.
- When adding Blender hero `.glb` models, generate them procedurally via `scripts/build-models.py`, keep each `.glb` **under 250 KB**, place them in `src/assets/models/`, and import with `?url` so Vite inlines them.
- Always run `npm run check -- --write`, `npm run build`, and `npm run qa` after changes, and visually inspect rendered screenshots / `dist/apresentacao.pdf`.
- Never commit `dist/` or `node_modules/`.
- Companion skill location (if refining reusable deck patterns): `/home/rafael/.gemini/config/skills/deck-3d/SKILL.md` (and `references/visual-system.md`, `references/architecture.md`).
