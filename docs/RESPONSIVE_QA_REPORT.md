# LUNARA Responsive QA Report (Phase 10)

## Viewports Tested
Tested at `http://127.0.0.1:4199` across **1440×900**, **1280×720** (short laptop viewport), **1024×768**, **768×1024**, **390×844**, and **360×800**:

| Screen | Viewports Verified | Horizontal Overflow | CTA & Visual Visibility | Notes |
| --- | --- | --- | --- | --- |
| `#/welcome` | 1440×900, 1280×720, 768×1024, 390×844, 360×800 | None (`0` overflowing elements) | All CTAs, pillars, hero portrait, and compact `EN`/`ID` pills clean | Adjusted mobile `.welcome-lang` to compact `inline-flex` pills |
| `#/onboarding` | 1280×720, 360×800 | None (`minNodeLeft=36.8px`, `maxNodeRight=323.2px`) | 4-phase wheel nodes clear of `.wheel-center`; `Continue` & `Previous` visible | Responsive medallion & compact node sizing below `400px` |
| `#/register` | 1280×720, 390×844 | None | `Create account` CTA visible above the fold at 1280×720 and 390×844 | Bespoke `register-portrait.webp` portrait + inline field errors & strength bar fit cleanly |
| `#/home` | 1024×768, 390×844 | None | Mood check-in grid, cycle glance, logs, and modals fit cleanly | Verified mood save + Symptom modal open/close/save |
| `#/cycle` | 1024×768, 390×844 | None | Calendar grid & selection state crisp | Verified date selection |
| `#/insights` | 1024×768, 390×844 | None | 30-day wellness filter pills & detail cards clean | Verified filter toggle |
| `#/report` | 1024×768, 390×844 | None (fixed) | Stacked date inputs in `Report options`; unclipped metric tiles & Mood table | Fixed `Start date`/`End date` collision at 1024px and Mood table width at 390px |
| `#/settings` | 1024×768, 390×844 | None | Side-by-side form columns aligned cleanly at `align-items: end` | Verified `Reduce interface motion` persistence |

## Defects Caught & Fixed
1. **Report date-input overflow (`1024×768`) & table clipping (`390×844`)**: Stacked `.report-options .form-columns` vertically, collapsed `.report-metrics` to 2 columns below `1120px`, added `min-width: 0` across `.report-preview`/`.report-options`/`.report-detail`, and tuned `.table-scroll` compact table padding so all columns fit cleanly.
2. **Duplicate sidebar active highlight on `#/report`**: Scoped `.desktop-nav` active matching so only `Health report` highlights in desktop supporting nav while mobile bottom nav keeps `Profile` selected.
3. **Settings uneven label/control baseline**: Added `align-items: end` on `.form-columns` and `min-width: 0` on `.field`.
