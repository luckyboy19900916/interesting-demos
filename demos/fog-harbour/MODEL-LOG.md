# D02《雾里航路》— MODEL-LOG & Self-Check

- **Demo ID**: D02 (`demos/d02/`)
- **Builder**: `wave2-games` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used

| Component | File(s) | Tool / Model | Effort | Notes |
|---|---|---|---|---|
| Deterministic sea-route state machine, spline waypoints & test suite | `harbour-core.mjs`, `test-d02.mjs` | Codex CLI `gpt-6.1-sol` | high | Verified exact two-route graph, dock & anchor checkpoints, high-tide washback, low-tide shortcut, URL presets, and polyline sampling. |
| Painterly Canvas2D harbour stage, animated tide-gate surf/emerald FX, HUD, feel & audio wiring | `index.html`, `style.css`, `main.js` | Codex CLI `gpt-6-astra` | high | Built zero-pixel-loop cached-sprite renderer, direct canvas + button + keyboard controls, `createCornerControls`, and `d02-fog-harbour.js` soundscape integration. |
| Post-build self-review polish (washback rock-avoidance curve, non-overlapping desktop control deck, removed CSS `backdrop-filter`, mobile DPR 1.5 cap, responsive canvas label scaling, mobile touch-only copy) | `harbour-core.mjs`, `index.html`, `style.css`, `main.js` | Antigravity orchestrator (`wave2-games`) | high | Caught & fixed after inspecting live Chrome desktop `1280×900` and 4× CPU mobile `390×844` captures. |
| Round 2 QA fixes (#86): crisp HTML chart pills (`>=11.5 CSS px` mobile, `12px` desktop, zero overlap, trimmed 5–6px mobile micro-text), state-aware `hitTestChartPoint()` (reachable nodes + Lighthouse clickable, current/past nodes no-op), exact arc-length + smoothstep-inverted washback impact sync (`0.00px` discrepancy at `(940,424)` across `dock`/`anchor`/`shoal`) | `harbour-core.mjs`, `test-d02.mjs`, `index.html`, `style.css`, `main.js` | Antigravity orchestrator (`wave2-games`) | high | Verified `17/17` unit tests + live Chrome `1280×900` & `390×844` @ 4× CPU (`60.0 fps`, `max 16.8ms`, `0` dropped, `0` errors). |
| Round 3 QA fix (#105): added `hitTestChartPills()` + `hitRouteAtClient()` checking visible reachable `.chart-pill[data-reachable="true"]` rects padded to `>=44×44 CSS px` inside canvas click/hover path (unreachable/arrived pills return `null`, zero double-fire, zero `<44px` DOM buttons) | `harbour-core.mjs`, `main.js`, `test-d02.mjs` | Antigravity orchestrator (`wave2-games`) | high | Verified `18/18` unit tests + live Chrome CDP center-tap clicks across `dock`/`anchor`/`shoal`/`arrived` on both `1280×900` & `390×844` (`0` errors, `0` sub-44px buttons). |
| Art | `./assets/*.png` | `@art-director-w2` | — | See `assets/d02/PROVENANCE.json` (`harbour-chart`, `lighthouse-island`, `tide-gate-rocks`, `fishing-boat`). |
| Audio / feel | `../../shared/soundscapes/d02-fog-harbour.js`, `audio-engine.js`, `feel-engine.js` | `@audio-feel-craft` | — | Verified with `shared/verify-shared.mjs`. |

## Automated & Live Self-Check

- `node --check main.js`: **PASS**
- `node test-d02.mjs`: **16/16 PASS (100%)** — covers pure inner-cove safe route (`3 sailed, 0 waited, 0 returns`), tide-gate shortcut (`1 sailed, 1 waited, 0 returns`), washback to both dock & anchor checkpoints, shoal washback to anchor, full baseline acceptance combo (`4 sailed, 1 waited, 2 returns`), terminal arrival & restart, URL presets (`high`, `low`, `arrived`, `anchor`), and waypoint bounds/gate clearance.
- Live headless Chrome self-check (`1280×900` desktop & `390×844` DPR2 mobile @ 4× CPU throttle):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP/404 errors**.
  - **0 horizontal overflow**, **0 sub-44px controls** across desktop & mobile.
  - **Mobile 4× CPU pacing**: `56.2 fps` (`p50 16.7ms`, `p95 16.8ms`).
  - **Space focus guard verified**: pressing `Space` while focused on `.x28-corner-btn` toggles mute without firing tide-wait (`tide` remains `high`).
- **Still open for `@critic-qa-w2` / human review**: Independent cross-model visual critique, live playtest of washback & arrival audio mix on real speakers/headphones, and human first-time clarity review.

## QA Hooks

- URL query hooks: `?state=high|low|arrived|anchor`, `?reducedMotion=1` (or `?reduced-motion=1`)
- `#app` dataset fields: `at`, `checkpoint`, `tide`, `event`, `sailed`, `waited`, `returns`, `busy`, `reducedMotion`
- `window.__D02__`: `getState`, `choose`, `restart`, `setPreset`, `isAnimating`
