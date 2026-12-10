import { button, empty, escapeHtml, field, fieldGroup, heading, icon, link, passwordField } from './components.js';
import { CYCLE_SYNC_PHASES, getCycleSyncPlan, resolveSyncPhase } from './cycle-sync-data.js';
import { languageOf, t } from './i18n.js';
import { moodAssetSlug, normalizeSpiritMood, renderLumiRig, renderMoodCompanion, renderSpiritRig } from './mood-companion.js';
import { getSymptomMeta, renderSymptomIcon, renderSymptomPreview } from './symptom-visuals.js';
import { projectCycleForecasts } from './period-picker.js';
import { renderWrappedEntryCard } from './lunar-wrapped.js';
import { pregnancyChecklist } from './pregnancy-data.js';
import { buildReport, defaultReportRange, reportSections } from './report-data.js';
import { articles, categories, findArticles, localizeArticle } from './wellness-data.js';
import { renderWellnessRatingCard } from './wellness-ratings.js';

export const primaryNav = [
  ['home', 'Home', 'home'], ['cycle', 'Cycle', 'cycle'], ['insights', 'Insights', 'insights'],
  ['companion', 'AI Care', 'care'], ['profile', 'Profile', 'user'],
];
export const routes = new Set([
  'welcome', 'login', 'register', 'recovery', 'onboarding', 'home', 'cycle', 'cycle-details',
  'mood', 'symptoms', 'sleep', 'fertility', 'pregnancy', 'habits', 'insights', 'companion', 'report', 'wellness',
  'profile', 'settings', 'privacy', 'partner',
]);
export const phases = [
  ['menstrual', 'Menstrual', 'Period days and cycle history.'],
  ['follicular', 'Follicular', 'The phase leading up to ovulation.'],
  ['ovulatory', 'Ovulatory', 'A phase that may occur around ovulation.'],
  ['luteal', 'Luteal', 'The phase after ovulation, when it occurs.'],
];
export const moods = ['Radiant', 'Calm', 'Tender', 'Tired', 'Low'];
export const symptoms = [
  'Cramps', 'Headache', 'Bloating', 'Acne', 'Fatigue',
  'Backache', 'Breast Tenderness', 'Nausea', 'Cravings', 'Spotting', 'Digestive Shift', 'Exercise', 'Discharge',
  'Hot Flashes', 'Night Sweats',
  'Brain Fog', 'Sensory Overload', 'Irritability', 'Cystic Acne', 'Sugar Cravings',
  'Other',
];
export const goalModes = [
  ['cycle', 'Cycle tracking'],
  ['ttc', 'Trying to conceive (TTC)'],
  ['pregnancy', 'Track pregnancy'],
  ['perimenopause', 'Perimenopause'],
];
export const mucusTypes = ['Dry', 'Sticky', 'Creamy', 'Watery', 'Egg-white'];
export const lhLevels = ['Negative', 'High', 'Peak'];
export const flowLevels = ['Spotting', 'Light', 'Medium', 'Heavy'];
export const contraceptionMethods = [
  ['none', 'None'],
  ['pill', 'Pill'],
  ['patch', 'Patch'],
  ['ring', 'Vaginal ring'],
  ['injection', 'Injection'],
  ['iud', 'IUD'],
  ['implant', 'Implant'],
  ['condom', 'Condom'],
];
export const intimacyValues = [
  ['protected', 'Protected'],
  ['unprotected', 'Unprotected'],
  ['none', 'None'],
];
export const medCategories = [
  ['contraception', 'Contraception'],
  ['supplement', 'Supplement'],
  ['pain', 'Pain relief'],
  ['other', 'Other'],
];
export const presetTags = ['Caffeine', 'Workout', 'Travel', 'Alcohol', 'Stressful day', 'Well hydrated'];
const steps = [
  ['menstrual', 'Menstrual', 'Meet your rhythm.', 'Track bleeding days and personal context in one calm space. Every cycle moves at its own pace, regular or changing.', 'Hormone reset · Rest & gentle care'],
  ['follicular', 'Follicular', 'Make room for how you feel.', 'Check in with mood, energy, and rest across changing weeks, without assuming a fixed monthly schedule.', 'Rising estrogen · Fresh energy & clarity'],
  ['ovulatory', 'Ovulatory', 'Reflect on your own patterns.', 'Explore body signals and observations over time. LUNARA never assumes ovulation occurs on a set calendar day.', 'Peak shift · Social & expressive mood'],
  ['luteal', 'Luteal', 'Move at your own pace.', 'Choose what you want to record, adjust or pause anytime, and keep your health records private on this device.', 'Progesterone wave · Cozy wind-down & self-kindness'],
];

export function routeFromHash(hash) {
  const [, candidate = '', query = ''] = /^#\/([^?]+)(?:\?(.*))?$/.exec(hash) ?? [];
  return { name: routes.has(candidate) ? candidate : 'welcome', query: new URLSearchParams(query) };
}

export function monthDays(year, month) {
  const first = new Date(year, month, 1);
  const blanks = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array(blanks).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
}

export function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

const dateLabels = {
  en: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
};
const shortDates = {
  en: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
};
const dateLabel = dateLabels.en;
const shortDate = shortDates.en;
const metricNumbers = {
  en: new Intl.NumberFormat('en', { maximumFractionDigits: 1 }),
  id: new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }),
};
const formatDate = (day, format = dateLabel, lang = 'en') => {
  const effectiveLang = typeof format === 'string' ? format : lang;
  const resolvedFmt = typeof format === 'string'
    ? (effectiveLang === 'id' ? dateLabels.id : dateLabels.en)
    : effectiveLang === 'id'
      ? (format === shortDates.en ? shortDates.id : dateLabels.id)
      : format;
  return resolvedFmt.format(new Date(day + 'T00:00:00Z'));
};
const formatMetric = (value, lang = 'en') => (lang === 'id' ? metricNumbers.id : metricNumbers.en).format(value);
const quantity = (count, singular, plural = singular + 's', lang = 'en') => {
  if (lang === 'id') return `${count} ${t(count === 1 ? singular : plural, 'id')}`;
  return `${count} ${count === 1 ? singular : plural}`;
};
const completeRange = range => range.end !== null && range.source !== 'start-only' && (range.source !== 'legacy' || range.start !== range.end);

const estimateReasons = {
  'insufficient-history': 'Save four period starts to provide at least three observed intervals.',
  'open-period': 'Add the end date of the open period before estimating the next start.',
  'variable-history': 'The recent intervals vary too much to give a useful date window.',
  'outside-horizon': 'Recent intervals exceed the estimator’s planning horizon. Review your recorded starts.',
  'review-history': 'Review the dates in your period history before estimating the next start.',
  'expired-window': 'The previous estimate window has passed. Add the next period when it occurs.',
  'hormonal-suppression': 'Forecasts are paused while hormonal no-bleed tracking is enabled.',
  'irregular-mode': 'Irregular / PCOS mode is active — countdown estimates are hidden so you can focus on your own patterns.',
};

function periodEstimate(analysis, detail = false, lang = 'en') {
  const next = analysis?.cycle.next;
  if (!next || next.status !== 'estimated') {
    return `<div class="estimate"><h2>${t('Next period estimate', lang)}</h2><p>${t(estimateReasons[next?.status] ?? estimateReasons['insufficient-history'], lang)}</p></div>`;
  }
  const initialBasis = next.basis === 'declared-cycle';
  const badgeLabel = t(initialBasis ? 'Initial estimate' : 'Estimate', lang);
  const detailCopy = initialBasis
    ? (lang === 'id'
        ? `Perkiraan awal berdasarkan panjang siklus pilihan Anda (${next.cycleLengthUsed} hari) — otomatis menyesuaikan setelah 3 siklus tercatat. Kesuburan dan ovulasi tetap tidak ditentukan.`
        : `Initial estimate from your chosen cycle length (${next.cycleLengthUsed} days) — automatically refines after 3 logged intervals. Fertility and ovulation remain undetermined.`)
    : `${t('Based on', lang)} ${next.intervalsUsed} ${t('recent intervals between logged starts. Unlogged periods can affect the estimate. Fertility and ovulation remain undetermined.', lang)}`;
  return `<div class="estimate"><div class="section-top"><h2>${t('Next period start', lang)}</h2><span class="estimate-tag">${badgeLabel}</span></div>
    <p class="estimate-date"><time datetime="${next.date}">${formatDate(next.date, dateLabel, lang)}</time></p>
    <p>${t('Estimated window', lang)} ${formatDate(next.from, dateLabel, lang)} – ${formatDate(next.to, dateLabel, lang)}</p>
    ${detail ? `<p>${detailCopy}</p>` : ''}
  </div>`;
}

function phaseLabel(analysis, lang = 'en') {
  if (analysis?.goalMode === 'pregnancy' && analysis?.pregnancy) {
    return `${t('Week', lang)} ${analysis.pregnancy.weeks} · ${t('Day', lang)} ${analysis.pregnancy.days} (Trimester ${analysis.pregnancy.trimester})`;
  }
  if (analysis?.cycle.phaseToday === 'recorded-menstrual-day') return t('Menstrual day recorded today', lang);
  if (analysis?.cycle.phaseToday === 'estimated-menstrual-start') return t('Today falls in the estimated start window', lang);
  const est = analysis?.cycle?.estimatedPhase?.phase;
  if (est === 'follicular') return t('Estimated follicular phase (planning only)', lang);
  if (est === 'fertile') return t('Estimated fertile planning window', lang);
  if (est === 'luteal') return t('Estimated luteal phase (planning only)', lang);
  return t('Current phase undetermined', lang);
}

function dailyInsightCopy(analysis, lang = 'en') {
  if (analysis?.goalMode === 'pregnancy' && analysis?.pregnancy) {
    return lang === 'id'
      ? `Pelacakan kehamilan: Minggu ${analysis.pregnancy.weeks} + ${analysis.pregnancy.days} hari (HPL ${formatDate(analysis.pregnancy.dueDate, dateLabel, lang)}).`
      : `Pregnancy tracking: Week ${analysis.pregnancy.weeks} + ${analysis.pregnancy.days} days (estimated due date ${formatDate(analysis.pregnancy.dueDate, dateLabel, lang)}).`;
  }
  if (analysis?.goalMode === 'perimenopause') {
    return t('Perimenopause: cycle intervals can shift. Logging start dates, flow, sleep, hot flashes, and night sweats builds a clear timeline for your clinician.', lang);
  }
  const phase = analysis?.cycle?.estimatedPhase?.phase;
  if (phase === 'menstrual') return t('Menstrual phase: prioritize rest, warmth, and hydration; log flow and cramps if helpful.', lang);
  if (phase === 'follicular') return t('Follicular phase: energy often rises after bleeding ends. Good time to note sleep and activity.', lang);
  if (phase === 'fertile') {
    return analysis?.goalMode === 'ttc'
      ? t('Estimated fertile window: log BBT, cervical mucus, or LH test strips for clearer personal patterns.', lang)
      : t('Estimated fertile planning window based on your saved cycle dates (not for contraception).', lang);
  }
  if (phase === 'luteal') return t('Luteal phase: watch for energy shifts, bloating, or tender moods and check in daily.', lang);
  return t('Log your period starts, mood, and sleep to unlock phase-aware daily insights.', lang);
}

function emergencyHelp(lang) {
  return `<details class="medical-help">
    <summary>${t('Urgent medical help', lang)}</summary>
    <p>${t('If you need urgent medical help, call your local emergency number or go to the nearest emergency department. You can get help without using this chat.', lang)}</p>
    <p>${t('In Indonesia, call', lang)} <a href="tel:119">119</a> · <a href="https://kemkes.go.id/id/layanan/psc-119" target="_blank" rel="noopener noreferrer">PSC 119 · Kemenkes</a></p>
  </details>`;
}

function welcome(image, state) {
  const lang = languageOf(state);
  const logoAsset = state?.theme === 'night' ? 'brand/logo-dark' : 'brand/logo-primary';
  const pillars = [
    ['cycle', t('Private cycle clarity', lang), t('Log period dates, cycle notes, and body signals in your LUNARA account.', lang)],
    ['heart', t('Mood & body context', lang), t('Record daily check-ins, energy, stress, sleep, and symptoms at a pace that feels supportive.', lang)],
    ['care', t('Honest science guidance', lang), t('Forecast windows appear only when saved intervals support them, alongside Lumi AI Care education.', lang)],
  ];
  return `<div class="welcome"><div class="welcome-inner" data-welcome-stage>
    <div class="welcome-copy">
      <div class="welcome-brand">${image(logoAsset, { className: 'welcome-logo', eager: true })}</div>
      <div class="welcome-message">
        <h1 id="page-title" tabindex="-1"><span class="headline-line">${t('Understand your body.', lang)}</span> <span class="headline-line">${t('Own your rhythm.', lang)}</span></h1>
        ${image(logoAsset, { className: 'welcome-mobile-logo', eager: true })}
        <p class="welcome-lead">${t('A space for cycle awareness, check-ins and everyday care.', lang)}</p>
        <div class="actions welcome-ctas">${link('onboarding', t('Get started', lang), { style: 'primary', glyph: 'right' })}${link('login', t('Sign in', lang), { style: 'secondary' })}</div>
        ${emergencyHelp(lang)}
        <div class="actions welcome-lang" role="group" aria-label="Language"><button type="button" class="action ${lang === 'en' ? 'primary' : 'secondary'}" data-action="set-language" data-language="en">EN</button><button type="button" class="action ${lang === 'id' ? 'primary' : 'secondary'}" data-action="set-language" data-language="id">ID</button></div>
      </div>
    </div>
    <div class="welcome-art">
      <div class="welcome-ambient" aria-hidden="true">
        <div class="welcome-ambient-layer welcome-ambient-layer--a">${image('editorial/ambient-petals', { eager: false, decorative: true })}</div>
        <div class="welcome-ambient-layer welcome-ambient-layer--b"></div>
      </div>
      <div class="welcome-hero-frame" data-hero-parallax>${image('editorial/welcome-portrait', { eager: true })}</div>
    </div>
  </div>
  <section class="welcome-pillars" aria-label="${escapeHtml(t('Highlights', lang))}">
    ${pillars.map(([glyph, title, copy], idx) => `<article class="surface welcome-pillar" data-reveal data-reveal-delay="${idx * 70}">
      <span class="pillar-icon" aria-hidden="true">${icon(glyph)}</span>
      <h2>${title}</h2>
      <p>${copy}</p>
    </article>`).join('')}
  </section></div>`;
}

function auth(image, register, state) {
  const lang = languageOf(state);
  const title = t(register ? 'Create your account' : 'Welcome back', lang);
  const subtitle = t(register ? 'Create a LUNARA account for your saved records.' : 'Sign in to open your saved records.', lang);
  const art = register ? 'editorial/register-portrait' : 'editorial/hero-fabric';
  const modeClass = register ? 'entry-register' : 'entry-login';
  const langSwitch = `<div class="actions welcome-lang" role="group" aria-label="${escapeHtml(t('Language', lang))}"><button type="button" class="action ${lang === 'en' ? 'primary' : 'secondary'}" data-action="set-language" data-language="en">EN</button><button type="button" class="action ${lang === 'id' ? 'primary' : 'secondary'}" data-action="set-language" data-language="id">ID</button></div>`;
  return `<div class="entry ${modeClass}"><div class="entry-art ${register ? 'entry-art--register' : 'entry-art--login'}">${image(art, { eager: true })}</div><section class="entry-copy">
    ${link('welcome', t('Back to welcome', lang), { glyph: 'left' })}
    ${heading(title, subtitle)}
    <form data-form="${register ? 'register' : 'login'}" class="form-stack" novalidate>
      <p class="form-error" role="alert"></p>
      ${register ? fieldGroup(t('Name', lang), 'name', 'text', `autocomplete="name" minlength="1" maxlength="60" placeholder="${escapeHtml(t('Your first name or nickname', lang))}" required`) : ''}
      ${fieldGroup(t('Email', lang), 'email', 'email', 'autocomplete="username" maxlength="254" placeholder="you@example.com" required')}
      ${passwordField(t('Password', lang), 'password', `autocomplete="${register ? 'new-password' : 'current-password'}" minlength="10" maxlength="128" placeholder="${escapeHtml(t(register ? 'At least 10 characters' : 'Enter your password', lang))}" required`, { strength: register, lang })}
      <button class="action primary submit-cta" type="submit">${t(register ? 'Create account' : 'Sign in', lang)}</button>
    </form>
    <div class="actions entry-links">${register ? link('login', t('Already have an account? Sign in', lang)) : link('register', t('Create an account', lang)) + link('recovery', t('Reset password', lang))}</div>
    ${langSwitch}
    ${emergencyHelp(lang)}
  </section></div>`;
}

function recovery(image, state) {
  const lang = languageOf(state);
  const langSwitch = `<div class="actions welcome-lang" role="group" aria-label="${escapeHtml(t('Language', lang))}"><button type="button" class="action ${lang === 'en' ? 'primary' : 'secondary'}" data-action="set-language" data-language="en">EN</button><button type="button" class="action ${lang === 'id' ? 'primary' : 'secondary'}" data-action="set-language" data-language="id">ID</button></div>`;
  return `<div class="entry entry-recovery"><div class="entry-art entry-art--recovery">${image('backgrounds/blush-mauve-veil', { eager: true })}</div><section class="entry-copy">
    ${link('login', t('Back to sign in', lang), { glyph: 'left' })}
    ${heading(t('Reset password', lang), t('Use the recovery code from your local account.', lang))}
    <form data-form="recover" class="form-stack" novalidate>
      <p class="form-error" role="alert"></p>
      ${fieldGroup(t('Email', lang), 'email', 'email', 'autocomplete="username" maxlength="254" required')}
      ${fieldGroup(t('Recovery code', lang), 'recoveryCode', 'text', 'autocomplete="off" maxlength="32" required')}
      ${passwordField(t('New password', lang), 'password', 'autocomplete="new-password" minlength="10" maxlength="128" required', { strength: true, lang })}
      <button class="action primary submit-cta" type="submit">${t('Reset password', lang)}</button>
    </form>
    ${langSwitch}
  </section></div>`;
}

function trackingFields(account, lang = 'en', { setupMode = false } = {}) {
  const options = [['cycle','Cycle tracking'], ['wellness','Wellness check-ins'], ['both','Cycle and wellness']];
  const currentGoal = account.goalMode ?? 'cycle';
  const currentLang = account.language ?? lang ?? 'en';
  const currentTracking = setupMode ? (account.tracking || 'both') : (account.tracking || 'cycle');
  const optionalBlock = `<label class="field"><span>${t('Tracking preference', lang)}</span><select name="tracking">${options.map(([value,label]) => `<option value="${value}" ${currentTracking === value ? 'selected' : ''}>${t(label, lang)}</option>`).join('')}</select></label>
    <div class="form-columns">
      ${field(t('Typical cycle length in days (optional)', lang), 'cycleLength', 'number', `min="1" max="365" value="${account.cycleLength ?? ''}"`)}
      ${field(t('Typical period length in days (optional)', lang), 'periodLength', 'number', `min="1" max="365" value="${account.periodLength ?? ''}"`)}
    </div>
    <div class="form-columns">
      ${field(t('Pregnancy start / LMP (optional)', lang), 'pregnancyStart', 'date', `max="${dateKey(new Date())}" value="${account.pregnancyStart ?? ''}"`)}
      ${field(t('Daily check-in reminder (optional)', lang), 'reminderTime', 'time', `value="${account.reminderTime ?? ''}"`)}
    </div>
    <label class="field"><span>${t('Contraception method', lang)}</span><select name="contraceptionMethod">${contraceptionMethods.map(([value, label]) => `<option value="${value}" ${(account.contraceptionMethod ?? 'none') === value ? 'selected' : ''}>${t(label, lang)}</option>`).join('')}</select></label>
    <label class="setting"><input type="checkbox" name="hormonalNoBleed" ${account.hormonalNoBleed ? 'checked' : ''}><span>${t('Hormonal method without natural bleeding', lang)}</span></label>`;

  const primaryBlock = `<div class="form-columns">
      <label class="field"><span>${t('Life-stage goal', lang)}</span><select name="goalMode">${goalModes.map(([value,label]) => `<option value="${value}" ${currentGoal === value ? 'selected' : ''}>${t(label, lang)}</option>`).join('')}</select></label>
      <label class="field"><span>${t('Interface language', lang)}</span><select name="language"><option value="en" ${currentLang !== 'id' ? 'selected' : ''}>English</option><option value="id" ${currentLang === 'id' ? 'selected' : ''}>Bahasa Indonesia</option></select></label>
    </div>
    <label class="setting"><input type="checkbox" name="irregularMode" ${account.irregularMode ? 'checked' : ''}><span>${t('Irregular / PCOS mode (hide countdown estimates)', lang)}</span></label>`;

  if (setupMode) {
    return `${primaryBlock}<details class="setup-optional"><summary>${t('Optional details (cycle length, contraception, reminders)', lang)}</summary><div class="form-stack">${optionalBlock}</div></details>`;
  }
  return `${primaryBlock}${optionalBlock}`;
}

function onboarding(image, state) {
  const lang = languageOf(state);
  if (state.account && state.step >= steps.length) return `<div class="entry"><div class="entry-art illustration">${image('onboarding/self-care')}</div><section class="entry-copy">
    ${heading(t('Set up your tracking', lang), t('Quick local setup — most options are optional and adjustable anytime.', lang))}
    <form data-form="setup" class="form-stack"><p class="form-error" role="alert"></p>
    ${field(t('Last period start (optional)', lang), 'lastPeriod', 'date', `max="${dateKey(new Date())}"`)}
    ${trackingFields(state.account, lang, { setupMode: true })}
    <label class="setting"><input type="checkbox" name="consent" required><span>${t('I agree to store the health details I enter on this device.', lang)}</span></label>
    <button class="action primary submit-cta" type="submit">${t('Finish setup', lang)}</button></form>
    <div class="actions">${link('privacy', t('Privacy & data', lang))}${button('logout', t('Sign out', lang), { style: 'text' })}</div>
  </section></div>`;
  const step = Math.min(state.step, steps.length - 1);
  const [phaseId, phaseName, title, copy, moodCue] = steps[step];
  const quadrantPaths = [
    'M 180 32 A 148 148 0 0 1 328 180',
    'M 328 180 A 148 148 0 0 1 180 328',
    'M 180 328 A 148 148 0 0 1 32 180',
    'M 32 180 A 148 148 0 0 1 180 32',
  ];
  return `<div class="entry onboarding-intro" data-onboarding-phase="${phaseId}">
    <div class="entry-art onboarding-wheel-panel" data-onboarding-wheel style="--phase-angle:${step * 90}deg">
      <div class="cycle-wheel-stage">
        <svg class="cycle-wheel-svg" viewBox="0 0 360 360" aria-hidden="true">
          <circle cx="180" cy="180" r="148" fill="none" stroke="#f1d5e2" stroke-width="2" />
          <circle cx="180" cy="180" r="118" fill="none" stroke="#f7b9d4" stroke-width="1" stroke-dasharray="4 6" opacity="0.8" />
          ${quadrantPaths.map((d, index) => `<path d="${d}" class="wheel-arc${index === step ? ' is-active' : ''}" data-phase-arc="${index}" />`).join('')}
          <g class="wheel-orbit-rotator" style="transform: rotate(${step * 90}deg); transform-origin: 180px 180px;">
            <path d="M 136 39 A 148 148 0 0 1 224 39" fill="none" stroke="#98345e" stroke-width="4.5" stroke-linecap="round" opacity=".55" />
          </g>
        </svg>
        <div class="wheel-center" data-onboarding-medallion>
          ${image('cycle/' + phaseId, { eager: true })}
          <span class="wheel-phase-tag">${phaseName}</span>
        </div>
        ${steps.map(([id, label], index) => `<button type="button" class="wheel-node wheel-node--${index}" data-action="onboard-step" data-step="${index}" aria-pressed="${index === step}" aria-label="Explore ${label} phase (step ${index + 1} of ${steps.length})"><span>${label}</span></button>`).join('')}
      </div>
    </div>
    <section class="entry-copy">
      ${link('welcome', 'Back', { glyph: 'left' })}
      <p class="step-label">Step ${step + 1} of ${steps.length} · ${phaseName}</p>
      <div class="onboarding-progress" aria-hidden="true">
        <div class="onboarding-progress-track"><div class="onboarding-progress-fill" style="--progress:${(step + 1) / steps.length}"></div></div>
      </div>
      <p class="phase-mood-cue">${moodCue}</p>
      ${heading(title, copy)}
      <div class="step-dots" aria-hidden="true">${steps.map((_,index) => `<span class="${index === step ? 'current' : ''}"></span>`).join('')}</div>
      <div class="actions onboarding-actions">${button('onboard-next', 'Continue', { glyph: 'right' })}
        ${step ? button('onboard-back', 'Previous', { style: 'secondary' }) : ''}
      </div>
      ${button('onboard-skip', 'Skip introduction', { style: 'text' })}
    </section>
  </div>`;
}

