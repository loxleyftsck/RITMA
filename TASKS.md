# RITMA delivery tasks

## Phase 04

- [x] Build the entry flow, app shell and navigation.
- [x] Add 15 page routes, reusable controls, calendar, chart and dialogs.
- [x] Connect the assets and alt text.

## Phase 05

- [x] Register, sign in, sign out and recover an account with a rotating code.
- [x] Gate health writes on consent and persist tracking preferences.
- [x] Store period ranges, mood and journal entries, symptoms and sleep.
- [x] Cover restart persistence, isolation, session revocation and tracking validation in integration tests.
## Phase 06

- [x] Calculate observed intervals, recorded period durations and next-start estimates.
- [x] Mark estimates separately from saved records and hold estimates on unsupported history.
- [x] Show wellness summaries based on actual entries.
- [x] Preserve saved period records through the provenance migration.
## Phase 07

- [x] Add bilingual education conversations with source links and local routing.
- [x] Check urgent language and individual medical requests before routing.
- [x] Add per-message permission for authorized summaries and isolate conversation history per account.
- [x] Persist and clear chats through a versioned SQLite migration.
## Phase 08

- [x] Add report date selection and evidence-based summaries.
- [x] Add authenticated PDF and CSV attachments with journal notes off by default.
- [x] Add wellness article search, categories, detail pages and source links.
## Phase 09

- [x] Add account export, deletion, consent history and controls.
- [x] Add encrypted storage, backup and restore tooling, security headers, TLS configuration and audit events.
- [x] Verify access isolation and protected operations with synthetic accounts.
- [ ] Configure production infrastructure and complete the operator's Indonesia PDP review before launch.

## Phase 10

- [x] Verify the primary browser and API flows in the isolated Windows QA environment.
- [x] Review desktop and mobile layouts, visual states, and selected accessibility checks.
- [x] Fix and retest control contrast and AI Care cycle-phase answers.
- [x] Record integration, database, security, and performance results in docs/QA_REPORT.md.

## Phase 11

- [x] Prepare production configuration, deployment and recovery documentation, and user and developer guides.
- [x] Add readiness, private request logging, HTTPS smoke and static response revalidation.
- [x] Verify a clean install, encrypted migration and backup restoration in the local production-mode rehearsal.
- [ ] Verify chosen infrastructure and operational controls and record launch approval on the real target.

## Mobile visual polish

- [x] Review the [goal, asset inventory and mobile backlog](docs/MOBILE_VISUAL_TASKS.md).
- [x] Integrate and verify mobile polish tasks MV-01 through MV-07 in the local preview.

## Insights redesign

### First release

- [x] **INS-01 — Cycle summary and selectable timeline.** Update `src/screens.js`, `src/app.js`, and `src/styles.css` on `#/insights`. Make the median interval the primary figure and show the median duration separately. Replace the tall bars with selectable points for the most recent observed intervals. Select the latest interval by default and show its start date, end date, and length. Keep all recorded intervals available under **View all dates**. Preserve the empty state for fewer than two logged starts and show missing medians as unavailable. The cycle demo should show the 28–29-day range and the selected 17 Oct–15 Nov interval as 29 days.
- [x] **INS-02 — Thirty-day wellness calendar and selected-day details.** Use the current wellness date window and the account's saved mood, symptom, and sleep records. Add **Mood**, **Symptoms**, and **Sleep** filters that change the markers while keeping the selected date. Initially select the latest date with a mood entry in the window, or the last date of the window if none exists. Show that day's mood, symptom names and severities, and sleep duration and quality where recorded. Distinguish dates without a record and keep recorded zero values intact. Reuse the existing Insights empty and paused-consent behavior.
- [x] **INS-03 — Verify the Insights redesign.** Run `npm test`. In an isolated browser preview, check the populated, empty, partial, and paused-consent states with synthetic data. Verify mouse, touch, and keyboard selection, visible focus, accessible selected states, and a day with multiple symptoms. Check 320 px, 390 px, and desktop widths for overflow and confirm the selected detail updates without jumping the page. Record the results in [the QA report](docs/QA_REPORT.md).

### Follow-up tasks

- [x] **INS-04 — Contextual Ask Lumi shortcut.** Offer a topic-level shortcut when a selected day has a relevant entry. Open an editable educational question in AI Care. Leave the per-message saved-record summary unchecked and require the user to send the draft.
- [x] **INS-05 — Open the Health Report from Insights.** Add an **Open health report** action that takes the user to the existing report preview. Keep date review, journal-note consent, and PDF/CSV export in the report flow.

