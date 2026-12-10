# D01《渡影》— Mastercraft Architecture & Shader Specification

## 1. Product Goal & Visual Standard
Create a museum/indie-game-cover-grade atmospheric dual-world puddle portal experience that decisively surpasses both the previous flat-vector Codex candidate and the Round 2 procedural sketch:
- **Zero procedural canvas blobs**: all world architecture, wet cobblestones, traveler, origami boat, and luminous manta come from bespoke layered PNG assets (`assets/d01/` -> mirrored locally in `demos/d01/assets/`).
- **Zero dark bottom control bar**: full-bleed `100vw x 100svh` edge-to-edge WebGL2 viewport, one whisper-quiet diegetic micro-prompt that fades on first interaction, and minimal corner icon pills via `shared/feel-engine.js` (`>= 44x44px` touch targets: audio mute, reduced motion, reset).
- **Tactile & responsive**: real-time WebGL2 water refraction + concentric ripples, exact organic puddle polygon hit-testing (zero dry-shore misclicks), immersive ~4.2s bidirectional world-inversion dive (0.45s in `prefers-reduced-motion`), discoverable near-shore origami boat & far-shore luminous manta that genuinely transform the destination world's visual & audio ambiance.

## 2. File Layout (`demos/d01/`)
- `index.html`: Minimal semantic shell, full-bleed canvas, ARIA live status (visually hidden or whisper-fading micro-hint), zero external CDN dependencies.
- `puddle-geometry.js`: Pure ES module shared by browser app and Node tests:
  - 24-vertex organic puddle contour `getPuddlePolygon(expand01)` in normalized canvas coordinates centered at `(0.50, 0.83)` (`steady: rx=0.31, ry=0.086`, bottom edge `y≈0.916`; `expanded: rx=0.345, ry=0.122`, bottom edge `y≈0.952`).
  - Exact ray-cast `pointInPuddle(nx, ny, expand01)` and zone classification `classifyWaterZone(nx, ny, expand01)` -> `'' | 'near' | 'cross' | 'far'` (`nx < 0.36 => 'near'`, `nx > 0.64 => 'far'`, else `'cross'`).
  - Guarantee: `(0.50, 0.83)` -> `'cross'`, `(0.28, 0.83)` -> `'near'`, `(0.72, 0.83)` -> `'far'`; `(0.50, 0.9352)` is strictly DRY (`''`) at `expand01=0` and strictly WET (`'cross'`) at `expand01=1`; `(0.50, 0.975)`, `(0.50, 0.50)`, `(0.10, 0.83)`, `(0.90, 0.83)` are always DRY (`''`).
  - Pure dive timeline function `sampleDiveState(seq, reducedMotion)` returning `{ phase, progress, worldFlipped, cameraZoom, diveDepth, flipSweep, travelerPos, travelerAlpha }`.
- `webgl-renderer.js`: WebGL2 shader renderer (with clean graceful error messaging if WebGL2 missing):
  - **Adaptive Full-Bleed Projection**: maps logical `1280x720` stage full-bleed onto any viewport (`1280x720`, `1280x900`, `390x844`) by seamlessly extending upper twilight sky and lower wet cobblestone quay while keeping the puddle centered at canvas normalized `(0.50, 0.83)` on desktop (`1280x720` and `1280x900`) and completely reachable without clipping or horizontal overflow on `390x844`.
  - **Exact GPU/CPU Puddle Parity**: uploads the exact 24 polygon vertices (`uniform vec2 uPuddleVerts[24]`) into the fragment shader and computes exact signed distance `sdPolygon(p, uPuddleVerts)` so the painted water rim, meniscus highlight, wet stone halo, reflection clip, and pointer hit-testing share 100% identical geometry.
  - **Layered Fragment Shader**:
    1. Samples active world backdrop (`harbor-world.png` or `lantern-world.png`) with subtle atmospheric breathing and soft lantern/moonlight bloom.
    2. Seamlessly blends `cobblestone-albedo.png` + `cobblestone-normal.png` across the lower quay (`y >= horizonY`), lit with specular wet-stone reflections matching active world color temperature + raindrop sheen.
    3. Inside puddle (`sd < 0`): renders vertically inverted opposite world texture, shifted vertically toward near-shore (`focus === 'near'`) or far-shore (`focus === 'far'`) landmarks; applies analytical ripple normal perturbation from up to 12 pooled expanding ripples (ambient rain ripples + pointer hover ripples + dive shockwave) plus subtle water tint and Fresnel meniscus rim (`abs(sd) < rim`).
    4. Underwater/Flip Dive Shader Stage (`diveDepth > 0`): smooth camera plunge into expanding puddle portal -> luminous submerged watercolor abyss with volumetric drifting caustic rays, rising refraction bubbles, inverted ceiling world, gliding translucent manta silhouettes -> smooth iridescent meniscus flip sweep swapping worlds at `seq = 0.70` (WCAG 2.3.1 compliant: zero rapid flashing, `<= 3 Hz`).
  - **Sprite & Particle Pass**:
    - Pre-warmed zero-GC particle pools for slanting rain streaks catching warm lantern light (Rain Harbor), warm floating lantern embers (Lantern Market), dive splash droplets, and underwater bubbles.
    - Alpha-blended crisp sprites: `traveler-sheet.png` (4 frames: idleA, idleB, walk, leap — with contact shadow + puddle edge reflection), `origami-boat.png` (revealed inside near-shore reflection & floating along destination wet quay when carried), `luminous-manta.png` (revealed inside far-shore reflection & gliding across destination twilight sky + reflecting in puddle when carried).