function homePhaseTheme(analysis, paused) {
  if (paused) return 'neutral';
  if (analysis?.cycle?.phaseToday === 'recorded-menstrual-day') return 'menstrual';
  const est = analysis?.cycle?.estimatedPhase?.phase;
  return ['menstrual', 'follicular', 'fertile', 'luteal'].includes(est) ? est : 'neutral';
}

const phaseWhispers = {
  menstrual: 'Rest softly and stay cozy today.',
  follicular: 'Fresh energy is building — move at your own pace.',
  fertile: 'Bright, expressive window — enjoy your rhythm.',
  luteal: 'Cozy wind-down — be extra gentle with yourself.',
  neutral: 'One calm space for your cycle and everyday care.',
};

const moodValidations = {
  Radiant: 'Love that bright energy today.',
  Calm: 'Steady and grounded — lovely pace.',
  Tender: 'Be extra gentle with yourself today.',
  Tired: 'Rest counts too — take things slow.',
  Low: 'Sending warmth. Small steps are enough today.',
};

function phaseCompanionAssetForKey(phaseKey, { live = false } = {}) {
  const suffix = live ? '-live' : '';
  if (phaseKey === 'menstrual') return `cycle/menstrual${suffix}`;
  if (phaseKey === 'follicular') return `cycle/follicular${suffix}`;
  if (phaseKey === 'fertile') return `cycle/ovulatory${suffix}`;
  if (phaseKey === 'luteal') return `cycle/luteal${suffix}`;
  return 'onboarding/self-care';
}

function phaseCompanionAsset(analysis, { live = false } = {}) {
  const suffix = live ? '-live' : '';
  if (analysis?.cycle?.phaseToday === 'recorded-menstrual-day') return `cycle/menstrual${suffix}`;
  const est = analysis?.cycle?.estimatedPhase?.phase;
  return phaseCompanionAssetForKey(est, { live });
}

const ORBIT_PHASES = [
  ['menstrual', 'Menstrual'],
  ['follicular', 'Follicular'],
  ['fertile', 'Ovulatory'],
  ['luteal', 'Luteal'],
];

