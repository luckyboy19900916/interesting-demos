# D08/D13《候潮 · 岬角观察室》— MODEL-LOG & Self-Check

- **Demo ID**: D08 / D13 (`demos/d08-d13/`)
- **Builder**: `wave2-craft` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used (Honest Ledger)

| Component | File(s) | Tool / Model | Reasoning Effort | Notes |
|---|---|---|---|---|
| Tri-phase WebGL2 painterly weather shader, Canvas 2D fallback, pure scene math, responsive UI, audio/feel wiring, & logic unit tests | `index.html`, `style.css`, `d08-logic.mjs`, `main.js`, `test-logic.mjs` | Local Codex CLI (`gpt-6-astra`) | `high` | Strictly scoped `-s workspace-write -C demos/d08-d13`. |
| Visual & live-CDP polish (exact 1:1 geometric aspect parity on `1280×900` & `390×844` mobile, deterministic still-frame rain/beacon visibility at `t=0`, window-tracked horizontal pointer scrub, hiding keyboard shortcuts on narrow mobile) | `d08-logic.mjs`, `main.js`, `style.css`, `test-logic.mjs` | Antigravity orchestrator `wave2-craft` | — | Verified directly against live Chrome Metal WebGL2 screenshots at `1280×900` & `390×844`. |
| Round 2 QA fixes (#69 items 1–5: compact `@media (max-height: 520px)` landscape rule eliminating `844×390`/`740×360` collisions, true `#still`/`F` toggle `false->true->false`, `0px` chapter-vs-slider overlap, scrim-backed `.gallery-caption` contrast, balanced `62dvh` portrait mat & roof-shielded beacon halo) | `main.js`, `style.css` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome across `1280×900`, `390×844`, `844×390`, and `740×360` (`0` errors, `0px` overlap, `7/7` tests PASS). |
| Round 3 QA polish (#83: symmetrical portrait canvas sizing `clamp(296px, calc(100dvh - 264px), 600px)` closing the lower portrait gap on `390×844` & `320×568` while preserving 1:1 aspect parity; subtle rain beacon `shaft` trim `0.042 -> 0.025`) | `style.css`, `main.js` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome across `390×844` & `320×568` (`18px` top gap, `16px` bottom gap, `0` errors, `7/7` tests PASS). |
| Bespoke visual assets (pixel-locked `0px` triptych) | `./assets/cape-{mist,rain,dusk}.png` | `@art-director-w2` (`image-generator` + registration QA) | — | See `assets/d08-d13/PROVENANCE.json` (MIT original). Measured landmarks: horizon `y=340` (`47.2%`), lighthouse beacon `(363, 156)` (`28.4%, 21.7%`). |
| Bespoke audio & feel | `../../shared/{audio-engine,feel-engine,soundscapes/d08-d13-tide-weather}.js` | `@audio-feel-craft` | — | Verified 21/21 via `shared/verify-shared.mjs`. |

## Automated & Live-Browser Self-Check Evidence

- `node --check demos/d08-d13/d08-logic.mjs && node --check demos/d08-d13/main.js` -> **PASS** (0 syntax errors).
- `node --test demos/d08-d13/test-logic.mjs` -> **7/7 PASS** (query clamping, partition-of-unity blend weights, landmark plate purity, exact lighthouse calm rain mask `1.0` core / `0.0` rain, exact coastline & sailboat zero-displacement water mask, exact 1:1 responsive aspect-ratio parity across desktop & portrait mobile, deterministic clock cap/freeze/reset).
- Live headless Chrome Metal WebGL2 self-audit (`1280×900` & `390×844`):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP 404/failed requests**.
  - Desktop `1280×900`: locked **60.0 fps** (`avgMs 16.67`, `maxMs 16.8`, `0` dropped frames).
  - Horizontal drag scrub verified smooth (`phase 50 -> 100`), Space on focused corner button does not hijack playback.
  - Mobile `390×844`: `horizontalOverflow: false`, `smallControls: []` (all controls `>= 44×44px`), visually verified distortion-free lighthouse & cliff proportions across `phase=50` & `phase=100` with quiet masked rain and dead-on `(363, 156)` beacon glow.
- Independent cross-model critique & formal sign-off: **pending `@critic-qa` Round 1 audit**.

## QA Hooks for `@critic-qa`

- Entry URL: `/demos/d08-d13/index.html`
- Deterministic comparison hooks: `?phase=0&still=1`, `?phase=50&still=1`, `?phase=100&still=1`, `?reducedMotion=1`
- Live telemetry: `#stage-root` `dataset` (`phase`, `still`, `playing`, `renderer`, `reducedMotion`, `ready`) and read-only `window.__D08__` (`getState()`, `setPhase(p)`, `setStill(bool)`, `togglePlay()`, `reset()`).
