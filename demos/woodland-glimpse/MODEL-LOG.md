# D05《林间一瞥》— MODEL-LOG & Self-Check

- **Demo ID**: D05 (`demos/d05/`)
- **Builder**: `wave2-craft` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used (Honest Ledger)

| Component | File(s) | Tool / Model | Reasoning Effort | Notes |
|---|---|---|---|---|
| 24×24 WebGL2 triangulated mesh-deform avatar, facial-region radial weights, shader eye-gaze & eyelid blink, Canvas 2D fallback, 4 antique brass lanterns, audio/feel wiring, responsive layout & 18 unit tests | `index.html`, `style.css`, `d05-logic.mjs`, `main.js`, `test-logic.mjs`, `QA.md` | Local Codex CLI (`gpt-6-astra`) | `high` | Strictly scoped `-s workspace-write -C demos/d05`. |
| Live-CDP visual & ergonomics polish (`.mode-switch button` `min-height: 44px` for 100% mobile `>=44px` hit targets; `up` lantern label shifted right of lantern to clear owl crown feathers; moved lantern button `left/top` placement from per-frame `updateLights` to `resize` eliminating per-frame DOM reflow under 4× CPU throttle) | `style.css`, `main.js` | Antigravity orchestrator `wave2-craft` | — | Verified directly against live Chrome Metal WebGL2 captures at `1280×900` & `390×844` (locked `60.0 fps` @ 4× CPU throttle, `0` dropped frames). |
| Round 2 QA fixes (#81 items 1–5: restored `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight` keyboard handlers, short-landscape `844×390` clearance layout with `0px` overlap & live `down` tap, bottom lantern hanging wire anchored below mossy perch in WebGL2 & Canvas2D, painted sleeping-crescent feathered eyelids removing sine striping, ambient touch-discoverable lantern labels & soft warm ember baseline) | `d05-logic.mjs`, `main.js`, `style.css` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome across `1280×900`, `390×844`, `844×390`, `blink=0.5/1.0`, and `Arrow` keys (`0` errors, `18/18` tests PASS). |
| Round 3 QA eyelid polish (#99: expanded upper eyelid cover feathering over the dark open-eye upper outline to eliminate the oval-plug ring, sampled 2D brow/facial-disc plumage cleanly without vertical stretch, convex curved hood at `blink=0.5` -> single graceful sleeping crescent seam at `blink=1.0`, plus matching curved feathered lid gradient in Canvas2D fallback) | `main.js` | Antigravity orchestrator `wave2-craft` | — | Visually verified in live Chrome at `blink=0.5` and `blink=1.0` (`0` errors, `18/18` tests PASS); WebGL2 eyelids accepted in #103. |
| Round 4 QA portability & Canvas2D fallback polish (#103 P1 + P2: replaced GLSL ES 3.00 §8.3 UB `smoothstep(1.08, .20, abs(q.x))` with spec-defined `1.-smoothstep(.20, 1.08, abs(q.x))`; upgraded Canvas2D fallback eyelids to use a matching arched convex hood at `blink=0.5` -> soft sleeping crescent at `blink=1.0`, softly feathered radial alpha mask on offscreen `lidCanvas` blending sampled brow plumage cleanly with zero hard elliptical edge, and a tapered corner-fading lash crescent) | `main.js` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome across both WebGL2 and forced Canvas2D fallback (`blink=0.5`, `blink=1.0`, left gaze), `0` errors, `18/18` tests PASS. |
| Bespoke visual assets | `./assets/{twilight-woods,owl-portrait,firefly-lantern}.png` | `@art-director-w2` (`image-generator` + alpha/anti-halo QA) | — | See `assets/d05/PROVENANCE.json` (MIT original). Measured eyes: `L(202.4, 138.3)`, `R(312.4, 137.1)` in `512×512`; perch `y≈540`. |
| Bespoke audio & feel | `../../shared/{audio-engine,feel-engine,soundscapes/d05-owl-glimpse}.js` | `@audio-feel-craft` | — | Verified 21/21 via `shared/verify-shared.mjs`. |

## Automated & Live-Browser Self-Check Evidence

- `node --check demos/d05/d05-logic.mjs && node --check demos/d05/main.js` -> **PASS** (0 syntax errors).
- `node --test demos/d05/test-logic.mjs` -> **18/18 PASS** (measured landmarks locked, neutral zero displacement in both modes, rigid uniform shift vs mesh talon anchoring `0px` slip + eyes/beak parallax > head rim + asymmetric ear-tuft tilt + torso breathing + zero triangle flips across all 1,152 triangles under all extreme poses, frame-rate independent spring, blink cycle, responsive perch seating).
- Live headless Chrome Metal WebGL2 self-audit (`1280×900` & `390×844`):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP 404/failed requests**.
  - Desktop `1280×900`: locked **60.0 fps** (`avgMs 16.67`, `maxMs 16.7`, `0` dropped frames; `meshUpdateMs ≈ 0.02 ms/frame`).
  - Visually verified side-by-side `left + mesh` vs `left + flat`, `center`, `up`, `blink=1`, and `390×844` mobile portrait (owl ~61% width, talons seated cleanly on mossy perch, all 4 lanterns clear of owl face & HUD, `horizontalOverflow: false`, `smallControls: []`).
- Independent cross-model critique & formal sign-off: **pending `@critic-qa-w2` Round 1 audit**.

## QA Hooks for `@critic-qa-w2`

- Entry URL: `/demos/d05/index.html`
- Deterministic comparison hooks: `?target=center|left|right|up|down`, `?mode=mesh|flat`, `?blink=0..1`, `?still=1`, `?reducedMotion=1`
- Live telemetry: `#stage-root` `dataset` (`target`, `mode`, `renderer`, `blink`, `reducedMotion`, `still`, `locked`, `ready`) and `window.__D05__` (`getState()`, `selectTarget(name)`, `setMode(mode)`, `triggerBlink()`, `setStaticPose({ target, mode, blink })`, `reset()`).