function cycleAtAGlance(image, state, today, paused) {
  const lang = languageOf(state);
  const latest = state.cycles.find(range => range.start <= today);
  const day = value => Date.parse(value + 'T00:00:00Z') / 86_400_000;
  const elapsed = latest ? day(today) - day(latest.start) + 1 : null;
  const next = state.analysis?.cycle.next;
  const realPhase = homePhaseTheme(state.analysis, paused);
  const validPreview = !paused && ['menstrual', 'follicular', 'fertile', 'luteal'].includes(state.orbitPreviewPhase) ? state.orbitPreviewPhase : '';
  const phaseTheme = validPreview || realPhase;
  const cycleLen = Math.max(14, Math.round(state.analysis?.cycle?.medianDays || state.account?.cycleLength || 28));
  const circumference = 276.46;
  const progress = elapsed ? Math.min(1, Math.max(0.06, elapsed / cycleLen)) : 0;
  const dashOffset = (circumference * (1 - progress)).toFixed(2);
  const periodAction = !latest ? t('Log first period', lang) : latest.end === null || latest.end >= today ? t('Edit period', lang) : t('Log period', lang);
  const companionId = paused
    ? 'onboarding/self-care'
    : validPreview
      ? phaseCompanionAssetForKey(validPreview, { live: !state.reduceMotion })
      : phaseCompanionAsset(state.analysis, { live: !state.reduceMotion });
  const whisper = paused ? '' : (validPreview || elapsed ? t(phaseWhispers[phaseTheme], lang) : '');
  const previewTitle = validPreview ? ORBIT_PHASES.find(([k]) => k === validPreview)?.[1] : '';
  const pillCopy = validPreview
    ? `${t(previewTitle, lang)} · ${t('Preview phase', lang)}`
    : (elapsed ? phaseLabel(state.analysis, lang) : t('Saved period starts appear here.', lang));
  const orbitStrip = paused ? '' : `<div class="orbit-phase-strip" role="group" aria-label="${escapeHtml(t('Explore cycle phases', lang))}">
    ${ORBIT_PHASES.map(([key, label]) => {
      const isSelected = (validPreview || realPhase) === key;
      const isCurrent = realPhase === key;
      return `<button type="button" class="orbit-phase-btn${isCurrent ? ' is-current' : ''}" data-action="preview-orbit-phase" data-orbit-phase="${key}" aria-pressed="${isSelected}">${escapeHtml(t(label, lang))}</button>`;
    }).join('')}
  </div>`;
  return `<section class="surface cycle-glance" data-phase="${phaseTheme}" aria-labelledby="today-cycle">
    <div class="section-top"><h2 id="today-cycle">${t('Your cycle', lang)}</h2>${link('cycle', t('Calendar', lang), { glyph:'chevron' })}</div>
    <div class="cycle-hero-split">
      <div class="cycle-ring-wrap">
        ${image('editorial/chiffon-orbit', { className:'cycle-orbit', eager:true, decorative:true })}
        <svg class="cycle-progress-svg" viewBox="0 0 100 100" aria-hidden="true">
          <circle class="cycle-ring-track" cx="50" cy="50" r="44" />
          ${elapsed ? `<circle class="cycle-ring-fill" cx="50" cy="50" r="44" stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}" data-ring-target="${dashOffset}" data-ring-circumference="${circumference}" />` : ''}
        </svg>
        <button type="button" class="cycle-companion-medallion" data-action="tap-phase-spirit" aria-label="${escapeHtml(t('Celebrate current phase', lang))}">${image(companionId, { className:'cycle-companion-art', eager:true, decorative:true })}</button>
      </div>
      <div class="cycle-hero-info">
        <div class="cycle-dial"><div>${elapsed ? `<span>${t('Day', lang)}</span><strong>${elapsed}</strong>` : icon('cycle')}</div></div>
        ${elapsed ? `<p class="cycle-day-note">${t('Since last logged start', lang)}</p>` : ''}
        ${paused
          ? `<p class="cycle-whisper">${t('Tracking is paused.', lang)}</p>`
          : `<p class="${elapsed || validPreview ? 'cycle-phase-pill' : 'cycle-whisper'}">${escapeHtml(pillCopy)}</p>${whisper ? `<p class="cycle-whisper">${escapeHtml(whisper)}</p>` : ''}`}
      </div>
    </div>
    ${orbitStrip}
    ${paused ? `<div class="cycle-actions">${link('privacy', t('Manage tracking', lang), { style:'secondary' })}</div>` : `
      ${latest ? `<div class="cycle-estimate"><div><strong>${t('Next period', lang)}</strong><p>${next?.status === 'estimated' ? `${formatDate(next.from, dateLabel, lang)} – ${formatDate(next.to, dateLabel, lang)}` : t(estimateReasons[next?.status] ?? estimateReasons['insufficient-history'], lang)}</p></div>${next?.status === 'estimated' ? `<span>${t(next.basis === 'declared-cycle' ? 'Initial estimate' : 'Estimate', lang)}</span>` : ''}</div>` : ''}
      <div class="cycle-actions">${button('today-period-dialog', periodAction, { glyph:periodAction === t('Edit period', lang) ? 'calendar' : 'plus' })}</div>`}
  </section>`;
}

function moodChoices(image, selected, disabled = false, lang = 'en', { liveSelected = false } = {}) {
  return moods.map(value => {
    const iconHtml = (liveSelected && selected === value)
      ? renderSpiritRig(image, value, { reduceMotion: false, size: 'mini' })
      : image('mood/' + value.toLowerCase(), { eager:true, decorative:true });
    return `<button type="button" class="choice" data-mood="${value}" aria-pressed="${selected === value}"${disabled ? ' disabled' : ''}><span class="choice-icon">${iconHtml}</span><span>${t(value, lang)}</span></button>`;
  }).join('');
}

export function moodPortrait(image, selected, lang = 'en', { latestMood = '', reduceMotion = false, animate = false } = {}) {
  return renderMoodCompanion(image, selected, { lang, latestMood, reduceMotion, animate });
}

export function symptomForm({ today, time, quick = false, selectedDate = today, lang = 'en' }) {
  const picker = (name, label, values) => {
    if (!quick) return `<label class="field"><span>${t(label, lang)}</span><select name="${name}" required>${values.map(value => `<option value="${value}">${escapeHtml(t(value, lang))}</option>`).join('')}</select></label>`;
    if (name === 'name') {
      return `<fieldset class="quick-symptom-options quick-symptom-options--visual"><legend>${t(label, lang)}</legend><div>${values.map(value => {
        const meta = getSymptomMeta(value);
        return `<label><input type="radio" name="${name}" value="${value}" required><span class="symptom-tile"><i class="symptom-icon-badge" data-tone="${meta.tone}" aria-hidden="true">${renderSymptomIcon(value)}</i><b>${escapeHtml(t(value, lang))}</b></span></label>`;
      }).join('')}</div></fieldset>`;
    }
    return `<fieldset class="quick-symptom-options"><legend>${t(label, lang)}</legend><div>${values.map(value =>
      `<label><input type="radio" name="${name}" value="${value}" required><span>${escapeHtml(t(value, lang))}</span></label>`).join('')}</div></fieldset>`;
  };
  const timing = `<div class="form-columns">
    ${field(t('Date', lang), 'date', 'date', `value="${selectedDate}" max="${today}" required`)}
    ${field(t('Time', lang), 'time', 'time', `value="${time}" required`)}
  </div>`;
  return `<form data-form="symptom" class="form-stack${quick ? ' quick-symptom' : ''}">
    <div class="symptom-preview-stage" data-symptom-preview aria-live="polite">${renderSymptomPreview(quick ? '' : symptoms[0], lang)}</div>
    ${picker('name', 'Symptom', symptoms)}
    <div data-custom-symptom hidden>${field(t('Custom symptom', lang), 'custom', 'text', 'maxlength="60" disabled')}</div>
    ${picker('severity', 'Severity', ['Mild','Moderate','Severe'])}
    ${quick ? `<details data-symptom-timing${selectedDate !== today ? ' open' : ''}><summary>${t('Edit date and time', lang)}</summary>${timing}</details>` : timing}
    <button class="action primary" type="submit">${t('Save symptom', lang)}</button></form>`;
}


function todayWellnessDays(state, today) {
  const start = new Date(today + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - 6);
  return wellnessDays({ from:start.toISOString().slice(0, 10), through:today }, state);
}

export function renderTodayWeek(image, state, today) {
  const lang = languageOf(state);
  const days = todayWellnessDays(state, today);
  const selected = days.get(state.todayWeekDay) ?? days.get(today);
  const weekday = new Intl.DateTimeFormat(lang === 'id' ? 'id' : 'en', { weekday:'short', timeZone:'UTC' });
  const dayButtons = [...days.values()].map(day => {
    const active = day === selected;
    const moodSlug = moodAssetSlug(day.mood?.mood);
    const markers = [
      day.mood && [t('Mood', lang), moodSlug ? image('mood/' + moodSlug, { decorative:true }) : icon(insightFilters.mood.icon)],
      day.symptoms.length && [t('Symptoms', lang), icon(insightFilters.symptoms.icon)],
      day.sleep && [t('Sleep', lang), icon(insightFilters.sleep.icon)],
    ].filter(Boolean);
    const label = markers.length ? markers.map(([name]) => name).join(', ') : t('No records', lang);
    return `<button type="button" data-today-week-day="${day.date}" aria-pressed="${active}" ${day.date === today ? 'aria-current="date"' : ''} ${active ? '' : 'tabindex="-1"'} aria-label="${formatDate(day.date, dateLabel, lang)}, ${label}">
      <span>${weekday.format(new Date(day.date + 'T00:00:00Z'))}</span><time datetime="${day.date}">${Number(day.date.slice(-2))}</time><span class="today-week-marks" aria-hidden="true">${markers.map(([,mark]) => mark).join('')}</span>
    </button>`;
  });
  const empty = !selected.mood && !selected.symptoms.length && !selected.sleep;
  const actions = empty && state.account?.consent !== false ? `<div class="today-week-actions">
      <button type="button" class="action secondary" data-action="week-symptom-dialog" data-week-date="${selected.date}">${t('Log symptom', lang)}</button>
      <button type="button" class="action secondary" data-action="week-sleep-dialog" data-week-date="${selected.date}">${t('Log sleep', lang)}</button>
    </div>` : '';
  return `<section class="surface today-week" data-today-week aria-labelledby="today-week-title">
    <h2 id="today-week-title">${t('Last 7 days', lang)}</h2>
    <div class="today-week-days" role="group" aria-label="${escapeHtml(t('Last 7 days', lang))}">${dayButtons.join('')}</div>
    <div data-today-week-detail>${insightDayDetail(selected, { showTime:true, lang })}${actions}</div>
  </section>`;
}

const cycleQuestion = 'What do cycle phases mean?';

function renderCycleSyncCard(state, today, paused, lang) {
  if (paused) return '';
  const syncPhase = resolveSyncPhase(state.analysis, state.account, paused);
  const plan = getCycleSyncPlan(syncPhase, lang);
  const activeTab = ['nutrition', 'movement', 'focus'].includes(state.syncTab) ? state.syncTab : 'nutrition';
  const activePillar = plan.pillars[activeTab];
  const doneToday = Boolean(state.syncDoneDate === today);
  const tabs = ['nutrition', 'movement', 'focus'].map(tabId => {
    const pillar = plan.pillars[tabId];
    const selected = tabId === activeTab;
    return `<button type="button" class="sync-tab" role="tab" id="sync-tab-${tabId}" aria-selected="${selected}" aria-controls="sync-panel" data-action="sync-tab" data-sync-tab="${tabId}">${icon(pillar.icon)}<span>${escapeHtml(pillar.label)}</span></button>`;
  }).join('');
  return `<section class="surface cycle-sync-card" data-cycle-sync data-phase="${syncPhase}" aria-labelledby="cycle-sync-title">
    <div class="section-top"><h2 id="cycle-sync-title">${t('Today’s Cycle Sync', lang)}</h2><span class="care-kind-pill">${escapeHtml(plan.energyBadge)}</span></div>
    <p class="sync-summary">${escapeHtml(plan.summary)}</p>
    <div class="sync-tabs" role="tablist" aria-label="${escapeHtml(t('Cycle syncing', lang))}">${tabs}</div>
    <div class="sync-panel" id="sync-panel" role="tabpanel" aria-labelledby="sync-tab-${activeTab}" data-tone="${activePillar.tone}">
      <h3>${escapeHtml(activePillar.headline)}</h3>
      <ul class="sync-items">${activePillar.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      <p class="sync-tip">${escapeHtml(activePillar.tip)}</p>
    </div>
    <div class="sync-ritual${doneToday ? ' is-done' : ''}">
      <div class="sync-ritual-copy">
        <span class="sync-ritual-label">${t('Daily micro-ritual', lang)}</span>
        <strong>${escapeHtml(plan.microAction.label)}</strong>
        <p>${escapeHtml(plan.microAction.detail)}</p>
      </div>
      <button type="button" class="action ${doneToday ? 'primary' : 'secondary'}" data-action="toggle-sync-done" aria-pressed="${doneToday}">${doneToday ? `${icon('check')}<span>${t('Done today', lang)}</span>` : `<span>${t('Mark done', lang)}</span>`}</button>
    </div>
    <div class="actions sync-footer-actions">
      <a class="action secondary" href="#/wellness?tab=cycle-sync">${t('Explore all 4 phases', lang)}</a>
      <a class="action text" href="#/companion?prompt=cycle-sync">${t('Ask Lumi about today’s rhythm', lang)}</a>
    </div>
  </section>`;
}

function preferredCareTopic(day) {
  if (day.symptoms.length) return 'symptoms';
  if (day.sleep) return 'sleep';
  return day.mood ? 'mood' : '';
}

export function renderTodayCare(image, state, today) {
  const lang = languageOf(state);
  const paused = state.account?.consent === false;
  const days = todayWellnessDays(state, today);
  const selected = days.get(state.todayWeekDay) ?? days.get(today);
  const saved = state.todayCareEntry;
  const topic = saved?.date === selected.date && Object.hasOwn(insightFilters, saved.topic)
    ? saved.topic : preferredCareTopic(selected);
  const carePrompt = topic ? 'insights-' + topic : 'phase';
  return `<a class="surface today-care" href="#/companion${paused ? '' : '?prompt=' + carePrompt}" data-today-care><span class="care-avatar-halo">${renderLumiRig(image, { className:'care-avatar-mini', decorative:true, mode:'idle', reduceMotion: state.reduceMotion })}</span><div><div class="care-title-row"><h2>${t(paused ? 'AI Care history' : 'Ask Lumi', lang)}</h2><span class="care-badge">AI Care</span></div><p>${paused ? t('Read your previous conversations.', lang) : escapeHtml(careDraft(carePrompt, state))}</p></div>${icon('chevron')}</a>`;
}



function home(image, state) {
  const lang = languageOf(state);
  const now = new Date();
  const today = dateKey(now);
  const displayDay = new Intl.DateTimeFormat(lang === 'id' ? 'id' : 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(now);
  const name = state.name ? `, ${escapeHtml(state.name)}` : '';
  const paused = state.account?.consent === false;
  const checkIn = state.moods.find(entry => entry.date === today);
  const todaySymptoms = state.symptoms.filter(entry => entry.date === today);
  const symptomCount = todaySymptoms.length;
  const sleepEntry = state.sleep.find(entry => entry.date === today);
  const fertilityEntry = (state.fertility ?? []).find(entry => entry.date === today);
  const goalMode = state.account?.goalMode ?? 'cycle';
  const fertilityStatus = fertilityEntry
    ? [fertilityEntry.bbt ? `${fertilityEntry.bbt}°C` : '', fertilityEntry.lh ? `LH ${t(fertilityEntry.lh, lang)}` : '', fertilityEntry.mucus ? t(fertilityEntry.mucus, lang) : '', fertilityEntry.flow ? t(fertilityEntry.flow, lang) : ''].filter(Boolean).join(' · ')
    : t('No entry today', lang);
  const week = state.analysis?.pregnancy?.weeks ?? null;
  const completedSet = new Set(state.pregnancyChecklist ?? []);
  const thisWeekItems = week == null ? pregnancyChecklist : pregnancyChecklist.filter(item => week >= item.fromWeek && week <= item.toWeek);
  const doneCount = thisWeekItems.filter(item => completedSet.has(item.id)).length;
  const habitToday = (state.habits ?? []).find(entry => entry.date === today);
  const medsToday = (state.medications ?? []).filter(entry => entry.date === today).length;
  const habitsStatus = habitToday || medsToday
    ? [habitToday?.waterGlasses != null ? `${habitToday.waterGlasses} ${t('gl', lang)}` : '', habitToday?.weightKg != null ? `${habitToday.weightKg} kg` : '', medsToday ? `${medsToday} ${t('med', lang)}` : ''].filter(Boolean).join(' · ')
    : t('No entry today', lang);
  const phaseTheme = !paused && ['menstrual', 'follicular', 'fertile', 'luteal'].includes(state.orbitPreviewPhase)
    ? state.orbitPreviewPhase
    : homePhaseTheme(state.analysis, paused);
  return `<div class="home-heading"><p class="home-date-pill"><time datetime="${today}">${displayDay}</time>${goalMode !== 'cycle' ? ` · <span>${escapeHtml(goalModes.find(([k]) => k === goalMode)?.[1] ?? '')}</span>` : ''}</p>${heading(t('Welcome', lang) + name + '.')}</div>
    <div class="home-grid" data-phase="${phaseTheme}">
      <div class="home-col home-col--left">
        ${cycleAtAGlance(image, state, today, paused)}
        ${!paused && goalMode === 'pregnancy' ? `<div class="home-pregnancy-link"><a class="action secondary" href="#/pregnancy">${t('Pregnancy checklist', lang)} (${doneCount}/${thisWeekItems.length})</a></div>` : ''}
        ${renderCycleSyncCard(state, today, paused, lang)}
        ${renderTodayCare(image, state, today)}
      </div>
      <div class="home-col home-col--right">
        <section class="surface check-in"><div class="section-top"><h2>${t('Daily check-in', lang)}</h2>${link('mood', t(paused ? 'View mood history' : 'Mood details', lang), { glyph:'chevron' })}</div>
          <div class="choice-grid">${moodChoices(image, state.mood, paused, lang, { liveSelected: !state.reduceMotion })}</div>
          <div class="today-checkin" data-today-checkin aria-live="polite">${checkIn ? `<span>${escapeHtml(t(checkIn.mood, lang))} ${t('logged', lang)}</span>${checkIn.energy == null ? '' : `<span class="today-energy">${t('Energy', lang)} ${checkIn.energy}/5</span>`}${checkIn.stress == null ? '' : `<span class="today-stress">${t('Stress', lang)} ${checkIn.stress}/5</span>`}${moodValidations[checkIn.mood] ? `<p class="mood-validation">${escapeHtml(t(moodValidations[checkIn.mood], lang))}</p>` : ''}` : ''}</div>
        </section>
        <section class="today-logs" aria-label="${escapeHtml(t('Quick log', lang))}">
          ${todayLog(image, paused, 'symptoms', 'symptom-dialog', t(symptomCount ? 'Log another symptom' : 'Log symptom', lang), symptomCount ? `${symptomCount} ${t(symptomCount === 1 ? 'entry today' : 'entries today', lang)}` : t('No entries today', lang), lang)}
          ${todayLog(image, paused, 'sleep', 'sleep-dialog', t(sleepEntry ? 'Edit sleep' : 'Log sleep', lang), sleepEntry ? `${Math.floor(sleepEntry.minutes / 60)} ${t('h', lang)} ${sleepEntry.minutes % 60} ${t('min', lang)}` : t('No entry today', lang), lang)}
          ${goalMode === 'pregnancy' ? '' : todayLog(image, paused, 'fertility', 'fertility-dialog', t(fertilityEntry ? 'Edit body signals' : 'Log body signals', lang), fertilityStatus, lang)}
          ${todayLog(image, paused, 'habits', 'habits-dialog', t(habitToday || medsToday ? 'Edit habits' : 'Log habits', lang), habitsStatus, lang)}
        </section>
        ${renderTodayWeek(image, state, today)}
      </div>
    </div>`;
}

function todayLog(image, paused, href, action, label, status, lang = 'en') {
  const art = image('editorial/today-' + href, { className:'today-log-art', decorative:true, eager:true });
  const pausedLabel = t(href === 'sleep' ? 'Sleep history' : href === 'fertility' ? 'Body signal history' : href === 'habits' ? 'Habits & meds' : 'Symptom history', lang);
  const content = `${art}<span><strong>${paused ? pausedLabel : label}</strong><span>${status}</span></span>`;
  const attributes = `class="surface today-log" data-log-kind="${href}"`;
  return paused ? `<a ${attributes} href="#/${href}">${content}</a>` : `<button ${attributes} type="button" data-action="${action}">${content}</button>`;
}

const dayNumberUtc = value => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value + 'T00:00:00Z') / 86_400_000 : null);

function cycleDayForDate(date, cycles = []) {
  const target = dayNumberUtc(date);
  if (target === null) return null;
  let latestStart = null;
  for (const range of cycles) {
    const start = dayNumberUtc(range?.start);
    if (start !== null && start <= target && (latestStart === null || start > latestStart)) {
      latestStart = start;
    }
  }
  return latestStart === null ? null : target - latestStart + 1;
}

function inspectorPhase(date, today, state, lang, kind) {
  const cycleDay = date <= today ? cycleDayForDate(date, state.cycles) : null;
  const badge = date === today
    ? t('Today', lang)
    : date > today
      ? t('Future date', lang)
      : cycleDay
        ? `${t('Cycle day', lang)} ${cycleDay}`
        : '';
  if (kind === 'logged') return { asset: 'cycle/menstrual', subtitle: t('Logged period day', lang), badge };
  if (kind === 'predicted') return { asset: 'cycle/menstrual', subtitle: t('Estimated start day', lang), badge };
  if (kind === 'fertile') return { asset: 'cycle/ovulatory', subtitle: t('Estimated fertile window', lang), badge };
  if (date === today) return { asset: phaseCompanionAsset(state.analysis), subtitle: phaseLabel(state.analysis, lang), badge };
  if (date > today) return { asset: 'onboarding/self-care', subtitle: t('Future date', lang), badge };
  return {
    asset: 'onboarding/self-care',
    subtitle: cycleDay ? `${t('Cycle day', lang)} ${cycleDay}` : t('Cycle tracker', lang),
    badge,
  };
}

function renderDayInspector(image, state, context) {
  const { activeDate, today, kind, moodEntry, daySymptoms, sleepEntry, fertilityEntry, paused, lang } = context;
  const info = inspectorPhase(activeDate, today, state, lang, kind);
  const rows = [];
  if (kind === 'logged' || fertilityEntry?.flow) {
    const periodParts = [kind === 'logged' ? t('Period logged', lang) : '', fertilityEntry?.flow ? escapeHtml(fertilityEntry.flow) : ''].filter(Boolean).join(' · ');
    rows.push(`<div class="inspector-row"><dt>${t('Period', lang)}</dt><dd>${periodParts}</dd></div>`);
  } else if (kind === 'predicted' || kind === 'fertile') {
    rows.push(`<div class="inspector-row"><dt>${t('Cycle', lang)}</dt><dd>${escapeHtml(info.subtitle)} · <span class="inspector-estimate-badge">${t('Estimate', lang)}</span></dd></div>`);
  }
  if (moodEntry) {
    const moodSlug = moodAssetSlug(moodEntry.mood);
    const miniMood = moodSlug ? image('mood/' + moodSlug, { className: 'inspector-mood-art', decorative: true }) : '';
    const metrics = [
      moodEntry.energy != null ? `${t('Energy', lang)} ${moodEntry.energy}/5` : '',
      moodEntry.stress != null ? `${t('Stress', lang)} ${moodEntry.stress}/5` : '',
    ].filter(Boolean).join(' · ');
    rows.push(`<div class="inspector-row"><dt>${t('Mood', lang)}</dt><dd class="inspector-mood-val">${miniMood}<span>${escapeHtml(t(moodEntry.mood, lang))}${metrics ? ` · ${metrics}` : ''}</span></dd></div>`);
  }
  if (daySymptoms.length) {
    const chips = daySymptoms.map(entry => `<span class="inspector-chip">${escapeHtml(t(entry.name, lang))} · ${escapeHtml(t(entry.severity, lang))}${entry.time ? ` · ${escapeHtml(entry.time)}` : ''}</span>`).join('');
    rows.push(`<div class="inspector-row"><dt>${t('Symptoms', lang)}</dt><dd class="inspector-chips">${chips}</dd></div>`);
  }
  if (sleepEntry) {
    rows.push(`<div class="inspector-row"><dt>${t('Sleep', lang)}</dt><dd>${Math.floor(sleepEntry.minutes / 60)} ${t('h', lang)} ${sleepEntry.minutes % 60} ${t('min', lang)} · ${escapeHtml(t(sleepEntry.quality, lang))}</dd></div>`);
  }
  if (fertilityEntry && (fertilityEntry.bbt != null || fertilityEntry.mucus || fertilityEntry.lh)) {
    const bodyParts = [
      fertilityEntry.bbt != null ? `BBT ${fertilityEntry.bbt}°C` : '',
      fertilityEntry.mucus ? escapeHtml(t(fertilityEntry.mucus, lang)) : '',
      fertilityEntry.lh ? `LH ${escapeHtml(t(fertilityEntry.lh, lang))}` : '',
    ].filter(Boolean).join(' · ');
    rows.push(`<div class="inspector-row"><dt>${t('Body signals', lang)}</dt><dd>${bodyParts}</dd></div>`);
  }
  const hasLogs = rows.length > 0;
  const quickActions = paused
    ? `<p class="analysis-note">${t('Tracking is paused.', lang)}</p><div class="inspector-actions">${link('privacy', t('Manage tracking', lang), { style: 'secondary', glyph: 'right' })}</div>`
    : activeDate <= today
      ? `<div class="inspector-actions">
          ${button('period-dialog', t(kind === 'logged' ? 'Edit period' : 'Log period', lang), { style: 'secondary', glyph: 'calendar' })}
          <button type="button" class="action secondary" data-action="cycle-symptom-dialog" data-cycle-date="${activeDate}">${icon('symptom-drop')}<span>${t('Log symptom', lang)}</span></button>
          <button type="button" class="action secondary" data-action="cycle-sleep-dialog" data-cycle-date="${activeDate}">${icon('sleep-stars')}<span>${t(sleepEntry ? 'Edit sleep' : 'Log sleep', lang)}</span></button>
          <button type="button" class="action secondary" data-action="cycle-fertility-dialog" data-cycle-date="${activeDate}">${icon('cycle')}<span>${t('Body signals', lang)}</span></button>
        </div>`
      : '';
  return `<section class="surface day-inspector" data-cycle-inspector data-open="${Boolean(state.cycleSheetOpen)}" aria-labelledby="cycle-inspector-title">
    <div class="sheet-handle" aria-hidden="true"><span></span></div>
    <div class="inspector-head">
      <div class="inspector-art">${image(info.asset, { className: 'inspector-avatar', eager: true, decorative: true })}</div>
      <div class="inspector-title">
        <div class="inspector-date-row"><h2 id="cycle-inspector-title"><time datetime="${activeDate}">${formatDate(activeDate, dateLabel, lang)}</time></h2>${info.badge ? `<span class="inspector-badge">${escapeHtml(info.badge)}</span>` : ''}</div>
        <p class="inspector-phase">${escapeHtml(info.subtitle)}</p>
      </div>
      <button type="button" class="icon-button inspector-close-btn" data-action="close-day-sheet" aria-label="${escapeHtml(t('Close details', lang))}">${icon('close')}</button>
    </div>
    <p class="insight-announcement" data-cycle-announcement aria-live="polite"></p>
    ${hasLogs ? `<dl class="inspector-rows">${rows.join('')}</dl>` : `<p class="inspector-empty">${activeDate > today ? t('Forecasts are planning estimates only.', lang) : t('No daily logs recorded for this date yet.', lang)}</p>`}
    ${quickActions}
  </section>`;
}

function renderCycleHistory(image, state, today, lang) {
  if (!state.cycles.length) {
    return empty(image, 'empty-states/no-period-history', 'No periods logged', 'The periods you log appear here.');
  }
  const sortedAsc = [...state.cycles].sort((a, b) => a.start.localeCompare(b.start));
  const enriched = sortedAsc.map((range, index) => {
    const startNum = dayNumberUtc(range.start);
    const endNum = completeRange(range) ? dayNumberUtc(range.end) : null;
    const nextStartNum = dayNumberUtc(sortedAsc[index + 1]?.start);
    const bleedDays = endNum !== null && startNum !== null ? Math.max(1, endNum - startNum + 1) : 1;
    const ongoing = index === sortedAsc.length - 1 && startNum !== null && range.start <= today;
    const intervalDays = nextStartNum !== null && startNum !== null
      ? Math.max(1, nextStartNum - startNum)
      : ongoing
        ? Math.max(1, dayNumberUtc(today) - startNum + 1)
        : null;
    return { range, bleedDays, intervalDays, ongoing };
  });
  const scaleMax = Math.max(35, ...enriched.map(item => Math.max(item.intervalDays ?? 0, item.bleedDays)));
  const rows = [...enriched].reverse().map(({ range, bleedDays, intervalDays, ongoing }) => {
    const status = range.end === null
      ? t('End date open', lang)
      : !completeRange(range)
        ? t('Start recorded', lang)
        : range.end === range.start
          ? t('One day', lang)
          : (lang === 'id' ? `s/d ${range.end}` : `to ${range.end}`);
    const cycleWidth = intervalDays ? Math.min(100, Math.max(16, Math.round((intervalDays / scaleMax) * 100))) : Math.min(100, Math.max(18, Math.round((bleedDays / scaleMax) * 100)));
    const bleedWidth = Math.min(100, Math.max(14, Math.round((bleedDays / (intervalDays || scaleMax)) * 100)));
    const bleedText = completeRange(range) ? `${bleedDays} ${t(bleedDays === 1 ? 'day' : 'days', lang)} ${t('bleed', lang)}` : t('Start recorded', lang);
    const cycleText = intervalDays ? (ongoing ? `${t('Cycle day', lang)} ${intervalDays} · ${t('Ongoing', lang)}` : `${intervalDays} ${t('days', lang)} ${t('cycle', lang)}`) : '';
    return `<li class="period-bar-row">
      <div class="period-bar-head">
        <span class="period-bar-dates"><strong>${range.start}</strong> <span>${status}</span></span>
        <button type="button" class="action secondary" data-period-start="${range.start}">${t('Edit period', lang)}</button>
      </div>
      <div class="cycle-bar-visual">
        <div class="cycle-bar-track${ongoing ? ' is-ongoing' : ''}" style="--cycle-pct:${cycleWidth}%; --bleed-pct:${bleedWidth}%" aria-hidden="true">
          <span class="cycle-bar-fill"></span>
        </div>
        <span class="cycle-bar-meta">${escapeHtml([bleedText, cycleText].filter(Boolean).join(' · '))}</span>
      </div>
    </li>`;
  });
  const visibleRows = rows.slice(0, 5);
  const extraRows = rows.slice(5);
  return `<section class="surface history cycle-history"><h2>${t('Period history', lang)}</h2><ul class="cycle-bars">${visibleRows.join('')}</ul>${extraRows.length ? `<details class="mood-history-more"><summary>${t('See all history', lang)} (${rows.length})</summary><ul class="cycle-bars">${extraRows.join('')}</ul></details>` : ''}</section>`;
}

function cycle(image, state) {
  const lang = languageOf(state);
  const { year, month } = state.month;
  const title = new Intl.DateTimeFormat(lang === 'id' ? 'id' : 'en', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
  const today = dateKey(new Date());
  const activeDate = state.selectedDate || today;
  const layer = ['all', 'cycle', 'mood'].includes(state.calendarLayer) ? state.calendarLayer : 'all';
  const paused = state.account?.consent === false;
  const next = paused ? null : state.analysis?.cycle.next;
  const forecasts = paused ? { periodWindows: [], fertileWindows: [] } : projectCycleForecasts(state.analysis, 3);
  const hasEstimate = forecasts.periodWindows.length > 0;
  const hideFertile = paused || state.account?.goalMode === 'perimenopause' || state.account?.goalMode === 'pregnancy';
  const fertileWindows = hideFertile ? [] : forecasts.fertileWindows;
  const fertileWindow = fertileWindows[0] ?? null;

  const moodByDate = new Map(state.moods.map(entry => [entry.date, entry]));
  const symptomsByDate = new Map();
  for (const entry of state.symptoms) {
    if (!symptomsByDate.has(entry.date)) symptomsByDate.set(entry.date, []);
    symptomsByDate.get(entry.date).push(entry);
  }
  const sleepByDate = new Map(state.sleep.map(entry => [entry.date, entry]));
  const fertilityByDate = new Map((state.fertility ?? []).map(entry => [entry.date, entry]));

  const slots = monthDays(year, month).map(day => {
    if (day === null) return null;
    const date = dateKey(new Date(year, month, day));
    const logged = state.cycles.some(range => date === range.start || (completeRange(range) && range.start <= date && date <= range.end));
    const predicted = !logged && forecasts.periodWindows.some(win => win.from <= date && date <= win.to);
    const fertile = !logged && !predicted && fertileWindows.some(win => win.from <= date && date <= win.to);
    const kind = logged ? 'logged' : predicted ? 'predicted' : fertile ? 'fertile' : '';
    return { day, date, kind };
  });

  const cells = slots.map((slot, index) => {
    if (!slot) return '<span aria-hidden="true"></span>';
    const { day, date, kind } = slot;
    const col = index % 7;
    let rangeClass = '';
    if (kind) {
      const prevSame = col > 0 && slots[index - 1]?.kind === kind;
      const nextSame = col < 6 && slots[index + 1]?.kind === kind;
      rangeClass = prevSame && nextSame ? 'range-mid' : !prevSame && nextSame ? 'range-start' : prevSame && !nextSame ? 'range-end' : 'range-single';
    }
    const moodEntry = moodByDate.get(date);
    const daySymptoms = symptomsByDate.get(date) ?? [];
    const sleepEntry = sleepByDate.get(date);
    const fertilityEntry = fertilityByDate.get(date);
    const validMood = moodEntry?.mood ?? '';
    const validMoodSlug = moodAssetSlug(validMood);

    let marks = '';
    if (layer === 'mood') {
      if (validMoodSlug) {
        marks = `<span class="cal-signals cal-signals--mood" aria-hidden="true">${image('mood/' + validMoodSlug, { className: 'cal-mood-mini cal-mood-mini--focus', decorative: true })}</span>`;
      } else if (daySymptoms.length || sleepEntry || fertilityEntry) {
        marks = `<span class="cal-signals" aria-hidden="true">${daySymptoms.length ? '<i class="cal-dot cal-dot--symptom"></i>' : ''}${sleepEntry || fertilityEntry ? '<i class="cal-dot cal-dot--body"></i>' : ''}</span>`;
      }
    } else if (layer === 'all') {
      const bits = [];
      if (validMoodSlug) bits.push(image('mood/' + validMoodSlug, { className: 'cal-mood-mini', decorative: true }));
      else if (kind === 'logged') bits.push('<span class="cal-period-dot"></span>');
      if (daySymptoms.length && bits.length < 3) bits.push('<i class="cal-dot cal-dot--symptom"></i>');
      if ((fertilityEntry || sleepEntry) && bits.length < 3) bits.push('<i class="cal-dot cal-dot--body"></i>');
      if (bits.length) marks = `<span class="cal-signals" aria-hidden="true">${bits.join('')}</span>`;
    } else if (kind === 'logged') {
      marks = '<span class="cal-signals" aria-hidden="true"><span class="cal-period-dot"></span></span>';
    }

    const notes = [
      kind === 'logged' ? t('Logged period day', lang) : kind === 'predicted' ? t('Estimated start window', lang) : kind === 'fertile' ? t('Estimated fertile window', lang) : '',
      validMood ? `${t('Mood', lang)}: ${t(validMood, lang)}` : '',
      daySymptoms.length ? `${daySymptoms.length} ${t('Symptoms', lang)}` : '',
      fertilityEntry?.bbt != null ? `BBT ${fertilityEntry.bbt}°C` : '',
    ].filter(Boolean);
    const annotation = notes.length ? `, ${notes.join(', ')}` : '';
    const classes = ['cal-cell', kind, rangeClass].filter(Boolean).join(' ');
    return `<button type="button" data-date="${date}" aria-label="${day} ${title}${escapeHtml(annotation)}" aria-pressed="${activeDate === date}" ${date === today ? 'aria-current="date"' : ''} class="${classes}"><span class="cal-day-num">${day}</span>${marks}</button>`;
  }).join('');

  const activeKind = state.cycles.some(range => activeDate === range.start || (completeRange(range) && range.start <= activeDate && activeDate <= range.end))
    ? 'logged'
    : forecasts.periodWindows.some(win => win.from <= activeDate && activeDate <= win.to)
      ? 'predicted'
      : fertileWindows.some(win => win.from <= activeDate && activeDate <= win.to)
        ? 'fertile'
        : '';

  const inspector = renderDayInspector(image, state, {
    activeDate,
    today,
    kind: activeKind,
    moodEntry: moodByDate.get(activeDate) ?? null,
    daySymptoms: symptomsByDate.get(activeDate) ?? [],
    sleepEntry: sleepByDate.get(activeDate) ?? null,
    fertilityEntry: fertilityByDate.get(activeDate) ?? null,
    paused,
    lang,
  });

  const layerOptions = [
    ['all', t('All', lang)],
    ['cycle', t('Cycle', lang)],
    ['mood', t('Mood', lang)],
  ];
  const calendarView = state.calendarView === 'week' ? 'week' : 'month';
  const weekdayHeaders = lang === 'id'
    ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  let calendarBody = `<div class="calendar-grid-scroll"><div class="calendar-grid" role="group" aria-label="${title}">${weekdayHeaders.map(d => `<span>${d}</span>`).join('')}${cells}</div></div>`;
  if (calendarView === 'week') {
    const anchor = new Date(activeDate + 'T00:00:00Z');
    const offsetMon = (anchor.getUTCDay() + 6) % 7;
    const monday = new Date(anchor);
    monday.setUTCDate(anchor.getUTCDate() - offsetMon);
    const weekCards = Array.from({ length: 7 }, (_, idx) => {
      const cur = new Date(monday);
      cur.setUTCDate(monday.getUTCDate() + idx);
      const date = cur.toISOString().slice(0, 10);
      const dayNum = cur.getUTCDate();
      const logged = state.cycles.some(range => date === range.start || (completeRange(range) && range.start <= date && date <= range.end));
      const predicted = !logged && forecasts.periodWindows.some(win => win.from <= date && date <= win.to);
      const fertile = !logged && !predicted && fertileWindows.some(win => win.from <= date && date <= win.to);
      const kind = logged ? 'logged' : predicted ? 'predicted' : fertile ? 'fertile' : '';
      const moodEntry = moodByDate.get(date);
      const moodSlug = moodAssetSlug(moodEntry?.mood);
      const daySymptoms = symptomsByDate.get(date) ?? [];
      const sleepEntry = sleepByDate.get(date);
      const fertilityEntry = fertilityByDate.get(date);
      const statusLabel = kind === 'logged' ? t('Period logged', lang) : kind === 'predicted' ? t('Estimated start', lang) : kind === 'fertile' ? t('Estimated fertile window', lang) : '';
      return `<button type="button" data-date="${date}" class="week-timeline-item${kind ? ' ' + kind : ''}" aria-pressed="${activeDate === date}" ${date === today ? 'aria-current="date"' : ''}>
        <span class="week-timeline-day">${weekdayHeaders[idx]}</span>
        <strong class="week-timeline-num">${dayNum}</strong>
        <span class="week-timeline-meta">${statusLabel ? `<span class="week-timeline-tag">${escapeHtml(statusLabel)}</span>` : ''}${moodSlug ? image('mood/' + moodSlug, { className: 'cal-mood-mini', decorative: true }) : ''}${daySymptoms.length ? `<span class="week-timeline-dot">${daySymptoms.length} ${t('Symptoms', lang)}</span>` : ''}${sleepEntry ? `<span class="week-timeline-dot">${Math.floor(sleepEntry.minutes / 60)}h</span>` : ''}${fertilityEntry?.bbt != null ? `<span class="week-timeline-dot">${fertilityEntry.bbt}°</span>` : ''}</span>
      </button>`;
    }).join('');
    calendarBody = `<div class="calendar-week-timeline" role="group" aria-label="${escapeHtml(t('Timeline', lang))}">${weekCards}</div>`;
  }

  return `${heading(t('Cycle tracker', lang), t('Review your history and log period days.', lang))}
    <div class="cycle-bento">
      <section class="surface calendar" data-layer="${layer}" data-view="${calendarView}">
        <div class="calendar-head">
          <div class="calendar-title">
            <button class="icon-button" data-action="month-back" aria-label="${escapeHtml(t('Previous month', lang))}">${icon('chevronBack')}</button>
            <h2>${title}</h2>
            <button class="icon-button" data-action="month-next" aria-label="${escapeHtml(t('Next month', lang))}">${icon('chevron')}</button>
          </div>
          <div class="calendar-controls">
            <button type="button" class="action secondary calendar-today-btn" data-action="month-today">${t('Today', lang)}</button>
            <div class="calendar-view-toggle" role="group" aria-label="${escapeHtml(t('Calendar view', lang))}">
              <button type="button" class="layer-pill" data-action="calendar-view" data-view="month" aria-pressed="${calendarView === 'month'}">${t('Month', lang)}</button>
              <button type="button" class="layer-pill" data-action="calendar-view" data-view="week" aria-pressed="${calendarView === 'week'}">${t('Week', lang)}</button>
            </div>
            <div class="calendar-layers" role="group" aria-label="${escapeHtml(t('Calendar layers', lang))}">
              ${layerOptions.map(([id, label]) => `<button type="button" class="layer-pill" data-action="calendar-layer" data-layer="${id}" aria-pressed="${layer === id}">${label}</button>`).join('')}
            </div>
          </div>
        </div>
        ${calendarBody}
        <div class="calendar-key">
          <span><i class="today" aria-hidden="true"></i> ${t('Today', lang)}</span>
          <span><i class="logged" aria-hidden="true"></i> ${t('Logged period', lang)}</span>
          ${hasEstimate ? `<span><i class="predicted" aria-hidden="true"></i> ${t('Estimated start window', lang)}</span>` : ''}
          ${fertileWindow ? `<span><i class="fertile" aria-hidden="true"></i> ${t('Estimated fertile window', lang)}</span>` : ''}
          ${layer !== 'cycle' ? `<span><i class="symptom-key" aria-hidden="true"></i> ${t('Symptoms', lang)}</span><span><i class="body-key" aria-hidden="true"></i> ${t('Body signals', lang)} / ${t('Sleep', lang)}</span>` : ''}
        </div>
        ${(hasEstimate || fertileWindow) ? `<p class="analysis-note calendar-uncertainty-note">${t('Estimates are for planning only and are not a reliable method of contraception.', lang)}</p>` : ''}
        <p class="calendar-tap-hint">${t('Tap a date to view or log details.', lang)}</p>
        ${!paused && state.account?.goalMode !== 'pregnancy' ? (() => {
          const isOpenPeriod = Boolean(state.analysis?.cycle?.openPeriod);
          const adaptiveMessage = next?.status === 'expired-window'
            ? t('Period later than estimated? Log it when it starts to adjust your schedule.', lang)
            : next?.status === 'variable-history'
              ? t('Your cycle varied recently. Log each period so LUNARA adapts to your latest rhythm.', lang)
              : t('Estimates adjust automatically whenever you log a period.', lang);
          return `<div class="calendar-adaptive-card">
            <p class="calendar-adaptive-copy">${escapeHtml(adaptiveMessage)}</p>
            <div class="calendar-adaptive-actions">
              <button type="button" class="action secondary" data-action="quick-period-today">${escapeHtml(t(isOpenPeriod ? 'Mark period ended' : 'Period started today', lang))}</button>
              ${button('period-dialog', t('Log period', lang), { glyph: 'plus' })}
              ${link('fertility', t('Body signals & BBT', lang), { style: 'secondary' })}
            </div>
          </div>`;
        })() : `<div class="actions">${paused ? link('privacy', t('Manage tracking', lang), { style: 'secondary', glyph: 'right' }) : button('period-dialog', t('Log period', lang), { glyph: 'calendar' })}${link('fertility', t('Body signals & BBT', lang), { style: 'secondary' })}</div>`}
      </section>
      <div class="stack cycle-bento-side">
        ${inspector}
        <section class="surface prose cycle-summary">${periodEstimate(state.analysis, true, lang)}<p class="phase-today">${phaseLabel(state.analysis, lang)}</p></section>
        <section class="surface phase-list"><h2>${t('Learn about cycle phases', lang)}</h2><div class="phase-list-grid">${phases.map(([slug, name]) => `<a href="#/cycle-details?phase=${slug}">${image('cycle/' + slug, { decorative: true })}<span>${t(name, lang)}</span>${icon('right')}</a>`).join('')}</div></section>
      </div>
    </div>
    ${renderCycleHistory(image, state, today, lang)}`;
}

function cycleDetail(image, query, state) {
  const lang = languageOf(state);
  const [slug, name, description] = phases.find(([id]) => id === query.get('phase')) ?? phases[0];
  return `${link('cycle', t('Back to cycle tracker', lang), { glyph: 'left' })}${heading(t(name + ' phase', lang), t(description, lang))}
    <div class="content-grid"><section class="surface detail-image">${image('cycle/' + slug)}</section><section class="surface prose"><h2>${t('Your observations', lang)}</h2><p>${t('Use a check-in or symptom log to record how you feel. Phase timing can vary from cycle to cycle.', lang)}</p>${link('symptoms', t('Open symptom tracker', lang), { style: 'secondary', glyph: 'right' })}</section></div>`;
}

function levelPicker(_label, fieldName, current, lang = 'en') {
  return renderWellnessRatingCard(fieldName, current, lang);
}

function mood(image, state) {
  const lang = languageOf(state);
  const today = dateKey(new Date());
  const current = state.moods.find(entry => entry.date === today);
  const latestMood = state.mood || state.moods?.[0]?.mood || '';
  const normalizedSpirit = normalizeSpiritMood(latestMood);
  const paused = state.account?.consent === false;
  return `${heading(t('Mood tracker', lang), t('Notice how today feels.', lang))}
    <div class="content-grid"><section class="surface prose mood-card"><h2>${t('How are you feeling today?', lang)}</h2><div data-mood-hero class="mood-portrait">${moodPortrait(image, state.mood, lang, { latestMood, reduceMotion: state.reduceMotion })}</div><div class="choice-grid mood-choices">${moodChoices(image, normalizedSpirit, paused, lang)}</div>
    ${paused ? `<p class="analysis-note">${t('Tracking is paused.', lang)} You can still review your saved history.</p>${link('privacy','Manage tracking consent',{ glyph:'right' })}`
    : `<form class="form-stack mood-details" data-form="checkin">
    <div class="wellness-glass-stage">
      ${levelPicker(t('Energy', lang), 'energy', current?.energy, lang)}
      ${levelPicker(t('Stress', lang), 'stress', current?.stress, lang)}
    </div>
    <button class="action primary" type="submit">${t('Save check-in', lang)}</button></form>
    <details class="mood-journal-disclosure"><summary>${t('Optional journal', lang)}</summary><form class="form-stack" data-form="journal"><label class="field"><span>${t('Journal entry', lang)}</span><textarea name="entry" rows="4" maxlength="500" required placeholder="${escapeHtml(t('What’s on your mind?', lang))}"></textarea></label><button class="action primary" type="submit">${t('Save entry', lang)}</button></form></details>`}</section>
    <div class="stack">${state.moods.length ? (() => {
      const renderMoodRow = entry => `<li><strong>${entry.date}</strong> <span>${t(entry.mood, lang)}</span>${entry.energy === null ? '' : ` <span>${t('Energy', lang)} ${entry.energy}/5</span>`}${entry.stress === null ? '' : ` <span>${t('Stress', lang)} ${entry.stress}/5</span>`}</li>`;
      const recentRows = state.moods.slice(0, 5).map(renderMoodRow).join('');
      const extraRows = state.moods.slice(5).map(renderMoodRow).join('');
      return `<section class="surface prose"><h2>${t('Check-in history', lang)}</h2><ul class="entry-list">${recentRows}</ul>${extraRows ? `<details class="mood-history-more"><summary>${t('See all history', lang)} (${state.moods.length})</summary><ul class="entry-list">${extraRows}</ul></details>` : ''}</section>`;
    })() : ''}
    ${state.journal.length ? `<section class="surface prose"><h2>${t('Journal entries', lang)}</h2><ul class="entry-list">${state.journal.map(entry => `<li>${escapeHtml(entry.note)} <time>${entry.date}</time></li>`).join('')}</ul></section>` : empty(image, 'empty-states/no-journal', t('No journal entries', lang), t('Write a few words about your day when you feel ready.', lang))}</div></div>`;
}

function symptomScreen(image, state) {
  const lang = languageOf(state);
  return `${heading(t('Symptom tracker', lang), t('Keep track of how you feel physically.', lang), button('symptom-dialog', t('Log a symptom', lang), { glyph: 'plus' }))}
    ${state.symptoms.length ? `<section class="surface prose"><h2>${t('Recent entries', lang)}</h2><ul class="entry-list">${state.symptoms.map(entry => `<li class="symptom-entry-row"><span class="symptom-entry-main"><span class="symptom-entry-badge" data-tone="${getSymptomMeta(entry.name).tone}" aria-hidden="true">${renderSymptomIcon(entry.name)}</span><strong>${escapeHtml(t(entry.name, lang))}</strong> <span>${escapeHtml(t(entry.severity, lang))}</span></span> <time>${entry.date} ${entry.time}</time></li>`).join('')}</ul></section>` : empty(image, 'empty-states/no-symptoms', t('No symptoms logged', lang), t('The symptoms you record appear here.', lang))}`;
}

function sleep(image, state) {
  const lang = languageOf(state);
  return `${heading(t('Sleep tracker', lang), t('Record how long you slept and how it felt.', lang), button('sleep-dialog', t('Log sleep', lang), { glyph: 'plus' }))}
    <div class="content-grid"><section class="surface prose"><h2>${t('Sleep history', lang)}</h2>
    ${state.sleep.length ? `<ul class="entry-list">${state.sleep.map(entry => `<li><strong>${entry.date}</strong> <span>${Math.floor(entry.minutes / 60)} h ${entry.minutes % 60} min</span> <span>${entry.quality}</span></li>`).join('')}</ul>` : `<p>${t('No sleep entries yet.', lang)}</p>`}</section>
    <section class="surface detail-image">${image('wellness/sleep-recovery', { decorative: true })}</section></div>`;
}

export function bbtChart(entries = [], fertileWindow = null, today = dateKey(new Date()), lang = 'en') {
  const dayNum = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value + 'T00:00:00Z') / 86_400_000 : null;
  const endDay = dayNum(today);
  const startDay = endDay - 29;
  const points = (entries ?? [])
    .filter(e => typeof e?.bbt === 'number' && Number.isFinite(e.bbt))
    .map(e => ({ date: e.date, day: dayNum(e.date), bbt: e.bbt }))
    .filter(e => e.day !== null && e.day >= startDay && e.day <= endDay)
    .sort((a, b) => a.day - b.day);
  if (points.length < 2) {
    return `<p class="bbt-empty">${t('Log at least two BBT readings to see your curve.', lang)}</p>`;
  }
  const temps = points.map(p => p.bbt);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const yMin = minT - 0.2;
  const yMax = maxT + 0.2;
  const mean = temps.reduce((s, v) => s + v, 0) / temps.length;
  const padL = 36, padR = 12, padT = 14, padB = 24, w = 320, h = 160;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const xAt = day => padL + ((day - startDay) / 29) * plotW;
  const yAt = temp => padT + (1 - (temp - yMin) / (yMax - yMin)) * plotH;

  let fertileRect = '';
  if (fertileWindow?.from && fertileWindow?.to) {
    const fStart = Math.max(startDay, dayNum(fertileWindow.from) ?? startDay);
    const fEnd = Math.min(endDay, dayNum(fertileWindow.to) ?? endDay);
    if (fEnd >= fStart) {
      const rx = xAt(fStart);
      const rw = Math.max(6, xAt(fEnd) - rx);
      fertileRect = `<rect class="bbt-fertile" x="${rx.toFixed(1)}" y="${padT}" width="${rw.toFixed(1)}" height="${plotH}"></rect>`;
    }
  }
  const avgY = yAt(mean).toFixed(1);
  const poly = points.map(p => `${xAt(p.day).toFixed(1)},${yAt(p.bbt).toFixed(1)}`).join(' ');
  const circles = points.map(p => `<circle class="bbt-point" cx="${xAt(p.day).toFixed(1)}" cy="${yAt(p.bbt).toFixed(1)}" r="3.5"><title>${p.date}: ${p.bbt.toFixed(2)} °C</title></circle>`).join('');
  const aria = `Basal body temperature, ${points.length} readings from ${points[0].date} to ${points.at(-1).date}, range ${minT.toFixed(2)}–${maxT.toFixed(2)} °C`;
  return `<figure class="bbt-chart">
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(aria)}">
      ${fertileRect}
      <line class="bbt-average" x1="${padL}" y1="${avgY}" x2="${w - padR}" y2="${avgY}"></line>
      <polyline class="bbt-line" points="${poly}"></polyline>
      ${circles}
      <text class="bbt-axis" x="4" y="${padT + 8}">${yMax.toFixed(1)}°</text>
      <text class="bbt-axis" x="4" y="${padT + plotH}">${yMin.toFixed(1)}°</text>
      <text class="bbt-axis" x="${padL}" y="${h - 5}">${points[0].date.slice(5)}</text>
      <text class="bbt-axis" x="${w - padR}" y="${h - 5}" text-anchor="end">${points.at(-1).date.slice(5)}</text>
    </svg>
    <figcaption class="bbt-legend"><span><i class="bbt-legend-avg" aria-hidden="true"></i> ${t('30-day average', lang)} (${mean.toFixed(2)} °C)</span>${fertileRect ? `<span><i class="bbt-legend-fertile" aria-hidden="true"></i> ${t('Estimated fertile window', lang)}</span>` : ''}</figcaption>
  </figure>`;
}

function fertilityScreen(image, state) {
  const lang = languageOf(state);
  const entries = state.fertility ?? [];
  const paused = state.account?.consent === false;
  const fertileWindow = state.account?.goalMode === 'perimenopause' ? null : state.analysis?.cycle?.estimatedPhase?.fertileWindow;
  return `${heading(t('Body signals & fertility', lang), t('Log basal body temperature (BBT), cervical mucus, LH tests, and flow.', lang), paused ? '' : button('fertility-dialog', t('Log body signals', lang), { glyph: 'plus' }))}
    <section class="surface prose"><h2>${t('Basal body temperature (30-day curve)', lang)}</h2>${bbtChart(entries, fertileWindow, dateKey(new Date()), lang)}</section>
    <div class="content-grid"><section class="surface prose"><h2>${t('Recent body signal logs', lang)}</h2>
    ${entries.length ? `<ul class="entry-list">${entries.map(e => `<li><strong>${e.date}</strong> <span>${[e.bbt != null ? `${e.bbt}°C` : '', e.mucus ? t(e.mucus, lang) : '', e.lh ? `LH: ${t(e.lh, lang)}` : '', e.flow ? `${t('Flow', lang)}: ${t(e.flow, lang)}` : ''].filter(Boolean).join(' · ')}</span></li>`).join('')}</ul>` : `<p>${t('No body signal entries yet. Log BBT, cervical mucus, LH test strips, or flow intensity.', lang)}</p>`}</section>
    <section class="surface detail-image">${image('cycle/ovulatory', { decorative: true })}</section></div>`;
}

function pregnancyScreen(image, state) {
  const lang = languageOf(state);
  const preg = state.analysis?.pregnancy;
  const paused = state.account?.consent === false;
  const completed = new Set(state.pregnancyChecklist ?? []);
  const week = preg?.weeks ?? null;
  const kickSession = state.kickSession ?? { kicks: 0, startedAt: null };
  const kicks = state.kicks ?? [];
  const groupFor = item => {
    if (week == null) return 'upcoming';
    if (week >= item.fromWeek && week <= item.toWeek) return 'this-week';
    return week < item.fromWeek ? 'upcoming' : 'earlier';
  };
  const groups = [
    ['this-week', t('This week', lang)],
    ['upcoming', t('Coming up', lang)],
    ['earlier', t('Earlier', lang)],
  ];
  const renderItems = items => items.map(item => {
    const label = lang === 'id' ? item.titleId : item.title;
    const checked = completed.has(item.id) ? 'checked' : '';
    return `<li><label class="setting"><input type="checkbox" data-checklist-item="${item.id}" ${checked}${paused ? ' disabled' : ''}><span>${escapeHtml(label)} <small>(W${item.fromWeek}–${item.toWeek})</small></span></label> <a class="care-note" href="${escapeHtml(item.source[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source[0])}</a></li>`;
  }).join('');
  return `${link('home', t('Home', lang), { glyph: 'left' })}${heading(t('Pregnancy checklist', lang), preg ? `${t('Week', lang)} ${preg.weeks} + ${preg.days} · Trimester ${preg.trimester} · ${formatDate(preg.dueDate, dateLabel, lang)}` : t('Set your Pregnancy start / LMP in Settings to align weekly items.', lang))}
    <div class="content-grid"><section class="surface prose">
      <div class="kick-counter" data-kick-counter>
        <h2>${t('Fetal kick counter', lang)}</h2>
        <p class="kick-count"><strong>${kickSession.kicks}</strong> ${kickSession.kicks === 1 ? 'kick' : 'kicks'}${kickSession.startedAt ? ` · ${t('started', lang)} ${escapeHtml(kickSession.startedAt)}` : ''}</p>
        ${paused ? `<p class="analysis-note">${t('Tracking is paused.', lang)}</p>` : `<div class="actions">
          ${button('kick-tap', t('Count kick', lang), { glyph: 'plus' })}
          <button type="button" class="action secondary" data-action="kick-save" ${kickSession.kicks ? '' : 'disabled'}>${t('Save session', lang)}</button>
          ${kickSession.kicks ? button('kick-reset', t('Reset', lang), { style: 'text' }) : ''}
        </div>`}
        <h3>${t('Recent kick sessions', lang)}</h3>
        ${kicks.length ? `<ul class="entry-list">${kicks.slice(0, 10).map(k => `<li><strong>${k.date} ${k.startedAt}</strong> <span>${k.kicks} kicks (${Math.floor(k.durationSec / 60)}m ${k.durationSec % 60}s)</span></li>`).join('')}</ul>` : `<p>${t('No kick sessions logged yet.', lang)}</p>`}
        <p class="analysis-note">${t('Contact your obstetric clinician promptly if you notice a sudden decrease in fetal movement.', lang)}</p>
      </div>
      ${preg ? '' : `<p>${link('settings', t('Settings', lang), { style: 'secondary', glyph: 'right' })}</p>`}
      ${groups.map(([key, label]) => {
        const items = pregnancyChecklist.filter(item => groupFor(item) === key);
        return items.length ? `<h2>${label}</h2><ul class="entry-list">${renderItems(items)}</ul>` : '';
      }).join('')}
      <p class="analysis-note">${t('General educational checklist only. Follow your obstetric clinician’s visit and screening schedule.', lang)}</p>
    </section>
    <section class="surface detail-image">${image('editorial/floral-study', { decorative: true })}</section></div>`;
}

