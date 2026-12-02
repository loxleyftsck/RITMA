# LUNARA Motion & Interaction Redesign Plan (Phases 00–10)

## Goals
Elevate LUNARA from static editorial pages into a calm, organic, tactile digital health experience with fluid choreography, zero brand mixing (100% **LUNARA**), distinct generated visual assets, and full functional preservation across all 22 routes, auth flows, and encrypted SQLite records.

## Architecture Decisions
1. **Centralized Motion System (`src/motion.js` + CSS tokens in `src/styles.css`)**:
   - Tokens: button `130ms`, input `175ms`, hover `165ms`, card/modal `250ms`, desktop route `190ms`, mobile route `300ms`, ambient `7.5s` / `9.8s`.
   - Named WAAPI variants: `fadeUp`, `fadeThrough`, `staggerReveal`, `directionalSlide`, `scaleTransition`, `sharedLayout`, `modalEnter` / `closeDialogAnimated`, `toastEnter`, `successState`, `attachHeroParallax`, `observeReveals`.
2. **Asset Additions (`public/assets/`)**:
   - `editorial/register-portrait.webp`: Distinct sunlit still-life portrait for Registration so Login, Welcome, and Register each carry bespoke imagery.
   - `editorial/ambient-petals.webp`: Delicate translucent rose petals & chiffon overlay for subtle Welcome ambient depth.
   - `editorial/log-success.svg`: Vector crescent & botanical check mark for registration recovery & confirmation states.
3. **Screen-by-Screen Upgrades**:
   - **Welcome (`#/welcome`)**: Logo fade-up, line-staggered editorial serif headline, subtle hero clip/scale entrance + bounded desktop mouse depth, dual-layer slow ambient petal/veil drift, elevated tactile CTAs, and staggered 3-pillar editorial feature section via `IntersectionObserver`.
   - **Onboarding (`#/onboarding` steps 0–3)**: Interactive 4-Phase Connected Cycle Wheel (`Menstrual`, `Follicular`, `Ovulatory`, `Luteal`) with clickable quadrant nodes, active orbital indicator, synced `cycle/<phase>.webp` medallion, animated `scaleX` progress bar, forward/reverse directional slide, and inclusive non-regularity copy.
   - **Registration (`#/register`)**: Split desktop & responsive mobile layout, bespoke `editorial/register-portrait.webp` visual, password visibility toggle (`eye` / `eye-off`), real-time 4-level password strength indicator, inline input/blur validation for name/email/password, loading spinner on submit, real `/api/register` call, and confirmation transition into Recovery Code modal.
   - **Global & Dashboard Micro-Interactions**: Unified button loading/success states, invalid/focus input transitions, card hover elevation, coherent desktop/mobile route transitions + active nav accent, `@starting-style` `<dialog>` fade+scale entrance & animated exit fallback, tone-aware `#toast` (`success` | `error`), animated `<details>`/filter feedback, BBT line reveal, calendar pulse, and report export loading feedback.

## Verification Strategy
- Preserve all 50 existing `node --test` assertions (`npm test`) and add targeted unit/SSR assertions for `src/motion.js`, new assets, welcome headlines/pillars, 4-phase onboarding wheel, and registration controls.
- Run isolated multi-viewport browser QA across **1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×800** using a synthetic account on separate `LUNARA_DB` and `PORT`.
- Publish `docs/ASSET_QA_REPORT.md`, `docs/MOTION_QA_REPORT.md`, `docs/RESPONSIVE_QA_REPORT.md`, `docs/UI_REFINEMENT_CHANGELOG.md`, and update `docs/QA_REPORT.md`.