Product references [Flo cycle history](https://help.flo.health/hc/en-us/articles/4407228784276-Analyzing-your-cycles-and-symptoms) and [Flo symptom calendar](https://help.flo.health/hc/en-us/articles/4406826542740-Logging-your-symptoms).

## Phase 12 (Flo parity & experience upgrade)

- [x] Add estimated cycle phase calculation (menstrual, follicular, fertile/ovulation planning window, luteal) with clear non-contraceptive disclaimers in `backend/cycle-intelligence.mjs` and tests in `test/intelligence.test.js`.
- [x] Add fertility & body-signal logging (BBT, cervical mucus, LH ovulation test, flow intensity) via a numbered SQLite migration in `backend/db.mjs`, API endpoints in `backend/api.mjs`, and privacy-scoped export/delete support.
- [x] Add life-stage goal modes (Cycle Tracking, Trying to Conceive / TTC, Pregnancy) in onboarding/preferences and adapt Today/Cycle views dynamically per mode and cycle phase.
- [x] Upgrade Today dashboard with a phase-aware daily insight card, a daily well-being summary score (sleep, mood, energy, stress, cycle phase), and quick one-tap check-in prompts.
- [x] Expand symptom & mood tracking variables (physical, skin, digestive, discharge, activity) and reflect them in `Insights` patterns and `Health Report` PDF/CSV exports.
- [x] Upgrade AI Care (Lumi) with phase- and goal-aware follow-up suggestions and expand the sourced Wellness Library beyond 9 articles (covering TTC, ovulation signals, PMS, and perimenopause).
- [x] Add a read-only Partner Share summary view/export (opt-in, consent-gated, revocable token) and PWA manifest + service worker + local reminder scheduling so LUNARA works like a mobile app.
- [x] Run `npm test`, verify all routes/assets and browser QA with synthetic accounts on a separate `LUNARA_DB` and `PORT`, and record results in `docs/QA_REPORT.md`.

## Phase 13 (BBT chart, localization, pregnancy & reminders)

- [x] Add an interactive SVG **BBT curve chart** on `#/fertility` showing daily basal body temperature points, 30-day trend, and ovulation/fertile window overlay when available.
- [x] Add **Perimenopause** as a fourth `goal_mode` (`cycle | ttc | pregnancy | perimenopause`) via numbered SQLite migration `PRAGMA user_version=6` in `backend/db.mjs`, plus **weekly pregnancy milestone checklists** (persisted per account) and perimenopause-adapted insights.
- [x] Add **UI localization (EN / ID)** toggle in Settings & Welcome/Header (`src/i18n.js` + `src/screens.js`) covering navigation, Home, Cycle, Fertility, Insights, and Settings in Bahasa Indonesia & English.
- [x] Wire up **active local reminder notifications** using `users.reminder_time`, Notification API permission opt-in in Settings, and scheduled reminder checks while the app/PWA is active.
- [x] Add **Wearable / Health CSV & JSON import** (opt-in, consent-gated, preview-before-save) for sleep duration and BBT entries on `#/settings` or `#/privacy`.
- [x] Add unit, integration, and screen tests for Phase 13 features, run `npm test`, verify in browser QA with synthetic accounts on a separate `LUNARA_DB` and `PORT`, and record results in `docs/QA_REPORT.md`.

## Phase 14 (Competitor parity: correlations, contraception, habits & quick-lock)

- [x] Add SQLite migration v7 (`contraception_method`, `hormonal_no_bleed`, `pin_hash`, `daily_habits`, `medication_logs`, `kick_logs`) in `backend/db.mjs` and update migration/encryption tests.
- [x] Add symptom–phase correlations, cycle irregularity flags, hormonal suppression mode, perimenopause 30-day trend, and habits summary in `backend/cycle-intelligence.mjs`.
- [x] Add consent-gated APIs (`/api/habits`, `/api/medication`, `/api/kicks`) and password-protected PIN Quick-Lock APIs (`/api/security/pin`, `/api/security/pin/verify`) in `backend/api.mjs`, plus report sections in `src/report-data.js`.
- [x] Add `#/habits` screen (hydration, weight, intimacy, custom tags, contraception & medication log), Home shortcut, and Settings contraception/hormonal controls.
- [x] Add interactive fetal kick counter on `#/pregnancy`, Insights correlation/flag/perimenopause/habits cards, and PIN Quick-Lock overlay in `src/screens.js`, `src/app.js`, and `src/styles.css`.
- [x] Complete Bahasa Indonesia (`id`) localization across Mood, Symptoms, Sleep, Report, Wellness, Privacy, Habits, Pregnancy, and toasts in `src/i18n.js`, `src/screens.js`, and `src/app.js`.
- [x] Add Phase 14 unit/integration/screen tests, run `npm test`, verify in isolated browser QA (`PORT=4199`, temp `LUNARA_DB`), record in `docs/QA_REPORT.md`, and push to `origin/main`.
