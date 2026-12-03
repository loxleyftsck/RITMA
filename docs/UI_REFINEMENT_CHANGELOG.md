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

## 3D Clay-Pastel Illustration & Mobile Card Refresh
- Replaced realistic portraits and hand photography in `editorial/welcome-portrait.webp`, `editorial/hero-fabric.webp`, `editorial/register-portrait.webp`, `onboarding/self-care.webp`, and `wellness/self-care.webp` with unified 3D soft-clay pastel character and mood-companion illustrations.
- Redesigned mobile `#/welcome` (`<= 670px`) to feature the bright animated character in the upper hero card rising into a rounded ivory sheet with plum `brand/logo-primary.svg`, high-contrast dark ink typography, and centered compact `EN`/`ID` pills.
- Added hormone-to-mood cue pills (`.phase-mood-cue`) on all 4 Onboarding cycle steps connecting hormone shifts clearly to mood and energy feelings.
- Refined `fadeUp()` and `fadeThrough()` in `src/motion.js` so animated entrances never start at hidden `opacity: 0`.

## Onboarding Cycle Wheel 3D Upgrade & Arrow Order Fix
- Replaced `cycle/menstrual.webp`, `cycle/follicular.webp`, `cycle/ovulatory.webp`, and `cycle/luteal.webp` with cohesive 3D clay-pastel companion scenes and updated `public/assets/catalog.json`, `docs/ASSET_MANIFEST.md`, and `docs/ASSET_QA_REPORT.md`.
- Upgraded `.wheel-center` and `.wheel-phase-tag` in `src/styles.css` to a full-bleed circular medallion with a frosted bottom pill badge (removing square cutouts and mobile reverse-order overrides).
- Fixed directional icon ordering in `link()` and `button()` in `src/components.js` (`<- Back`, `Continue ->`).

## Typography System Upgrade (`Fraunces` + `Plus Jakarta Sans`)
- Bundled local SIL OFL variable `.woff2` files (`fraunces-latin.woff2` with `SOFT=100, WONK=0` and `plus-jakarta-sans-latin.woff2`) in `public/assets/fonts/` and removed legacy `Literata` and `Be Vietnam Pro` files.
- Updated `index.html`, `src/styles.css`, and `test/screens.test.js` with font preloads, `@font-face` rules, tabular numerals across calendar/chart/report metrics, and Practical Typography article measure (`65ch`, line-height `1.65`).

## Cute Pastel Bento Today Dashboard (`#/home`)
- Rebalanced `#/home` into paired `.home-col--left` and `.home-col--right` columns eliminating the vertical void beneath `Your cycle` while keeping responsive mobile unwrap (`display: contents`) and `1..6` card ordering.
- Unified `Daily check-in` into a single 5-column pastel mood squircle row, styled greeting in Fraunces (`SOFT=100`) under `.home-date-pill`, added `.cycle-phase-pill`, paired a dynamic 3D phase companion avatar inside `Daily insight`, framed Lumi in `.care-avatar-halo`, and matched the 2×2 `Daily logs` tiles with pastel `.today-log-badge` medallions.

## Cycle Calendar Bento Redesign (`#/cycle`)
- **Continuous range capsules (`src/screens.js`, `src/styles.css`):** Connected consecutive logged bleeding days, estimated period windows, and estimated fertile windows across Monday–Sunday rows with `range-start`, `range-mid`, `range-end`, and `range-single` capsule geometry, pairing solid/dashed/dotted encoding with a distinct mauve circle Today badge (`aria-current="date"`).
- **Interactive layers, `Today` jump & keyboard navigation (`src/app.js`, `src/screens.js`):** Added `All` / `Cycle` / `Mood` segmented layer pills (rendering up to 3 bounded micro-signals or focused mini 3D mood artwork from `mood/*.webp`), a `Today` month-reset control, arrow/Home/End keyboard grid navigation, and Indonesian translations (`src/i18n.js`).
- **Live Day Inspector & visual Cycle History bars:** Paired the calendar in `.cycle-bento` with `[data-cycle-inspector]` (showing real mood, energy/stress, symptom chips, sleep, BBT/mucus/LH, and date-prefilled quick-log buttons) plus proportional horizontal pastel cycle vs. bleed comparison bars (`ul.cycle-bars`).

