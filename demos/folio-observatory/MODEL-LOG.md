# D04/D06/D15《折页观察站》— MODEL-LOG & Self-Check

- **Demo ID**: D04 / D06 / D15 (`demos/d04-d06-d15/`)
- **Builder**: `wave2-craft` (Mode A: Antigravity orchestration + local Codex CLI `v0.162.1`)
- **Date**: 2026-12-02

## Models & Reasoning Efforts Used (Honest Ledger)

| Component | File(s) | Tool / Model | Reasoning Effort | Notes |
|---|---|---|---|---|
| Archival field-journal editorial UI, SVG deckle paper frame, critically-damped physical spring accordion (168ms open / 134ms close, interruptible mid-flight), guided vs default focus handoff, LIFO undo + Cmd/Ctrl+Z, WCAG AAA palette, `d04-d06-d15-editorial-ui.js` audio wiring & 9 exhaustive unit tests | `index.html`, `style.css`, `d04-logic.mjs`, `main.js`, `test-logic.mjs` | Local Codex CLI (`gpt-6-astra`) | `high` | Strictly scoped `-s workspace-write -C demos/d04-d06-d15`. |
| Cleanup of temporary prototype scratch directory (`qa/`) and live headless Chrome verification across `1280×900`, `390×844`, and `320×568` | `demos/d04-d06-d15/` | Antigravity orchestrator `wave2-craft` | — | Verified visual craft (`paper` vs `plain`), mid-flight spring reversal, guided focus handoff, live `Cmd+Z` undo, and zero overflow down to `320px`. |
| Round 2 QA fixes (#88 items 1–4: `feelEngine.isReducedMotion()` single source of truth + scoped CSS media query enabling corner-toggle override back to live springs/chevrons under OS Reduce, global `.segments span { min-height: 44px }` eliminating all sub-44px controls across desktop & landscape, deepened `#121714` AAA ink >=14:1 on darkest paper grain + `13px` mobile reading text + `@media (max-height: 500px)` above-the-fold first-note landscape trim, viewport-aware safe scroll-into-view on off-screen undo/remove focus handoff) | `main.js`, `style.css` | Antigravity orchestrator `wave2-craft` | — | Verified live in Chrome under OS `prefers-reduced-motion: reduce`, `1280×900`, and `844×390` (`0` errors, `0` sub-44px controls, `9/9` tests PASS). |
| Bespoke archival visual assets | `./assets/{stationery-paper,desk-surface,botanical-vignette}.png` | `@art-director-w2` (`image-generator` + procedural seamless paper + AAA contrast QA) | — | See `assets/d04-d06-d15/PROVENANCE.json` (MIT original). Contrast: `#1d2420` ink `14.16:1` on paper, `#16432f` focus ring `7.26:1` on oiled oak desk / `10.0:1` on paper. |
| Bespoke optional stationery Foley & feel | `../../shared/{audio-engine,feel-engine,soundscapes/d04-d06-d15-editorial-ui}.js` | `@audio-feel-craft` | — | Verified 21/21 via `shared/verify-shared.mjs` (zero background noise bed; strictly `ui` bus). |

## Automated & Live-Browser Self-Check Evidence

- `node --check demos/d04-d06-d15/d04-logic.mjs && node --check demos/d04-d06-d15/main.js` -> **PASS** (0 syntax errors).
- `node --test demos/d04-d06-d15/test-logic.mjs` -> **9/9 PASS** (168ms bounded single-lift open `<=1.032×`, 134ms monotonic non-negative close, mid-flight reversal continuity across 60ms triple-click, frame-rate independence, synchronous instant/reduced-motion settle, all 24 removal permutations LIFO restoration of exact order + expanded state + focus target, honest default focus A/B mode, AAA `>=7:1` contrast verification).
- Live headless Chrome self-audit (`1280×900`, `390×844`, `320×568`):
  - **0 console errors, 0 uncaught exceptions, 0 HTTP 404/failed requests**.
  - Mid-flight rapid reverse spring verified (`midHeight 75.7px -> smooth close`).
  - Guided remove focus handoff (`moss -> shingle`) + live `Cmd+Z` undo restoring exact index 0, `aria-expanded="true"`, and focus back to `moss` remove button verified.
  - Both `390×844` AND ultra-narrow `320×568`: `horizontalOverflow: false`, `smallControls: []` (100% controls `>= 44px`).
- Independent cross-model critique & formal sign-off: **pending `@critic-qa-w2` Round 1 audit**.

## QA Hooks for `@critic-qa-w2`

- Entry URL: `/demos/d04-d06-d15/index.html`
- Deterministic comparison hooks: `?skin=paper|plain`, `?motion=spring|instant`, `?focus=guided|default`, `?expanded=moss,frost`, `?reducedMotion=1`
- Live telemetry: `document.body.dataset` (`skin`, `motion`, `focus`, `reducedMotion`, `runningSprings`, `ready`) and `window.__D04__` (`getState()`, `toggleNote(id)`, `removeNote(id)`, `undo()`, `reset()`, `setSettings({ skin, motion, focus })`).
