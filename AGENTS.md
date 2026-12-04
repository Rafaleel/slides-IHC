# Repository Instructions (Agents)

- Keep the bundle **100% offline in a single file** (`dist/index.html < 8 MB`). Never load fonts, scripts, or textures from external CDNs.
- Preserve **Plan B (2D fallback)**: `?nogl`, key `E`, and `webglcontextlost` must keep every slide readable without errors.
- Keep audio **muted by default** (`M` toggles subtle feedback).
- Respect `prefers-reduced-motion` on animations, transitions, and lobby UI.
- Keep `.glb` models compact (`< 250 KB` each), generated procedurally via `scripts/build-models.py` when using Blender.
- Always validate changes with `npm run check`, `npm run build`, and `npm run qa` before declaring work complete.
- Never commit `dist/` or `node_modules/`.
