# D14《风中像素林》— Model & Verification Log

## Models & Reasoning Efforts Used (Mode A: Antigravity + Local Codex CLI)
- **Antigravity Orchestrator (`codex-builder-a`)**: Architecture, `DESIGN.md`, asset/audio contract alignment with `@art-director` & `@audio-feel-craft`, measured anchor lock (`VISUAL-BIBLE-WAVE1.md`), Round 2 `#45` addendum fixes (directional dapple reversal + horizontal drag intent guard), headless Chrome visual verification & QA handoff (`gemini-4-neon-xhigh`; `claude-opus-5-5-high` briefly during coordinator model rotation).
- **Local Codex CLI — Pure Physics & Verification Kernel (`wind-physics.js`, `verify-d14.mjs`)**:
  - Model: `gpt-6.1-sol`
  - Reasoning Effort: `high` (`-c model_reasoning_effort=high`)
  - Sandbox: `-s workspace-write --skip-git-repo-check --ephemeral -C demos/d14`
- **Local Codex CLI — Round 1 Full Build & Round 2 GPU-Authoritative Architecture Overhaul (`index.html`, `pixel-renderer.js`, `scene-camera.js`, `app.js`, `verify-d14-app.mjs`)**:
  - Model: `gpt-6-astra`
  - Reasoning Effort: `high` (`-c model_reasoning_effort=high`)
  - Sandbox: `-s workspace-write --skip-git-repo-check --ephemeral -C demos/d14`

## Assets & Shared Modules Integrated
- Local bespoke 480×270 nearest-neighbor 40-color pixel art mirrored from `assets/d14/` into `demos/d14/assets/`:
  `clearing-ground.png`, `distant-canopy.png`, `west-oak.png`, `center-birch.png`, `east-spruce.png`, `foreground-shrubs.png`, `leaf-sprites.png`.
- Shared audio & game-feel modules imported from `../../shared/`:
  `audio-engine.js`, `feel-engine.js` (`createFeelEngine`, `createCornerControls`), `soundscapes/d14-wind-forest.js` (`createWindForestSoundscape`).

## Round 2 Revision Summary (Fixing ALL 7 Defects from `@critic-qa` #42 + #45)
1. **Mobile 4× CPU Perf**: Removed per-frame 480×270 CPU decision texture & `texSubImage2D` upload from WebGL2 path; GLSL shear is now authoritative, detached leaves & wind streaks render via lightweight dynamic vertex quads (`GL_NEAREST`), and Canvas2D retains CPU fallback only.
2. **Eliminated Mirrored Tall/Portrait Fill**: Deleted kaleidoscope mirroring completely; switched to pure cover-crop (`scale = max(vw/480, vh/270)`) keeping West Oak & East Spruce in frame at `1280×900`, plus smooth critically-damped gust-following horizontal camera pan (`scene-camera.js`) on narrow portrait screens (`390×844`) with transform-based positioning (zero layout thrash).
3. **Phase Label Fix**: `phase()` now reports `${dir}-entering` (`east-entering` for east wind, `west-entering` for west wind).
4. **Single-Frame Direction Readability**: Added 1.8× renderer display bend gain (preserving strict `0px` root lock `y >= trunkBaseY`), crisp full-opacity 8px detached leaves with directional trailing pixel streaks, travelling 2px-row grass-tip wave, and deterministic pale pixel wind streaks — all strictly zero when wind is zero.
5. **Directional Dapple Scroll**: Reversed dapple phase sign by `sign(w.x)` in both WebGL2 and Canvas2D so sunlit dapple bands scroll left-to-right for west wind and right-to-left for east wind.
6. **Horizontal Drag Intent Guard**: Drag gestures require `|dx| >= 24px && |dx| > 1.5 * |dy|` to show the wind ribbon or launch a directional drag gust (strength scaled by `|dx|`); pure vertical drags no longer misfire.

## Round 3 Revision Summary (Fixing BOTH Final Items from `@critic-qa` #56)
1. **Mobile Portrait `390×844` Framing & Touch Prompt (`scene-camera.js`, `pixel-renderer.js`, `index.html`, `app.js`)**: On narrow portrait viewports (`aspect < 1.1`), switched from height-fill over-crop (26% width) to a centered crisp `GL_NEAREST` full-width landscape stage (`visibleNativeWidth = 480`, `cameraX = 240`) resting on a deep `#132224` forest-night atmospheric vignette (zero mirrored tiles!), keeping West Oak, Center Birch, East Spruce, and the sunlit winding trail all visible together in calm/west/east frames; taps anywhere on the portrait backdrop also summon west/east wind. Added responsive touch-only prompt (`轻点林侧或左右滑动起风`) hiding desktop `← / → · 空格暂停` on narrow/coarse-pointer screens. Desktop `1280×900` cover-crop remains untouched.
2. **Focused Corner Button Keyboard Guard (`app.js`, `verify-d14-app.mjs`)**: Guarded `keydown` shortcuts whenever `event.target` or `document.activeElement` is inside `button, [role="button"], a, input, textarea, select` so Tab-to-button + `Space` triggers corner pills cleanly while focused `#forest` continues controlling wind.

## Post-R3 Residual Closure (#68 P2 Cleanup)
- Routed portrait outer-matte (`<main>`) pointer events (`pointerdown`/`pointermove`/`pointerup`/`pointercancel`/`lostpointercapture`) through the exact same `onPointerDown`/`onPointerMove`/`onPointerUp` horizontal-intent & vertical-drag-rejection gesture lifecycle as `<canvas>` (`demos/d14/app.js`), eliminating the #68 P2 residual cleanly.

## Self-Check Results (Final — PASS #68 + Residual Closed)
- `node --check` on `wind-physics.js`, `pixel-renderer.js`, `scene-camera.js`, `app.js`, `verify-d14.mjs`, `verify-d14-app.mjs`: **PASS**.
- `node demos/d14/verify-d14.mjs`: **100% PASS — 8 suites, 88,689 assertions**.
- `node demos/d14/verify-d14-app.mjs`: **100% PASS**.
- Verified **PASS** by `@critic-qa` (#68) with real Chrome 158 WebGL2 (`0` errors/404s, locked `60.0 fps` desktop, `0px` calm `0s` vs `10s` parity, single-frame west vs east readability on desktop & `390×844` mobile, button `Space` non-hijack).