## Competitive Insights Storytelling Hub (`#/insights`)
- **Pattern & Story Engine (`backend/cycle-intelligence.mjs`):** Computed cycle rhythm consistency (`steady` / `moderate` / `varying`), per-phase `dominantMood`, interactive symptom & mood `detective[]` distribution matrix, and deterministic `stories[]` derived strictly from saved user records.
- **Data Storytelling & Interactive Analytics (`src/screens.js`, `src/app.js`, `src/styles.css`, `src/i18n.js`):** Added **Your body stories** cards, inline SVG cycle rhythm curve with `21–35d` reference band, **Symptom & mood detective** interactive phase distribution bars, 4-phase pastel correlation Bento cards (3D phase avatar, dominant mood chip, Energy/Stress/Sleep bars, symptom chips), and **Doctor visit prep** with `#/report` + Lumi visit-prep prompt (`visit`) + local encryption trust banner in EN/ID.

## Phase-Adaptive Companion Hero & Instant Mood Dock (`#/home`)
- **4-Phase Adaptive Palette & Progress Hero (`src/screens.js`, `src/styles.css`, `src/i18n.js`):** Added dynamic `[data-phase]` color palettes (blush rose, dreamy lavender, mint sage, warm peach) paired with an SVG `.cycle-progress-svg` ring framing the circular 3D phase companion, supportive phase whispers, empathetic mood-validation micro-copy under logged mood chips, and a compact mobile-first Hero height so both `+ Log period` and the 5-mood `Daily check-in` dock sit comfortably above the fold at `390×844`.

## Color Science Upgrade, Comfort Themes & Quick Privacy Blur
- **Warm Linen Default + 3 Comfort Themes (`src/styles.css`, `src/app.js`, `src/screens.js`, `index.html`):** Moved the default `:root` canvas from milk-pink to Warm Linen Ivory (`#fcf9f6`) and added **Botanical Sage** (`data-theme="sage"`) and **Warm Night · Migraine-Safe** (`data-theme="night"`, espresso-plum `#1b161a` + cream `#f2eae5` + `brand/logo-dark.svg`) selectable from the header or Settings swatches.
- **Anti-Shoulder-Surfing Privacy Blur & CVD Polish (`src/app.js`, `src/screens.js`, `src/i18n.js`, `src/styles.css`):** Added header/Settings `toggle-discreet` (`data-discreet="true"`) blurring sensitive metrics and notes with hover-peek support, plus `spark`/`alert`/`moon` icons inside Insights phase meters in EN/ID.

## 3D Clay-Pastel Asset Refresh, PWA Icon & Duotone Navigation
- **Daily Logs & Fertility Modal (`src/screens.js`, `src/app.js`, `public/assets/catalog.json`):** Added transparent 3D `editorial/today-fertility.webp` and `editorial/today-habits.webp` tiles so all four `Daily logs` Bento tiles share one soft-clay aesthetic, wired `editorial/today-fertility` into `fertilityModal()`, and updated catalog count to `51` entries.
- **Transparent Empty States, App Icon & Wellness Dioramas (`public/assets/`, `public/manifest.json`):** Replaced all 5 `empty-states/*.webp` cutouts (`512×512` RGBA tested clean on Warm Night `#241e23`), upgraded `icons/app-icon.png` (`1024×1024` pearl crescent & leaf) + `#fcf9f6` manifest colors, and refreshed `wellness/sleep-recovery.webp` & `wellness/education.webp` (`wellness/relaxation`, `breathing`, and `journaling` kept intact pending ~5h ImageGen quota reset).
- **Duotone Active Tab Styling (`src/styles.css`):** Added `fill: color-mix(in srgb, var(--mauve) 22%, transparent)` and `stroke-width: 2` on active `.desktop-nav` and `.mobile-nav` `.icon` glyphs.

## Mobile QC Polish & Warm Night Parity (`360×800` & `390×844`)
- **Warm Night Theme Completion (`src/styles.css`):** Added `html[data-theme="night"]` overrides for `.workspace[data-screen="insights"]` variables (`--insight-paper`, `--insight-blush`, `--insight-plum`), `.insight-timeline button[aria-pressed="true"]`, `.insight-filters button[aria-pressed="true"]`, `.insight-cycle-length`, `.report-preview`, `.report-dial`, `.profile-avatar`, `.welcome-art` / `.welcome-art::after`, and mobile `.onboarding-intro`.
- **Single-Row `360px` Header, Tap Targets & Opaque Modals (`src/styles.css`, `src/motion.js`):** Tightened `.app-header` spacing at `<= 400px` (`flex-wrap: nowrap`, `gap: .16rem`, compact logo) with `44×44px` `.header-actions .icon-button` targets fitting on a single `55.2px` row at `360px`; raised mobile `.layer-pill` and `.tag-chips .action` to `min-height: 44px`; kept `<dialog>` solid opaque (`isolation: isolate`, `@starting-style` / `scaleTransition` starting opacity `0.94–0.96`).
- **Indonesian Home Localization (`src/screens.js`, `src/i18n.js`):** Localized `estimateReasons` in `cycleAtAGlance()`, mood `logged` status, and Daily logs unit/empty tokens (`entry today`, `entries today`, `h`, `min`, `gl`, `med`).

