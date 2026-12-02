# LUNARA Motion QA Report (Phase 10)

## Scope
Verified centralized motion tokens (`src/motion.js`, `src/styles.css`), entrance/exit choreography, interactive transitions, reduced-motion compliance, and compositor performance across desktop and mobile viewports using synthetic account `qa-motion@example.test` on an isolated temporary SQLite database (`PORT=4199`).

## Verified Motion Systems
1. **Token Range Compliance (`test/motion.test.js`)**:
   - Button feedback: `130ms` (`100–150ms`)
   - Input feedback: `175ms` (`150–200ms`)
   - Hover transitions: `165ms` (`150–180ms`)
   - Card & Modal transitions: `250ms` (`220–280ms`)
   - Desktop route transition: `190ms` (`160–220ms`)
   - Mobile route transition: `300ms` (`280–350ms`)
   - Ambient drift & breathing layers: `7.5s` / `9.8s` (`6–10s`)
2. **Welcome Choreography (`#/welcome`)**:
   - Staggered serif headline lines, fade-up brand logo and CTAs, smooth hero scale/clip reveal, dual-layer ambient petal/veil motion on desktop, bounded pointer parallax (±6px, `requestAnimationFrame`), and scroll-triggered `IntersectionObserver` pillar reveals.
   - Base CSS keeps elements visible (`opacity: 1`) so content never remains trapped hidden if animations settle early or reduced motion is enabled.
3. **Interactive 4-Phase Onboarding Wheel (`#/onboarding`)**:
   - Orbital indicator rotates smoothly between Menstrual (`0deg`), Follicular (`90deg`), Ovulatory (`180deg`), and Luteal (`270deg`); directional slide transitions play forward on Continue/forward-node click and reverse on Previous/back-node click; progress bar scales cleanly on GPU (`transform: scaleX`).
4. **Top-Layer Dialogs & Tone-Aware Toasts**:
   - `<dialog>` and `dialog::backdrop` animate cleanly via `@starting-style`, `transition-behavior: allow-discrete`, `overlay`, and `[data-closing]` fallback without instant pop-out.
   - `#toast` slides and fades gently with distinct `[data-tone="success"]` and `[data-tone="error"]` contrast styles.
5. **Reduced Motion Parity**:
   - Checked `Reduce interface motion` (`name="motion"`) in `#/settings` and confirmed `<html class="reduce-motion">` persisted across `#/insights`, `#/report`, `#/home`, `#/cycle`, and `#/settings` — ambient loops, parallax, and directional scales disabled while focus, loading text, active states, and short opacity transitions remain intact.
6. **Bug Found & Resolved During QA**:
   - Fixed `Uncaught ReferenceError: now is not defined` inside `symptomModal()` (`src/app.js`) triggered by opening `Log symptom` on `#/home`; re-verified dialog open, close (`close-dialog`), and symptom submission with 0 console errors.