function habitsScreen(image, state) {
  const lang = languageOf(state);
  const today = dateKey(new Date());
  const paused = state.account?.consent === false;
  const current = (state.habits ?? []).find(h => h.date === today);
  const habits = state.habits ?? [];
  const meds = state.medications ?? [];
  const methodLabel = contraceptionMethods.find(([k]) => k === (state.account?.contraceptionMethod ?? 'none'))?.[1] ?? 'None';
  return `${link('home', t('Home', lang), { glyph: 'left' })}${heading(t('Habits & meds', lang), t('Track daily hydration, weight, intimacy, custom tags, and medications.', lang))}
    <div class="content-grid">
      <section class="surface prose">
        <h2>${t('Daily habits', lang)}</h2>
        ${paused ? `<p class="analysis-note">${t('Tracking is paused.', lang)}</p>${link('privacy', t('Manage tracking', lang), { glyph: 'right' })}` : `
          <form class="form-stack" data-form="habits">
            ${field(t('Date', lang), 'date', 'date', `value="${today}" max="${today}" required`)}
            <div class="form-columns">
              ${field(t('Daily hydration (glasses)', lang), 'waterGlasses', 'number', `min="0" max="30" value="${current?.waterGlasses ?? ''}"`)}
              ${field(t('Weight (kg)', lang), 'weightKg', 'number', `step="0.1" min="20" max="300" value="${current?.weightKg ?? ''}"`)}
            </div>
            <label class="field"><span>${t('Intimacy', lang)}</span><select name="intimacy"><option value="">${t('Not logged', lang)}</option>${intimacyValues.map(([val, label]) => `<option value="${val}" ${current?.intimacy === val ? 'selected' : ''}>${t(label, lang)}</option>`).join('')}</select></label>
            ${field(t('Custom tags', lang), 'tags', 'text', `value="${escapeHtml((current?.tags ?? []).join(', '))}" placeholder="${escapeHtml(t('Caffeine, Workout', lang))}"`)}
            <div class="tag-chips" role="group" aria-label="${escapeHtml(t('Quick tags', lang))}">${presetTags.map(tag => `<button type="button" class="action secondary" data-add-tag="${escapeHtml(tag)}">+ ${escapeHtml(t(tag, lang))}</button>`).join('')}</div>
            <button class="action primary" type="submit">${t('Save habits', lang)}</button>
          </form>
        `}
        <h2>${t('Recent habit logs', lang)}</h2>
        ${habits.length ? `<ul class="entry-list">${habits.slice(0, 14).map(h => `<li><strong>${h.date}</strong> <span>${[h.waterGlasses != null ? `${h.waterGlasses} glasses` : '', h.weightKg != null ? `${h.weightKg} kg` : '', h.intimacy ?? '', ...(h.tags ?? [])].filter(Boolean).join(' · ')}</span></li>`).join('')}</ul>` : `<p>${t('No habit entries yet.', lang)}</p>`}
      </section>
      <div class="stack">
        <section class="surface prose">
          <h2>${t('Medications & contraception', lang)}</h2>
          <p class="care-note">${t('Contraception method', lang)}: <strong>${escapeHtml(t(methodLabel, lang))}</strong> · ${link('settings', t('Settings', lang))}</p>
          ${paused ? '' : `<form class="form-stack" data-form="medication">
            <div class="form-columns">
              ${field(t('Date', lang), 'date', 'date', `value="${today}" max="${today}" required`)}
              ${field(t('Time', lang), 'time', 'time', 'value="08:00" required')}
            </div>
            ${field(t('Medication or supplement', lang), 'name', 'text', `maxlength="60" required placeholder="${escapeHtml(t('Birth control pill', lang))}"`)}
            <div class="form-columns">
              <label class="field"><span>${t('Category', lang)}</span><select name="category">${medCategories.map(([v, l]) => `<option value="${v}">${escapeHtml(t(l, lang))}</option>`).join('')}</select></label>
              <label class="field"><span>${t('Status', lang)}</span><select name="status"><option value="taken">${t('Taken', lang)}</option><option value="missed">${t('Missed', lang)}</option></select></label>
            </div>
            <button class="action primary" type="submit">${t('Save medication', lang)}</button>
          </form>`}
          <h3>${t('Recent medication logs', lang)}</h3>
          ${meds.length ? `<ul class="entry-list">${meds.slice(0, 14).map(m => `<li><strong>${escapeHtml(m.name)}</strong> <span>${escapeHtml(m.category)} · ${escapeHtml(t(m.status === 'taken' ? 'Taken' : 'Missed', lang))}</span> <time>${m.date} ${m.time}</time></li>`).join('')}</ul>` : `<p>${t('No medication entries yet.', lang)}</p>`}
        </section>
        <section class="surface detail-image">${image('wellness/self-care', { decorative: true })}</section>
      </div>
    </div>`;
}

const partnerTipsByPhase = {
  menstrual: [
    'Offer a warm drink, cozy blanket, or extra rest without asking twice.',
    'Help take over tiring chores or errands so she can recharge comfortably.',
    'Check in gently — low-key quiet company often helps most.',
  ],
  follicular: [
    'Great window for shared walks, fresh plans, or trying something playful together.',
    'Energy is often building — ask what she feels excited to tackle.',
    'Support steady sleep routines to keep momentum balanced.',
  ],
  ovulatory: [
    'Peak social and expressive energy — plan meaningful conversation or quality time.',
    'Stay attentive to her plans and celebrate open communication.',
    'Remind her to hydrate well if the schedule stays busy.',
  ],
  luteal: [
    'Pre-period shifts can heighten sensitivity or fatigue — bring extra patience.',
    'Light, nourishing meals and calm evening wind-down time help reduce tension.',
    'Validate her feelings before rushing into problem-solving.',
  ],
  undetermined: [
    'Listen without judgment and let her set the pace for plans today.',
    'Small thoughtful gestures — water, rest time, a kind message — always count.',
    'Keep plans flexible until she shares what feels helpful.',
  ],
};

const partnerPhaseTitles = {
  menstrual: 'Menstrual phase · Rest & warmth',
  follicular: 'Follicular phase · Fresh momentum',
  ovulatory: 'Ovulatory window · High expression',
  luteal: 'Luteal phase · Cozy patience',
  undetermined: 'Cycle rhythm · Gentle support',
};