## Lumi AI Care Chatbot Redesign (`#/companion`)
- **Companion Sanctuary & Contextual Conversations (`src/screens.js`, `src/app.js`, `src/i18n.js`, `test/screens.test.js`):** Upgraded `#/companion` with a `Private · On-device` trust + cycle-phase header card, haloed Lumi welcome sanctuary with 4 Pastel Bento starter cards (`carePromptMeta`, localized `EN`/`ID`), semantic reply cards (`.care-boundary`, `.care-urgent`, `.care-kind-pill`, 1-tap `Copy`), contextual `[data-care-followup]` chips + topic in-app action links (`careFollowUps`), animated `.care-typing-dots` waiting bubble, and an auto-growing floating pill `.care-composer` with visible `Include my summary` opt-in pill & `EN`/`ID` switcher.
- **Full Theme & Mobile Support (`src/styles.css`):** Styled all new `.care-*` components across **Blush Linen**, **Botanical Sage**, and **Warm Night**, stacked starter cards cleanly below `520px`, ensured `>= 44px` mobile tap targets and clean composer clearance above `.mobile-nav`.

## Animated Lumi GIF Suite & Question-Triggered Motion
- **Transparent Elastic GIFs (`public/assets/care/`, `public/assets/catalog.json`):** Synthesized `care/lumi-listening.gif` (`256×256`), `care/lumi-thinking.gif` (`192×192`), and `care/lumi-wave.gif` (`256×256`) with elastic head-tilt/ear-perk/hop motion and floating sparkles/moon overlays from `care/lumi.webp` (`52` catalog entries total; ImageGen base regeneration deferred by temporary ~4h 429 quota).
- **Question-Triggered Mascot State Machine (`src/screens.js`, `src/app.js`, `src/styles.css`, `test/screens.test.js`):** Added `setLumiMood()` and `pulseLumiListening()` so Lumi switches to `lumi-listening.gif` + pulsing halo aura (`.is-listening`) when typing or picking a prompt/follow-up chip, switches to `lumi-thinking.gif` (`650ms` minimum beat) on submit, waves (`lumi-wave.gif`) when a reply arrives, and respects `prefers-reduced-motion` / `.reduce-motion`.

## KOMPE 1–3 Competitive Parity Upgrades (`#/onboarding`, `#/insights`, `#/partner`, `#/wellness`, `#/mood`, `#/settings`)
- **Offline PWA & Progressive Irregular-Aware Onboarding (`public/sw.js`, `backend/db.mjs`, `backend/cycle-intelligence.mjs`, `backend/api.mjs`, `src/screens.js`, `src/app.js`, `src/styles.css`):** Expanded `lunara-shell-v3` service worker precache across all 19 shell modules/styles/fonts (bypassing `/api/` and `/healthz`), migrated SQLite schema to `v8` (`irregular_mode`), collapsed optional onboarding inputs inside `<details class="setup-optional">`, suppressed unjustified countdowns when `irregularMode` is enabled, and added `Discreet app camouflage` (`Daily Notes`) in `#/settings`.
- **PMDD/PCOS Symptom Expansion & Partner Care Card (`backend/api.mjs`, `backend/cycle-intelligence.mjs`, `src/screens.js`, `src/styles.css`):** Added `Brain Fog`, `Sensory Overload`, `Irritability`, `Cystic Acne`, and `Sugar Cravings`; added deterministic `lutealShift` **PMDD & Luteal Pattern** card in `#/insights` linking to `#/report`; transformed `#/partner` into a 3D illustrated **Partner Care Card** (`partner-care-card` + actionable phase `partner-tips-box`) while keeping private symptoms, moods, and journals hidden.
- **4-7-8 Breathing Ritual, Secondary Indonesian UI & `#/mood` Warm Night Fix (`src/screens.js`, `src/app.js`, `src/i18n.js`, `src/styles.css`):** Added interactive 4-7-8 calm breathing orb & timer (`breathing-ritual`, `.breathing-orb.is-inhale/.is-hold/.is-exhale`, reduced-motion safe) in `#/wellness`; extended Indonesian (`ID`) localization across secondary screens (`#/onboarding`, `#/mood`, `#/symptoms`, `#/report`, `#/partner`, `#/wellness`, `#/settings`); fixed `#/mood` Warm Night `.level-options .level-option input:checked + span` specificity and added dark `.mood-portrait-art` radial backdrop.
