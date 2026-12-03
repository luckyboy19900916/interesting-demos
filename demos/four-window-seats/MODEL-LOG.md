# D09《窗边的四个座位》— MODEL-LOG & Self-Check

- **Demo ID**: D09 (`demos/d09/`)
- **Builder**: `wave2-games` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used

| Component | File(s) | Tool / Model | Effort | Notes |
|---|---|---|---|---|
| Deterministic 4-seat logic core, exhaustive 24-permutation solver & 73-state test suite | `puzzle-core.mjs`, `solver.mjs`, `test-d09.mjs` | Codex CLI `gpt-6.1-sol` | high | Exhaustively proves unique solution `[·, M, D, E]` across all 24 permutations and validates every reachable partial arrangement (73 states), direct swap, undoable clear, lift, and exact measured cushion anchors. |
| Cozy sunlit Ghibli tearoom Canvas2D stage, drag-and-drop + click/swap interaction, linen parchment UI, squash springs & audio wiring | `index.html`, `style.css`, `main.js` | Codex CLI `gpt-6-astra` | high | Layered static backdrop + lightweight dynamic canvas (`x=[230,514,816,1103]`, `y=560`), area-preserving `createSquashSpring` per seat, sunlit dust motes, `createCornerControls` (light theme), and `d09-window-seats.js` rosewood marimba audio. |
| Post-build self-review polish (mobile caption clearance for `2 · 窗边` cushion tag, mobile DPR 1.5 cap, cached solved radial gradient, batched dust-mote path fills) | `style.css`, `main.js` | Antigravity orchestrator (`wave2-games`) | high | Caught & fixed after inspecting live Chrome desktop `1280×900` and 4× CPU mobile `390×844` captures. |
| Round 2 QA fixes (#87): restricted drag-to-lift strictly to `.waiting` tray release (`isOverWaitingTray`, with subtle tray highlight; invalid drops cancel with zero mutation), guarded `keydown` `1–4`/`Z` mid-drag + live `snapshot.slots.indexOf(drag.id)` lookup on lift, removed undocumented `dblclick -> lift()` seat eviction | `main.js`, `style.css` | Antigravity orchestrator (`wave2-games`) | high | Verified `node solver.mjs` + `15/15` unit tests + live Chrome verification of invalid-drop cancel, mid-drag keypress guard, dblclick non-eviction, and tray-drop lift (`0` errors). |
| Art | `./assets/*.png` | `@art-director-w2` | — | See `assets/d09/PROVENANCE.json` (`window-bench-bg`, `char-moss`, `char-dune`, `char-echo`). |
| Audio / feel | `../../shared/soundscapes/d09-window-seats.js`, `audio-engine.js`, `feel-engine.js` | `@audio-feel-craft` | — | Verified with `shared/verify-shared.mjs`. |

## Automated & Live Self-Check

- `node --check main.js`: **PASS**
- `node solver.mjs`: **PASS** — `24` permutations verified; **unique solution `[·, M, D, E]`** (`0 pass: 6`, `1 pass: 13`, `2 pass: 4`, `3 pass: 1`).
- `node test-d09.mjs`: **15/15 PASS (100%)** — covers unique solution, baseline conflict -> swap -> undo -> clear -> undo restore, displacement to tray, lift, drag/click semantics, URL presets, and all 73 reachable partial states.
- Live headless Chrome self-check (`1280×900` desktop & `390×844` DPR2 mobile @ 4× CPU throttle):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP/404 errors**.
  - **0 horizontal overflow**, **0 vertical overflow** (`900px` desktop & `844px` mobile), **0 sub-44px controls**.
  - **Desktop pacing**: locked `60.0 fps` (`p99 16.8ms`, `0` dropped). **Mobile 4× CPU pacing**: `58.5 fps` (`p50 16.7ms`, `p95 16.8ms`).
  - **Live DOM interaction verified**: clicking seat 2 -> seat 3 in `?state=conflict` directly swaps Echo & Dune to reach `solved: true`; clicking `#btn-undo` cleanly reverts `solved: false`.
- **Still open for `@critic-qa-w2` / human review**: Independent cross-model visual critique, live touch drag-and-drop & marimba/ceramic Foley listening check, and human first-time puzzle playtest.

## QA Hooks

- URL query hooks: `?state=empty|partial|conflict|solved`, `?reducedMotion=1` (or `?reduced-motion=1`)
- `#app` dataset fields: `slots`, `solved`, `seated`, `rules`, `canUndo`, `canClear`, `reducedMotion`
- `window.__D09__`: `getSnapshot`, `select`, `placeAt`, `swap`, `lift`, `undo`, `clear`, `applyPreset`
