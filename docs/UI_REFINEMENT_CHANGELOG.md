# LUNARA UI Refinement Changelog (Motion & Interaction Redesign)

## Files Added
- `src/motion.js` — Centralized motion tokens (`MOTION_TOKENS`) and GPU-first Web Animations API helpers (`fadeUp`, `fadeThrough`, `staggerReveal`, `directionalSlide`, `scaleTransition`, `sharedLayout`, `modalEnter`, `closeDialogAnimated`, `toastEnter`, `successState`, `attachHeroParallax`, `observeReveals`).
- `public/assets/editorial/register-portrait.webp` — Original 960×1280 still-life portrait dedicated to Registration (`#/register`).
- `public/assets/editorial/ambient-petals.webp` — Original 900×900 translucent rose chiffon & botanical petals ambient layer for `#/welcome`.
- `public/assets/editorial/log-success.svg` — Original vector leaf + checkmark confirmation badge for registration recovery and confirmation modals.
- `test/motion.test.js` — Automated SSR & contract tests for motion tokens, new assets, Welcome structure, 4-phase Onboarding wheel, and Registration controls.
- `docs/UI_UX_AUDIT.md`, `docs/MOTION_AUDIT.md`, `docs/REDESIGN_PLAN.md`, `docs/ASSET_QA_REPORT.md`, `docs/MOTION_QA_REPORT.md`, `docs/RESPONSIVE_QA_REPORT.md`.

## Files Updated
- `public/assets/catalog.json` — Registered `editorial/register-portrait`, `editorial/ambient-petals`, and `editorial/log-success` (49 assets total).
- `src/components.js` — Added `eye`, `eye-off`, `check`, and `alert` icons plus accessible `fieldGroup` and `passwordField` components with password strength meter and toggle button markup.
- `src/screens.js` — Upgraded `welcome()` (staggered headline lines, dual-layer ambient backdrop, 3-pillar editorial feature section), `onboarding()` (connected 4-phase interactive SVG/image cycle wheel + animated progress bar + inclusive non-regularity copy), `auth()` (distinct Registration imagery, inline `.form-error`, `passwordField`, `fieldGroup`), and `recovery()` (distinct `backgrounds/blush-mauve-veil.webp`).
- `src/i18n.js` — Added Indonesian (`id`) translations for the Welcome editorial feature highlights.
- `src/app.js` — Integrated centralized motion choreography, parallax + reveal disposal, route cross-fades, wheel step jumping (`onboard-step`), password visibility toggle (`toggle-password`), real-time password strength evaluation, inline auth field validation, button loading/success states, tone-aware `#toast`, animated top-layer `<dialog>` dismissal fallback, fixed `symptomModal()` `new Date()` bug, and clean desktop supporting nav active state.
- `src/styles.css` — Added `--motion-*` & `--ease-*` tokens, compositor animations with strict `prefers-reduced-motion` + `:root.reduce-motion` fallbacks, interactive cycle wheel styles, password toggle/strength styling, `@starting-style` modal enter/exit styles, error/success toast styles, short-laptop responsive adjustments, and `#/report` + mobile responsive fixes.
- `docs/ASSET_GENERATION_PLAN.md`, `docs/ASSET_MANIFEST.md`, `docs/QA_REPORT.md`.
