# D14《风中像素林》— Mastercraft Architecture & Shader Specification

## 1. Product Goal & Visual Standard
Create a lush, tactile, museum-grade pixel-art woodland wind study rivaling Kimo's iconic pixel clearing while adding authentic bidirectional interactive wind control and spatial stereo forest audio:
- **Zero blurry upscaling / zero flat procedural blobs**: all woodland layers (`clearing-ground.png`, `distant-canopy.png`, `west-oak.png`, `center-birch.png`, `east-spruce.png`, `foreground-shrubs.png`, `leaf-sprites.png`) come from `@art-director`'s crisp `480x270` pixel-art assets (`assets/d14/` -> mirrored locally in `demos/d14/assets/`), rendered strictly on a pixel-snapped nearest-neighbor grid (`gl.NEAREST`, `image-rendering: pixelated`).
- **Zero dark bottom control bar**: full-bleed viewport (`100vw x 100svh`), one whisper-quiet diegetic micro-prompt that fades on first interaction, and minimal corner icon pills via `shared/feel-engine.js` (`>= 44x44px` touch targets: audio mute, reduced motion, reset).
- **Authentic directional wave physics**: click left/right clearing edge OR click-and-drag across the clearing to summon directional gusts matching pointer direction & drag strength; trees bend and flutter sequentially across X with species-specific stiffness while roots remain 100% locked; sun-dapple highlights ripple, pixel leaves detach and ride the gust trajectory, and stereo spatial wind audio pans in real time with the gust front.

## 2. File Layout (`demos/d14/`)
- `index.html`: Minimal semantic shell, full-bleed pixel-crisp canvas (`tabindex="0"`), zero external CDN dependencies, zero clunky header/footer/timeline chrome.
- `wind-physics.js`: Pure deterministic ES module shared by browser renderer and Node verification tests:
  - Constants: `NATIVE_W = 480`, `NATIVE_H = 270`, `DURATION = 10.0`, `GUST_ONSET = 0.35`, `WAVE_SPEED = 118.0`, `CREST_WIDTH = 1.20`, `TAIL_WIDTH = 1.40`.
  - `sampleGustEnvelope(t, x, dir, strength = 1.0)`:
    - `dist = dir === 'west' ? x : (NATIVE_W - x)`
    - `age = t - GUST_ONSET - dist / WAVE_SPEED`
    - Returns `0` for `age <= 0` or `age >= CREST_WIDTH + TAIL_WIDTH`.
    - Primary forward crest (`0 < age <= CREST_WIDTH`): `strength * sin(PI * age / CREST_WIDTH)^1.4`.
    - Elastic damped rebound (`CREST_WIDTH < age < CREST_WIDTH + TAIL_WIDTH`): `-0.28 * strength * sin(PI * (age - CREST_WIDTH) / TAIL_WIDTH)^1.65`.
  - Exact timing proof at `t = 1.70s` (`strength = 1.0`):
    - West Oak (`x ≈ 95`): `dir='west'` -> `age = 0.545s`, envelope ≈ `+0.97` (strong peak); `dir='east'` -> `age < 0`, envelope = `0.00` (calm!).
    - Center Birch (`x ≈ 240`): arrives at `2.38s` (calm at `1.70s`, peaks ~`2.98s`).
    - East Spruce (`x ≈ 385`): `dir='east'` -> `age = 0.545s`, envelope ≈ `+0.97` (strong peak); `dir='west'` -> `age < 0`, envelope = `0.00` (calm!).
    - Static rest parity: at `t = 0.00s` and `t = 10.00s`, envelope = `0.00` across ALL `x ∈ [0, 480]` for both directions!
  - Species profiles (`SPECIES_PROFILES`):
    - `oak` (West Oak): heavy majestic sway (`maxBendPx: 6`, `flutterAmp: 1.0`, `flutterHz: 5.5`, `stiffness: 0.72`).
    - `birch` (Center Birch): airy rapid shimmer (`maxBendPx: 5`, `flutterAmp: 2.0`, `flutterHz: 13.5`, `stiffness: 1.15`).
    - `spruce` (East Spruce): deep sweeping tip lean (`maxBendPx: 8`, `flutterAmp: 1.2`, `flutterHz: 7.5`, `stiffness: 0.90`).
    - `distant` (Distant Canopy): gentle subtle background breath (`maxBendPx: 2`, `flutterAmp: 0.5`, `flutterHz: 4.0`).
    - `shrubs` (Foreground Shrubs): snappy low-level tuft shake (`maxBendPx: 3`, `flutterAmp: 1.5`, `flutterHz: 11.0`).
  - `computePixelShear(y, trunkBaseY, canopyBottomY, windVal, dirSign, flutterPhase, profile)`:
    - Strictly returns `{ dx: 0, dy: 0 }` whenever `y >= trunkBaseY` (100% locked roots!).
    - Above `trunkBaseY`, smoothly ramps bend weight quadratically toward crown top, adds quantized foliage-cluster flutter, and rounds `(dx, dy)` to exact **integer native pixels** (`Math.round`).
  - `sampleGustFrontState(gusts, t)`: computes real-time `{ intensity, pan, velocity, speciesWeights: { oak, birch, spruce } }` for `d14-wind-forest.js` stereo spatial audio panning.