- `app.js`: Main controller integrating `puddle-geometry.js`, `webgl-renderer.js`, `shared/audio-engine.js`, `shared/feel-engine.js`, and `shared/soundscapes/d01-rain-harbor.js`.
  - Fixed-timestep accumulator (`dt` clamped `<= 0.05s`), `dpr` capped at `<= 2.0`, zero per-frame object allocation in `render`/`update`.
  - Anti-double-click guard while dive transition is active.
  - Full keyboard accessibility (`Enter`/`Space` cross, `ArrowLeft` peek near, `ArrowRight` peek far, `R` reset, `M` mute).
  - Clean deterministic URL hooks (no visible debug UI):
    - `?world=rain|lantern`
    - `?phase=steady|approach|enter|underwater|flip|emerge` (or `?seq=0..1`)
    - `?focus=none|near|far`
    - `?discovery=none|near|far`
    - `?reducedMotion=1|0`
    - `?t=<seconds>&freeze=1`
  - Observable DOM data attributes on `document.body`: `data-phase`, `data-side` (`rain`|`lantern`), `data-focus` (`none`|`near`|`far`), `data-discovery` (`none`|`near`|`far`), `data-reduced-motion` (`true`|`false`), plus read-only `window.__D01_STATE__` getter.
- `verify-d01.mjs`: Node zero-dependency verification script testing JS syntax, exact dry-shore vs wet-puddle hit-testing (including steady vs expanded peek states), anti-double-click state transitions, discovery carry-over (`near -> boat`, `far -> manta`, `none -> none`), reduced-motion 0.45s timing, and bidirectional return parity.

## 3. Falsifiable Acceptance Criteria & Counterexamples Guarded Against
1. **Dry-shore misclick regression**: Clicking `(0.50, 0.96)`, `(0.50, 0.50)`, `(0.10, 0.83)`, or `(0.90, 0.83)` in steady state MUST return `zone === ''` and keep `phase === 'steady'`. Clicking `(0.50, 0.83)` MUST return `zone === 'cross'` and enter `approach`.
2. **Expanded puddle boundary parity**: When `focus === 'near'` or `'far'`, puddle radius expands smoothly and both GPU render and JS hit-test update together; collapsing returns exact dry-shore rejection.
3. **Anti-double-click race**: Triggering `cross()` twice within 100ms starts exactly one transition; no phase jump or stuck lock.
4. **Genuine carry-over**: Peeking `'near'` -> crossing carries origami boat visually & aurally to opposite world; peeking `'far'` -> crossing carries luminous manta to opposite sky & audio; peeking and untoggling -> crossing arrives with `discovery === 'none'`.
5. **Reduced motion**: Under `prefers-reduced-motion: reduce` or `?reducedMotion=1`, dive completes in `0.45s` with gentle crossfade (zero violent zoom/camera shake, zero flashes > 3Hz).
6. **Zero-GC & 60 FPS**: `dpr <= 2`, pre-warmed ripple/particle pools, WebGL shaders compiled once at startup, zero console/network 404 errors.

## 4. Phone Portrait Revision (2026-12-10)
Supersedes the portrait numbers above; landscape framing is unchanged.
- **Stage** (`getStageLayout` in `webgl-renderer.js`): portrait raises the horizon from `0.67` to `0.545` and slides the crop centre from art x `640` to `512`, so the lamp, bridge, stall and pagoda stay in frame. A centred crop shows only open water.
- **Puddle**: portrait pixel aspect goes from `3.25:1` to `2.25:1` (about `317 x 141` CSS px at `390x844`); a peek widens it but barely deepens it. The reflection is the picture, so it must be large enough to read; `>= 2.0:1` still reads as lying on the ground.
- **Light**: the reflection is no longer dimmed, and the other world's colour spills onto the surrounding stones.
- **Dive**: the underwater stage is lit rather than near-black, and the child sinks through it in one slow somersault.
- **Words**: picture-book lines replace the operating instructions: an invitation, an arrival, then a hint at the two hidden friends.
- **Caption placement**: measured against the puddle on every resize and line; sits below it, or moves to the top (portrait) or a left corner (landscape) when there is no room.
- **Reflection**: mirrored left to right, keeping the pagoda and lighthouse clear of the child's reflection.
- **Cost**: the 96-edge SDF and the ripple loop run only beside the puddle; sustained slow frames lower the pixel ratio stepwise to `1.25`.

## 5. Drawn Friends (2026-12-10)
The scene alone was pretty but passive: every visitor saw the same animation. Now the visitor supplies the character (`friends.js`).
- **Story**: draw a friend in the air -> it opens its eyes and tumbles into the puddle -> jump in after it -> it circles the child underwater -> it flies over the far shore and comes home too.
- **Drag draws, tap jumps** (9 px threshold). Any wet tap now crosses; the boat and manta peeks stay on the arrow keys.
- **Alive from any scribble**: closed loops fill as bodies, open lines stay limbs, the heavier half becomes the head and gets the eyes, and the tail end sways. Up to 6 friends.
- **Teaching without words**: until the first touch a light draws a fish in the air and it opens its eyes.
- **Falsifiable check**: a first-time viewer, told nothing, draws something within 10 seconds and laughs or shows it to someone.
