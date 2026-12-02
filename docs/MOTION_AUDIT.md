# LUNARA Motion Audit (Phase 00)

## 1. Current Motion Inventory
In `src/app.js` and `src/styles.css`, motion is currently ad-hoc rather than systemic:
- **Helper Functions in `src/app.js`**:
  - `motionAllowed()` checks `(prefers-reduced-motion: reduce)` and `!state.reduceMotion`.
  - `playMotion(element, frames, duration)` wraps `element.animate(...)` with `ease-out`.
  - `reveal(element, { x, y, duration })` translates+fades an element on explicit imperative calls (`revealOnboarding`, `updateCare`, `shiftMonth`, `selectInsight`, `closeAndUpdate`).
  - `revealInsightsCrescent()` animates `.insight-cycle-art` on initial focus render of `#/insights`.
  - `playMascot(artwork)` swaps still `lumi.webp` to `lumi-wave.gif` / `lumi-thinking.gif`.
- **CSS Transitions (`src/styles.css`)**:
  - Lines 82–94 define `.action, .icon-button, .choice` background/border `140ms ease` transitions and active press `scale(.976)` (`130ms ease-out`).
  - Lines 246–249 define `.level-option span` press `scale(.97)` (`130ms ease-out`).

## 2. Motion Gaps Identified
1. **No Centralized Motion Token Registry**:
   - Durations and easing curves are hardcoded inline (`130ms`, `140ms`, `180ms`, `210ms`, `220ms`, `240ms`, `320ms`, `480ms`) without semantic tokens aligned to interaction scale (button vs input vs hover vs card vs modal vs mobile/desktop route vs ambient).
2. **Static Page & Route Transitions**:
   - `render(focusPage)` swaps `app.innerHTML` abruptly on every hash navigation with zero page-enter/exit continuity, and active navigation pills (`.desktop-nav`, `.mobile-nav`) switch without transition feedback.
3. **Abrupt Top-Layer Modals (`<dialog>`) & Toasts**:
   - `<dialog>` opens with `showModal()` and closes with `close()` without `@starting-style` + `transition-behavior: allow-discrete` + `overlay` backdrop/panel entrance or animated close fallback.
   - `#toast` appears and disappears instantaneously via `textContent` assignment.
4. **No Welcome Entrance Choreography or Ambient Depth**:
   - Logo, headline lines, hero mask/scale, optional desktop pointer parallax, subtle slow ambient botanical/petal movement (6–10s), and staggered below-the-fold pillar reveals are completely absent.
5. **Onboarding Transitions Feel Disconnected**:
   - Only a small `10px` slide is applied on a square raster box; there is no continuous connected 4-phase orbital wheel rotation, animated progress bar, or crossfading typography.
6. **Input, Card, Disclosure & Data Visualization Transitions Missing**:
   - Inputs lack smooth focus/error/valid transition timing (`150–200ms`).
   - Cards (`.story`, `.today-log`, `.insight-card`) lack gentle hover elevation tokens.
   - BBT chart SVG path & forecast containers appear abruptly without subtle reveal timing.

## 3. Architectural & Reduced-Motion Constraints
- **No React / External Libraries Needed**: Because LUNARA is a zero-build vanilla ESM + CSS application, CSS Custom Properties + Native CSS (`@starting-style`, `allow-discrete`, keyframes) + Web Animations API (`src/motion.js`) provide full expressive choreography with zero bundle bloat.
- **No Hidden-Before-Animation Trap**: WAAPI entrance animations must animate *from* starting offsets while CSS base opacity stays `1`, so no headline or card is ever stuck invisible if JavaScript is interrupted or reduced motion is active.
- **Compositor-Only Rule**: Animate strictly `transform`, `opacity`, and `clip-path`; avoid animating layout geometry (`width`, `height`, `top`, `left`).
- **Reduced Motion Parity**:
  - Honor both `@media (prefers-reduced-motion: reduce)` and user-toggled `:root.reduce-motion` (`state.reduceMotion`).
  - Disable parallax, ambient loops, large scales, and directional slides; preserve crisp functional color/border feedback and subtle `100ms` opacity fades where helpful.
