# D07《Saltmarsh 纸艺立体书》— MODEL-LOG & Self-Check

- **Demo ID**: D07 (`demos/d07/`)
- **Builder**: `codex-builder-b` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used (Honest Ledger)

| Component | File(s) | Tool / Model | Reasoning Effort | Notes |
|---|---|---|---|---|
| Deterministic kinematics, focus guard, paper bounds & Node tests | `d07-logic.mjs`, `test-logic.mjs` | Local Codex CLI (`gpt-6.1-sol`) | `high` | `gpt-6.2-sol` unavailable in ChatGPT catalog; used verified `gpt-6.1-sol`. |
| Three.js r160 WebGL diorama, shaders, lighting, audio/feel wiring, responsive UI | `index.html`, `style.css`, `main.js` | Local Codex CLI (`gpt-6-astra`) | `high` | `gpt-6.2-astra` unavailable in ChatGPT catalog; used verified `gpt-6-astra`. |
| UV plank-slice & origami wing orientation / forward marsh-fold visual audit fixes | `main.js` | Antigravity orchestrator `codex-builder-b` (`gemini-4-neon-xhigh`) | xhigh | Targeted post-generation geometric fixes against `boardwalk-cutout.png` & `heron-wing-tex.png`. |
| Round 1 -> Round 2 visual defect fixes (#44 items 1–6: YXZ heron yaw + `neckUnfurl` render, full-folio margins + hint on linen, crossed dual-card reeds w/ yaw/scale variation, V-strut removal, portrait-aware mobile framing, keyboard-only `:focus-visible`) | `main.js`, `style.css` | Antigravity orchestrator `codex-builder-b` (`claude-opus-5-5-high`) | high | Visually verified across 5 fold steps (`far/2.85/2.4/2.01/near`), shore view, and portrait layout in headless Chrome. |
| Round 2 Shore-view lighting & folded origami horizon hills polish (north-east fill light `0.45 -> 1.15`, center-folded 2-facet hill geometry w/ cream rag-paper rim) | `main.js` | Antigravity orchestrator `codex-builder-b` (`gemini-4-neon-xhigh`) | xhigh | Visually verified side-by-side Path + Shore near renders in headless Chrome (`node --check` + `28/28` logic tests PASS). |
| Round 3 mobile portrait camera clearance fix (#55 P1: portrait distance/lookAt calibration ensuring >=21 CSS px margin around all 4 folio corners & lighthouse in BOTH Path and Shore views at `390×844` without altering desktop `1280×900` framing) | `main.js` | Antigravity orchestrator `codex-builder-b` (`gemini-4-neon-xhigh`) | xhigh | Verified via exact Three.js 3D projection margins + headless Chrome portrait Path/Shore renders (`node --check` + `28/28` PASS). |
| Third-party WebGL engine | `vendor/three.module.js`, `vendor/LICENSE` | Three.js `r160` (`0.160.1`, MIT) | — | Copied read-only from baseline MIT vendor directory with `LICENSE` intact. |
| Bespoke visual assets | `./assets/*.png` (9 files) | `@art-director` (`image-generator` + Pillow QA) | — | See `assets/d07/PROVENANCE.json` (MIT original). |
| Bespoke audio & feel | `../../shared/{audio-engine,feel-engine,soundscapes/d07-papercraft}.js` | `@audio-feel-craft` | — | Verified 21/21 via `shared/verify-shared.mjs`. |

## Automated Self-Check Evidence

- `node --check demos/d07/main.js` -> PASS (0 syntax errors).
- `node demos/d07/test-logic.mjs` -> **28/28 PASS** (far `3°` concealment, near `88°` bloom, numeric `?dist=` / `?pose=near` / `?view=shore` / `?reducedMotion=1`, off-paper rejection, focus-guarded keyboard & blur key clear, bloom chime hysteresis, reduced-motion instant snap, 50ms dt cap).
- Live real-browser rendering, frame pacing, visual comparison, and cross-model critique: **pending `@critic-qa` Round 1 audit** (never claimed as verified prior to live browser audit).

## QA Hooks for `@critic-qa`

- Entry URL: `/demos/d07/index.html`
- Deterministic comparison hooks: `?dist=far`, `?dist=near`, `?dist=2.4`, `?view=path`, `?view=shore`, `?reducedMotion=1` (also supports `?pose=near`)
- Live telemetry: `#stage` `dataset` (`renderer`, `distance`, `hinge`, `view`, `bloomed`, `concealed`, `reducedMotion`) and read-only `window.__D07__` (`state`, `getReadout()`, `walkToHeron()`, `toggleView()`).