- `pixel-renderer.js`: Crisp WebGL2 pixel-locked renderer (with automatic Canvas2D fallback if WebGL2 is unavailable):
  - Renders all scene layers into an exact integer-pixel grid (`480x270` at every aspect ratio, uniformly cover-scaled with `max(viewportWidth / 480, viewportHeight / 270)`, `gl.NEAREST`, and no mirrored extensions or letterboxing). At 1280×900 the centered crop retains both outer trunks. Below 360 visible native pixels, a critically damped horizontal camera follows the gust front; frozen/reduced-motion frames snap directly, and calm frames center on x=230.
  - Fragment shader quantizes every texel lookup strictly to exact `480x270` pixel centers (`floor(uv * vec2(480.0, 270.0)) + 0.5`), applying per-layer root-pinned integer-pixel wind displacement (`uTrunkBaseY`, `uCanopyBottomY`, species profile) + per-crown-cluster pixel ripple waves + subtle warm sun-dapple specular highlights sweeping across wind-sheared foliage!
  - Pre-warmed fixed pool (64 particles, zero per-frame allocations) of detached pixel leaves drawn from `leaf-sprites.png` (`gl.NEAREST`, integer-snapped coordinates) spawning along canopy regions when local wind crosses threshold and settling cleanly before `t = 9.5s` (seeded deterministically from `(dir, gustSeed)` so frozen `?t=1.70` frames are 100% reproducible and `?t=0` vs `?t=10` have zero leaves!).
  - Subtle ephemeral diegetic pixel wind-streak ribbon during click-and-drag gesture so the player feels the wind they summon.
- `app.js`: Main controller integrating `wind-physics.js`, `pixel-renderer.js`, `shared/audio-engine.js`, `shared/feel-engine.js`, and `shared/soundscapes/d14-wind-forest.js`.
  - Interactions:
    - Click left half -> West Wind (`dir='west'`); click right half -> East Wind (`dir='east'`).
    - Click-and-drag -> summons gust matching drag horizontal direction & speed (`strength: 0.55..1.45`).
    - Keyboard: `ArrowLeft` (West Wind), `ArrowRight` (East Wind), `Space` (Pause/Resume), `R` (Reset to calm `t = 0`), `M` (Mute).
  - Deterministic URL hooks (supporting BOTH `dir=` and `wind=` aliases):
    - `?t=1.70&dir=west&freeze=1` / `?t=1.70&dir=east&freeze=1`
    - `?t=0&freeze=1` / `?t=10&freeze=1`
    - `?reducedMotion=1` (freezes gently on peak preview or calms continuous motion cleanly per WCAG 2.3.1).
  - Observable `document.body.dataset`: `data-dir`, `data-time`, `data-phase`, `data-playing`, `data-reduced-motion`, plus read-only `window.__D14_STATE__`.
- `verify-d14.mjs`: Node zero-dependency verification script proving:
  1. Syntax validity across all JS modules.
  2. Directional wave arrival ordering (`west`: West Oak activates first -> Center Birch -> East Spruce; `east`: exact reverse).
  3. Same-timestamp `t = 1.70s` unmistakable west-vs-east asymmetry (West Oak active in `west` / 0 in `east`; East Spruce active in `east` / 0 in `west`).
  4. Root-anchoring invariant (`y >= trunkBaseY` -> strictly `dx === 0, dy === 0` at every wind intensity).
  5. Exact static rest parity at `t = 0.00s` and `t = 10.00s` (wind envelope, shear, and leaf count all identically `0`).
  6. Stereo audio pan progression sweeps smoothly from `-1 -> +1` for west wind and `+1 -> -1` for east wind.

## 3. Falsifiable Acceptance Criteria & Counterexamples Guarded Against
1. **No blurry upscaling**: All textures use `gl.NEAREST`, pixel coords snap to integer native grid, zero CSS smooth scaling blur.
2. **No root sliding**: Trunk bases remain strictly pixel-locked (`0px` shift) at all times.
3. **Unmistakable `t=1.70s` west vs east visual difference**: At `t=1.70s`, `dir=west` visibly bends West Oak & releases west leaves while East Spruce is calm; `dir=east` visibly bends East Spruce & releases east leaves while West Oak is calm.
4. **0s vs 10s parity**: `t=0` and `t=10` produce identical calm woodland state.
5. **Responsive drag & audio sync**: Dragging left-to-right vs right-to-left immediately launches matching wind with stereo audio sweeping across the clearing, 60 FPS with `dpr <= 2` and zero GC spikes.
