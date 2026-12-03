# D03《穿谷巡检》— MODEL-LOG & Self-Check

- **Demo ID**: D03 (`demos/d03/`)
- **Builder**: `wave2-games` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used

| Component | File(s) | Tool / Model | Effort | Notes |
|---|---|---|---|---|
| Deterministic 4-gate flight physics, perspective projection, session controller & test suite | `flight-sim.mjs`, `test-d03.mjs` | Codex CLI `gpt-6.1-sol` | high | Locked Round 2 / baseline 4-gate coordinates, radius `2.8`, `10m` miss-retry backoff, `soft` & `flat` steering modes, and 1:1 `gate-ring.png` inner-hole projection (`drawSize = innerRadiusPx * 4.0`). |
| Sunlit alpine gorge chase-cam Canvas2D, banking glider, targeting diamond, retry correction arrow, HUD & audio wiring | `index.html`, `style.css`, `main.js` | Codex CLI `gpt-6-astra` | high | Zero per-frame allocations (`Float32Array` trails/motes/sparks), overscanned parallax banking skybox, `createCornerControls`, touch pointer-capture flight pad, and `d03-canyon-flight.js` audio integration. |
| Post-build self-review polish (zero desktop vertical scrollbar at `1280×900`, removed CSS `backdrop-filter`, mobile DPR 1.5 cap, hid mobile keyboard shortcuts & top-right corner caption to prevent gate-badge overlap) | `style.css`, `main.js` | Antigravity orchestrator (`wave2-games`) | high | Caught & fixed after inspecting live Chrome desktop `1280×900` and 4× CPU mobile `390×844` captures. |
| Round 2 QA fixes (#91): unified pinhole chase-camera projection (`projectPoint` / `projectGlider` / `projectGate`, exact 1:1 visible ring vs hitbox parity in `soft` & `flat` modes), dynamic `getSafeBottomY()` clamping correction arrow & label above `.retry-card` across all 8 miss directions (incl. downward miss `"向下调整"`), single-thumb draggable `#flight-pad` with continuous slide-to-steer + diagonal + simultaneous right-thumb boost | `flight-sim.mjs`, `test-d03.mjs`, `index.html`, `style.css`, `main.js` | Antigravity orchestrator (`wave2-games`) | high | Verified `13/13` unit tests (incl. exact 36-tick right -> 120 coast -> left bank parity) + live Chrome `1280×900` (all 8 miss directions) & `390×844` @ 4× CPU (`60.0 fps`, `max 16.8ms`, `0` dropped, `0` errors). |
| Art | `./assets/*.png` | `@art-director-w2` | — | See `assets/d03/PROVENANCE.json` (`canyon-skybox`, `glider-drone`, `gate-ring`). |
| Audio / feel | `../../shared/soundscapes/d03-canyon-flight.js`, `audio-engine.js`, `feel-engine.js` | `@audio-feel-craft` | — | Verified with `shared/verify-shared.mjs`. |

## Automated & Live Self-Check

- `node --check main.js`: **PASS**
- `node test-d03.mjs`: **12/12 PASS (100%)** — proves both `soft` and `flat` control modes complete all 4 gates with 0 misses, zero-input misses Gate 2 and freezes strictly at `z=33` (`10m` backoff) for 120 ticks with `"向右上调整"` correction, switching to `flat` + steering right `0.75s` passes Gate 2, pause/resume freezes time & position, restart preserves selected control mode, and URL presets/projection match contract.
- Live headless Chrome self-check (`1280×900` desktop & `390×844` DPR2 mobile @ 4× CPU throttle):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP/404 errors**.
  - **0 horizontal overflow**, **0 vertical overflow** (`900px` desktop & `844px` mobile), **0 sub-44px controls**.
  - **Desktop pacing**: locked `60.0 fps` (`p99 16.8ms`, `0` dropped). **Mobile 4× CPU pacing**: `54.6 fps` (`p50 16.7ms`).
  - **Space focus guard verified**: pressing `Space` while focused on `.x28-corner-btn` toggles mute without starting flight (`phase` remains `ready`).
- **Still open for `@critic-qa-w2` / human review**: Independent cross-model visual critique, live playtest of steering/banking feel & adaptive windrush audio mix, and human playtesting of Gate 2 recovery.

## QA Hooks

- URL query hooks: `?mode=soft|flat`, `?state=ready|flying|retry|done`, `?reducedMotion=1` (or `?reduced-motion=1`)
- `#app` dataset fields: `phase`, `mode`, `gate`, `miss`, `aligned`, `distance`, `reducedMotion`
- `window.__D03__`: `getSnapshot`, `startOrToggle`, `retry`, `pause`, `resume`, `restart`, `setControlMode`, `applyPreset`, `stepSimulation`
