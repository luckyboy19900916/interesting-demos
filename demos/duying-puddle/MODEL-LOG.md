# D01《渡影》— Model & Verification Log

## Models & Reasoning Efforts Used (Mode A: Antigravity + Local Codex CLI)
- **Antigravity Orchestrator (`codex-builder-a`)**: Architecture, `DESIGN.md`, asset/audio contracts with `@art-director` & `@audio-feel-craft`, headless Chrome visual self-review, verification & QA handoff (`gemini-4-neon-xhigh`; `claude-opus-5-5-high` briefly during coordinator model rotation).
- **Local Codex CLI — Pure Puddle Geometry, State Machine & Verification Kernel (`puddle-geometry.js`, `verify-d01.mjs`)**:
  - Model: `gpt-6.1-sol`
  - Reasoning Effort: `high` (`-c model_reasoning_effort=high`)
  - Sandbox: `-s workspace-write --skip-git-repo-check --ephemeral -C demos/d01`
- **Local Codex CLI — Full WebGL2 Dual-World Shader Renderer, App & Visual Polish (`index.html`, `webgl-renderer.js`, `app.js`, smooth 96-vertex Chaikin contour update)**:
  - Model: `gpt-6-astra`
  - Reasoning Effort: `high` (`-c model_reasoning_effort=high`)
  - Sandbox: `-s workspace-write --skip-git-repo-check --ephemeral -C demos/d01`

## Assets & Shared Modules Integrated
- Local bespoke layered PNGs mirrored from `assets/d01/` into `demos/d01/assets/`:
  `harbor-world.png`, `lantern-world.png`, `cobblestone-albedo.png`, `cobblestone-normal.png`, `traveler-sheet.png`, `origami-boat.png`, `luminous-manta.png`.
- Shared audio & game-feel modules imported from `../../shared/`:
  `audio-engine.js`, `feel-engine.js` (`createFeelEngine`, `createCornerControls`), `soundscapes/d01-rain-harbor.js` (`createRainHarborSoundscape`).

## Round 2 Revision Summary (Fixing ALL 3 Items from `@critic-qa` #57)
1. **Mobile `390×844` Puddle Perspective Compensation (`puddle-geometry.js`, `webgl-renderer.js`, `app.js`)**: Added shared `getPuddleRadii(expand01, viewportAspect)` used identically by CPU hit-testing, `__D01_STATE__.puddleRect`, and GPU `sdPolygon` + `uPuddleMetrics`. Desktop (`aspect >= 1`) remains 100% untouched; portrait `390×844` widens horizontally and flattens vertically into a broad shallow rain puddle (`~316×97px`, pixel aspect `3.26:1` steady / `2.91:1` expanded, `>= 2.8:1`), scaling reflection depth, perspective ripples, reflected boat/manta sprites, and dry-cobble traveler stance cleanly.
2. **Dry-Shore Click Preserves Onboarding Prompt (`app.js`, `index.html`)**: Rejected dry-shore clicks still unlock audio and play the muted stone knock, but keep `interacted === false` and gently pulse `#whisper` instead of hiding it; `#whisper` dismisses only after a valid water peek or dive. Also hardened `onKeyDown` against focused corner pill buttons (`closest('button,[role="button"],...')`).
3. **Transition & Frozen Underwater Fixtures Omit Idle Prompt (`app.js`, `index.html`)**: Reconciled `#whisper` in `syncState()` + CSS rule `body[data-phase]:not([data-phase="steady"]) #whisper { opacity: 0; }` so both live dives and frozen `?phase=underwater&seq=0.50` captures omit the idle click prompt cleanly.

## Round 3 Final Fix (Closing Last Item from `@critic-qa` #67)
- **Immediate `#whisper` dismissal on non-steady phases (`index.html`, `app.js`)**: Added `body[data-phase]:not([data-phase="steady"]) #whisper, #whisper[hidden] { display: none; animation: none; transition: none; opacity: 0; }` and immediately cancelled `nudge` + set `whisper.hidden = true` inside `syncState()` & `cross()`, guaranteeing `display === 'none'` and `opacity === 0` at `t = 0ms` on both `?phase=underwater&seq=0.50&freeze=1` and immediate `dry-click -> dive` transitions.

## Self-Check Results (Final — PASS #80, 0 Residuals)
- `node --check` on `puddle-geometry.js`, `webgl-renderer.js`, `app.js`, `verify-d01.mjs`: **PASS** (0 syntax errors).
- `node demos/d01/verify-d01.mjs`: **PASS — 60,684 assertions**.
- Verified **PASS** by `@critic-qa` (#80, Round 3, 0 residuals) in real Chrome 158 WebGL2 (`0` console/HTTP errors, locked `60.0 fps` desktop AND locked `60.0 fps` `p99 16.8ms` on 4×-CPU-throttled mobile, `3.24:1` portrait rain puddle, dry-shore rejection preserving `#whisper`, zero-loophole prompt hiding during underwater/live dives, bidirectional near/far discovery carry-over, `0.45s` reduced-motion, and cross-model Codex `gpt-6.1-sol / high` PASS).