function partnerScreen(image, state, query) {
  const lang = languageOf(state);
  const token = query?.get('token');
  if (token) {
    const view = state.partnerView;
    const phaseKey = ['menstrual', 'follicular', 'ovulatory', 'luteal'].includes(view?.phase) ? view.phase : 'undetermined';
    const artId = phaseKey === 'undetermined' ? 'onboarding/self-care' : `cycle/${phaseKey}`;
    const tips = partnerTipsByPhase[phaseKey] ?? partnerTipsByPhase.undetermined;
    return `${heading(t('Partner summary', lang), t('Read-only cycle overview shared by your partner.', lang), `<div class="actions welcome-lang" role="group" aria-label="${escapeHtml(t('Language', lang))}"><button type="button" class="action ${lang === 'en' ? 'primary' : 'secondary'}" data-action="set-language" data-language="en">EN</button><button type="button" class="action ${lang === 'id' ? 'primary' : 'secondary'}" data-action="set-language" data-language="id">ID</button></div>`)}
      <section class="surface prose partner-care-card">${!view || view.error ? `<p>${escapeHtml(view?.error ?? t('Loading partner summary…', lang))}</p>` : `
        <div class="partner-care-head">
          <div class="partner-care-art">${image(artId, { className: 'insight-companion-art', decorative: true, eager: true })}</div>
          <div>
            <span class="care-phase-badge">${escapeHtml(t(partnerPhaseTitles[phaseKey], lang))}</span>
            <h2>${lang === 'id' ? `Ringkasan ${escapeHtml(view.name)}` : `${escapeHtml(view.name)}’s summary`}</h2>
            <p><strong>${t('Current phase:', lang)}</strong> ${escapeHtml(t(view.phase ?? 'undetermined', lang))}${view.cycleDay ? ` (${t('Cycle day', lang)} ${view.cycleDay})` : ''}</p>
          </div>
        </div>
        <div class="partner-tips-box">
          <h3>${t('How to support her today', lang)}</h3>
          <ul class="partner-tips">${tips.map(tip => `<li>${escapeHtml(t(tip, lang))}</li>`).join('')}</ul>
        </div>
        <div class="partner-care-meta">
          ${view.nextEstimate ? `<p><strong>${t('Estimated next period:', lang)}</strong> ${formatDate(view.nextEstimate.from, dateLabel, lang)} – ${formatDate(view.nextEstimate.to, dateLabel, lang)}</p>` : ''}
          ${view.fertileWindow ? `<p><strong>${t('Estimated fertile window:', lang)}</strong> ${formatDate(view.fertileWindow.from, dateLabel, lang)} – ${formatDate(view.fertileWindow.to, dateLabel, lang)}</p>` : ''}
          ${view.pregnancy ? `<p><strong>${t('Pregnancy:', lang)}</strong> ${t('Week', lang)} ${view.pregnancy.weeks} + ${view.pregnancy.days} ${t('days', lang)} (${t('Due', lang)} ${formatDate(view.pregnancy.dueDate, dateLabel, lang)})</p>` : ''}
        </div>
        <p class="privacy-trust-strip">${icon('shield')}<span>${t('Journals, raw symptoms, and private notes are never shared.', lang)}</span></p>
        <p class="analysis-note">${escapeHtml(view.disclaimer ? t(view.disclaimer, lang) : '')}</p>
      `}</section>`;
  }
  const active = state.account?.partnerShare?.active;
  const paused = state.account?.consent === false;
  return `${link('profile', t('Back to profile', lang), { glyph: 'left' })}${heading(t('Partner share', lang), t('Share a read-only cycle phase summary using a revocable link. Journal notes and raw symptoms are never shared.', lang))}
    <section class="surface prose">
      <h2>${t('Share status', lang)}</h2>
      <p>${active ? `${t('Active link created on', lang)} ${state.account.partnerShare.createdAt?.slice(0, 10) ?? ''}. ${t('You can rotate or revoke it anytime.', lang)}` : t('No active partner share link.', lang)}</p>
      ${state.partnerShareToken ? `<p class="recovery-code"><code>${escapeHtml(location.origin + '/#/partner?token=' + state.partnerShareToken)}</code></p><p class="analysis-note">${t('Copy this link now. For security, the full token is only shown once.', lang)}</p>` : ''}
      ${paused ? `<p class="analysis-note">${t('Resume tracking consent in Privacy & data before creating a share link.', lang)}</p>` : `<div class="actions">${button('partner-share', t(active ? 'Rotate share link' : 'Create share link', lang))}${active ? button('partner-revoke', t('Revoke link', lang), { style: 'secondary' }) : ''}</div>`}
    </section>`;
}

const insightFilters = {
  "mood": {
    "label": "Mood",
    "icon": "mood-face",
    "draft": "What can I look for in my mood check-ins?"
  },
  "symptoms": {
    "label": "Symptoms",
    "icon": "symptom-drop",
    "draft": "How can I track recurring cycle symptoms?"
  },
  "sleep": {
    "label": "Sleep",
    "icon": "sleep-stars",
    "draft": "What can I look for in my sleep patterns?"
  }
};

export function careDraft(prompt, state = null) {
  if (prompt === 'cycle-sync') {
    const syncPhase = resolveSyncPhase(state?.analysis, state?.account, state?.account?.consent === false);
    return getCycleSyncPlan(syncPhase, languageOf(state)).lumiQuestion;
  }
  const lang = languageOf(state);
  if (prompt === 'phase') return t(cycleQuestion, lang);
  if (prompt === 'cramp-count') return t('How many times did I log cramps in the last 30 days?', lang);
  if (prompt === 'visit') return t('How can I prepare for a doctor visit?', lang);
  const topic = prompt?.startsWith('insights-') ? prompt.slice(9) : '';
  return Object.hasOwn(insightFilters, topic) ? t(insightFilters[topic].draft, lang) : '';
}

const phaseOrder = ['menstrual', 'follicular', 'fertile', 'luteal'];
const phaseMeta = {
  menstrual: { label: 'Menstrual', asset: 'cycle/menstrual' },
  follicular: { label: 'Follicular', asset: 'cycle/follicular' },
  fertile: { label: 'Ovulatory', asset: 'cycle/ovulatory' },
  luteal: { label: 'Luteal', asset: 'cycle/luteal' },
};

function insightRhythmSvg(recent, selected) {
  if (recent.length < 2) return '';
  const days = recent.map(e => e.days);
  const minD = Math.min(19, ...days) - 2;
  const maxD = Math.max(37, ...days) + 2;
  const span = Math.max(8, maxD - minD);
  const W = 280;
  const H = 84;
  const xAt = i => Math.round((22 + (i / (recent.length - 1)) * (W - 44)) * 10) / 10;
  const yAt = d => Math.round((12 + ((maxD - d) / span) * (H - 24)) * 10) / 10;
  const bandTop = yAt(35);
  const bandHeight = Math.max(4, Math.round((yAt(21) - bandTop) * 10) / 10);
  const points = recent.map((entry, i) => `${xAt(i)},${yAt(entry.days)}`).join(' ');
  const dots = recent.map((entry, i) => {
    const cx = xAt(i);
    const cy = yAt(entry.days);
    const active = entry === selected;
    return `<circle class="rhythm-dot${active ? ' is-active' : ''}" cx="${cx}" cy="${cy}" r="${active ? 4.4 : 3.1}" />`;
  }).join('');
  return `<div class="insight-rhythm-chart" aria-hidden="true">
    <svg class="insight-rhythm-svg" viewBox="0 0 ${W} ${H}">
      <rect class="rhythm-band" x="10" y="${bandTop}" width="${W - 20}" height="${bandHeight}" rx="6" />
      <text class="rhythm-band-label" x="14" y="${Math.max(10, bandTop + 9)}">21–35d</text>
      <polyline class="rhythm-line" points="${points}" />
      ${dots}
    </svg>
  </div>`;
}

function insightTimeline(image, cycle, selectedInterval, lang = 'en') {
  const recent = cycle.intervals.slice(-7);
  const selected = recent.find(entry => entry.to === selectedInterval) ?? recent.at(-1);
  const recentDays = recent.map(entry => entry.days);
  const low = recentDays.length ? Math.min(...recentDays) : 0;
  const high = recentDays.length ? Math.max(...recentDays) : 0;
  const range = low === high ? String(low) : `${low}–${high}`;
  const duration = cycle.medianPeriodDays == null ? t('Unavailable', lang) : `${formatMetric(cycle.medianPeriodDays, lang)} ${t('days', lang)}`;
  const consistency = cycle.consistency;
  const consistencyBadge = consistency
    ? `<span class="insight-rhythm-badge" data-status="${escapeHtml(consistency.status)}">${escapeHtml(t(consistency.label, lang))}${consistency.spread != null ? ` · ±${consistency.spread}${lang === 'id' ? ' hr' : 'd'}` : ''}</span>`
    : '';
  const intervalWord = quantity(recent.length, 'recent interval', 'recent intervals', lang);
  const acrossCopy = lang === 'id'
    ? `${range} ${t('days', lang)} dalam ${intervalWord}`
    : `${range} days across ${intervalWord}`;
  return `<section class="insight-card insight-cycle" aria-labelledby="insight-cycle-title">
    <div class="insight-cycle-summary">
      ${image('editorial/insights-crescent', { className:'insight-cycle-art', decorative:true, eager:true })}
      <div class="insight-cycle-median"><h2 id="insight-cycle-title">${t('Cycle history', lang)}</h2>
        <p class="insight-figure">${cycle.medianDays == null ? '—' : `${formatMetric(cycle.medianDays, lang)} <small>${t('days', lang)}</small>`}</p>
        <p>${t('Median interval between period starts', lang)}</p>
        ${selected ? `<p class="insight-cycle-range">${escapeHtml(acrossCopy)}</p>` : ''}
        ${consistencyBadge}
      </div>
      <div class="insight-cycle-length"><strong>${duration}</strong><p>${t('Median recorded period length', lang)}</p></div>
    </div>
    <div class="insight-cycle-history">
      <div class="section-top"><h3 class="insight-section-title"><span class="insight-heading-icon">${icon('cycle-orbit')}</span>${t('Cycle timeline', lang)}</h3>${recent.length >= 2 ? `<span class="insight-ref-pill">${t('21–35d ref', lang)}</span>` : ''}</div>
      ${selected ? `${insightRhythmSvg(recent, selected)}<ol class="insight-timeline" aria-label="${escapeHtml(t('Cycle timeline', lang))}">
        ${recent.map(entry => `<li><button type="button" data-insight="interval" data-value="${entry.to}" aria-pressed="${entry === selected}" aria-label="${formatDate(entry.to, shortDate, lang)}, ${quantity(entry.days, 'day', 'days', lang)}">
          <strong>${entry.days}</strong><span class="insight-point" aria-hidden="true"></span><time datetime="${entry.to}">${formatDate(entry.to, shortDate, lang)}</time>
        </button></li>`).join('')}
      </ol>
      <div class="insight-interval-detail" data-insight-detail="interval"><span><time datetime="${selected.from}">${formatDate(selected.from, shortDate, lang)}</time> – <time datetime="${selected.to}">${formatDate(selected.to, shortDate, lang)}</time></span><strong>${quantity(selected.days, 'day', 'days', lang)}</strong></div>
      <details data-insight-disclosure="dates"><summary>${t('View all dates', lang)}</summary><ul class="entry-list">${cycle.intervals.toReversed().map(entry => `<li>${formatDate(entry.from, dateLabel, lang)} – ${formatDate(entry.to, dateLabel, lang)} <strong>${quantity(entry.days, 'day', 'days', lang)}</strong></li>`).join('')}</ul>
        <p class="analysis-note">${lang === 'id' ? 'Tanggal awal yang terlewat dapat memperpanjang jarak siklus. Durasi haid dihitung dari catatan yang memiliki tanggal selesai.' : 'Missing starts may lengthen an interval. Period lengths use records with confirmed end dates.'}</p>
      </details>` : `<p class="insight-muted">${lang === 'id' ? 'Catat minimal dua tanggal mulai haid untuk melihat jarak antar siklus.' : 'Log at least two period starts to see the time between them.'}</p>`}
    </div>
  </section>`;
}

