# LUNARA UI/UX Audit (Phase 00)

## 1. Architecture Overview
- **Runtime**: Node.js ESM backend (`server.mjs`, `backend/*.mjs`) with encrypted SQLite (`better-sqlite3-multiple-ciphers`, `PRAGMA user_version = 7`).
- **Frontend**: Zero-build vanilla ESM (`index.html`, `src/app.js`, `src/screens.js`, `src/components.js`, `src/i18n.js`, `src/report-data.js`, `src/wellness-data.js`, `src/pregnancy-data.js`, `src/reminders.js`, `src/health-import.js`, `src/styles.css`).
- **Routing**: Hash-based router (`routeFromHash` in `src/screens.js`) supporting 22 routes (`welcome`, `login`, `register`, `recovery`, `onboarding`, `home`, `cycle`, `cycle-details`, `mood`, `symptoms`, `sleep`, `fertility`, `pregnancy`, `habits`, `insights`, `companion`, `report`, `wellness`, `profile`, `settings`, `privacy`, `partner`).
- **Brand Identity**: Product wordmark, UI copy, manifest, and visual system belong exclusively to **LUNARA** (`RITMA` is only the workspace folder name and must not appear in user-facing UI).
- **Design Tokens (`src/styles.css`)**:
  - Surfaces: `--canvas: #fff3f7`, `--paper: #fff`, `--faint: #ffe6f0`, `--line: #f1d5e2`
  - Typography: `Literata` (serif display) + `Be Vietnam Pro` (sans body/UI)
  - Accents: `--ink: #381a31`, `--subtle: #674a5e`, `--mauve: #98345e`, `--pressed: #762747`, `--blush: #f7b9d4`, `--rose: #df6e9f`, `--lavender: #efdff5`, `--sage-ink: #285b48`, `--sage-tint: #edf6f0`

## 2. UI/UX Findings
1. **Static Entry Experience (`/welcome`)**:
   - The editorial split layout has strong typography and palette cohesion, but renders completely static on initial load without line-staggered headline entrance, subtle hero image reveal/depth, ambient botanical/fabric motion, or below-the-fold editorial feature highlights.
   - Mobile hero renders full-bleed with a bottom gradient scrim, requiring careful contrast preservation for buttons and logos.
2. **Unconnected Onboarding Presentation (`/onboarding`, steps 0–3)**:
   - Uses square raster illustrations with masked edges, creating the visual impression of disconnected static slides inside an oversized circle/stage.
   - Lacks a shared connected 4-phase cycle wheel tying Menstrual, Follicular, Ovulatory, and Luteal states together with direct phase navigation and an animated progress bar.
   - Needs explicit copy that never implies every user has a regular cycle or predictable ovulation day.
3. **Asset Repetition Across Auth Flows (`/register`, `/login`, `/recovery`)**:
   - `welcome()` uses `editorial/welcome-portrait.webp` and `editorial/hero-fabric.webp` (via `brand/logo-light` on mobile overlay), while `auth()` (`#/login` and `#/register`) and `recovery()` (`#/recovery`) all reuse `editorial/hero-fabric.webp`.
   - Generating an original distinct editorial still-life portrait (`editorial/register-portrait.webp`) and ambient petal composition (`editorial/ambient-petals.webp`) resolves repetition across entry screens.
4. **Missing Registration & Form Micro-Feedback (`/register`, `/login`, `/recovery`)**:
   - Password fields have no visibility toggle (`type="password"` only).
   - No live password strength meter (minimum 10 characters enforced by backend, plus case/digit/symbol richness).
   - No inline pre-submit validation feedback on blur/input for email format, display name, or password length — users only learn of mistakes after form submission or native browser tooltip.
   - Submit buttons disable during `write()` without a visual spinner/loading indicator or success transition cue before opening the recovery code dialog.
5. **Short Laptop Viewport & Mobile Spacing Risks**:
   - `.entry-art` uses `height: min(100svh, 56rem)` alongside `.entry-copy` padding (`clamp(1.5rem, 6vw, 5.5rem)`), which can push secondary CTAs tight on 1280×720 or shorter viewports unless padding/alignment scale smoothly with viewport height.
   - On 360px mobile viewports, multi-item controls and the future onboarding wheel require strict `minmax(0, 1fr)` / flexible SVG sizing so horizontal overflow remains zero.
6. **Notification & Dialog Feedback Gaps**:
   - `#toast` renders a single generic `--pressed` pill regardless of whether the feedback is a confirmation or an error.
   - Native `<dialog>` opens and closes instantaneously without fade/scale entrance or dismissal transitions.
7. **Accessibility Baseline**:
   - Existing skip link, `:focus-visible`, ARIA pressed/current states, `role="alert"` inline errors, and strict asset `alt` discipline are strong and must be preserved alongside keyboard/screen-reader enhancements for password toggles and the interactive phase wheel.
