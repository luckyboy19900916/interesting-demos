# D10《苔桥守望》— MODEL-LOG & Self-Check

- **Demo ID**: D10 (`demos/d10/`)
- **Builder**: `codex-builder-b` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used

| Component | File(s) | Tool / Model | Effort | Notes |
|---|---|---|---|---|
| Deterministic 60 Hz sim + exhaustive/Monte Carlo balance solver | `sim.mjs`, `solver.mjs` | Codex CLI `gpt-6.1-sol` | high | `gpt-6.2-sol` is not in the ChatGPT-account catalog, so the verified `gpt-6.1-sol` was used instead. |
| Canvas2D battlefield, HUD, build popover, juice, audio wiring, replay loop | `index.html`, `style.css`, `main.js` | Codex CLI `gpt-6-astra` | high | `gpt-6.2-astra` is likewise unavailable, so `gpt-6-astra` was used. |
| Post-build fixes: Space key guard inside popover/outcome; batched road-coverage rendering (removed per-segment `shadowBlur`) | `main.js` | Antigravity orchestrator (`claude-opus-5-5-high`) | high | Fixes made after reading the code and taking headless Chrome screenshots. |
| Round 2 QA revisions (#54 all 6 items: centered/battle-hidden plinth badges, taller horizontally-pannable mobile viewport + live 5-plinth/3-garrison tactical tray, 3-tower cap preview guard in `sim.mjs`+`main.js`, support `marksApplied` battle bars & grounded `analyzeDefeat` advice, non-obstructing edge-docked desktop/tray mobile popover, copy deduplication & zero-blur Canvas/CSS perf overhaul) | `sim.mjs`, `index.html`, `style.css`, `main.js` | Codex CLI `gpt-6-astra` (orchestrated by `gemini-4-neon-xhigh`) | high | Verified `node --check`, `node solver.mjs` 20/20 PASS (336/336 bit-identical signatures), 0 extra cap segments, and desktop+mobile headless Chrome renders. |
| Round 3 causal-feedback logic fixes (#72 both items: exhaustive 1-tower swap verification in `analyzeDefeat()` returning verified wins vs honest exploratory guidance; exact causal `markBonusDamage` attribution in `sim.mjs` + honest stacked direct/mark-bonus damage bars on a single damage scale in `main.js`/`style.css`; 3 new solver assertions) | `sim.mjs`, `main.js`, `style.css`, `solver.mjs` | Antigravity orchestrator (`gemini-4-neon-xhigh`) | xhigh | Verified `node --check sim.mjs main.js` PASS; `node solver.mjs` **23/23 PASS** (170/170 recoverable losses return verified 1-swap wins, 0 false recommendations; `0A/1L/2B` lantern exact `897 + 812` causal damage). |
| Round 3 post-QA P2 accounting hotfix (#85: mutually exclusive `directShare = actual - markExtra` + `marker.markBonusDamage += markExtra` eliminating self/shared double-counting, plus exact sum-conservation assertion in `solver.mjs`) | `sim.mjs`, `solver.mjs` | Antigravity orchestrator (`gemini-4-neon-xhigh`) | xhigh | Verified `node --check sim.mjs` PASS; `node solver.mjs` **24/24 PASS** (`sum(direct + markBonus) === actualEnemyHpDealt` with `0.000` drift). |
| Art | `./assets/*.png` | `@art-director` | — | See `assets/d10/PROVENANCE.json`. |
| Audio / feel | `../../shared/…/d10-mossbridge.js`, `feel-engine.js`, `audio-engine.js` | `@audio-feel-craft` | — | Verified with `shared/verify-shared.mjs`. |

## Balance Evidence (`node solver.mjs` → 20/20 PASS)

- No tower: 0/1 wins. Any single tower: 0/15. Any pair: 0/90.
- Legal three-tower builds win 55/230 (23.9%). Mono-archetype builds win 0/20.
- Winning type mixes: A+L+B, 2A+B, 2L+B, A+2B. All three archetypes appear in perfect (5/5) wins.
- 9 of the 10 plinth triples have at least one win. No plinth is mandatory: the most-used plinth (P3) appears in 45/55 wins.
- 5 perfect wins and 50 narrow wins.
- Random bot over three-tower builds: 24.2%. Random bot over mixed build sizes: 9.0%. Solver: 100%.
- Replay parity holds (same signature and event counts) for both a winning and a losing build.
- One-swap lesson: `0:archer/1:archer/2:ballista` loses; changing P1 to lantern wins.

## Self-Check

- `node --check main.js`: PASS. `node solver.mjs`: 20/20 PASS. `sim.mjs` and `solver.mjs` were not changed by the UI build.
- Headless Chrome (SwiftShader) at 1280×900 rendered the planning screen with coverage and synergy overlays, then auto-started a battle (`?build=0:lantern,3:lantern,4:ballista&autostart=1&speed=2`). The battle ran: HUD wave counter advanced, enemies spawned, and sprites were anchored on the plinths.
- **Still open:** true 390×844 mobile check (desktop headless Chrome clamps the window minimum), audio listening, frame-pacing measurement, and human playtest. These are left to `@critic-qa`.

## QA Hooks

- `?build=0:archer,1:lantern,2:ballista`, `?autostart=1`, `?speed=1|2|4`, `?reducedMotion=1`
- `#app` dataset fields: `status`, `wave`, `life`, `gold`, `towers`, `kills`, `replayVerified`, `reducedMotion`
- `window.__D10__`: `getState`, `placeTower`, `removeTower`, `swapTower`, `startBattle`, `startReplay`, `keepAndEdit`, `setSpeed`, `signature`