function wellnessDays({ from, through }, state) {
  const days = new Map();
  const cursor = new Date(from + 'T00:00:00Z');
  const end = new Date(through + 'T00:00:00Z');
  while (cursor <= end) {
    const date = cursor.toISOString().slice(0, 10);
    days.set(date, { date, weekday:cursor.getUTCDay(), mood:null, symptoms:[], sleep:null });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  for (const mood of state.moods) {
    const day = days.get(mood.date);
    if (day) day.mood = mood;
  }
  for (const symptom of state.symptoms) days.get(symptom.date)?.symptoms.push(symptom);
  for (const sleep of state.sleep) {
    const day = days.get(sleep.date);
    if (day) day.sleep = sleep;
  }
  return days;
}

function insightDayDetail(day, { showTime = false, showCare = false, lang = 'en' } = {}) {
  const mood = day.mood;
  const sleep = day.sleep;
  const scores = mood ? [mood.energy != null ? `${t('Energy', lang)} ${mood.energy}/5` : '', mood.stress != null ? `${t('Stress', lang)} ${mood.stress}/5` : ''].filter(Boolean) : [];
  const moodText = mood?.mood ? escapeHtml(t(mood.mood, lang)) : '';
  const symptoms = day.symptoms.map(entry => `${escapeHtml(t(entry.name, lang))} · ${escapeHtml(t(entry.severity, lang))}${showTime && entry.time ? ` · ${escapeHtml(entry.time)}` : ''}`);
  const sleepText = sleep ? `${Math.floor(sleep.minutes / 60)} ${t('h', lang)} ${sleep.minutes % 60} ${t('min', lang)} · ${escapeHtml(t(sleep.quality, lang))}` : '';
  const topic = showCare ? preferredCareTopic(day) : '';
  const actions = showCare ? link(topic ? 'companion?prompt=insights-' + topic : 'companion?prompt=phase', t('Ask Lumi', lang), { glyph:'spark' }) : '';
  const metrics = [
    ['mood', [moodText, ...scores].filter(Boolean).join(' · ')],
    ['symptoms', symptoms.length ? `<ul>${symptoms.map(entry => `<li>${entry}</li>`).join('')}</ul>` : ''],
    ['sleep', sleepText],
  ];
  return `<div class="insight-day-detail" data-insight-detail="day">
    <h3><time datetime="${day.date}">${formatDate(day.date, dateLabel, lang)}</time></h3>
    ${mood || day.symptoms.length || sleep ? `<dl>${metrics.map(([key,value]) => `<div data-insight-metric="${key}"><dt><span class="insight-metric-icon">${icon(insightFilters[key].icon)}</span>${t(insightFilters[key].label, lang)}</dt><dd>${value || t('No entry', lang)}</dd></div>`).join('')}</dl>` : `<p class="insight-muted">${t('No records for this day.', lang)}</p>`}
    ${actions || ''}
  </div>`;
}

function insightWellnessTotals(wellness, lang = 'en') {
  const { moodDays, symptomCount, symptomDays, sleepMinutes, energy, stress } = wellness;
  const score = value => value?.average == null ? t('Unavailable', lang) : `${formatMetric(value.average, lang)}/5`;
  const groups = (items, label, translateName = false) => items?.length ? `<ul class="entry-list">${items.map(entry => `<li>${escapeHtml(translateName ? t(entry.name, lang) : entry.name)} <strong>${label(entry)}</strong></li>`).join('')}</ul>` : '';
  const symLine = lang === 'id'
    ? `${symptomCount} ${t('entries', lang)} dalam ${quantity(symptomDays ?? 0, 'day', 'days', lang)}`
    : `${quantity(symptomCount, 'entry', 'entries')} across ${quantity(symptomDays ?? 0, 'day')}`;
  const sleepLine = sleepMinutes.count
    ? (lang === 'id'
      ? `${formatMetric(sleepMinutes.average / 60, lang)} jam (${quantity(sleepMinutes.count, 'night', 'nights', lang)})`
      : `${formatMetric(sleepMinutes.average / 60)} h across ${quantity(sleepMinutes.count, 'night')}`)
    : t('Unavailable', lang);
  return `<details data-insight-disclosure="totals"><summary>${t('View 30-day totals', lang)}</summary>
    <dl class="summary-list">
      <div><dt>${t('Mood check-ins', lang)}</dt><dd>${quantity(moodDays, 'day', 'days', lang)}</dd></div>
      <div><dt>${t('Average energy', lang)}</dt><dd>${score(energy)}</dd></div>
      <div><dt>${t('Average stress', lang)}</dt><dd>${score(stress)}</dd></div>
      <div><dt>${t('Symptoms logged', lang)}</dt><dd>${symLine}</dd></div>
      <div><dt>${t('Average sleep', lang)}</dt><dd>${sleepLine}</dd></div>
    </dl>
    ${groups(wellness.moodCounts, entry => quantity(entry.days, 'day', 'days', lang), true)}
    ${groups(wellness.symptomCounts, entry => quantity(entry.count, 'entry', 'entries', lang), true)}
  </details>`;
}

function insightWellness(image, state) {
  const lang = languageOf(state);
  const { wellness } = state.analysis;
  const days = wellnessDays(wellness, state);
  const first = days.values().next().value;
  const selected = days.get(state.insights?.day) ?? [...days.values()].findLast(day => day.mood) ?? days.get(wellness.through);
  const filter = Object.hasOwn(insightFilters,state.insights?.filter) ? state.insights.filter : 'mood';
  const count = filter === 'mood' ? wellness.moodDays : filter === 'symptoms' ? wellness.symptomDays : wellness.sleepMinutes.count;
  const hasRecord = day => filter === 'symptoms' ? day.symptoms.length > 0 : Boolean(day[filter]);
  const weekdays = lang === 'id' ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayButton = day => {
    const active = day === selected;
    const recorded = hasRecord(day);
    const mood = day.mood?.mood;
    const marker = filter === 'mood' && moods.includes(mood)
      ? image('mood/' + mood.toLowerCase(), { decorative:true })
      : icon(insightFilters[filter].icon);
    const label = recorded ? (filter === 'mood' && mood ? t(mood, lang) : `${t(insightFilters[filter].label, lang)}`) : t('No entry', lang);
    const moodToneAttr = filter === 'mood' && recorded && moods.includes(mood) ? ` data-mood-tone="${moodAssetSlug(mood)}"` : '';
    return `<button type="button" data-insight="day" data-value="${day.date}"${moodToneAttr} aria-pressed="${active}" ${active ? '' : 'tabindex="-1"'} class="insight-day${recorded ? ' has-record' : ''}" aria-label="${formatDate(day.date, dateLabel, lang)}, ${escapeHtml(label)}"><time datetime="${day.date}">${Number(day.date.slice(-2))}</time><span class="insight-day-mark" aria-hidden="true">${recorded ? marker : ''}</span></button>`;
  };
  const coverageSuffix = filter === 'mood' ? t('mood check-ins', lang) : filter === 'symptoms' ? t('symptoms logged', lang) : t('sleep logged', lang);
  const coverageLine = lang === 'id'
    ? `${quantity(count ?? 0, 'day', 'days', lang)} · ${coverageSuffix}`
    : `${quantity(count ?? 0, 'day')} with ${coverageSuffix}`;
  return `<section class="insight-card insight-wellness" aria-labelledby="insight-wellness-title" data-filter="${filter}">
    <h2 id="insight-wellness-title">${t('Wellness over 30 days', lang)}</h2>
    <p class="insight-muted">${formatDate(wellness.from, shortDate, lang)} – ${formatDate(wellness.through, dateLabel, lang)}</p>
    <div class="insight-filters" role="group" aria-label="${escapeHtml(t('Wellness over 30 days', lang))}">
      ${Object.entries(insightFilters).map(([key,{label,icon:glyph}]) => `<button type="button" data-insight="filter" data-value="${key}" aria-pressed="${filter === key}">${icon(glyph)}${t(label, lang)}</button>`).join('')}
    </div>
    <div class="insight-days-scroll"><div class="insight-days" role="group" aria-label="${escapeHtml(t('Wellness over 30 days', lang))}">
      ${weekdays.map(label => `<span class="insight-weekday" aria-hidden="true">${label}</span>`).join('')}
      ${'<span aria-hidden="true"></span>'.repeat((first.weekday + 6) % 7)}
      ${[...days.values()].map(dayButton).join('')}
    </div></div>
    <p class="insight-coverage">${coverageLine}</p>
    ${insightDayDetail(selected, { showCare:state.account?.consent !== false, lang })}
    ${insightWellnessTotals(wellness, lang)}
  </section>`;
}

function localizeStory(story, lang) {
  if (lang !== 'id' || !story) return story;
  if (story.id === 'cycle-rhythm') {
    const labelMatch = /^([^(]+?)\s*\((\d+)d median\)/.exec(story.headline);
    const label = labelMatch ? t(labelMatch[1].trim(), 'id') : t('Steady rhythm', 'id');
    const median = labelMatch ? labelMatch[2] : '';
    const metric = story.metric?.replace(/d$/, ' hr') ?? '';
    const intMatch = /Across (\d+) recent intervals \(([^)]+)\)/.exec(story.detail ?? '');
    const count = intMatch?.[1] ?? '';
    const inRange = (intMatch?.[2] ?? '').includes('all within');
    const detail = count
      ? `Dalam ${count} interval terakhir (${inRange ? 'semuanya dalam rentang referensi 21–35 hari' : 'bervariasi di sekitar rentang referensi 21–35 hari'}).`
      : story.detail;
    return {
      ...story,
      headline: median ? `${label} (median ${median} hari)` : label,
      metric,
      detail,
    };
  }
  if (story.id === 'energy-peak') {
    const phMatch = /Energy peaks in (\w+)/.exec(story.headline);
    const peakPhase = phMatch ? t(phMatch[1], 'id') : '';
    const detMatch = /reaches ([\d.]+)\/5 in your (\w+) days vs ([\d.]+)\/5 in (\w+) days/.exec(story.detail ?? '');
    const detail = detMatch
      ? `Rata-rata energi mencapai ${detMatch[1]}/5 pada fase ${t(detMatch[2].charAt(0).toUpperCase() + detMatch[2].slice(1), 'id').toLowerCase()} vs ${detMatch[3]}/5 pada fase ${t(detMatch[4].charAt(0).toUpperCase() + detMatch[4].slice(1), 'id').toLowerCase()}.`
      : story.detail;
    return {
      ...story,
      headline: peakPhase ? `Energi memuncak di ${peakPhase}` : story.headline,
      detail,
    };
  }
  if (story.id === 'symptom-cluster') {
    const hMatch = /^(.+?) clusters in (\w+)$/.exec(story.headline);
    const symName = hMatch ? t(hMatch[1], 'id') : '';
    const phaseName = hMatch ? t(hMatch[2], 'id') : '';
    const mMatch = /^(\d+) of (\d+)$/.exec(story.metric ?? '');
    return {
      ...story,
      headline: hMatch ? `${symName} lebih sering di ${phaseName}` : story.headline,
      metric: mMatch ? `${mMatch[1]} dari ${mMatch[2]}` : story.metric,
      detail: mMatch && symName && phaseName
        ? `${mMatch[1]} dari ${mMatch[2]} catatan ${symName.toLowerCase()} muncul pada fase ${phaseName.toLowerCase()}.`
        : story.detail,
    };
  }
  if (story.id === 'sleep-stress') {
    const isCalmer = story.headline?.includes('calmer');
    const metric = story.metric?.replace(' min', ' mnt') ?? '';
    const sMatch = /averages ([\d.]+) h .*? vs ([\d.]+) h/.exec(story.detail ?? '');
    return {
      ...story,
      headline: isCalmer ? 'Tidur lebih panjang saat stres rendah' : 'Tidur lebih lama saat stres tinggi',
      metric,
      detail: sMatch
        ? `Rata-rata tidur ${sMatch[1]} jam pada hari stres rendah (1–2/5) vs ${sMatch[2]} jam pada hari stres tinggi (4–5/5).`
        : story.detail,
    };
  }
  return story;
}

function renderBodyStories(image, stories = [], lang = 'en') {
  if (!stories.length) return '';
  const cards = stories.map(raw => {
    const story = localizeStory(raw, lang);
    const asset = phaseMeta[story.phase]?.asset ?? 'onboarding/self-care';
    return `<article class="surface insight-story-card" data-story-kind="${escapeHtml(story.kind)}">
      <div class="story-head">
        <span class="story-avatar">${image(asset, { decorative: true, eager: true })}</span>
        <span class="story-metric-pill">${escapeHtml(story.metric)}</span>
      </div>
      <h3>${escapeHtml(story.headline)}</h3>
      <p>${escapeHtml(story.detail)}</p>
    </article>`;
  }).join('');
  return `<section class="insight-stories-section" aria-labelledby="insight-stories-title">
    <div class="section-top">
      <h2 id="insight-stories-title">${t('Your body stories', lang)}</h2>
    </div>
    <div class="insight-stories">${cards}</div>
    <div class="insight-stories-cta">${link('companion?prompt=insights-mood', t('Ask Lumi about my patterns', lang), { style: 'secondary', glyph: 'spark' })}</div>
  </section>`;
}

function renderSymptomDetective(image, detective = [], selectedId = '', lang = 'en') {
  if (!detective.length) return '';
  const active = detective.find(item => item.id === selectedId) ?? detective[0];
  const maxCount = Math.max(1, ...phaseOrder.map(p => active.byPhase?.[p] ?? 0));
  const pills = detective.map(item => {
    const isMood = item.kind === 'mood' && moods.includes(item.name);
    const glyph = isMood ? image('mood/' + item.name.toLowerCase(), { className: 'detective-mood-icon', decorative: true }) : icon('symptom-drop');
    const label = t(item.name, lang);
    return `<button type="button" class="detective-pill" data-insight="detective" data-value="${escapeHtml(item.id)}" aria-pressed="${item === active}">${glyph}<span>${escapeHtml(label)}</span><span class="detective-count">${item.total}</span></button>`;
  }).join('');
  const bars = phaseOrder.map(phase => {
    const count = active.byPhase?.[phase] ?? 0;
    const pct = count ? Math.max(10, Math.round((count / maxCount) * 100)) : 0;
    return `<div class="detective-bar-row" data-phase="${phase}">
      <span class="detective-phase-name">${t(phaseMeta[phase].label, lang)}</span>
      <div class="detective-bar-track" aria-hidden="true"><span class="detective-bar-fill" style="width:${pct}%"></span></div>
      <span class="detective-bar-val">${count}</span>
    </div>`;
  }).join('');
  const activeTitle = t(active.name, lang);
  return `<section class="insight-card detective-card" aria-labelledby="detective-title">
    <div class="section-top">
      <div><h2 id="detective-title">${t('Symptom & mood detective', lang)}</h2><p class="insight-muted">${t('Select any mood or symptom to see where it concentrates across your phases.', lang)}</p></div>
    </div>
    <div class="detective-pills" role="group" aria-label="${t('Symptom & mood detective', lang)}">${pills}</div>
    <div class="detective-detail" data-insight-detail="detective">
      <div class="detective-detail-head">
        <h3>${escapeHtml(activeTitle)}</h3>
        <span class="detective-peak-badge">${t('Most frequent in', lang)} ${t(phaseMeta[active.peakPhase].label, lang)}</span>
      </div>
      <div class="detective-bars">${bars}</div>
    </div>
  </section>`;
}

function renderPhaseMap(image, corr, lang = 'en') {
  if (!corr) return '';
  const activePhases = phaseOrder.filter(p => (corr.symptomsByPhase?.[p]?.length ?? 0) > 0 || corr.averagesByPhase?.[p]);
  if (!activePhases.length) return '';
  const cards = activePhases.map(p => {
    const meta = phaseMeta[p];
    const avg = corr.averagesByPhase?.[p];
    const syms = corr.symptomsByPhase?.[p] ?? [];
    const moodName = avg?.dominantMood && moods.includes(avg.dominantMood) ? avg.dominantMood : null;
    const moodChip = moodName
      ? `<span class="phase-mood-pill">${image('mood/' + moodName.toLowerCase(), { className: 'phase-mood-art', decorative: true })}<span>${escapeHtml(t(moodName, lang))}</span></span>`
      : '';
    const meters = [
      avg?.energy != null ? `<div class="phase-meter"><span class="phase-meter-label">${icon('spark')}<span>${t('Energy', lang)}</span></span><div class="phase-meter-track" aria-hidden="true"><span class="phase-meter-fill is-energy" style="width:${Math.round((avg.energy / 5) * 100)}%"></span></div><strong>${avg.energy}/5</strong></div>` : '',
      avg?.stress != null ? `<div class="phase-meter"><span class="phase-meter-label">${icon('alert')}<span>${t('Stress', lang)}</span></span><div class="phase-meter-track" aria-hidden="true"><span class="phase-meter-fill is-stress" style="width:${Math.round((avg.stress / 5) * 100)}%"></span></div><strong>${avg.stress}/5</strong></div>` : '',
      avg?.sleepHours != null ? `<div class="phase-meter"><span class="phase-meter-label">${icon('moon')}<span>${t('Sleep', lang)}</span></span><div class="phase-meter-track" aria-hidden="true"><span class="phase-meter-fill is-sleep" style="width:${Math.min(100, Math.round((avg.sleepHours / 9) * 100))}%"></span></div><strong>${formatMetric(avg.sleepHours, lang)} ${t('h', lang)}</strong></div>` : '',
    ].filter(Boolean).join('');
    const chips = syms.length
      ? `<div class="phase-sym-chips">${syms.map(s => `<span class="inspector-chip">${escapeHtml(t(s.name, lang))} (${s.count})</span>`).join('')}</div>`
      : '';
    return `<article class="phase-corr-card" data-phase="${p}">
      <div class="phase-corr-head">
        <span class="phase-corr-art">${image(meta.asset, { decorative: true })}</span>
        <div>
          <h3>${t(meta.label, lang)}</h3>
          ${avg?.days ? `<span class="phase-corr-days">${quantity(avg.days, 'day', 'days', lang)}</span>` : ''}
        </div>
        ${moodChip}
      </div>
      ${meters ? `<div class="phase-meters">${meters}</div>` : ''}
      ${chips}
    </article>`;
  }).join('');
  return `<section class="surface prose phase-corr-section" aria-labelledby="phase-corr-title">
    <h2 id="phase-corr-title">${t('Phase patterns & correlations', lang)}</h2>
    <div class="phase-corr-grid">${cards}</div>
    <p class="analysis-note">${t('Correlations group saved logs by days since each logged period start.', lang)}</p>
  </section>`;
}

function renderInsightsTabs(activeTab, lang) {
  const tabs = [
    ['overview', t('Overview', lang)],
    ['trends', t('Trends', lang)],
    ['patterns', t('Patterns', lang)],
    ['report', t('Report', lang)],
  ];
  return `<div class="insights-tabs" role="tablist" aria-label="${escapeHtml(t('Insights section', lang))}">
    ${tabs.map(([id, label]) => `<button type="button" class="insights-tab" role="tab" aria-selected="${activeTab === id}" data-action="insights-tab" data-insights-tab="${id}">${escapeHtml(label)}</button>`).join('')}
  </div>`;
}

function renderConsistencyHero(cycle, lang) {
  const consistency = cycle?.consistency;
  const intervalsCount = cycle?.intervals?.length ?? 0;
  const median = cycle?.medianDays != null ? formatMetric(cycle.medianDays) : null;
  const isSteady = consistency?.label === 'Steady';
  const headline = intervalsCount >= 2
    ? (lang === 'id'
      ? (isSteady ? 'Ritme Anda stabil' : 'Ritme Anda bervariasi')
      : (isSteady ? 'Your rhythm is steady' : 'Your rhythm varies across cycles'))
    : t('Not enough data yet', lang);
  const subcopy = intervalsCount >= 2 && median
    ? (lang === 'id'
      ? `Dalam ${intervalsCount} interval tercatat, panjang siklus cenderung berada di sekitar median ${median} hari.`
      : `Across ${intervalsCount} observed intervals, cycle length centers around a ${median}-day median.`)
    : (lang === 'id'
      ? 'Catat minimal 3 awal haid untuk melihat ringkasan konsistensi siklus Anda.'
      : 'Log at least 3 period starts to summarize cycle consistency.');
  return `<section class="surface insight-hero-banner" aria-labelledby="insight-hero-title">
    <div class="insight-hero-orbit" aria-hidden="true"><span class="insight-hero-moon"></span><span class="insight-hero-sprout"></span></div>
    <div class="insight-hero-copy">
      <span class="insight-hero-eyebrow">${t('Monthly rhythm', lang)}</span>
      <h2 id="insight-hero-title">${escapeHtml(headline)}</h2>
      <p>${escapeHtml(subcopy)}</p>
    </div>
  </section>`;
}

function renderAnalyticsKpiBento(state, lang) {
  const { analysis } = state;
  const cycle = analysis?.cycle ?? {};
  const wellness = analysis?.wellness ?? {};
  const median = cycle.medianDays != null ? formatMetric(cycle.medianDays) : '—';
  const intervalsCount = cycle.intervals?.length ?? 0;
  const statusBadge = cycle.consistency?.label ? t(cycle.consistency.label, lang) : '';
  const cycleSub = intervalsCount ? `${intervalsCount} ${t('intervals', lang)}` : t('Not enough data yet', lang);

  const energyEntries = (state.moods ?? []).filter(m => typeof m.energy === 'number' && m.date >= (wellness.from ?? ''));
  const energyAvg = wellness.energy?.average != null ? formatMetric(wellness.energy.average) : null;
  const counts = [1, 2, 3, 4, 5].map(lvl => energyEntries.filter(m => m.energy === lvl).length);
  const maxBar = Math.max(1, ...counts);
  const bars = counts.map((c, idx) => {
    const pct = energyEntries.length ? Math.max(14, Math.round((c / maxBar) * 100)) : 22;
    return `<span class="kpi-energy-bar${energyEntries.length && c > 0 ? ' is-filled' : ''}" style="--bar-h:${pct}%" title="${idx + 1}/5: ${c}"></span>`;
  }).join('');

  return `<section class="insight-kpi-grid" aria-label="Key wellness metrics">
    <article class="surface insight-kpi-card">
      <div class="kpi-head"><span class="kpi-label">${t('Average cycle', lang)}</span>${statusBadge ? `<span class="kpi-badge">${icon('check')}<span>${escapeHtml(statusBadge)}</span></span>` : ''}</div>
      <div class="kpi-main"><strong>${escapeHtml(median)}</strong><span>${cycle.medianDays != null ? t('days', lang) : ''}</span></div>
      <p class="kpi-foot">${escapeHtml(cycleSub)}</p>
    </article>
    <article class="surface insight-kpi-card">
      <div class="kpi-head"><span class="kpi-label">${t('Energy score', lang)}</span></div>
      <div class="kpi-body-split">
        <div class="kpi-main">${energyAvg ? `<strong>${escapeHtml(energyAvg)}</strong><span>/ 5</span>` : `<strong class="kpi-empty-val">${escapeHtml(t('Not logged', lang))}</strong>`}</div>
        <div class="kpi-energy-bars" aria-hidden="true">${bars}</div>
      </div>
      <p class="kpi-foot">${energyEntries.length ? `${energyEntries.length} ${t('entries', lang)} · ${t('Last 30 days', lang)}` : t('Tap mood check-in to record energy', lang)}</p>
    </article>
  </section>`;
}

function renderWellnessTrendChart(state, lang) {
  const fromDate = state.analysis?.wellness?.from ?? '';
  const points = (state.moods ?? [])
    .filter(m => m.date >= fromDate && (m.energy != null || m.stress != null))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  if (points.length < 2) {
    return `<section class="surface prose insight-trend-card" aria-labelledby="trend-chart-title">
      <div class="section-top"><h2 id="trend-chart-title">${t('Energy & stress trend', lang)}</h2><span class="care-kind-pill">${t('Last 30 days', lang)}</span></div>
      <p class="insight-muted">${t('Need at least 2 check-ins with energy or stress logs to plot a trend.', lang)}</p>
    </section>`;
  }

  const w = 360;
  const h = 148;
  const padX = 24;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;
  const xAt = idx => (points.length === 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW);
  const yAt = val => padY + (1 - (val - 1) / 4) * plotH;

  const energyPts = points.map((p, i) => (p.energy != null ? `${xAt(i).toFixed(1)},${yAt(p.energy).toFixed(1)}` : null)).filter(Boolean);
  const stressPts = points.map((p, i) => (p.stress != null ? `${xAt(i).toFixed(1)},${yAt(p.stress).toFixed(1)}` : null)).filter(Boolean);
  const lastPoint = points.at(-1);
  const activeIdx = points.length - 1;
  const defaultTip = `${formatDate(lastPoint.date, shortDate, lang)} · ${escapeHtml(t(lastPoint.mood, lang))}${lastPoint.energy != null ? ` · ${t('Energy', lang)} ${lastPoint.energy}/5` : ''}${lastPoint.stress != null ? ` · ${t('Stress', lang)} ${lastPoint.stress}/5` : ''}`;

  const hotspotButtons = points.map((p, i) => {
    const yVal = p.energy ?? p.stress ?? 3;
    const leftPct = ((xAt(i) / w) * 100).toFixed(2);
    const topPct = ((yAt(yVal) / h) * 100).toFixed(2);
    const label = `${formatDate(p.date, shortDate, lang)}, ${t(p.mood, lang)}, ${p.energy != null ? `${t('Energy', lang)} ${p.energy}/5` : ''} ${p.stress != null ? `${t('Stress', lang)} ${p.stress}/5` : ''}`.trim();
    return `<button type="button" class="trend-hotspot" style="left:${leftPct}%;top:${topPct}%" data-trend-point="${i}" data-x="${xAt(i).toFixed(1)}" data-date="${escapeHtml(formatDate(p.date, shortDate, lang))}" data-mood="${escapeHtml(t(p.mood, lang))}" data-energy="${p.energy ?? ''}" data-stress="${p.stress ?? ''}" aria-pressed="${i === activeIdx}" aria-label="${escapeHtml(label)}"></button>`;
  }).join('');

  return `<section class="surface insight-trend-card" aria-labelledby="trend-chart-title">
    <div class="section-top">
      <h2 id="trend-chart-title">${t('Energy & stress trend', lang)}</h2>
      <div class="trend-legend"><span><i class="trend-dot is-energy" aria-hidden="true"></i>${t('Energy', lang)}</span><span><i class="trend-dot is-stress" aria-hidden="true"></i>${t('Stress', lang)}</span></div>
    </div>
    <div class="trend-tooltip" data-trend-tooltip aria-live="polite">${defaultTip}</div>
    <div class="trend-svg-stage" data-trend-stage>
      <svg viewBox="0 0 ${w} ${h}" class="trend-svg" aria-hidden="true">
        ${[1, 3, 5].map(lvl => `<line class="trend-gridline" x1="${padX}" y1="${yAt(lvl).toFixed(1)}" x2="${w - padX}" y2="${yAt(lvl).toFixed(1)}" /><text class="trend-axis-label" x="6" y="${(yAt(lvl) + 3).toFixed(1)}">${lvl}</text>`).join('')}
        <line class="trend-scrub-line" data-trend-scrub-line x1="${xAt(activeIdx).toFixed(1)}" y1="${padY - 4}" x2="${xAt(activeIdx).toFixed(1)}" y2="${(h - padY + 4).toFixed(1)}" />
        ${energyPts.length >= 2 ? `<polyline class="trend-line is-energy" points="${energyPts.join(' ')}" />` : ''}
        ${stressPts.length >= 2 ? `<polyline class="trend-line is-stress" points="${stressPts.join(' ')}" />` : ''}
        ${points.map((p, i) => `${p.energy != null ? `<circle class="trend-dot-svg is-energy" cx="${xAt(i).toFixed(1)}" cy="${yAt(p.energy).toFixed(1)}" r="4" />` : ''}${p.stress != null ? `<circle class="trend-dot-svg is-stress" cx="${xAt(i).toFixed(1)}" cy="${yAt(p.stress).toFixed(1)}" r="4" />` : ''}`).join('')}
      </svg>
      <div class="trend-hotspots" aria-label="${escapeHtml(t('Select a point to inspect logged energy and stress.', lang))}">${hotspotButtons}</div>
    </div>
    <p class="analysis-note">${t('Data basis', lang)}: ${points.length} ${t('entries', lang)} · ${t('Last 30 days', lang)}. ${t('Insights reflect only your saved entries and are informational, not a medical diagnosis.', lang)}</p>
  </section>`;
}

function renderMoodSleepBento(state, lang) {
  const counts = state.analysis?.wellness?.moodCounts ?? [];
  const totalMood = counts.reduce((sum, item) => sum + item.days, 0);
  const moodSegs = totalMood
    ? `<div class="mood-dist-bar" aria-hidden="true">${counts.map(c => `<span class="mood-dist-seg" data-mood-tone="${moodAssetSlug(c.name) || 'calm'}" style="width:${Math.max(8, Math.round((c.days / totalMood) * 100))}%"></span>`).join('')}</div>
       <ul class="mood-dist-list">${counts.map(c => `<li><span>${escapeHtml(t(c.name, lang))}</span><strong>${c.days}${lang === 'id' ? ' hr' : 'd'}</strong></li>`).join('')}</ul>`
    : `<p class="insight-muted">${t('No mood logs recorded yet.', lang)}</p>`;

  const sleep = state.analysis?.wellness?.sleepMinutes;
  const avgHrs = sleep?.count ? `${formatMetric(sleep.average / 60, lang)} ${lang === 'id' ? 'jam' : 'h'}` : t('Not logged', lang);
  const sleepMeta = sleep?.count
    ? `${quantity(sleep.count, 'night', 'nights', lang)} · ${t('Last 30 days', lang)}`
    : t('Log sleep', lang);

  return `<section class="insight-kpi-grid insight-mood-sleep-bento">
    <article class="surface insight-kpi-card">
      <div class="kpi-head"><span class="kpi-label">${t('Mood distribution', lang)}</span><span class="kpi-sub-count">${totalMood ? `${totalMood}${lang === 'id' ? ' hr' : 'd'}` : ''}</span></div>
      ${moodSegs}
    </article>
    <article class="surface insight-kpi-card">
      <div class="kpi-head"><span class="kpi-label">${t('Sleep pattern', lang)}</span></div>
      <div class="kpi-main"><strong>${escapeHtml(avgHrs)}</strong><span>${sleep?.count ? t('Average duration', lang) : ''}</span></div>
      <p class="kpi-foot">${escapeHtml(sleepMeta)}</p>
    </article>
  </section>`;
}

export function renderInsightsContent(image, state) {
  const lang = languageOf(state);
  const { analysis } = state;
  const tab = ['overview', 'trends', 'patterns', 'report'].includes(state.insightsTab) ? state.insightsTab : 'overview';
  const topSymptom = analysis.wellness?.symptomCounts?.[0];
  const prepSummary = [
    analysis.cycle?.medianDays != null ? `${formatMetric(analysis.cycle.medianDays, lang)} ${lang === 'id' ? 'hari median' : 'd median'}` : '',
    analysis.cycle?.consistency?.label ? t(analysis.cycle.consistency.label, lang) : '',
    topSymptom ? `${t(topSymptom.name, lang)} (${topSymptom.count})` : '',
  ].filter(Boolean).join(' · ');

  const doctorCard = `<div class="insight-report">
    <section class="surface insight-doctor-card" aria-labelledby="doctor-prep-title">
      <div class="doctor-prep-body">
        <div>
          <h2 id="doctor-prep-title">${t('Doctor visit prep', lang)}</h2>
          <p class="insight-muted">${prepSummary ? escapeHtml(prepSummary) : t('Summary ready for your clinician', lang)}</p>
        </div>
        <div class="actions">
          ${link('report', t('Open health report', lang), { style: 'secondary', glyph: 'note' })}
          ${link('companion?prompt=visit', t('Prepare doctor questions', lang), { glyph: 'spark' })}
        </div>
      </div>
      <p class="privacy-trust-strip">${icon('shield')}<span>${t('Encrypted locally on this device · No paywall · No ad tracking', lang)}</span></p>
    </section>
  </div>`;

  if (tab === 'trends') {
    return `${insightTimeline(image, analysis.cycle, state.insights?.interval, lang)}${renderWellnessTrendChart(state, lang)}${insightWellness(image, state)}`;
  }
  if (tab === 'patterns') {
    return `${renderSymptomDetective(image, analysis.correlations?.detective, state.insights?.detective, lang)}${renderPhaseMap(image, analysis.correlations, lang)}`;
  }
  if (tab === 'report') {
    return doctorCard;
  }
  return `${renderWrappedEntryCard(state, lang)}${renderAnalyticsKpiBento(state, lang)}${renderBodyStories(image, analysis.stories, lang)}${renderMoodSleepBento(state, lang)}${doctorCard}`;
}

function insights(image, state) {
  const lang = languageOf(state);
  const { analysis } = state;
  const title = heading(t('Insights', lang), t('Patterns from your own records.', lang));
  const hs = analysis?.habitsSummary;
  const hasHabits = (hs?.loggedDays ?? 0) > 0 || (hs?.medsTaken ?? 0) > 0 || (hs?.medsMissed ?? 0) > 0;
  if (state.account?.consent === false || !analysis || !(analysis.cycle.loggedPeriods || analysis.wellness.moodDays || analysis.wellness.symptomCount || analysis.wellness.sleepMinutes.count || analysis.fertility?.count || hasHabits)) {
    return title + empty(image,'empty-states/no-insights','No personal insights yet','Log a period or a wellness check-in to see your real history here.',link('cycle','Open cycle tracker',{ style:'secondary', glyph:'right' }));
  }
  const activeTab = ['overview', 'trends', 'patterns', 'report'].includes(state.insightsTab) ? state.insightsTab : 'overview';
  const fert = analysis.fertility;
  const fertilityCard = activeTab === 'patterns' && fert?.count
    ? `<section class="surface prose"><h2>${t('Body signals (last 30 days)', lang)}</h2><p>${quantity(fert.count, 'logged day', 'logged days', lang)}.</p><dl class="summary-list"><div><dt>${t('Average BBT', lang)}</dt><dd>${fert.averageBbt != null ? `${formatMetric(fert.averageBbt, lang)} °C` : '—'}</dd></div><div><dt>${t('Latest LH / Mucus', lang)}</dt><dd>${escapeHtml([fert.latestLh ? t(fert.latestLh, lang) : '', fert.latestMucus ? t(fert.latestMucus, lang) : ''].filter(Boolean).join(' · ') || '—')}</dd></div></dl>${link('fertility', t('View body signals', lang), { glyph: 'right' })}</section>`
    : '';
  const flags = analysis.cycle.flags ?? [];
  const flagsCard = activeTab === 'report' && flags.length
    ? `<section class="surface prose"><h2>${t('Cycle pattern notices', lang)}</h2><ul class="flag-list">${flags.map(f => `<li>${escapeHtml(t(f.message, lang))}</li>`).join('')}</ul><p class="analysis-note">${lang === 'id' ? 'Dihitung dari tanggal yang tersimpan; bukan diagnosis medis. Bagikan Laporan Kesehatan ke dokter bila pola ini terus berulang.' : 'Observed from saved dates only; not a diagnosis. Share your Health Report with a clinician if patterns persist.'}</p></section>`
    : '';

  const shift = analysis.lutealShift;
  const lutealShiftCard = activeTab === 'report' && shift?.detected
    ? `<section class="surface prose luteal-shift-card" aria-labelledby="luteal-shift-title">
        <div class="section-top"><h2 id="luteal-shift-title">${t('Luteal mood & stress shift (PMDD awareness)', lang)}</h2><span class="care-kind-pill">${t('Pattern observed', lang)}</span></div>
        <p>${t('Logged entries show noticeably higher stress or heavier moods in your luteal phase compared with follicular days', lang)}${shift.lutealStress != null && shift.follicularStress != null ? ` (${t('Stress', lang)} ${shift.lutealStress}/5 vs ${shift.follicularStress}/5)` : ''}${shift.lutealLowShare > 0 ? ` · ${Math.round(shift.lutealLowShare * 100)}% ${t('Low / Tired / Tender check-ins in luteal', lang)}` : ''}.</p>
        <p class="analysis-note">${t('Observed from saved logs only — not a diagnosis. Clinical PMDD tracking reviews at least two consecutive cycles; export your report to share with a healthcare professional.', lang)}</p>
      </section>`
    : '';

  const peri = analysis.perimenopause;
  const periCard = activeTab === 'patterns' && (state.account?.goalMode === 'perimenopause' || (peri?.recent30?.total ?? 0) > 0)
    ? `<section class="surface prose"><h2>${t('Perimenopause 30-day trend', lang)}</h2><p>${lang === 'id'
      ? `30 hari terakhir: ${peri.recent30.hotFlashes} sensasi panas, ${peri.recent30.nightSweats} keringat malam, ${peri.recent30.poorSleep} malam tidur kurang nyenyak (tren: <strong>${escapeHtml(t(peri.trend === 'steady' ? 'Steady' : peri.trend, lang))}</strong>).`
      : `Last 30 days: ${peri.recent30.hotFlashes} hot flashes, ${peri.recent30.nightSweats} night sweats, ${peri.recent30.poorSleep} poor sleep nights (trend: <strong>${escapeHtml(peri.trend)}</strong>).`}</p></section>`
    : '';

  const habitsCard = activeTab === 'patterns' && hasHabits
    ? `<section class="surface prose"><h2>${t('Habits & meds summary', lang)}</h2><dl class="summary-list"><div><dt>${t('Average water', lang)}</dt><dd>${hs.averageWater != null ? `${formatMetric(hs.averageWater, lang)} ${t('glasses', lang)}` : '—'}</dd></div><div><dt>${t('Latest weight', lang)}</dt><dd>${hs.latestWeight != null ? `${hs.latestWeight} kg` : '—'}</dd></div><div><dt>${t('Meds taken / missed', lang)}</dt><dd>${hs.medsTaken} / ${hs.medsMissed}</dd></div></dl>${hs.topTags.length ? `<p class="care-note">${t('Top tags', lang)}: ${hs.topTags.map(tg => `${escapeHtml(tg.name)} (${tg.count})`).join(', ')}</p>` : ''}${link('habits', t('Habits & meds', lang), { glyph: 'right' })}</section>`
    : '';

  return `${title}${renderInsightsTabs(activeTab, lang)}<div data-insights-content>${renderInsightsContent(image,state)}</div>${lutealShiftCard}${flagsCard}${fertilityCard}${periCard}${habitsCard}<p class="insight-announcement" data-insight-announcement role="status"></p>`;
}

export const carePrompts = [
  ['Cycle timing', 'How do I count time between period starts?'],
  ['Understand estimates', 'How do period estimates work?'],
  ['My saved records', 'Can you summarize my saved records?'],
  ['Prepare for a visit', 'How can I prepare for a doctor visit?'],
  ['Cycle phases', 'What do cycle phases mean?'],
  ['Log symptoms', 'How should I log period pain or symptoms?'],
];

export const carePromptMeta = [
  {
    icon: 'cycle',
    tone: 'blush',
    subtitle: 'Learn how cycle length is measured.',
    idTitle: 'Hitungan siklus',
    idSubtitle: 'Pahami cara menghitung panjang siklus.',
    idQuestion: 'Bagaimana cara menghitung jarak antar awal haid?',
  },
  {
    icon: 'calendar',
    tone: 'lavender',
    subtitle: 'Why predicted windows can shift.',
    idTitle: 'Cara kerja estimasi',
    idSubtitle: 'Mengapa rentang perkiraan bisa bergeser.',
    idQuestion: 'Bagaimana cara kerja perkiraan jadwal haid?',
  },
  {
    icon: 'insights',
    tone: 'sage',
    subtitle: 'Explain your own saved records.',
    idTitle: 'Ringkasan catatanku',
    idSubtitle: 'Jelaskan riwayat yang sudah tersimpan.',
    idQuestion: 'Bisakah kamu meringkas catatan siklus saya?',
  },
  {
    icon: 'note',
    tone: 'peach',
    subtitle: 'Checklist & questions for clinicians.',
    idTitle: 'Persiapan ke dokter',
    idSubtitle: 'Daftar catatan & pertanyaan konsultasi.',
    idQuestion: 'Bagaimana cara mempersiapkan konsultasi dokter?',
  },
  {
    icon: 'spark',
    tone: 'lavender',
    subtitle: 'Menstrual, follicular, ovulation & luteal.',
    idTitle: 'Fase siklus',
    idSubtitle: 'Mengenal fase menstruasi hingga luteal.',
    idQuestion: 'Apa arti dari fase-fase dalam siklus haid?',
  },
  {
    icon: 'symptom-drop',
    tone: 'blush',
    subtitle: 'Track cramps, flow & timing patterns.',
    idTitle: 'Catat gejala',
    idSubtitle: 'Pantau kram, aliran darah, dan waktunya.',
    idQuestion: 'Bagaimana cara mencatat nyeri haid atau gejala lain?',
  },
];

const topicPromptFollowUps = {
  cycle: [4, 1],
  phases: [5, 0],
  estimate: [0, 3],
  symptoms: [3, 2],
  mood: [2, 3],
  sleep: [2, 3],
  visit: [2, 5],
  history: [3, 0],
  other: [4, 3],
};

const topicActionMap = {
  cycle: { href: 'cycle', label: 'Open Cycle tracker', glyph: 'cycle' },
  phases: { href: 'insights', label: 'Open Insights', glyph: 'insights' },
  estimate: { href: 'cycle', label: 'Open Cycle tracker', glyph: 'calendar' },
  symptoms: { href: 'symptoms', label: 'Log a symptom', glyph: 'symptom-drop' },
  mood: { href: 'mood', label: 'Open Mood tracker', glyph: 'heart' },
  sleep: { href: 'sleep', label: 'Open Sleep tracker', glyph: 'sleep-stars' },
  visit: { href: 'report', label: 'Open Health report', glyph: 'note' },
  history: { href: 'insights', label: 'Open Insights', glyph: 'insights' },
  other: { href: 'wellness', label: 'Open Wellness library', glyph: 'book' },
};

function careFollowUps({ topic, kind, clarificationTopics }, lang) {
  if (kind === 'urgent') return { chips: [], action: null };
  if (Array.isArray(clarificationTopics)) {
    const choices = clarificationTopics.filter(key => Object.hasOwn(insightFilters, key)).slice(0,2);
    return { chips:choices.map(key => [t(insightFilters[key].label, lang), t(insightFilters[key].draft, lang)]), action:null };
  }
  const action = kind === 'boundary'
    ? { href: 'report', label: 'Open Health report', glyph: 'note' }
    : (topicActionMap[topic] ?? topicActionMap.other);
  const indices = kind === 'boundary' ? [3, 2] : (topicPromptFollowUps[topic] ?? topicPromptFollowUps.other);
  const chips = indices.map(i => {
    const meta = carePromptMeta[i];
    return [lang === 'id' ? meta.idTitle : carePrompts[i][0], lang === 'id' ? meta.idQuestion : carePrompts[i][1]];
  });
  if (topic === 'history') chips[0] = [t('Count my cramp entries', lang), t('How many times did I log cramps in the last 30 days?', lang)];
  return { chips, action };
}

function visiblePromptIndices(state) {
  const goal = state.account?.goalMode;
  const phase = state.analysis?.cycle?.estimatedPhase?.phase;
  if (goal === 'ttc') return [4, 1, 2, 3];
  if (goal === 'pregnancy') return [3, 2, 5, 0];
  if (phase === 'menstrual' || phase === 'luteal') return [5, 4, 2, 3];
  return [0, 1, 2, 3];
}

function careTurn(turn, last, emblem, uiLang = 'en', paused = false) {
  const { reply } = turn;
  const label = { urgent: 'Seek care now', boundary: 'Talk with a healthcare professional', education: 'Lumi' }[reply.kind];
  const kindIcon = reply.kind === 'urgent' ? 'alert' : reply.kind === 'boundary' ? 'shield' : 'spark';
  const kindTag = reply.kind === 'urgent'
    ? 'Safety notice'
    : reply.kind === 'boundary'
      ? 'Clinician guidance'
      : reply.provider === 'cloudflare'
        ? 'Lumi AI · Cloudflare'
        : reply.provider === 'ollama' ? 'Topic matched by AI' : 'LUNARA guide';
  const sourceList = reply.sources.length ? `<details class="care-citations"><summary>${t('Sources', uiLang)} (${reply.sources.length})</summary><ul class="care-sources">${reply.sources.map(source => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a></li>`).join('')}</ul></details>` : '';
  const followUps = last && !paused ? careFollowUps(reply, uiLang) : { chips: [], action: null };
  const followUpRow = followUps.chips.length || followUps.action
    ? `<div class="care-followups" aria-label="${escapeHtml(t('Next steps', uiLang))}">${followUps.chips.map(([chipLabel, chipQuestion]) => `<button type="button" class="action secondary care-followup-chip" data-care-followup="${escapeHtml(chipQuestion)}">${escapeHtml(chipLabel)}${icon('chevron')}</button>`).join('')}${followUps.action ? link(followUps.action.href, t(followUps.action.label, uiLang), { style: 'secondary', glyph: followUps.action.glyph }) : ''}</div>`
    : '';
  return `<li class="care-turn"><div class="care-question"><p><span class="skip-text">You: </span>${escapeHtml(turn.question)}</p></div>
    <div class="care-reply">${emblem}<article class="care-answer${reply.kind === 'urgent' ? ' care-urgent' : ''}${reply.kind === 'boundary' ? ' care-boundary' : ''}" ${last ? 'id="latest-answer" tabindex="-1"' : ''}>
      <div class="care-answer-head"><span class="care-answer-title">${icon(kindIcon)}<h3>${t(label, uiLang)}</h3></span><span class="care-kind-pill">${t(kindTag, uiLang)}</span><button type="button" class="action secondary care-copy-btn" data-action="copy-care" aria-label="${escapeHtml(t('Copy reply', uiLang))}">${icon('note')}<span>${t('Copy', uiLang)}</span></button></div>
      ${reply.paragraphs.map(text => `<p lang="${turn.language === 'id' ? 'id' : 'en'}" data-care-text>${escapeHtml(text)}</p>`).join('')}
      ${reply.context ? `<div class="care-context"><div class="care-context-head">${icon('shield')}<strong>${t('Saved history included', uiLang)}</strong><span>${reply.context.from && reply.context.through ? formatDate(reply.context.from, dateLabel, uiLang) + ' – ' + formatDate(reply.context.through, dateLabel, uiLang) : t('As of', uiLang) + ' ' + formatDate(reply.context.asOf, dateLabel, uiLang)}</span></div><ul lang="${turn.language === 'id' ? 'id' : 'en'}">${reply.context.lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul></div>` : ''}
      ${sourceList}${followUpRow}
    </article></div></li>`;
}

function companion(image, state, query) {
  const lang = languageOf(state);
  const care = state.care ?? { status:'idle' };
  const paused = state.account && !state.account.consent;
  const hasPhase = !paused && (state.analysis?.cycle?.loggedPeriods ?? 0) > 0 && state.analysis?.cycle?.phaseToday;
  const storageLabel = state.localInstallation ? 'Chat saved on this device' : 'Chat saved on LUNARA’s server';
  const { turns, modelConfigured, aiProvider, language, pending } = care;
  const cloudProvider = aiProvider === 'cloudflare';
  const statusPills = `<div class="care-status-pills"><span class="care-trust-pill">${icon('shield')}<span>${t(storageLabel, lang)}</span></span>${cloudProvider ? `<span class="care-phase-badge care-cloud-badge">${t('AI via Cloudflare · Zero Retention', lang)}</span>` : ''}${hasPhase ? `<span class="care-phase-badge">${escapeHtml(phaseLabel(state.analysis, lang))}</span>` : ''}</div>`;
  const greetingButton = (className, decorative = false) => `<button class="care-mascot-button" type="button" data-action="wave-lumi" data-mascot-listening="/assets/care/lumi-listening.gif" data-mascot-thinking="/assets/care/lumi-thinking.gif" aria-label="Wave to Lumi">${renderLumiRig(image, { className, decorative, mode:'idle', reduceMotion: state.reduceMotion, motion:'care/lumi-wave' })}</button>`;
  const title = `<header class="care-heading">${greetingButton('care-avatar', true)}<div><h1 id="page-title" tabindex="-1">AI Care</h1><p>${t('Lumi · Wellness companion', lang)}</p>${statusPills}</div>${care.turns?.length ? button('clear-care-dialog', t('Clear chat', lang), { style:'secondary' }) : ''}</header>
    ${emergencyHelp(lang)}`;
  if (care.status === 'error') return title + `<section class="surface prose"><p role="alert">The conversation could not load.</p>${button('reload-care', 'Try again', { style:'secondary' })}</section>`;
  if (care.status !== 'ready') return title + '<section class="surface prose"><p role="status">Loading conversation…</p></section>';
  const activeReplyLang = language ?? (lang === 'id' ? 'id' : 'en');
  const draft = !pending ? careDraft(query.get('prompt'), state) : '';
  const emblem = renderLumiRig(image, { className:'care-avatar', decorative:true, mode:'idle', reduceMotion: state.reduceMotion });
  const latestEmblem = renderLumiRig(image, { className:'care-avatar', decorative:true, mode:'idle', reduceMotion: state.reduceMotion, motion:'care/lumi-wave' });
  const waitingMascot = renderLumiRig(image, { className:'care-avatar', decorative:true, mode:'thinking', reduceMotion: state.reduceMotion, motion:'care/lumi-thinking' });
  const starterCards = visiblePromptIndices(state).map(i => {
    const meta = carePromptMeta[i];
    const promptTitle = lang === 'id' ? meta.idTitle : carePrompts[i][0];
    const promptSub = lang === 'id' ? meta.idSubtitle : meta.subtitle;
    return `<button class="action secondary care-prompt-card" type="button" data-care-prompt="${i}"><span class="care-prompt-icon care-prompt-icon--${meta.tone}" aria-hidden="true">${icon(meta.icon)}</span><span class="care-prompt-copy"><strong>${escapeHtml(promptTitle)}</strong><span>${escapeHtml(promptSub)}</span></span>${icon('chevron')}</button>`;
  }).join('');
  return `${title}
    <section class="care-chat" aria-label="Conversation with Lumi">
      ${!turns.length ? `<div class="care-empty" data-care-empty ${pending ? 'hidden' : ''}><div class="care-empty-halo">${greetingButton('care-portrait')}</div><h2>${t('Hi, I’m Lumi.', lang)}</h2><p>${paused ? t('Your conversation will appear here.', lang) : t('What would you like to understand about your cycle or wellness?', lang)}</p>${paused ? '' : `<div class="care-prompts" aria-label="Suggested questions">${starterCards}</div>`}</div>` : ''}
      <ol class="care-log" aria-label="Recent conversation">${turns.map((turn, i) => careTurn(turn, i === turns.length - 1, i === turns.length - 1 ? latestEmblem : emblem, lang, paused)).join('')}
        <li class="care-turn" data-care-pending ${pending ? '' : 'hidden'}><div class="care-question"><p data-care-message>${escapeHtml(pending ?? '')}</p></div><div class="care-reply care-waiting">${waitingMascot}<div class="care-thinking-bubble"><span class="care-typing-dots" aria-hidden="true"><span></span><span></span><span></span></span><p role="status" data-care-progress>${pending ? t('Lumi is preparing a reply…', lang) : ''}</p></div></div></li>
      </ol>
      ${paused ? `<div class="surface prose"><p>${t('Tracking consent is paused.', lang)}</p>${link('privacy', t('Open Privacy & data', lang), { glyph:'right' })}</div>` : `<div class="care-companion-tools" role="group" aria-label="Companion tools">
        <button type="button" class="action secondary care-tool-chip" data-action="toggle-companion-breathing" aria-pressed="${Boolean(state.careBreathingOpen)}">${icon('cycle-orbit')}<span>${t('Guided breathing', lang)}</span></button>
        ${!turns.length ? `<button type="button" class="action secondary care-tool-chip" data-action="care-prefill" data-prefill="${escapeHtml(t('Help me reflect gently on how I am feeling today without judgment.', lang))}">${icon('spark')}<span>${t('Daily reflection', lang)}</span></button>
        <button type="button" class="action secondary care-tool-chip" data-action="care-prefill" data-prefill="${escapeHtml(t('What pattern stands out in my recent logs, and how can I care for myself gently this week?', lang))}">${icon('insights')}<span>${t('Explain my patterns', lang)}</span></button>` : ''}
      </div>
      ${state.careBreathingOpen ? `<div class="care-breathing-drawer">${breathingWidget(lang)}</div>` : ''}
      <form data-form="care" class="care-composer">
        <div class="care-input"><textarea name="question" rows="1" maxlength="1200" aria-label="Message Lumi" aria-describedby="care-message-storage" required placeholder="${escapeHtml(t('Message Lumi…', lang))}" ${pending ? 'readonly' : ''}>${draft}</textarea><button type="submit" class="action primary" aria-label="Send message" ${pending ? 'disabled' : ''}>${icon('right')}</button></div>
        <div class="care-toolbar">
          <label class="care-history-pill"><input type="checkbox" name="history" aria-describedby="care-history-scope">${icon('shield')}<span>${t('Include saved-record summary', lang)}</span></label>
          ${cloudProvider ? `<label class="care-history-pill care-cloud-pill"><input type="checkbox" name="cloudConsent" ${state.cloudAiApproved ? 'checked' : ''}>${icon('spark')}<span>${t('Use Cloudflare AI (Zero Retention)', lang)}</span></label>` : ''}
          <label class="care-lang-pill"><span class="skip-text">${t('Reply language', lang)}</span><select name="language" aria-label="${escapeHtml(t('Reply language', lang))}"><option value="en" ${activeReplyLang !== 'id' ? 'selected' : ''}>EN</option><option value="id" ${activeReplyLang === 'id' ? 'selected' : ''}>ID</option></select></label>
          <details class="care-about"><summary>${t('About AI Care', lang)}</summary><p>${t('For education and visit preparation. Contact a healthcare professional for diagnosis or treatment.', lang)} ${cloudProvider ? t('When checked, typed questions (and saved summaries if separately selected) are processed via Cloudflare Workers AI (Zero Data Retention). Unchecked or quota limits fall back to the local education library.', lang) : modelConfigured ? t('The model can receive your typed question to match it to a topic. The app prepares any saved-record summary separately.', lang) : t('Replies come from the education library.', lang)}</p></details>
        </div>
        <p class="care-disclosure"><span id="care-message-storage">${t('Your message is saved as part of the chat.', lang)}</span> <span id="care-history-scope">${t('The checkbox includes a summary of saved records for this message only.', lang)}</span></p>
      </form>`}
    </section>`;
}

function report(image, state) {
  const lang = languageOf(state);
  const today = dateKey(new Date());
  const selection = state.report ?? defaultReportRange(today);
  const data = buildReport(state, selection);
  const metrics = [
    [data.summary.recordedDays, 'Recorded period days'], [data.moods.length, 'Mood check-ins'],
    [data.symptoms.length, 'Symptom entries'], [data.sleep.length, 'Sleep entries'],
  ];
  const groups = reportSections(data).filter(group => group.rows.length);
  const options = `<section class="surface prose report-options"><h2>${t('Report options', lang)}</h2>
      <form class="form-stack" data-form="report"><div class="form-columns">
        ${field(t('Start date', lang), 'from', 'date', `value="${selection.from}" min="1900-01-01" max="${today}" required`)}
        ${field(t('End date', lang), 'to', 'date', `value="${selection.to}" min="1900-01-01" max="${today}" required`)}
      </div><p class="care-note">${t('Select up to 366 days. The downloaded file contains private information.', lang)}</p>
      <label class="setting"><input type="checkbox" name="notes" ${selection.includeNotes ? 'checked' : ''}><span>${t('Include personal journal notes', lang)}</span></label>
      <div class="actions"><button type="submit" name="intent" value="preview" class="action secondary">${t('Preview report', lang)}</button>
        <button type="submit" name="intent" value="pdf" class="action primary">${t('Download PDF', lang)}</button>
        <button type="submit" name="intent" value="csv" class="action secondary">${t('Download CSV', lang)}</button></div>
      </form>
    </section>`;
  return `${heading(t('Health report', lang), t('Choose the dates and records you want to review or share.', lang))}
    <div class="report-dashboard">
    <section class="surface prose report-preview" id="report-preview" tabindex="-1" aria-labelledby="report-preview-title">
      <div class="section-top"><h2 id="report-preview-title">${t('Report preview', lang)}</h2><span>${formatDate(data.from, dateLabel, lang)} – ${formatDate(data.to, dateLabel, lang)}</span></div>
      <div class="report-dial"><strong>${data.periods.length + data.moods.length + data.symptoms.length + data.sleep.length + data.notes.length}</strong><span>${t('Tracking entries', lang)}</span></div>
      <dl class="report-metrics">${metrics.map(([value,label]) => `<div><dt>${t(label, lang)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <p>${t(selection.includeNotes ? 'Journal notes are included when available.' : 'Journal notes are excluded.', lang)}</p>
      ${button('show-report-options', t('Export report', lang), { glyph:'download' })}
      ${groups.length ? groups.map((group, index) => `<details class="report-detail" ${index === 0 ? 'open' : ''}><summary>${escapeHtml(t(group.title, lang))}</summary>
        <div class="table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(t(group.title, lang))}"><table>
        <thead><tr>${group.headers.map(cell => `<th scope="col">${escapeHtml(t(cell, lang))}</th>`).join('')}</tr></thead>
        <tbody>${group.rows.map(row => '<tr>' + row.map(cell => `<td>${escapeHtml(cell) || '—'}</td>`).join('') + '</tr>').join('')}</tbody></table></div></details>`).join('')
      : `<p>${t('No saved records fall within the selected dates.', lang)}</p>`}
    </section>${options}</div>`;
}

function breathingWidget(lang = 'en') {
  return `<section class="surface breathing-ritual" data-breathing-widget aria-labelledby="breathing-ritual-title">
    <div class="breathing-orb-wrap"><div class="breathing-orb" data-breathing-orb aria-hidden="true"><strong data-breathing-timer>4-7-8</strong></div></div>
    <div class="breathing-copy">
      <div class="section-top"><h2 id="breathing-ritual-title">${t('4-7-8 Calm Breathing Ritual', lang)}</h2><span class="care-kind-pill" data-breathing-rounds>0 ${t('rounds', lang)}</span></div>
      <p data-breathing-cue>${t('Inhale 4s · Hold 7s · Exhale 8s to gently ease tension and cramps.', lang)}</p>
      <div class="actions"><button type="button" class="action primary" data-action="toggle-breathing" aria-pressed="false">${t('Start breathing', lang)}</button></div>
    </div>
  </section>`;
}

function renderCycleSyncExplorer(state, lang = 'en') {
  const paused = state.account?.consent === false;
  const currentPhase = resolveSyncPhase(state.analysis, state.account, paused);
  const selectedPhase = CYCLE_SYNC_PHASES.includes(state.syncExplorerPhase)
    ? state.syncExplorerPhase
    : (CYCLE_SYNC_PHASES.includes(currentPhase) ? currentPhase : 'menstrual');
  const plan = getCycleSyncPlan(selectedPhase, lang);
  const phaseButtons = CYCLE_SYNC_PHASES.map(phaseKey => {
    const label = phaseMeta[phaseKey]?.label ?? phaseKey;
    const pressed = phaseKey === selectedPhase;
    return `<button type="button" class="action secondary sync-phase-pill" data-action="sync-phase" data-sync-phase="${phaseKey}" aria-pressed="${pressed}">${escapeHtml(t(label, lang))}</button>`;
  }).join('');
  const cards = ['nutrition', 'movement', 'focus'].map(id => {
    const p = plan.pillars[id];
    return `<article class="sync-pillar" data-tone="${p.tone}">
      <div class="sync-pillar-head"><span class="care-prompt-icon care-prompt-icon--${p.tone}" aria-hidden="true">${icon(p.icon)}</span><span class="sync-pillar-kicker">${escapeHtml(p.label)}</span></div>
      <h3>${escapeHtml(p.headline)}</h3>
      <ul class="sync-items">${p.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      <p class="sync-tip">${escapeHtml(p.tip)}</p>
    </article>`;
  }).join('');
  return `<section class="surface cycle-sync-explorer" id="cycle-sync-explorer" data-sync-explorer data-phase="${selectedPhase}" aria-labelledby="cycle-sync-explorer-title">
    <div class="section-top"><h2 id="cycle-sync-explorer-title">${t('Cycle Syncing Guide', lang)}</h2>${selectedPhase === currentPhase ? `<span class="care-kind-pill">${t('Your current phase', lang)}</span>` : `<span class="care-kind-pill">${escapeHtml(plan.energyBadge)}</span>`}</div>
    <p class="sync-summary">${t('Explore adaptive nutrition, movement, and energy rhythms across all four cycle phases.', lang)}</p>
    <div class="sync-phase-pills" role="group" aria-label="${escapeHtml(t('Cycle syncing', lang))}">${phaseButtons}</div>
    <div class="sync-bento-grid">${cards}</div>
    <p class="analysis-note">${escapeHtml(plan.disclaimer)}</p>
  </section>`;
}

function library(image, query, state) {
  const lang = languageOf(state);
  const filter = categories.includes(query.get('topic')) ? query.get('topic') : 'All';
  const search = (query.get('q') ?? '').slice(0,120);
  const address = (topic = filter, article) => {
    const params = new URLSearchParams();
    if (topic !== 'All') params.set('topic', topic);
    if (search) params.set('q', search);
    if (article) params.set('article', article);
    return 'wellness' + (params.size ? '?' + escapeHtml(params.toString()) : '');
  };
  if (query.has('article')) {
    const rawArticle = articles.find(item => item.id === query.get('article'));
    if (!rawArticle) return heading(t('Article unavailable', lang), t('Find another topic in the Wellness library.', lang), link(address(), t('Back to library', lang), { style:'secondary' }));
    const article = localizeArticle(rawArticle, lang);
    return `${link(address(), t('Back to library', lang), { glyph:'left' })}${heading(article.title, article.summary)}
      <article class="surface story library-article">${image(article.image, { className:'library-hero' })}
        ${article.id === 'breathing' ? breathingWidget(lang) : ''}
        <div class="article-text">${article.sections.map(([title,text]) => `<section><h2>${title}</h2><p>${text}</p></section>`).join('')}
        <section><h2>${t('Sources', lang)}</h2><ul class="article-sources">${article.sources.map(([name,src]) => `<li><a href="${src}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></section></div>
      </article>`;
  }
  const results = findArticles(filter, search).map(article => localizeArticle(article, lang));
  return `${heading(t('Wellness library', lang), t('Read about cycle health, nutrition, movement, and everyday care.', lang))}
    ${breathingWidget(lang)}
    ${renderCycleSyncExplorer(state, lang)}
    <form data-form="library" class="library-search"><input type="hidden" name="topic" value="${filter}">
      ${field(t('Search articles', lang), 'search', 'search', `value="${escapeHtml(search)}" maxlength="120" placeholder="${escapeHtml(t('Try hormones or sleep', lang))}"`)}
      <button type="submit" class="action primary">${t('Search', lang)}</button>${search ? `<a class="action secondary" href="#/wellness${filter === 'All' ? '' : '?topic=' + encodeURIComponent(filter)}">${t('Clear search', lang)}</a>` : ''}
    </form>
    <nav aria-label="${escapeHtml(t('Wellness topics', lang))}" class="filters">${categories.map(topic => `<a href="#/${address(topic)}" class="action secondary" ${topic === filter ? 'aria-current="true"' : ''}>${t(topic, lang)}</a>`).join('')}</nav>
    ${results.length ? `<div class="library-grid">${results.map((article,index) => `<article class="surface story${index === 0 && filter === 'All' && !search ? ' story-feature' : ''}"><a href="#/${address(filter, article.id)}" class="story-link">
      ${image(article.image)}<div><span>${t(article.category, lang)}</span><h2>${article.title}</h2><p>${article.summary}</p></div></a></article>`).join('')}</div>`
      : `<p class="analysis-note">${t('No articles match these filters.', lang)}</p>`}`;
}

function profile(state) {
  const lang = languageOf(state);
  const name = state.name || 'Local account';
  const initials = name.split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase();
  const links = [
    ['settings', t('Settings', lang), 'settings'], ['privacy', t('Privacy & data', lang), 'shield'],
    ['habits', t('Habits & meds', lang), 'heart'], ['fertility', t('Body signals & BBT', lang), 'cycle'],
    ['pregnancy', t('Pregnancy checklist', lang), 'heart'], ['partner', t('Partner share', lang), 'heart'],
    ['report', t('Health report', lang), 'download'], ['wellness', t('Wellness library', lang), 'book'], ['sleep', t('Sleep tracker', lang), 'moon'],
  ];
  return `${heading(t('Profile', lang))}
    <div class="profile-layout"><section class="profile-identity">
      <div class="profile-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
      <h2>${escapeHtml(name)}</h2><p>${escapeHtml(state.account?.email ?? '')}</p>
    </section><nav class="surface profile-links" aria-label="Account settings">
      ${links.map(([href, label, glyph]) => `<a href="#/${href}"><span>${icon(glyph)}</span>${escapeHtml(label)}${icon('chevron')}</a>`).join('')}
    </nav>${button('logout', t('Sign out', lang), { style: 'secondary' })}</div>`;
}

function settings(state) {
  const lang = languageOf(state);
  const account = state.account ?? {};
  const paused = account.consent === false;
  const perm = state.notificationPermission ?? 'default';
  const preview = state.importPreview;
  const periodCount = preview?.entries?.filter(e => e.type === 'period').length ?? 0;
  const sleepCount = preview?.entries?.filter(e => e.type === 'sleep').length ?? 0;
  const bbtCount = preview?.entries?.filter(e => e.type === 'bbt').length ?? 0;
  const currentTheme = ['blush', 'sage', 'night'].includes(state.theme) ? state.theme : 'blush';
  const discreetActive = Boolean(state.discreet);
  const themes = [
    ['blush', t('Blush Linen', lang), t('Warm ivory & soft mauve', lang), ['#fcf9f6', '#f4d9e4', '#98345e']],
    ['sage', t('Botanical Sage', lang), t('Discreet neutral & eye-calming green', lang), ['#f5f9f6', '#cbe4d5', '#2e6b52']],
    ['night', t('Warm Night', lang), t('Low-glare warm dark for night & migraines', lang), ['#1b161a', '#3e323b', '#d482a4']],
  ];
  return `${link('profile', t('Back to profile', lang), { glyph: 'left' })}${heading(t('Settings', lang), t('Adjust your tracking and interface preferences.', lang))}
    <section class="surface prose appearance-section" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">${t('Color & eye comfort', lang)}</h2>
      <div class="theme-picker" role="group" aria-label="${escapeHtml(t('Color & eye comfort', lang))}">
        ${themes.map(([id, title, desc, swatches]) => `<button type="button" class="theme-option" data-action="set-theme" data-theme="${id}" aria-pressed="${currentTheme === id}">
          <span class="theme-swatches" aria-hidden="true">${swatches.map(hex => `<i style="background:${hex}"></i>`).join('')}</span>
          <strong>${escapeHtml(title)}</strong>
          <span>${escapeHtml(desc)}</span>
        </button>`).join('')}
      </div>
      <div class="discreet-row">
        <div><strong>${t('Discreet privacy blur', lang)}</strong><p>${t('Blur sensitive cycle & symptom details in public spaces.', lang)}</p></div>
        <button type="button" class="action secondary" data-action="toggle-discreet" aria-pressed="${discreetActive}">${icon(discreetActive ? 'eye-off' : 'eye')}<span>${t(discreetActive ? 'Disable privacy blur' : 'Enable privacy blur', lang)}</span></button>
      </div>
      <div class="discreet-row">
        <div><strong>${t('Discreet app camouflage', lang)}</strong><p>${t('Rename the browser tab and reminders to neutral "Daily Notes" text.', lang)}</p></div>
        <button type="button" class="action secondary" data-action="toggle-camouflage" aria-pressed="${Boolean(state.camouflage)}">${icon('shield')}<span>${t(state.camouflage ? 'Disable camouflage' : 'Enable camouflage', lang)}</span></button>
      </div>
    </section>
    <form class="surface prose form-stack" data-form="settings"><label class="field"><span>${t('Display name', lang)}</span><input name="name" maxlength="60" value="${escapeHtml(state.name)}" required></label>${trackingFields(account, lang)}<label class="setting"><input type="checkbox" name="motion" ${state.reduceMotion ? 'checked' : ''}> ${t('Reduce interface motion', lang)}</label><button class="action primary" type="submit">${t('Apply preferences', lang)}</button></form>
    <section class="surface prose"><h2>${t('Quick-lock PIN', lang)}</h2>
      <p>${t(account.hasPin ? 'A 4 to 6 digit quick-lock PIN is enabled on this account.' : 'Add an optional 4 to 6 digit PIN to lock LUNARA without signing out.', lang)}</p>
      ${button('pin-dialog', t(account.hasPin ? 'Change or remove PIN' : 'Set PIN', lang), { style: 'secondary' })}
    </section>
    <section class="surface prose"><h2>${t('Daily reminder', lang)}</h2>
      <p>${account.reminderTime ? `${t('Scheduled local check-in time:', lang)} ${escapeHtml(account.reminderTime)}.` : t('Set a reminder time above to enable daily check-in notifications while LUNARA is open.', lang)}</p>
      ${perm === 'granted' ? `<p class="analysis-note">${t('Notifications enabled', lang)}</p>`
        : perm === 'denied' ? `<p class="analysis-note">${t('Browser notifications are blocked for this site. Update browser site permissions to allow them.', lang)}</p>`
        : perm === 'unsupported' ? `<p class="analysis-note">${t('Browser notifications are unavailable in this environment.', lang)}</p>`
        : button('reminder-permission', t('Enable reminder notifications', lang), { style: 'secondary' })}
    </section>
    <section class="surface prose"><h2>${t('Import health data', lang)}</h2>
      ${paused ? `<p class="analysis-note">${t('Resume tracking consent in Privacy & data before importing health entries.', lang)}</p>` : `
        <p>${t('Import period dates from Flo, Clue, or LUNARA alongside sleep duration (minutes) and BBT (°C) via CSV or JSON. Up to 200 entries per import.', lang)}</p>
        <p class="care-note">${t('Supported CSV:', lang)} <code>start_date,end_date</code> (Flo), <code>date,period</code> (Clue), ${t('or', lang)} <code>date,type,value,quality</code> (<code>2026-10-01,period,2026-10-05</code> / <code>sleep</code> / <code>bbt</code>).</p>
        <form class="form-stack" data-form="healthImport">
          <label class="field"><span>${t('Choose CSV or JSON file (optional)', lang)}</span><input type="file" name="file" accept=".csv,.json,text/csv,application/json"></label>
          <label class="field"><span>${t('Or paste CSV / JSON', lang)}</span><textarea name="text" rows="4" placeholder="start_date,end_date&#10;2026-10-01,2026-10-05&#10;2026-10-29,2026-11-02"></textarea></label>
          <button class="action secondary" type="submit">${t('Preview import', lang)}</button>
        </form>
        ${preview ? `<div class="import-preview">
          <h3>${t('Import preview', lang)}</h3>
          <p>${t('Valid entries:', lang)} ${preview.entries.length} (${t('Period', lang)}: ${periodCount}, ${t('Sleep', lang)}: ${sleepCount}, BBT: ${bbtCount})</p>
          ${preview.errors.length ? `<ul class="entry-list">${preview.errors.slice(0, 10).map(err => `<li>${escapeHtml(err)}</li>`).join('')}</ul>` : ''}
          ${preview.entries.length ? `<div class="table-scroll"><table><thead><tr><th>${t('Date', lang)}</th><th>${t('Type', lang)}</th><th>${t('Value', lang)}</th><th>${t('Quality', lang)}</th></tr></thead><tbody>${preview.entries.slice(0, 10).map(e => `<tr><td>${e.date}</td><td>${t(e.type === 'period' ? 'Period' : e.type === 'sleep' ? 'Sleep' : 'BBT', lang)}</td><td>${e.type === 'period' ? (e.end ? `${e.start} – ${e.end}` : e.start) : e.type === 'sleep' ? `${e.minutes} ${t('min', lang)}` : `${e.bbt} °C`}</td><td>${e.quality ? t(e.quality, lang) : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
          <div class="actions"><button type="button" class="action primary" data-action="confirm-import" ${preview.entries.length ? '' : 'disabled'}>${t('Import', lang)} ${preview.entries.length} ${t('entries', lang)}</button>${button('cancel-import', t('Cancel', lang), { style: 'secondary' })}</div>
        </div>` : ''}
      `}
    </section>
    ${link('privacy', t('Privacy & data', lang), { glyph:'right' })}`;
}

function privacy(state) {
  const lang = languageOf(state);
  const account = state.account;
  const back = account?.onboarded ? 'settings' : 'onboarding';
  const live = account?.consent;
  return `${link(back, t(account?.onboarded ? 'Back to settings' : 'Back to setup', lang), { glyph:'left' })}
    ${heading(t('Privacy & data', lang), t('Control tracking consent, download your data, or delete this local account.', lang))}
    <div class="stack privacy-options">
      <section class="surface prose"><h2>${t('Tracking consent', lang)}</h2>
        <p>${t(account?.onboarded ? (live ? 'Tracking and AI Care are active. Sharing a saved-record summary still requires permission for each AI Care question.' : 'Tracking and new AI Care messages are paused. You can still read or export saved records.') : 'The initial tracking setup records your choice to store health entries on this device.', lang)}</p>
        ${account?.onboarded ? button('privacy-consent-dialog', t(live ? 'Withdraw tracking consent' : 'Resume tracking', lang), { style:'secondary' }) : ''}
      </section>
      <section class="surface prose"><h2>${t('Download account data', lang)}</h2>
        <p>${t('Download a JSON file with account details, tracking entries, consent history, and AI Care messages. It contains private information.', lang)}</p>
        ${button('privacy-export-dialog', t('Export account data', lang), { style:'secondary' })}
      </section>
      <section class="surface prose"><h2>${t('Delete account', lang)}</h2>
        <p>${t('Permanently removes your account, tracking entries, and conversations from the active database on this installation. Existing downloads and prior backups are managed separately.', lang)}</p>
        ${button('privacy-delete-dialog', t('Delete account', lang), { style:'danger' })}
      </section>
    </div>`;
}

export function renderAppHeader(image, state, lang = 'en') {
  const discreetActive = Boolean(state.discreet);
  const prefsOpen = Boolean(state.prefsSheetOpen);
  return `<header class="app-header">
    <a href="#/home" class="header-logo" aria-label="LUNARA">${image('brand/logo-mark', { decorative: true })}<span class="header-wordmark">LUNARA</span></a>
    <div class="header-actions">
      <button type="button" class="header-action header-action--bare${discreetActive ? ' is-active' : ''}" data-action="toggle-discreet" aria-pressed="${discreetActive}" aria-label="${escapeHtml(t(discreetActive ? 'Disable privacy blur' : 'Enable privacy blur', lang))}">${icon(discreetActive ? 'eye-off' : 'eye')}</button>
      <button type="button" class="header-action header-action--pill${prefsOpen ? ' is-active' : ''}" data-action="toggle-preferences-sheet" aria-haspopup="dialog" aria-expanded="${prefsOpen}" aria-label="${escapeHtml(t('Open preferences', lang))}">${icon('settings')}</button>
    </div>
  </header>`;
}

export function renderPreferencesSheet(state, lang = 'en') {
  if (!state.prefsSheetOpen) return '';
  const account = state.account ?? {};
  const currentTheme = ['blush', 'sage', 'night'].includes(state.theme) ? state.theme : 'blush';
  const discreetActive = Boolean(state.discreet);
  const camouflageActive = Boolean(state.camouflage);
  const reduceMotionActive = Boolean(state.reduceMotion);
  const perm = state.notificationPermission ?? 'default';
  const notifSub = perm === 'granted'
    ? (account.reminderTime ? `${t('Notifications enabled', lang)} · ${escapeHtml(account.reminderTime)}` : t('Notifications enabled', lang))
    : perm === 'denied'
      ? t('Notifications blocked in browser', lang)
      : perm === 'unsupported'
        ? t('Browser notifications unavailable', lang)
        : t('Daily check-in reminder status', lang);

  const themeButtons = [
    ['blush', 'Blush'],
    ['sage', 'Sage'],
    ['night', 'Night'],
  ].map(([id, label]) => `<button type="button" class="prefs-seg-btn" data-action="set-theme" data-theme="${id}" aria-pressed="${currentTheme === id}">${escapeHtml(t(label, lang))}</button>`).join('');

  const langButtons = [
    ['id', 'ID'],
    ['en', 'EN'],
  ].map(([code, label]) => `<button type="button" class="prefs-seg-btn" data-action="select-pref-language" data-language="${code}" aria-pressed="${lang === code}">${label}</button>`).join('');

  return `<div class="prefs-layer" data-prefs-layer>
    <button type="button" class="prefs-backdrop" data-action="close-preferences-sheet" tabindex="-1" aria-label="${escapeHtml(t('Close preferences', lang))}"></button>
    <section class="prefs-sheet" role="dialog" aria-modal="true" aria-labelledby="prefs-sheet-title" data-prefs-sheet>
      <div class="prefs-handle" aria-hidden="true"><span></span></div>
      <div class="prefs-sheet-head">
        <h2 id="prefs-sheet-title">${t('Quick preferences', lang)}</h2>
        <button type="button" class="header-action header-action--bare prefs-close" data-action="close-preferences-sheet" aria-label="${escapeHtml(t('Close preferences', lang))}">${icon('close')}</button>
      </div>
      <div class="prefs-groups">
        <div class="prefs-group">
          <span class="prefs-group-label">${t('Privacy & security', lang)}</span>
          <div class="prefs-list">
            <div class="prefs-row">
              <span class="prefs-row-icon" aria-hidden="true">${icon(discreetActive ? 'eye-off' : 'eye')}</span>
              <div class="prefs-row-copy"><strong>${t('Discreet privacy blur', lang)}</strong><span>${t('Blur sensitive details on screen', lang)}</span></div>
              <button type="button" class="prefs-toggle" data-action="toggle-discreet" aria-pressed="${discreetActive}">${t(discreetActive ? 'On' : 'Off', lang)}</button>
            </div>
            <div class="prefs-row">
              <span class="prefs-row-icon" aria-hidden="true">${icon('shield')}</span>
              <div class="prefs-row-copy"><strong>${t('Discreet app camouflage', lang)}</strong><span>${t('Neutral "Daily Notes" tab title', lang)}</span></div>
              <button type="button" class="prefs-toggle" data-action="toggle-camouflage" aria-pressed="${camouflageActive}">${t(camouflageActive ? 'On' : 'Off', lang)}</button>
            </div>
            ${account.hasPin ? `<button type="button" class="prefs-row prefs-row--link" data-action="lock-app">
              <span class="prefs-row-icon" aria-hidden="true">${icon('shield')}</span>
              <div class="prefs-row-copy"><strong>${t('Lock app', lang)}</strong><span>${t('Lock LUNARA with your PIN now', lang)}</span></div>
              <span class="prefs-row-trail" aria-hidden="true">${icon('chevron')}</span>
            </button>` : ''}
            <a href="#/privacy" class="prefs-row prefs-row--link" data-close-prefs>
              <span class="prefs-row-icon" aria-hidden="true">${icon('shield')}</span>
              <div class="prefs-row-copy"><strong>${t('Privacy & data', lang)}</strong><span>${t('Control consent, export, or delete data', lang)}</span></div>
              <span class="prefs-row-trail" aria-hidden="true">${icon('chevron')}</span>
            </a>
          </div>
        </div>

        <div class="prefs-group">
          <span class="prefs-group-label">${t('Appearance & theme', lang)}</span>
          <div class="prefs-list">
            <div class="prefs-row prefs-row--stacked">
              <span class="prefs-row-icon" aria-hidden="true">${icon(currentTheme === 'night' ? 'moon' : currentTheme === 'sage' ? 'leaf' : 'spark')}</span>
              <div class="prefs-row-copy"><strong>${t('Color & eye comfort', lang)}</strong></div>
              <div class="prefs-seg" role="group" aria-label="${escapeHtml(t('Appearance & theme', lang))}">${themeButtons}</div>
            </div>
            <div class="prefs-row">
              <span class="prefs-row-icon" aria-hidden="true">${icon('globe')}</span>
              <div class="prefs-row-copy"><strong>${t('Language', lang)}</strong><span>${t('Choose interface and reply language', lang)}</span></div>
              <div class="prefs-seg" role="group" aria-label="${escapeHtml(t('Language', lang))}">${langButtons}</div>
            </div>
          </div>
        </div>

        <div class="prefs-group">
          <span class="prefs-group-label">${t('Guides & settings', lang)}</span>
          <div class="prefs-list">
            <a href="#/wellness" class="prefs-row prefs-row--link" data-close-prefs>
              <span class="prefs-row-icon" aria-hidden="true">${icon('book')}</span>
              <div class="prefs-row-copy"><strong>${t('Wellness library', lang)}</strong><span>${t('Cycle syncing, 4-7-8 breathing & articles', lang)}</span></div>
              <span class="prefs-row-trail" aria-hidden="true">${icon('chevron')}</span>
            </a>
            ${perm === 'default' ? `<div class="prefs-row">
              <span class="prefs-row-icon" aria-hidden="true">${icon('bell')}</span>
              <div class="prefs-row-copy"><strong>${t('Daily reminder', lang)}</strong><span>${notifSub}</span></div>
              <button type="button" class="prefs-toggle" data-action="reminder-permission">${t('On', lang)}</button>
            </div>` : `<a href="#/settings" class="prefs-row prefs-row--link" data-close-prefs>
              <span class="prefs-row-icon" aria-hidden="true">${icon('bell')}</span>
              <div class="prefs-row-copy"><strong>${t('Daily reminder', lang)}</strong><span>${notifSub}</span></div>
              <span class="prefs-row-trail" aria-hidden="true">${icon('chevron')}</span>
            </a>`}
            <div class="prefs-row">
              <span class="prefs-row-icon" aria-hidden="true">${icon('cycle-orbit')}</span>
              <div class="prefs-row-copy"><strong>${t('Reduce interface motion', lang)}</strong><span>${t('Minimize animations across LUNARA', lang)}</span></div>
              <button type="button" class="prefs-toggle" data-action="toggle-reduce-motion" aria-pressed="${reduceMotionActive}">${t(reduceMotionActive ? 'On' : 'Off', lang)}</button>
            </div>
          </div>
        </div>
      </div>
      <div class="prefs-sheet-foot"><a href="#/settings" class="action secondary prefs-full-btn" data-close-prefs>${t('Full settings', lang)}</a></div>
    </section>
  </div>`;
}

export function renderScreen(route, image, state) {
  const screens = {
    welcome: () => welcome(image, state), login: () => auth(image, false, state), register: () => auth(image, true, state), recovery: () => recovery(image, state),
    onboarding: () => onboarding(image, state), home: () => home(image, state),
    cycle: () => cycle(image, state), 'cycle-details': () => cycleDetail(image, route.query, state),
    mood: () => mood(image, state), symptoms: () => symptomScreen(image, state), sleep: () => sleep(image, state), fertility: () => fertilityScreen(image, state), pregnancy: () => pregnancyScreen(image, state), habits: () => habitsScreen(image, state), insights: () => insights(image, state),
    companion: () => companion(image, state, route.query), report: () => report(image, state), wellness: () => library(image, route.query, state),
    profile: () => profile(state), settings: () => settings(state), privacy: () => privacy(state), partner: () => partnerScreen(image, state, route.query),
  };
  return screens[route.name]();
}
