# D12《原初点云匣 · 岬角石冢》— MODEL-LOG & Self-Check

- **Demo ID**: D12 (`demos/d12/`)
- **Builder**: `wave2-craft` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used (Honest Ledger)

| Component | File(s) | Tool / Model | Reasoning Effort | Notes |
|---|---|---|---|---|
| 100% original pure-Python deterministic 3D Gaussian Splatting binary generator (`16,300` anisotropic Gaussians, standard 32-byte antimatter15 `.splat` format) & MIT provenance manifest | `generate_splat.py`, `assets/coastal-cairn.splat`, `assets/PROVENANCE.json` | Local Codex CLI (`gpt-6.1-sol`) | `high` | Strictly scoped `-s workspace-write -C demos/d12`. Pure Python 3 stdlib only; deterministic seed `20261202`; Round 2 SHA-256 `a6721c9111ecf0bb79842aaa39ab9d47807cfccbc3b959644326b31373199d58`. |
| Authentic WebGL2 3D Gaussian Splatting rasterizer (EWA 3D->2D Jacobian covariance projection, Gaussian `exp(-0.5*r^2)` premultiplied alpha blending, zero-alloc bucket/radix back-to-front depth sorter, Smooth vs Pixelated FBO mode, orbit/pan/zoom/presets, audio/feel wiring, 12 unit & integration tests, README) | `index.html`, `style.css`, `splat-core.mjs`, `shaders.mjs`, `main.js`, `README.md`, `tests/splat-core.test.mjs`, `tests/viewer.test.mjs` | Local Codex CLI (`gpt-6-astra`) | `high` | Strictly scoped `-s workspace-write -C demos/d12`. |
| Live-CDP polish (dual canvas+window pointer tracking for reliable full-stroke orbit drags in real browsers & automated QA; showing mobile touch hint on `<=700px` narrow screens) | `main.js`, `style.css` | Antigravity orchestrator `wave2-craft` | — | Verified against live Chrome Metal WebGL2 captures (`1280×900` & `390×844`) and re-ran 12/12 Node tests. |
| Round 2 QA upgrades (#90 items 1–5: sharpened architectural masonry/pillar/eave/step/jetty Gaussians + mortar/overhang AO & refreshed MIT `.splat` SHA-256 `a6721c91...3199d58`; unobstructed front-right `俯瞰`/`cove` preset `yaw=0.96, pitch=0.66`; chunky `208px`/`136px` pixel FBO + stepped alpha cutoff + diorama-masked 4×4 Bayer quantization; bolder `0.96` portrait focal scale + `844×390` short-landscape jetty clearance lift; `+`/`-`/`WASD`/`Shift+Arrow` keyboard zoom & pan) | `generate_splat.py`, `assets/{coastal-cairn.splat,PROVENANCE.json}`, `splat-core.mjs`, `shaders.mjs`, `main.js`, `style.css`, `tests/*.test.mjs` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome (`1280×900`, `390×844`, `844×390`), `0` errors, `12/12` tests PASS; items 2–5 accepted in #102. |
| Round 3 QA architectural surfel grid & a11y polish (#102 item 1 + P3 #2: replaced random triangle splats on architectural surfaces with deterministic regular face-aligned quadrilateral surfel grids `quad_grid`/`sharp_box`/`sharp_slab` across all 5 carved basalt steps, 5 octagonal cairn courses + recessed mortar seams, lantern plinth/cornice, 4 crisp vertical corner pillars `3×12`/face, 4 sloped verdigris copper pagoda roof planes + shadowed soffit + continuous `22×1` outer eave fascia rim, and 12 separated cedar jetty planks with dark inter-plank shadow sides; refreshed MIT `.splat` SHA-256 `17ff2ccc58e8fb048c71794c5e09feeb292afcd4b0ae892f59fc9d3c55eea471` at exact `16,300` splats; updated `#splat-canvas` `aria-label` to document `+/-` zoom and `WASD`/`Shift+Arrow` pan) | `generate_splat.py`, `assets/{coastal-cairn.splat,PROVENANCE.json}`, `index.html` | Antigravity orchestrator `wave2-craft` | — | Verified in live Chrome across `overview`, `lantern`, `cove`, `smooth` & `pixel`, `0` errors, `12/12` tests PASS. |
| Shared audio engine & corner controls | `../../shared/{audio-engine,feel-engine,soundscapes/d08-d13-tide-weather}.js` | `@audio-feel-craft` | — | Verified 21/21 via `shared/verify-shared.mjs`. |

## Honest Origin & License Statement

- `demos/d12/assets/coastal-cairn.splat` (`521,600` bytes, `16,300` anisotropic 3D Gaussians) is a **100% original locally synthesized MIT-licensed binary asset** generated deterministically by `demos/d12/generate_splat.py`. It is **NOT** a third-party academic photogrammetry capture and carries zero external dependencies or restricted licenses. Full component counts, bounds, quaternion validation, and SHA-256 live in `demos/d12/assets/PROVENANCE.json`.

## Automated & Live-Browser Self-Check Evidence

- `node --check demos/d12/{splat-core.mjs,shaders.mjs,main.js}` -> **PASS** (0 syntax errors).
- `node --experimental-vm-modules --test demos/d12/tests/*.test.mjs` -> **12/12 PASS** (asset integrity, quaternion normalization, anisotropic `R diag(s^2) R^T` covariance, exact back-to-front depth sort including adversarial bucket collisions, GLSL-to-JS EWA Jacobian parity, Y-up orbit handedness, portrait framing support bounds, index-only GPU upload, Smooth & Pixel FBO paths, keyboard focus guards, reduced motion & context recovery).
- Live headless Chrome Metal WebGL2 self-audit (`1280×900` & `390×844`):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP 404/failed requests**.
  - Desktop `1280×900`: `59.2–60.0 fps` (`p50 16.7ms`, `p95 16.7ms`).
  - Mobile `390×844` @ **4× CPU throttle**: locked **60.0 fps** (`avgMs 16.67`, `maxMs 16.8`, `0` dropped frames!!), `horizontalOverflow: false`, `smallControls: []`, touch hint active.
  - Visually verified `smooth` vs `pixel` modes across `overview`, `lantern` (4-pillar 3D occlusion around glowing amber core), `arch` (360° sea-arch revealing crimson buoy behind), `cove`, and portrait `390×844` smooth & pixel renders.
- Independent cross-model critique & formal sign-off: **pending `@critic-qa-w2` Round 1 audit**.

## QA Hooks for `@critic-qa-w2`

- Entry URL: `/demos/d12/index.html`
- Deterministic comparison hooks: `?mode=smooth|pixel`, `?preset=overview|lantern|arch|cove`, `?yaw=<rad>&pitch=<rad>&dist=<num>`, `?still=1`, `?reducedMotion=1`
- Live telemetry: `#stage-root` `dataset` (`mode`, `preset`, `splatCount`, `renderer`, `still`, `reducedMotion`, `ready`) and `window.__D12__` (`getState()`, `setMode('smooth'|'pixel')`, `setPreset(name)`, `setCamera({ yaw, pitch, distance, target })`, `togglePlay()`, `reset()`).
