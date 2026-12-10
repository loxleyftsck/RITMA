import { button, createImage, escapeHtml, field, icon } from './components.js';
import { parseHealthImport } from './health-import.js';
import { languageOf, t } from './i18n.js';
import {
  MOTION_TOKENS, attachHeroParallax, closeDialogAnimated, directionalSlide,
  fadeThrough, fadeUp, isMobileViewport, isMotionAllowed, modalEnter,
  observeReveals, runAnimation, staggerReveal, successState, toastEnter,
} from './motion.js';
import { reminderDue } from './reminders.js';
import { getCompanionScene, normalizeSpiritMood, renderSpiritRig } from './mood-companion.js';
import { renderSymptomPreview } from './symptom-visuals.js';
import { careDraft, carePromptMeta, carePrompts, dateKey, flowLevels, lhLevels, moodPortrait, moods, mucusTypes, primaryNav, renderAppHeader, renderInsightsContent, renderPreferencesSheet, renderScreen, renderTodayCare, renderTodayWeek, routeFromHash, symptomForm } from './screens.js';
import { addDaysIso, formatShortRange, renderPeriodPickerMarkup } from './period-picker.js';
import { clampBbt, clampSleepMinutes, clampWaterGlasses, formatSleepDuration, renderFertilitySheetMarkup, renderHabitsSheetMarkup, renderSleepSheetMarkup } from './wellness-sheets.js';
import { buildWrappedSlides, renderWrappedModal } from './lunar-wrapped.js';
import { defaultReportRange, reportFileName, reportRangeError } from './report-data.js';
import { getRatingFeedback } from './wellness-ratings.js';
import { renderOpeningSplash } from './opening-loader.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const entryRoutes = new Set(['welcome', 'login', 'register', 'recovery', 'onboarding']);
const relatives = { 'cycle-details': 'cycle', fertility: 'cycle', pregnancy: 'home', mood: 'home', symptoms: 'home', sleep: 'home', report: 'profile', settings: 'profile', privacy:'profile', partner:'profile' };
let state = initialState();
let image;
let toastTimer;
let pendingWrite = false;
const activeMotion = new WeakMap();
let mascotPlayback = 0;
let cleanupParallax = null;
let cleanupReveals = null;
let companionSceneCursor = 0;
let companionResetTimer = null;
let companionTapTimestamps = [];
let companionHoldTimer = null;
let companionHoldTriggered = false;
let companionLookRaf = 0;
let periodPickerState = null;
let sleepSheetState = null;
let fertilitySheetState = null;
let habitsSheetState = null;
let wrappedSlideIndex = 0;
let lockedScrollY = null;
let sheetDragState = null;
let activeTrendStage = null;

function syncScrollLock(locked) {
  const docEl = document.documentElement;
  if (locked) {
    if (lockedScrollY === null) {
      lockedScrollY = window.scrollY || window.pageYOffset || 0;
      docEl.classList.add('sheet-locked');
      document.body.style.position = 'fixed';
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.top = `-${lockedScrollY}px`;
      document.body.style.width = '100%';
    }
    return;
  }
  if (lockedScrollY !== null) {
    const restoreY = lockedScrollY;
    lockedScrollY = null;
    docEl.classList.remove('sheet-locked');
    document.body.style.position = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, restoreY);
  } else {
    docEl.classList.remove('sheet-locked');
  }
}

function savedLanguage() {
  try { return localStorage.getItem('lunara-language') === 'id' ? 'id' : 'en'; } catch { return 'en'; }
}

function savedLocked() {
  try { return sessionStorage.getItem('lunara-locked') === '1'; } catch { return false; }
}

function setLockedStorage(locked) {
  try {
    if (locked) sessionStorage.setItem('lunara-locked', '1');
    else sessionStorage.removeItem('lunara-locked');
  } catch {}
}

const validThemes = new Set(['blush', 'sage', 'night']);
const themeMetaColors = { blush: '#faf7f2', sage: '#f3f7f4', night: '#1b1422' };
const themeToastLabels = {
  blush: 'Theme: Blush Linen.',
  sage: 'Theme: Botanical Sage.',
  night: 'Theme: Warm Night.',
};

function savedTheme() {
  try {
    const stored = localStorage.getItem('lunara-theme');
    return validThemes.has(stored) ? stored : 'blush';
  } catch {
    return 'blush';
  }
}

function setThemeStorage(theme) {
  try { localStorage.setItem('lunara-theme', theme); } catch {}
}

function savedDiscreet() {
  try { return sessionStorage.getItem('lunara-discreet') === '1'; } catch { return false; }
}

function setDiscreetStorage(active) {
  try {
    if (active) sessionStorage.setItem('lunara-discreet', '1');
    else sessionStorage.removeItem('lunara-discreet');
  } catch {}
}

function savedCamouflage() {
  try { return localStorage.getItem('lunara-camouflage') === '1'; } catch { return false; }
}

function setCamouflageStorage(active) {
  try {
    if (active) localStorage.setItem('lunara-camouflage', '1');
    else localStorage.removeItem('lunara-camouflage');
  } catch {}
}

function savedSyncDoneDate() {
  try { return localStorage.getItem('lunara-sync-done') ?? ''; } catch { return ''; }
}

function setSyncDoneDate(dateStr) {
  try {
    if (dateStr) localStorage.setItem('lunara-sync-done', dateStr);
    else localStorage.removeItem('lunara-sync-done');
  } catch {}
}

function applyAppearance() {
  const theme = validThemes.has(state.theme) ? state.theme : 'blush';
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.discreet = String(Boolean(state.discreet));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeMetaColors[theme]);
}

function initialState() {
  const now = new Date();
  return {
    step: 0, name: '', account: null, mood: '', moods: [], journal: [], symptoms: [], cycles: [], sleep: [], fertility: [],
    habits: [], medications: [], kicks: [], pregnancyChecklist: [], analysis: null, selectedDate: '',
    kickSession: { kicks: 0, startedAt: null, startedMs: null }, locked: savedLocked(),
    month: { year: now.getFullYear(), month: now.getMonth() }, calendarLayer: 'all', calendarView: 'month', cycleSheetOpen: false, prefsSheetOpen: false, care: { status:'idle', language: savedLanguage() }, careBreathingOpen: false, cloudAiApproved: false, orbitPreviewPhase: null,
    report: defaultReportRange(dateKey(now)), insights: {}, insightsTab: 'overview', todayWeekDay: '', todayCareEntry: null, reduceMotion: false, partnerShareToken: '', partnerView: null, partnerTokenLoaded: '',
    localInstallation: ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname),
    language: savedLanguage(), theme: savedTheme(), discreet: savedDiscreet(), camouflage: savedCamouflage(),
    syncTab: 'nutrition', syncExplorerPhase: null, syncDoneDate: savedSyncDoneDate(),
    notificationPermission: typeof Notification === 'undefined' ? 'unsupported' : Notification.permission, importPreview: null,
  };
}

function notify(message, tone = 'success') {
  clearTimeout(toastTimer);
  toast.dataset.tone = tone;
  toast.textContent = t(message, languageOf(state));
  toastEnter(toast, { reduceMotion: state.reduceMotion });
  toastTimer = setTimeout(() => {
    toast.textContent = '';
    delete toast.dataset.tone;
  }, 3500);
}

function motionAllowed() {
  return isMotionAllowed(state.reduceMotion);
}

function triggerHaptic(ms = 8) {
  if (motionAllowed() && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(ms); } catch {}
  }
}

function playMotion(element, frames, duration) {
  if (!element?.isConnected || !element.animate) return;
  activeMotion.get(element)?.cancel();
  if (!motionAllowed()) return;
  const animation = element.animate(frames, { duration, easing:'cubic-bezier(.2,.75,.28,1)' });
  activeMotion.set(element, animation);
  animation.onfinish = () => {
    if (activeMotion.get(element) === animation) activeMotion.delete(element);
  };
}

let lumiIdleTimer = null;

function setLumiMood(mode) {
  const safeMode = motionAllowed() && ['idle', 'listening', 'thinking', 'wave'].includes(mode) ? mode : 'idle';
  const buttons = [...document.querySelectorAll('.care-heading .care-mascot-button, .care-empty:not([hidden]) .care-mascot-button')];
  for (const button of buttons) {
    button.classList.toggle('is-listening', safeMode === 'listening');
    button.classList.toggle('is-thinking', safeMode === 'thinking');
    button.classList.toggle('is-waving', safeMode === 'wave');
    const rig = button.querySelector('[data-lumi-rig]');
    if (rig) {
      rig.dataset.lumiMode = safeMode;
    } else {
      const img = button.querySelector('img');
      if (!img) continue;
      img.dataset.mascotStill ??= img.getAttribute('src');
      if (safeMode === 'wave') playMascot(img);
    }
  }
  const latestRig = document.querySelector('#latest-answer')?.previousElementSibling?.closest('[data-lumi-rig]')
    ?? document.querySelector('#latest-answer')?.previousElementSibling;
  if (latestRig?.matches?.('[data-lumi-rig]')) {
    latestRig.dataset.lumiMode = safeMode === 'wave' ? 'wave' : 'idle';
  }
  if (safeMode === 'wave') {
    clearTimeout(lumiIdleTimer);
    lumiIdleTimer = setTimeout(() => {
      if (!state.care.pending) setLumiMood('idle');
    }, 1450);
  }
}

function pulseLumiListening(ms = 1800) {
  clearTimeout(lumiIdleTimer);
  if (!motionAllowed()) return;
  setLumiMood('listening');
  lumiIdleTimer = setTimeout(() => {
    if (!state.care.pending) setLumiMood('idle');
  }, ms);
}

function playMascot(image) {
  if (!image || !motionAllowed()) return false;
  const { mascotMotion, mascotDuration } = image.dataset;
  image.dataset.mascotStill ??= image.getAttribute('src');
  const src = `${mascotMotion}?play=${++mascotPlayback}`;
  const restore = () => {
    if (image.isConnected && image.getAttribute('src') === src) image.src = image.dataset.mascotStill;
  };
  image.src = src;
  image.decode().then(() => setTimeout(restore, Number(mascotDuration)), restore);
  return true;
}

function reveal(element, { x = 0, y = 0, duration = 190 } = {}) {
  playMotion(element, [
    { opacity:.65, transform:`translate(${x}px,${y}px)` },
    { opacity:1, transform:'translate(0,0)' },
  ], duration);
}

function animateStrokeDraw(el, { duration = 540, fromOffset, toOffset = 0 } = {}) {
  if (!el?.isConnected || !motionAllowed()) return;
  const total = fromOffset ?? (typeof el.getTotalLength === 'function' ? el.getTotalLength() : 0);
  if (!total) return;
  if (fromOffset === undefined) {
    playMotion(el, [
      { strokeDasharray: String(total), strokeDashoffset: total },
      { strokeDasharray: String(total), strokeDashoffset: toOffset },
    ], duration);
    return;
  }
  playMotion(el, [
    { strokeDashoffset: fromOffset },
    { strokeDashoffset: toOffset },
  ], duration);
}

function burstCelebration(anchor, tone = 'blush') {
  if (!motionAllowed() || !anchor?.isConnected || typeof anchor.getBoundingClientRect !== 'function') return;
  const rect = anchor.getBoundingClientRect();
  if (!rect.width && !rect.height) return;
  const host = document.createElement('div');
  host.className = 'celebration-burst';
  host.dataset.tone = tone;
  host.setAttribute('aria-hidden', 'true');
  host.style.left = `${rect.left + rect.width / 2}px`;
  host.style.top = `${rect.top + rect.height / 2}px`;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const dist = i % 2 === 0 ? 36 : 26;
    const p = document.createElement('span');
    p.className = 'celebration-particle';
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 8}px`);
    p.style.setProperty('--rot', `${i * 45}deg`);
    host.appendChild(p);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 700);
}

function navigation(items, active, lang = 'en') {
  return items.map(([href, label, glyph]) =>
    `<a href="#/${href}" ${href === active ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${escapeHtml(t(label, lang))}</span></a>`
  ).join('');
}

function render(focusPage = false) {
  if (!image) return;
  cleanupParallax?.();
  cleanupParallax = null;
  cleanupReveals?.();
  cleanupReveals = null;
  const lang = languageOf(state);
  document.documentElement.lang = lang;
  applyAppearance();
  const route = routeFromHash(location.hash);
  const partnerToken = route.name === 'partner' ? route.query.get('token') : null;
  if (!state.account && !entryRoutes.has(route.name) && !partnerToken) {
    location.replace('#/login');
    return;
  }
  if (state.account && !state.account.onboarded && !entryRoutes.has(route.name) && route.name !== 'privacy' && !partnerToken) {
    state.step = 4;
    location.replace('#/onboarding');
    return;
  }
  if (state.account && ['login', 'register', 'recovery'].includes(route.name)) {
    location.replace(state.account.onboarded ? '#/home' : '#/onboarding');
    return;
  }
  if (state.account?.hasPin && state.locked && !partnerToken) {
    app.innerHTML = `<main id="main" class="workspace pin-lock" tabindex="-1"><section class="surface prose pin-card">
      <h1 id="page-title" tabindex="-1">${escapeHtml(t('Unlock LUNARA', lang))}</h1>
      <p>Enter your 4 to 6 digit quick-lock PIN to view your records.</p>
      <form data-form="pinUnlock" class="form-stack">
        ${field('PIN', 'pin', 'password', 'inputmode="numeric" pattern="\\d{4,6}" minlength="4" maxlength="6" autocomplete="off" required')}
        <button class="action primary" type="submit">${escapeHtml(t('Unlock', lang))}</button>
      </form>
      <div class="actions">${button('logout', t('Sign out', lang), { style: 'text' })}</div>
    </section></main>`;
    document.title = `${t('Unlock LUNARA', lang)} | LUNARA`;
    if (focusPage) document.querySelector('#page-title')?.focus({ preventScroll: true });
    return;
  }
  const content = renderScreen(route, image, state);
  const prompt = route.name === 'companion' && careDraft(route.query.get('prompt'), state);
  const active = relatives[route.name] ?? route.name;
  const desktopActive = ['report', 'wellness'].includes(route.name) ? '' : active;
  const standalonePrivacy = (route.name === 'privacy' && !state.account?.onboarded) || Boolean(partnerToken);
  if (entryRoutes.has(route.name) || standalonePrivacy) {
    app.innerHTML = `<main id="main" ${standalonePrivacy ? 'class="workspace"' : ''} tabindex="-1">${content}</main>`;
  } else {
    const lockBtn = state.account?.hasPin ? `<button type="button" class="icon-button" data-action="lock-app" aria-label="${escapeHtml(t('Lock app', lang))}">${icon('shield')}</button>` : '';
    const discreetBtn = `<button type="button" class="icon-button${state.discreet ? ' is-active' : ''}" data-action="toggle-discreet" aria-pressed="${Boolean(state.discreet)}" aria-label="${escapeHtml(t(state.discreet ? 'Disable privacy blur' : 'Enable privacy blur', lang))}">${icon(state.discreet ? 'eye-off' : 'eye')}</button>`;
    const themeIcon = state.theme === 'night' ? 'moon' : state.theme === 'sage' ? 'leaf' : 'spark';
    const themeBtn = `<button type="button" class="icon-button" data-action="cycle-theme" aria-label="${escapeHtml(t('Switch color theme', lang))}">${icon(themeIcon)}</button>`;
    const railLogo = state.theme === 'night' ? 'brand/logo-dark' : 'brand/logo-primary';
    app.innerHTML = `<div class="app-layout"><aside class="rail">
      <a href="#/home" class="rail-logo">${image(railLogo, { eager: true })}</a>
      <nav class="desktop-nav" aria-label="Main">${navigation(primaryNav, desktopActive, lang)}</nav>
      <nav class="desktop-nav supporting" aria-label="Library and records">${navigation([['wellness','Wellness library','book'],['report','Health report','note']], route.name, lang)}</nav>
    </aside><div class="shell">
      ${renderAppHeader(image, state, lang)}
      <main id="main" class="workspace" data-screen="${route.name}" tabindex="-1">${content}</main>
      <nav class="mobile-nav" aria-label="Main">${navigation(primaryNav, active, lang)}</nav></div>${renderPreferencesSheet(state, lang)}</div>`;
    document.documentElement.classList.toggle('is-scrolled', window.scrollY > 14);
    syncScrollLock(Boolean(state.prefsSheetOpen || dialog.open));
  }
  if (route.name !== 'wellness') stopBreathing();
  document.documentElement.classList.toggle('reduce-motion', state.reduceMotion);
  const intervalScroll = document.querySelector('[data-interval-scroll]');
  if (intervalScroll) intervalScroll.scrollLeft = intervalScroll.scrollWidth;
  const heading = document.querySelector('#page-title');
  document.title = state.camouflage
    ? 'Daily Notes'
    : (route.name === 'welcome' ? 'LUNARA' : `${heading.textContent} | LUNARA`);
  if (route.name === 'welcome') {
    const stage = document.querySelector('[data-welcome-stage]');
    const heroFrame = document.querySelector('[data-hero-parallax]');
    if (focusPage || !document.documentElement.dataset.welcomeChoreographed) {
      document.documentElement.dataset.welcomeChoreographed = '1';
      fadeUp(document.querySelector('.welcome-brand'), { y: 8, duration: MOTION_TOKENS.card, reduceMotion: state.reduceMotion });
      staggerReveal(document.querySelectorAll('.headline-line'), { y: 12, duration: 260, stagger: 45, baseDelay: 0, reduceMotion: state.reduceMotion });
      fadeUp(document.querySelector('.welcome-lead'), { y: 8, duration: 240, delay: 70, reduceMotion: state.reduceMotion });
      fadeUp(document.querySelector('.welcome-ctas'), { y: 8, duration: 240, delay: 100, reduceMotion: state.reduceMotion });
      runAnimation(
        heroFrame,
        [
          { opacity: 0.72, transform: 'scale(1.04)', clipPath: 'inset(3% 0 3% 0 round 1.2rem)' },
          { opacity: 1, transform: 'scale(1)', clipPath: 'inset(0% 0 0% 0 round 0px)' },
        ],
        { duration: 520, easing: MOTION_TOKENS.easeStandard, reduceMotion: state.reduceMotion, reducedKeyframes: [{ opacity: 0.85 }, { opacity: 1 }] },
      );
    }
    cleanupParallax = attachHeroParallax(stage, heroFrame, { range: 6, reduceMotion: state.reduceMotion });
    cleanupReveals = observeReveals(app, { reduceMotion: state.reduceMotion });
  } else {
    delete document.documentElement.dataset.welcomeChoreographed;
  }
  if (focusPage) {
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
    if (route.name !== 'welcome') {
      const target = document.querySelector('.workspace') ?? document.querySelector('#main > *');
      fadeThrough(target, {
        duration: isMobileViewport() ? MOTION_TOKENS.routeMobile : MOTION_TOKENS.routeDesktop,
        reduceMotion: state.reduceMotion,
      });
    }
    if (route.name === 'insights') {
      revealInsightsCrescent();
      animateStrokeDraw(document.querySelector('.rhythm-line'), { duration: 540 });
    }
    if (route.name === 'fertility') {
      animateStrokeDraw(document.querySelector('.bbt-line'), { duration: 540 });
    }
    if (route.name === 'home') {
      fadeUp(document.querySelector('.cycle-estimate'), { y: 6, duration: 230, reduceMotion: state.reduceMotion });
      const ringFill = document.querySelector('.cycle-ring-fill');
      if (ringFill) {
        animateStrokeDraw(ringFill, {
          duration: 560,
          fromOffset: Number(ringFill.dataset.ringCircumference || 276.46),
          toOffset: Number(ringFill.dataset.ringTarget || 0),
        });
      }
    }
    if (route.name === 'companion' && !prompt) document.querySelector('#latest-answer')?.scrollIntoView({ block:'start' });
    if (route.name === 'wellness' && route.query.get('tab') === 'cycle-sync') {
      document.querySelector('#cycle-sync-explorer')?.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'start' });
    }
  }
  const timeline = document.querySelector('.insight-timeline');
  if (timeline) timeline.scrollLeft = timeline.scrollWidth;
  if (route.name === 'companion') {
    if (state.care.status === 'idle') loadCare();
    if (state.care.pending) playMascot(document.querySelector('[data-care-pending] img'));
    if (state.care.status === 'ready' && prompt) {
      history.replaceState(null, '', '#/companion');
      if (!state.care.pending) document.querySelector('[data-form="care"] textarea')?.focus();
    }
  }
  if (partnerToken && state.partnerTokenLoaded !== partnerToken) {
    state.partnerTokenLoaded = partnerToken;
    state.partnerView = null;
    fetch('/api/partner/view?token=' + encodeURIComponent(partnerToken))
      .then(async res => { const data = await res.json(); return res.ok ? data : { error: data.error ?? 'Unavailable' }; })
      .catch(() => ({ error: 'Could not load partner summary.' }))
      .then(view => { state.partnerView = view; if (routeFromHash(location.hash).query.get('token') === partnerToken) render(); });
  }
}

function modal(title, content, art = '') {
  delete dialog.dataset.weekEntry;
  delete dialog.dataset.cycleEntry;
  delete dialog.dataset.sheet;
  dialog.removeAttribute('data-closing');
  const heading = `<h2 id="dialog-title">${title}</h2>`;
  const label = art ? `<div class="modal-log-heading">${image(art, { className:'modal-log-art', decorative:true, eager:true })}${heading}</div>` : heading;
  dialog.innerHTML = `<div class="modal-title">${label}<button class="icon-button" data-action="close-dialog" aria-label="Close dialog">${icon('close')}</button></div><p class="form-error" role="alert"></p>${content}`;
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
  const illustration = dialog.querySelector('.modal-log-art');
  if (illustration && motionAllowed()) {
    illustration.decode().then(() => {
      if (dialog.open) reveal(illustration, { y:5, duration:220 });
    }, () => {});
  }
}

function renderPeriodSheet(focusSelector = '') {
  if (!periodPickerState) return;
  const today = dateKey(new Date());
  dialog.innerHTML = renderPeriodPickerMarkup({
    ...periodPickerState,
    today,
    cycles: state.cycles,
    analysis: state.analysis,
    lang: languageOf(state),
  });
  if (focusSelector) {
    dialog.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
}

function periodModal(start, selectedDate = state.selectedDate, options = {}) {
  const today = dateKey(new Date());
  const selected = selectedDate && selectedDate <= today ? selectedDate : today;
  const record = start
    ? state.cycles.find(range => range.start === start)
    : state.cycles.find(range => range.start <= selected && selected <= (range.end ?? today));
  const recordedEnd = record?.source === 'start-only' || (record?.source === 'legacy' && record.start === record.end)
    ? ''
    : (record?.end ?? '');
  let initStart = record?.start ?? selected;
  let initEnd = record ? recordedEnd : selected;
  let ongoing = record ? !recordedEnd : false;
  let selecting = initEnd && !ongoing && record ? 'start' : 'end';

  if (options.markEnded && record) {
    initStart = record.start;
    initEnd = today >= record.start ? today : record.start;
    ongoing = false;
    selecting = 'end';
  } else if (options.quickToday && !record) {
    initStart = today;
    initEnd = '';
    ongoing = true;
    selecting = 'end';
  }

  const [y, m] = (initEnd || initStart || today).split('-').map(Number);
  periodPickerState = {
    record: record ?? null,
    start: initStart,
    end: initEnd,
    ongoing,
    selecting,
    viewYear: y,
    viewMonth: m - 1,
  };
  delete dialog.dataset.weekEntry;
  delete dialog.dataset.cycleEntry;
  dialog.dataset.sheet = 'period';
  dialog.removeAttribute('data-closing');
  syncScrollLock(true);
  renderPeriodSheet();
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
}

function renderSleepSheet(focusSelector = '') {
  if (!sleepSheetState) return;
  const { weekEntry, cycleEntry } = sleepSheetState;
  dialog.innerHTML = renderSleepSheetMarkup({
    ...sleepSheetState,
    today: dateKey(new Date()),
    lang: languageOf(state),
  });
  dialog.dataset.weekEntry = String(Boolean(weekEntry));
  dialog.dataset.cycleEntry = String(Boolean(cycleEntry));
  if (focusSelector) dialog.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function sleepModal(selectedDate) {
  const today = dateKey(new Date());
  const date = selectedDate && selectedDate <= today ? selectedDate : today;
  const routeName = routeFromHash(location.hash).name;
  const existing = state.sleep.find(entry => entry.date === date);
  sleepSheetState = {
    date,
    minutes: existing ? existing.minutes : 450,
    quality: existing?.quality ?? 'Restful',
    weekEntry: Boolean(selectedDate && routeName === 'home'),
    cycleEntry: Boolean(selectedDate && routeName === 'cycle'),
  };
  dialog.dataset.sheet = 'sleep';
  dialog.removeAttribute('data-closing');
  syncScrollLock(true);
  renderSleepSheet();
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
}

function renderFertilitySheet(focusSelector = '') {
  if (!fertilitySheetState) return;
  const { cycleEntry } = fertilitySheetState;
  dialog.innerHTML = renderFertilitySheetMarkup({
    ...fertilitySheetState,
    today: dateKey(new Date()),
    lang: languageOf(state),
  });
  delete dialog.dataset.weekEntry;
  dialog.dataset.cycleEntry = String(Boolean(cycleEntry));
  if (focusSelector) dialog.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function fertilityModal(selectedDate) {
  const today = dateKey(new Date());
  const date = selectedDate && selectedDate <= today ? selectedDate : today;
  const routeName = routeFromHash(location.hash).name;
  const existing = (state.fertility ?? []).find(entry => entry.date === date);
  fertilitySheetState = {
    date,
    bbt: existing?.bbt ?? null,
    mucus: existing?.mucus ?? '',
    lh: existing?.lh ?? '',
    flow: existing?.flow ?? '',
    cycleEntry: Boolean(selectedDate && routeName === 'cycle'),
  };
  dialog.dataset.sheet = 'fertility';
  dialog.removeAttribute('data-closing');
  syncScrollLock(true);
  renderFertilitySheet();
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
}

function hydrateHabitsSheetDate(picked) {
  const existing = (state.habits ?? []).find(entry => entry.date === picked);
  habitsSheetState.date = picked;
  habitsSheetState.waterGlasses = existing?.waterGlasses ?? null;
  habitsSheetState.weightKg = existing?.weightKg ?? null;
  habitsSheetState.intimacy = existing?.intimacy ?? '';
  habitsSheetState.tags = Array.isArray(existing?.tags) ? [...existing.tags] : [];
}

function renderHabitsSheet(focusSelector = '') {
  if (!habitsSheetState) return;
  dialog.innerHTML = renderHabitsSheetMarkup({
    ...habitsSheetState,
    today: dateKey(new Date()),
    lang: languageOf(state),
  });
  delete dialog.dataset.weekEntry;
  delete dialog.dataset.cycleEntry;
  if (focusSelector) dialog.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function habitsModal(selectedDate) {
  const today = dateKey(new Date());
  const date = selectedDate && selectedDate <= today ? selectedDate : today;
  habitsSheetState = { date, waterGlasses: null, weightKg: null, intimacy: '', tags: [] };
  hydrateHabitsSheetDate(date);
  dialog.dataset.sheet = 'habits';
  dialog.removeAttribute('data-closing');
  syncScrollLock(true);
  renderHabitsSheet();
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
}

function renderWrappedDialog(focusSelector = '') {
  const lang = languageOf(state);
  const slides = buildWrappedSlides(state, lang);
  if (!slides.length) {
    closeDialogAnimated(dialog);
    return;
  }
  wrappedSlideIndex = Math.max(0, Math.min(slides.length - 1, wrappedSlideIndex));
  dialog.innerHTML = renderWrappedModal(image, state, wrappedSlideIndex, lang);
  if (focusSelector) dialog.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function openWrappedModal(slideIndex = 0) {
  const lang = languageOf(state);
  if (!buildWrappedSlides(state, lang).length) return;
  wrappedSlideIndex = slideIndex;
  delete dialog.dataset.weekEntry;
  delete dialog.dataset.cycleEntry;
  dialog.dataset.sheet = 'wrapped';
  dialog.removeAttribute('data-closing');
  syncScrollLock(true);
  renderWrappedDialog();
  dialog.showModal();
  modalEnter(dialog, { reduceMotion: state.reduceMotion });
}

function localTime() {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map(value => String(value).padStart(2, '0')).join(':');
}

function symptomModal(selectedDate) {
  const time = localTime();
  const routeName = routeFromHash(location.hash).name;
  const quick = routeName === 'home';
  modal(t('Log a symptom', languageOf(state)), symptomForm({ today:dateKey(new Date()), time, quick, selectedDate, lang: languageOf(state) }), 'editorial/today-symptoms');
  dialog.dataset.weekEntry = String(Boolean(selectedDate && routeName === 'home'));
  dialog.dataset.cycleEntry = String(Boolean(selectedDate && routeName === 'cycle'));
}

function privacyModal(kind) {
  if (kind === 'consent') {
    const active = state.account.consent;
    modal(active ? 'Withdraw tracking consent?' : 'Resume tracking?', `<form data-form="privacyConsent" class="form-stack">
      <input type="hidden" name="granted" value="${!active}">
      <p>${active ? 'This pauses new tracking entries and AI Care messages. Your saved records remain available for review and export.' : 'Resuming allows LUNARA to process your tracking entries and AI Care messages on this device.'}</p>
      ${active ? '' : '<label class="setting"><input type="checkbox" name="approved" required><span>I agree to resume tracking.</span></label>'}
      <button class="action ${active ? 'secondary' : 'primary'}" type="submit">${active ? 'Withdraw consent' : 'Resume tracking'}</button></form>`);
    return;
  }
  const deleting = kind === 'delete';
  const title = deleting ? 'Delete this account?' : 'Export account data';
  modal(title, `<form data-form="${deleting ? 'privacyDelete' : 'privacyExport'}" class="form-stack">
    <p>${deleting ? 'This action permanently removes your account and all saved records from the active database.' : 'Confirm your password to download a private JSON file.'}</p>
    ${field('Current password', 'password', 'password', 'autocomplete="current-password" minlength="10" maxlength="128" required')}
    ${deleting ? field('Type DELETE to confirm', 'confirmation', 'text', 'autocomplete="off" pattern="DELETE" required') : ''}
    <button class="action ${deleting ? 'danger' : 'primary'}" type="submit">${deleting ? 'Permanently delete account' : 'Download JSON'}</button></form>`);
}

async function api(path, data, file = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.account) headers['X-Lunara-Account'] = state.account.id;
  const response = await fetch('/api/' + path, data === undefined ? { headers } : { method: 'POST', headers, body: JSON.stringify(data) });
  if (file && response.ok) return response.blob();
  const payload = await response.json();
  if (!response.ok) {
    if (response.status === 401 && state.account && !['login', 'recover'].includes(path)) {
      state = initialState();
      if (dialog.open) dialog.close();
      location.replace('#/login');
    }
    throw new Error(payload.error);
  }
  if (Object.hasOwn(payload, 'user')) applySnapshot(payload);
  return payload;
}

function applySnapshot(payload) {
  if (!payload.user) {
    state = initialState();
    return;
  }
  if (state.account?.id !== payload.user.id) state = initialState();
  state.account = payload.user;
  state.name = payload.user.name;
  state.reduceMotion = payload.user.reduceMotion;
  state.language = payload.user.language ?? state.language;
  for (const key of ['cycles','moods','journal','symptoms','sleep']) state[key] = payload[key];
  state.fertility = payload.fertility ?? [];
  state.habits = payload.habits ?? [];
  state.medications = payload.medications ?? [];
  state.kicks = payload.kicks ?? [];
  state.pregnancyChecklist = payload.pregnancyChecklist ?? [];
  if (!payload.user.hasPin) {
    state.locked = false;
    setLockedStorage(false);
  }
  state.analysis = payload.analysis;
  state.mood = state.moods.find(entry => entry.date === dateKey(new Date()))?.mood ?? '';
}

async function loadCare() {
  const care = state.care;
  care.status = 'loading';
  try {
    const data = await api('companion');
    Object.assign(care, data, { status:'ready' });
  } catch {
    care.status = 'error';
  }
  const route = routeFromHash(location.hash);
  if (state.care === care && route.name === 'companion') {
    const hasDraft = care.status === 'ready' && careDraft(route.query.get('prompt'), state);
    render();
    if (!hasDraft) document.querySelector('#latest-answer')?.scrollIntoView({ block:'start' });
  }
}

function updateCare(care, payload) {
  const latest = payload.turns.at(-1)?.id;
  const isNewReply = latest && latest !== care.turns?.at(-1)?.id;
  Object.assign(care, payload, { status:'ready' });
  if (state.care !== care || routeFromHash(location.hash).name !== 'companion') return;
  render();
  const reply = document.querySelector('#latest-answer');
  (reply ?? document.querySelector('[data-form="care"] textarea'))?.focus({ preventScroll:true });
  reply?.scrollIntoView({ block:'start' });
  if (isNewReply) {
    reveal(reply, { y:8, duration:240 });
    const latestAvatar = reply?.previousElementSibling;
    if (latestAvatar?.matches?.('img')) playMascot(latestAvatar);
    setLumiMood('wave');
  } else if (!care.pending) {
    setLumiMood('idle');
  }
}

function onboardingNext(skip = false) {
  const next = skip ? 4 : Math.min(state.step + 1, 4);
  state.step = next;
  if (next === 4 && !state.account) {
    location.hash = '/register';
    return;
  }
  revealOnboarding(1);
}

function onboardingJump(targetStep) {
  if (!Number.isInteger(targetStep) || targetStep < 0 || targetStep > 3 || targetStep === state.step) return;
  const direction = targetStep > state.step ? 1 : -1;
  state.step = targetStep;
  revealOnboarding(direction, `[data-action="onboard-step"][data-step="${targetStep}"]`);
}

function revealOnboarding(direction, focusSelector = '') {
  render(true);
  if (focusSelector) document.querySelector(focusSelector)?.focus({ preventScroll: true });
  directionalSlide(document.querySelector('[data-onboarding-medallion]'), direction, { x: 14, duration: MOTION_TOKENS.card, reduceMotion: state.reduceMotion });
  fadeThrough(document.querySelector('.entry-copy .page-heading'), { duration: 210, reduceMotion: state.reduceMotion });
}

function showRecoveryCode(code, route) {
  modal('Save your recovery code', `<p>You’ll need this code if you forget your password. Save it somewhere private.</p>
    <p class="recovery-code"><code>${escapeHtml(code)}</code></p>
    <button class="action primary" type="button" data-action="close-dialog">I’ve saved it</button>`, 'editorial/log-success');
  dialog.addEventListener('close', () => {
    location.hash = '/' + route;
    render(true);
  }, { once: true });
}

function shiftMonth(delta) {
  const date = new Date(state.month.year, state.month.month + delta, 1);
  state.month = { year: date.getFullYear(), month: date.getMonth() };
  render();
  const action = delta < 0 ? 'month-back' : 'month-next';
  document.querySelector(`[data-action="${action}"]`)?.focus({ preventScroll:true });
  reveal(document.querySelector('.calendar-grid'), { x:delta * 18, duration:240 });
  reveal(document.querySelector('.calendar-title h2'), { x:delta * 8, duration: 200 });
}

const actions = {
  'onboard-next': () => onboardingNext(),
  'onboard-skip': () => onboardingNext(true),
  'onboard-back': () => { state.step--; revealOnboarding(-1); },
  'onboard-step': control => onboardingJump(Number(control.dataset.step)),
  'toggle-password': control => {
    const input = control.closest('.password-field')?.querySelector('input');
    if (!input) return;
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    control.setAttribute('aria-pressed', String(!showing));
    control.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    control.innerHTML = icon(showing ? 'eye' : 'eye-off');
  },
  'month-back': () => shiftMonth(-1),
  'month-next': () => shiftMonth(1),
  'month-today': () => {
    const now = new Date();
    state.month = { year: now.getFullYear(), month: now.getMonth() };
    state.selectedDate = dateKey(now);
    state.cycleSheetOpen = true;
    render();
    document.querySelector(`[data-date="${state.selectedDate}"]`)?.focus({ preventScroll: true });
    reveal(document.querySelector('.calendar-grid, .calendar-week-timeline'), { y: 4, duration: 200 });
    reveal(document.querySelector('[data-cycle-inspector]'), { y: 4, duration: 200 });
  },
  'calendar-view': control => {
    const nextView = control.dataset.view === 'week' ? 'week' : 'month';
    if (state.calendarView === nextView) return;
    state.calendarView = nextView;
    triggerHaptic(6);
    render();
    document.querySelector(`[data-action="calendar-view"][data-view="${nextView}"]`)?.focus({ preventScroll: true });
    fadeThrough(document.querySelector('.calendar-grid, .calendar-week-timeline'), { duration: 170, reduceMotion: state.reduceMotion });
  },
  'close-day-sheet': () => {
    state.cycleSheetOpen = false;
    render();
    document.querySelector(`[data-date="${state.selectedDate}"]`)?.focus({ preventScroll: true });
  },
  'insights-tab': control => {
    const nextTab = ['overview', 'trends', 'patterns', 'report'].includes(control.dataset.insightsTab) ? control.dataset.insightsTab : 'overview';
    if (state.insightsTab === nextTab) return;
    state.insightsTab = nextTab;
    triggerHaptic(6);
    render();
    document.querySelector(`[data-action="insights-tab"][data-insights-tab="${nextTab}"]`)?.focus({ preventScroll: true });
    fadeThrough(document.querySelector('[data-insights-content]'), { duration: 180, reduceMotion: state.reduceMotion });
  },
  'toggle-companion-breathing': () => {
    const next = !state.careBreathingOpen;
    if (!next && breathingInterval) stopBreathing();
    state.careBreathingOpen = next;
    triggerHaptic(6);
    render();
    document.querySelector('[data-action="toggle-companion-breathing"]')?.focus({ preventScroll: true });
  },
  'care-prefill': control => {
    const field = document.querySelector('[data-form="care"] textarea');
    const prefill = control.dataset.prefill ?? '';
    if (!field || !prefill || pendingWrite) return;
    field.value = prefill;
    resizeCareInput(field);
    pulseLumiListening(2400);
    triggerHaptic(6);
    field.focus();
  },
  'calendar-layer': control => {
    const nextLayer = ['all', 'cycle', 'mood'].includes(control.dataset.layer) ? control.dataset.layer : 'all';
    if (state.calendarLayer === nextLayer) return;
    state.calendarLayer = nextLayer;
    render();
    const activePill = document.querySelector(`[data-action="calendar-layer"][data-layer="${nextLayer}"]`);
    activePill?.focus({ preventScroll: true });
    playMotion(activePill, [{ transform: 'scale(.94)' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'scale(1)' }], 220);
    fadeThrough(document.querySelector('.calendar-grid'), { duration: 170, reduceMotion: state.reduceMotion });
  },
  'preview-orbit-phase': control => {
    const nextPhase = control.dataset.orbitPhase;
    if (!['menstrual', 'follicular', 'fertile', 'luteal'].includes(nextPhase)) return;
    state.orbitPreviewPhase = state.orbitPreviewPhase === nextPhase ? null : nextPhase;
    triggerHaptic(6);
    render();
    document.querySelector(`[data-action="preview-orbit-phase"][data-orbit-phase="${nextPhase}"]`)?.focus({ preventScroll: true });
    fadeThrough(document.querySelector('.cycle-glance .cycle-hero-split'), { duration: 180, reduceMotion: state.reduceMotion });
  },
  'open-wrapped': () => {
    triggerHaptic(8);
    openWrappedModal(0);
  },
  'tap-phase-spirit': control => {
    playMotion(control, [
      { transform: 'scale(1)' },
      { transform: 'scale(1.12) translateY(-4px)', offset: 0.45 },
      { transform: 'scale(1)' },
    ], 380);
    burstCelebration(control, 'blush');
    const whisper = control.closest('.cycle-glance')?.querySelector('.cycle-whisper:last-of-type')?.textContent?.trim();
    notify(whisper || t('One calm space for your cycle and everyday care.', languageOf(state)));
  },
  'period-dialog': () => periodModal(),
  'today-period-dialog': () => periodModal(undefined, dateKey(new Date())),
  'quick-period-today': () => {
    const today = dateKey(new Date());
    const openRecord = state.cycles.find(range => range.end === null || range.source === 'start-only');
    if (openRecord && openRecord.start <= today) {
      periodModal(openRecord.start, today, { markEnded: true });
      return;
    }
    periodModal(undefined, today, { quickToday: true });
  },
  'symptom-dialog': () => symptomModal(),
  'sleep-dialog': () => sleepModal(),
  'week-symptom-dialog': control => symptomModal(control.dataset.weekDate),
  'week-sleep-dialog': control => sleepModal(control.dataset.weekDate),
  'cycle-symptom-dialog': control => symptomModal(control.dataset.cycleDate),
  'cycle-sleep-dialog': control => sleepModal(control.dataset.cycleDate),
  'cycle-fertility-dialog': control => fertilityModal(control.dataset.cycleDate),
  'fertility-dialog': () => fertilityModal(),
  'habits-dialog': () => habitsModal(),
  'close-habits-link': () => closeDialogAnimated(dialog),
  'partner-share': async () => {
    const payload = await api('partner/share', {});
    state.partnerShareToken = payload.partnerShareToken ?? '';
    render();
    notify('Partner share link created.');
  },
  'partner-revoke': async () => {
    await api('partner/revoke', {});
    state.partnerShareToken = '';
    render();
    notify('Partner share link revoked.');
  },
  'set-theme': control => {
    const next = validThemes.has(control.dataset.theme) ? control.dataset.theme : 'blush';
    const inPrefs = Boolean(control.closest('[data-prefs-sheet]'));
    state.theme = next;
    setThemeStorage(next);
    applyAppearance();
    render();
    const sel = inPrefs
      ? `[data-prefs-sheet] [data-action="set-theme"][data-theme="${next}"]`
      : `[data-action="set-theme"][data-theme="${next}"]`;
    document.querySelector(sel)?.focus({ preventScroll: true });
    notify(themeToastLabels[next]);
  },
  'cycle-theme': () => {
    const order = ['blush', 'sage', 'night'];
    const current = order.indexOf(validThemes.has(state.theme) ? state.theme : 'blush');
    const next = order[(current + 1) % order.length];
    state.theme = next;
    setThemeStorage(next);
    applyAppearance();
    render();
    notify(themeToastLabels[next]);
  },
  'toggle-discreet': control => {
    const inPrefs = Boolean(control?.closest?.('[data-prefs-sheet]'));
    state.discreet = !state.discreet;
    setDiscreetStorage(state.discreet);
    applyAppearance();
    triggerHaptic(6);
    render();
    const sel = inPrefs ? '[data-prefs-sheet] [data-action="toggle-discreet"]' : '.app-header [data-action="toggle-discreet"]';
    (document.querySelector(sel) ?? document.querySelector('[data-action="toggle-discreet"]'))?.focus({ preventScroll: true });
    notify(state.discreet ? 'Privacy blur enabled.' : 'Privacy blur disabled.');
  },
  'toggle-camouflage': control => {
    const inPrefs = Boolean(control?.closest?.('[data-prefs-sheet]'));
    state.camouflage = !state.camouflage;
    setCamouflageStorage(state.camouflage);
    triggerHaptic(6);
    render();
    const sel = inPrefs ? '[data-prefs-sheet] [data-action="toggle-camouflage"]' : '[data-action="toggle-camouflage"]';
    document.querySelector(sel)?.focus({ preventScroll: true });
    notify(t(state.camouflage ? 'Camouflage enabled.' : 'Camouflage disabled.', languageOf(state)));
  },
  'toggle-preferences-sheet': () => {
    state.prefsSheetOpen = !state.prefsSheetOpen;
    triggerHaptic(6);
    render();
    if (state.prefsSheetOpen) {
      document.querySelector('.prefs-close')?.focus({ preventScroll: true });
    } else {
      document.querySelector('[data-action="toggle-preferences-sheet"]')?.focus({ preventScroll: true });
    }
  },
  'close-preferences-sheet': () => {
    if (!state.prefsSheetOpen) return;
    state.prefsSheetOpen = false;
    render();
    document.querySelector('[data-action="toggle-preferences-sheet"]')?.focus({ preventScroll: true });
  },
  'select-pref-language': async control => {
    const next = control.dataset.language === 'id' ? 'id' : 'en';
    if (next === languageOf(state)) return;
    await api('preferences', {
      name: state.name,
      tracking: state.account.tracking,
      reduceMotion: state.reduceMotion,
      irregularMode: Boolean(state.account.irregularMode),
      cycleLength: state.account.cycleLength ?? null,
      periodLength: state.account.periodLength ?? null,
      language: next,
    });
    state.care.language = next;
    try { localStorage.setItem('lunara-language', next); } catch {}
    render();
    document.querySelector(`[data-prefs-sheet] [data-action="select-pref-language"][data-language="${next}"]`)?.focus({ preventScroll: true });
    notify(next === 'id' ? 'Bahasa diubah ke Bahasa Indonesia.' : 'Language switched to English.');
  },
  'toggle-reduce-motion': async () => {
    const next = !state.reduceMotion;
    await api('preferences', {
      name: state.name,
      tracking: state.account.tracking,
      reduceMotion: next,
      irregularMode: Boolean(state.account.irregularMode),
      cycleLength: state.account.cycleLength ?? null,
      periodLength: state.account.periodLength ?? null,
      language: languageOf(state),
    });
    document.documentElement.classList.toggle('reduce-motion', state.reduceMotion);
    render();
    document.querySelector('[data-prefs-sheet] [data-action="toggle-reduce-motion"]')?.focus({ preventScroll: true });
    notify(t(state.reduceMotion ? 'Reduced motion enabled.' : 'Reduced motion disabled.', languageOf(state)));
  },
  'toggle-breathing': control => toggleBreathing(control),
  'sync-tab': control => {
    const next = ['nutrition', 'movement', 'focus'].includes(control.dataset.syncTab) ? control.dataset.syncTab : 'nutrition';
    state.syncTab = next;
    render();
    document.querySelector(`[data-action="sync-tab"][data-sync-tab="${next}"]`)?.focus({ preventScroll: true });
  },
  'toggle-sync-done': () => {
    const today = dateKey(new Date());
    state.syncDoneDate = state.syncDoneDate === today ? '' : today;
    setSyncDoneDate(state.syncDoneDate);
    if (state.syncDoneDate) triggerHaptic(10);
    render();
    const doneBtn = document.querySelector('[data-action="toggle-sync-done"]');
    doneBtn?.focus({ preventScroll: true });
    if (state.syncDoneDate) burstCelebration(doneBtn, 'sage');
    notify(state.syncDoneDate ? 'Micro-ritual saved for today.' : 'Micro-ritual unchecked.');
  },
  'sync-phase': control => {
    const next = control.dataset.syncPhase;
    state.syncExplorerPhase = next;
    render();
    document.querySelector(`[data-action="sync-phase"][data-sync-phase="${next}"]`)?.focus({ preventScroll: true });
  },
  'set-language': control => {
    const lang = control.dataset.language === 'id' ? 'id' : 'en';
    state.language = lang;
    state.care.language = lang;
    try { localStorage.setItem('lunara-language', lang); } catch {}
    render();
  },
  'toggle-language': async () => {
    const next = languageOf(state) === 'id' ? 'en' : 'id';
    await api('preferences', {
      name: state.name,
      tracking: state.account.tracking,
      reduceMotion: state.reduceMotion,
      irregularMode: Boolean(state.account.irregularMode),
      cycleLength: state.account.cycleLength ?? null,
      periodLength: state.account.periodLength ?? null,
      language: next,
    });
    state.care.language = next;
    try { localStorage.setItem('lunara-language', next); } catch {}
    render();
    notify(next === 'id' ? 'Bahasa diubah ke Bahasa Indonesia.' : 'Language switched to English.');
  },
  'reminder-permission': async () => {
    if (typeof Notification === 'undefined') {
      state.notificationPermission = 'unsupported';
      render();
      return;
    }
    state.notificationPermission = await Notification.requestPermission();
    render();
    checkReminder();
    notify(state.notificationPermission === 'granted' ? 'Reminder notifications enabled.' : 'Notification permission updated.');
  },
  'confirm-import': async () => {
    const entries = state.importPreview?.entries ?? [];
    if (!entries.length) return;
    await api('import/health', { entries });
    state.importPreview = null;
    render();
    notify(languageOf(state) === 'id' ? `${entries.length} entri berhasil diimpor.` : `Imported ${entries.length} entries.`);
  },
  'cancel-import': () => {
    state.importPreview = null;
    render();
  },
  'lock-app': () => {
    if (!state.account?.hasPin) return;
    state.prefsSheetOpen = false;
    document.documentElement.classList.remove('sheet-locked');
    state.locked = true;
    setLockedStorage(true);
    render(true);
  },
  'pin-dialog': () => {
    const hasPin = Boolean(state.account?.hasPin);
    modal(t(hasPin ? 'Change or remove PIN' : 'Set PIN', languageOf(state)), `<form data-form="pinManage" class="form-stack">
      <p>Confirm your account password to ${hasPin ? 'update or remove' : 'set'} your 4 to 6 digit quick-lock PIN.</p>
      ${field('Current password', 'password', 'password', 'autocomplete="current-password" minlength="10" maxlength="128" required')}
      ${field('New PIN (4 to 6 digits)', 'pin', 'password', 'inputmode="numeric" pattern="\\d{4,6}" minlength="4" maxlength="6" autocomplete="off"')}
      <div class="actions">
        <button class="action primary" type="submit" name="intent" value="set">${t('Set PIN', languageOf(state))}</button>
        ${hasPin ? `<button class="action secondary" type="submit" name="intent" value="clear">Remove PIN</button>` : ''}
      </div>
    </form>`);
  },
  'kick-tap': () => {
    const s = state.kickSession;
    if (!s.startedMs) {
      s.startedMs = Date.now();
      s.startedAt = localTime();
    }
    s.kicks++;
    render();
  },
  'kick-reset': () => {
    state.kickSession = { kicks: 0, startedAt: null, startedMs: null };
    render();
  },
  'kick-save': async () => {
    const s = state.kickSession;
    if (!s.kicks) return;
    const durationSec = Math.min(7200, Math.max(0, Math.round((Date.now() - (s.startedMs ?? Date.now())) / 1000)));
    await api('kicks', {
      id: crypto.randomUUID(),
      date: dateKey(new Date()),
      startedAt: s.startedAt ?? localTime(),
      kicks: s.kicks,
      durationSec,
    });
    state.kickSession = { kicks: 0, startedAt: null, startedMs: null };
    render();
    notify('Kick session saved.');
  },
  'privacy-consent-dialog': () => privacyModal('consent'),
  'privacy-export-dialog': () => privacyModal('export'),
  'privacy-delete-dialog': () => privacyModal('delete'),
  'reload-care': () => { state.care.status = 'idle'; render(); },
  'wave-lumi': control => {
    clearTimeout(lumiIdleTimer);
    if (!motionAllowed()) {
      notify('Lumi says hi!');
      return;
    }
    setLumiMood('wave');
    burstCelebration(control, 'blush');
  },
  'play-companion-scene': control => {
    if (companionHoldTriggered) {
      companionHoldTriggered = false;
      return;
    }
    const now = Date.now();
    companionTapTimestamps = companionTapTimestamps.filter(ts => now - ts <= 1200);
    companionTapTimestamps.push(now);
    if (companionTapTimestamps.length >= 3) {
      companionTapTimestamps = [];
      triggerCompanionScene(control, { trigger: 'combo' });
      return;
    }
    triggerCompanionScene(control, { trigger: 'tap' });
  },
  'copy-care': async control => {
    const article = control.closest('.care-answer');
    if (!article) return;
    const blocks = [...article.querySelectorAll('[data-care-text]')].map(node => node.textContent.trim()).filter(Boolean);
    const contextLines = [...article.querySelectorAll('.care-context li')].map(node => node.textContent.trim()).filter(Boolean);
    const text = [...blocks, ...contextLines].join('\n\n');
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
    } catch {}
    notify(t('Reply copied.', languageOf(state)));
  },
  'show-report-options': () => document.querySelector('[data-form="report"] [name="from"]')?.focus(),
  'clear-care-dialog': () => modal('Clear conversation?', `<p>This removes the saved messages and included summaries from your account’s active database.</p>
    <div class="actions">${button('clear-care', 'Clear conversation')}${button('close-dialog', 'Keep conversation', { style:'secondary' })}</div>`),
  'clear-care': async () => {
    const care = state.care;
    const data = await api('companion/clear', { revision:care.revision });
    dialog.close();
    updateCare(care, data);
    notify('Conversation cleared.');
  },
  'close-dialog': () => closeDialogAnimated(dialog),
  'remove-period': async () => {
    await api('period/remove', { start: dialog.querySelector('[name="previous"]').value });
    closeAndUpdate(currentPeriodAction(), t('Period removed.', languageOf(state)));
  },
  'logout': async () => {
    await api('logout', {});
    location.hash = '/welcome';
    notify('Signed out.');
  },
};

function closeAndUpdate(focusAction, message, savedWeekDay = false) {
  const fromWeek = dialog.dataset.weekEntry === 'true';
  const fromCycle = dialog.dataset.cycleEntry === 'true';
  dialog.close();
  render();
  const control = fromWeek
    ? document.querySelector(`[data-action="week-${focusAction}"]`)
      ?? document.querySelector('[data-today-week-day][aria-pressed="true"]')
    : fromCycle
      ? document.querySelector(`[data-action="cycle-${focusAction}"]`)
        ?? document.querySelector('[data-cycle-inspector]')
      : document.querySelector(`[data-action="${focusAction}"]`);
  control?.focus({ preventScroll: fromWeek || fromCycle });
  if (savedWeekDay) reveal(document.querySelector('[data-today-week-detail]'), { y:4, duration:200 });
  if (fromCycle) reveal(document.querySelector('[data-cycle-inspector]'), { y: 4, duration: 200 });
  if (control?.classList.contains('today-log')) {
    playMotion(control.querySelector('.today-log-art'), [
      { transform:'translateY(1px) scale(.96)' },
      { transform:'translateY(-3px) scale(1.06)' },
      { transform:'translateY(0) scale(1)' },
    ], 230);
    burstCelebration(control, 'blush');
  }
  notify(message);
}


function refreshTodayWeek(focus = false) {
  const week = document.querySelector('[data-today-week]');
  if (!week) return;
  const today = dateKey(new Date());
  week.outerHTML = renderTodayWeek(image, state, today);
  const careCard = document.querySelector('[data-today-care]');
  if (careCard) careCard.outerHTML = renderTodayCare(image, state, today);
  if (focus) document.querySelector('[data-today-week-day][aria-pressed="true"]')?.focus({ preventScroll:true });
}

function selectSavedWeekDay(date, topic) {
  if (routeFromHash(location.hash).name !== 'home') return false;
  const first = new Date();
  const today = dateKey(first);
  first.setDate(first.getDate() - 6);
  if (date < dateKey(first) || date > today) return false;
  state.todayWeekDay = date;
  state.todayCareEntry = { date, topic };
  return true;
}

function currentPeriodAction() {
  return routeFromHash(location.hash).name === 'home' ? 'today-period-dialog' : 'period-dialog';
}

function refreshMoodSummary() {
  const route = routeFromHash(location.hash);
  const selector = route.name === 'home' ? '[data-today-checkin]' : '.stack';
  if (route.name !== 'home' && route.name !== 'mood') return;
  const summary = document.querySelector(selector);
  if (!summary) return;
  const template = document.createElement('template');
  template.innerHTML = renderScreen(route, image, state);
  const updated = template.content.querySelector(selector);
  if (route.name === 'home') summary.replaceChildren(...updated.childNodes);
  else summary.replaceWith(updated);
}

function triggerCompanionScene(controlOrCompanion, { trigger = 'tap', overrideScene = '' } = {}) {
  const companion = controlOrCompanion?.closest?.('.mood-companion')
    ?? document.querySelector('.mood-companion');
  if (!companion) return;
  const rig = companion.querySelector('[data-spirit-rig]');
  const bubble = companion.querySelector('[data-companion-bubble]');
  const triggerBtn = companion.querySelector('[data-companion-trigger]') ?? companion;
  const { scene, durationMs, celebrate, message } = getCompanionScene(
    companion.dataset.companionMood,
    companionSceneCursor,
    { trigger, overrideScene, lang: languageOf(state) },
  );
  if (trigger === 'tap' && !overrideScene) companionSceneCursor++;

  clearTimeout(companionResetTimer);
  companion.dataset.activeScene = 'idle';
  if (rig) rig.dataset.scene = 'idle';
  void companion.offsetWidth;
  companion.dataset.activeScene = scene;
  if (rig) rig.dataset.scene = scene;

  if (bubble) {
    const bubbleLine = bubble.querySelector('p');
    if (bubbleLine) bubbleLine.textContent = message;
    if (motionAllowed()) reveal(bubble, { y: -3, duration: 180 });
  }
  if (motionAllowed() && celebrate) {
    burstCelebration(triggerBtn, celebrate);
  }

  companionResetTimer = setTimeout(() => {
    if (!companion.isConnected) return;
    companion.dataset.activeScene = 'idle';
    if (rig) rig.dataset.scene = 'idle';
    const currentBubble = companion.querySelector('[data-companion-bubble]');
    const currentLine = currentBubble?.querySelector('p');
    if (currentBubble && currentLine && currentBubble.dataset.defaultMessage) {
      currentLine.textContent = currentBubble.dataset.defaultMessage;
      if (motionAllowed()) reveal(currentBubble, { y: 2, duration: 170 });
    }
  }, durationMs);
}

function syncWellnessRatingCard(input) {
  const card = input.closest('[data-rating-card]');
  if (!card) return;
  const rawValue = input.value ?? '';
  const numericValue = rawValue ? Number(rawValue) : null;
  const feedback = getRatingFeedback(input.name, numericValue, languageOf(state));
  card.dataset.ratingValue = rawValue;
  const pill = card.querySelector('[data-rating-pill]');
  const pillText = card.querySelector('[data-rating-pill-text]');
  const feedbackBar = card.querySelector('[data-rating-feedback]');
  const headline = card.querySelector('[data-rating-headline]');
  const body = card.querySelector('[data-rating-body]');
  if (pill) pill.dataset.empty = String(!feedback.hasValue);
  if (pillText) pillText.textContent = feedback.pill;
  if (headline) headline.textContent = feedback.headline;
  if (body) body.textContent = feedback.body;
  if (motionAllowed()) {
    if (pill) reveal(pill, { y: -2, duration: 170 });
    if (feedbackBar) reveal(feedbackBar, { y: 4, duration: 190 });
  }
  const companion = document.querySelector('.mood-companion');
  if (companion && numericValue) {
    if (input.name === 'energy' && numericValue === 5) triggerCompanionScene(companion, { trigger: 'sync-high' });
    else if (input.name === 'energy' && numericValue === 1) triggerCompanionScene(companion, { trigger: 'sync-low' });
    else if (input.name === 'stress' && (numericValue === 4 || numericValue === 5)) triggerCompanionScene(companion, { trigger: 'sync-low' });
    else if (input.name === 'stress' && numericValue === 1) triggerCompanionScene(companion, { trigger: 'sync-high' });
  }
}

function showSavedMood(control) {
  clearTimeout(companionResetTimer);
  companionSceneCursor = 0;
  companionTapTimestamps = [];
  const normalizedMood = normalizeSpiritMood(state.mood);
  const liveAllowed = motionAllowed();
  for (const option of document.querySelectorAll('[data-mood]')) {
    const match = option.dataset.mood === state.mood || option.dataset.mood === normalizedMood;
    option.setAttribute('aria-pressed', String(match));
    if (option.closest('.check-in')) {
      const iconWrap = option.querySelector('.choice-icon');
      const slug = option.dataset.mood?.toLowerCase();
      if (iconWrap && slug) {
        iconWrap.innerHTML = (match && liveAllowed)
          ? renderSpiritRig(image, option.dataset.mood, { reduceMotion: false, size: 'mini' })
          : image('mood/' + slug, { eager: true, decorative: true });
      }
    }
  }
  const hero = document.querySelector('[data-mood-hero]');
  if (hero) hero.innerHTML = moodPortrait(image, state.mood, languageOf(state), { latestMood: state.moods?.[0]?.mood ?? '', reduceMotion: state.reduceMotion, animate: liveAllowed });
  burstCelebration(control, 'blush');
  const frames = [
    { transform:'translateY(3px) scale(.9)', opacity:.7 },
    { transform:'translateY(-2px) scale(1.07)', opacity:1, offset:.57 },
    { transform:'translateY(0) scale(1)', opacity:1 },
  ];
  for (const artwork of [control.querySelector('img')]) {
    playMotion(artwork, frames, 320);
  }
}

async function write(task, control, form = null) {
  if (pendingWrite) return;
  pendingWrite = true;
  const activeForm = form ?? control?.closest?.('form') ?? null;
  const alert = dialog.open ? dialog.querySelector('.form-error') : activeForm?.querySelector('.form-error');
  if (alert) alert.textContent = '';
  if (control) {
    control.disabled = true;
    control.classList?.add('is-loading');
    control.setAttribute?.('aria-busy', 'true');
  }
  try {
    await task();
    if (control?.isConnected) successState(control, { reduceMotion: state.reduceMotion });
  } catch (error) {
    const message = error.message === 'Failed to fetch' ? 'Could not reach LUNARA. Try again.' : error.message;
    if (alert?.isConnected) {
      alert.textContent = message;
      fadeUp(alert, { y: 4, duration: 180, reduceMotion: state.reduceMotion });
    } else {
      notify(message, 'error');
    }
  } finally {
    if (control) {
      control.disabled = false;
      control.classList?.remove('is-loading');
      control.removeAttribute?.('aria-busy');
    }
    pendingWrite = false;
  }
}

function revealInsightsCrescent() {
  const crescent = document.querySelector('.insight-cycle-art');
  if (!crescent || !motionAllowed()) return;
  crescent.decode().then(() => playMotion(crescent, [
    { opacity:.22, transform:'translateY(8px) rotate(-8deg)' },
    { opacity:.85, transform:'translateY(0) rotate(0)' },
  ], 480), () => {});
}

function selectInsight(control) {
  const content = document.querySelector('[data-insights-content]');
  const { insight, value } = control.dataset;
  if (!content || control.getAttribute('aria-pressed') === 'true') return;
  const disclosure = [...content.querySelectorAll('[data-insight-disclosure][open]')].map(element => element.dataset.insightDisclosure);
  const timelineOffset = content.querySelector('.insight-timeline')?.scrollLeft ?? 0;
  if (insight === 'filter') state.insights.day = content.querySelector('[data-insight="day"][aria-pressed="true"]').dataset.value;
  state.insights[insight] = value;
  content.innerHTML = renderInsightsContent(image, state);
  for (const details of content.querySelectorAll('[data-insight-disclosure]')) {
    details.open = disclosure.includes(details.dataset.insightDisclosure);
  }
  const timeline = content.querySelector('.insight-timeline');
  if (timeline) timeline.scrollLeft = timelineOffset;
  const selected = [...content.querySelectorAll(`[data-insight="${insight}"]`)].find(element => element.dataset.value === value);
  selected?.focus({ preventScroll:true });
  const marker = selected?.querySelector('.insight-point, .insight-day-mark > *, .detective-mood-icon, .icon') ?? selected;
  playMotion(marker, [{ transform:'scale(.87)' }, { transform:'scale(1.14)' }, { transform:'scale(1)' }], 200);
  const detailKind = insight === 'interval' ? 'interval' : insight === 'detective' ? 'detective' : 'day';
  const detail = content.querySelector(`[data-insight-detail="${detailKind}"]`);
  if (detail) {
    reveal(detail, { y:3, duration:150 });
    if (insight !== 'filter') {
      const summary = insight === 'interval' ? detail.innerText : (detail.querySelector('h3')?.textContent ?? detail.innerText);
      document.querySelector('[data-insight-announcement]').textContent = `${summary.trim()} selected.`;
    }
  }
}

function navigateInsightDays(event) {
  const focused = event.target.closest('[data-insight="day"]');
  if (!focused) return;
  const moves = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 };
  if (!Object.hasOwn(moves,event.key) && !['Home','End'].includes(event.key)) return;
  event.preventDefault();
  const buttons = [...focused.parentElement.querySelectorAll('[data-insight="day"]')];
  const index = buttons.indexOf(focused);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : index + moves[event.key];
  buttons[next]?.click();
}

document.addEventListener('keydown', navigateInsightDays);

function navigateTodayWeek(event) {
  const day = event.target.closest('[data-today-week-day]');
  if (!day || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const days = [...day.parentElement.querySelectorAll('[data-today-week-day]')];
  const index = days.indexOf(day);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? days.length - 1 : index + (event.key === 'ArrowLeft' ? -1 : 1);
  days[next]?.click();
}

document.addEventListener('keydown', navigateTodayWeek);

function navigateCalendarGrid(event) {
  const focused = event.target.closest('.calendar-grid button[data-date]');
  if (!focused) return;
  const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (!Object.hasOwn(moves, event.key) && !['Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const buttons = [...focused.parentElement.querySelectorAll('button[data-date]')];
  const index = buttons.indexOf(focused);
  const next = event.key === 'Home'
    ? 0
    : event.key === 'End'
      ? buttons.length - 1
      : Math.min(buttons.length - 1, Math.max(0, index + moves[event.key]));
  buttons[next]?.click();
}

document.addEventListener('keydown', navigateCalendarGrid);


document.addEventListener('click', event => {
  if (event.target.closest('.skip')) {
    event.preventDefault();
    document.querySelector('#main')?.focus();
    return;
  }
  const weekDay = event.target.closest('[data-today-week-day]');
  if (weekDay) {
    state.todayWeekDay = weekDay.dataset.todayWeekDay;
    state.todayCareEntry = null;
    refreshTodayWeek(true);
    return;
  }
  const insight = event.target.closest('button[data-insight]');
  if (insight) {
    selectInsight(insight);
    return;
  }
  const tagChip = event.target.closest('button[data-add-tag]');
  if (tagChip) {
    const input = document.querySelector('[data-form="habits"] [name="tags"]');
    if (input) {
      const existing = input.value.split(',').map(v => v.trim()).filter(Boolean);
      const next = tagChip.dataset.addTag;
      if (!existing.includes(next)) existing.push(next);
      input.value = existing.join(', ');
    }
    return;
  }
  const closePrefsLink = event.target.closest('[data-close-prefs]');
  if (closePrefsLink) {
    state.prefsSheetOpen = false;
    return;
  }
  const trendPt = event.target.closest('[data-trend-point]');
  if (trendPt) {
    updateTrendTooltip(trendPt);
    return;
  }
  const control = event.target.closest('button[data-action],button[data-mood],button[data-date],button[data-care-prompt],button[data-care-followup],button[data-period-start]');
  if (!control) return;
  const { action, mood, date, carePrompt, careFollowup, periodStart } = control.dataset;
  if (action && ['remove-period', 'logout', 'clear-care', 'kick-save', 'confirm-import', 'toggle-language', 'select-pref-language', 'toggle-reduce-motion'].includes(action)) write(() => actions[action](control), control);
  else if (action && !(pendingWrite && action === 'close-dialog')) actions[action]?.(control);
  if (periodStart) periodModal(periodStart);
  if (mood && moods.includes(mood)) {
    triggerHaptic(8);
    write(async () => {
      const day = dateKey(new Date());
      await api('mood', { date:day, mood });
      showSavedMood(control);
      refreshMoodSummary();
      if (selectSavedWeekDay(day, 'mood')) {
        refreshTodayWeek();
        reveal(document.querySelector('[data-today-week-detail]'), { y:4, duration:200 });
      }
      const lang = languageOf(state);
      notify(lang === 'id' ? `Suasana hati disimpan: ${t(mood, lang)}.` : `Mood saved as ${mood.toLowerCase()}.`);
    }, control);
  }
  if (date) {
    state.selectedDate = date;
    state.cycleSheetOpen = true;
    triggerHaptic(6);
    render();
    const selected = document.querySelector(`[data-date="${date}"]`);
    selected?.focus({ preventScroll:true });
    playMotion(selected, [{ transform:'scale(.94)' }, { transform:'scale(1)' }], 180);
    reveal(document.querySelector('[data-cycle-inspector]'), { y: 4, duration: 180 });
    const announcement = document.querySelector('[data-cycle-announcement]');
    if (announcement) announcement.textContent = selected?.getAttribute('aria-label') ?? date;
  }
  if (carePrompt !== undefined && !pendingWrite) {
    const field = document.querySelector('[data-form="care"] textarea');
    const idx = Number(carePrompt);
    const langChoice = document.querySelector('[data-form="care"] [name="language"]')?.value ?? languageOf(state);
    field.value = langChoice === 'id' ? carePromptMeta[idx].idQuestion : carePrompts[idx][1];
    resizeCareInput(field);
    pulseLumiListening(2400);
    field.focus();
  }
  if (careFollowup !== undefined && !pendingWrite) {
    const field = document.querySelector('[data-form="care"] textarea');
    if (field) {
      field.value = careFollowup;
      const permission = field.form.elements.history;
      if (permission) permission.checked = false;
      resizeCareInput(field);
      pulseLumiListening(2400);
      field.focus();
      field.closest('.care-composer')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
});

dialog.addEventListener('cancel', event => {
  event.preventDefault();
  if (!pendingWrite) closeDialogAnimated(dialog);
});

dialog.addEventListener('close', () => {
  delete dialog.dataset.sheet;
  dialog.style.transform = '';
  periodPickerState = null;
  sleepSheetState = null;
  fertilitySheetState = null;
  habitsSheetState = null;
  syncScrollLock(Boolean(state.prefsSheetOpen));
});

dialog.addEventListener('input', event => {
  if (dialog.dataset.sheet === 'sleep' && sleepSheetState && event.target.matches('[data-sleep-slider]')) {
    const mins = clampSleepMinutes(event.target.value);
    sleepSheetState.minutes = mins;
    const form = event.target.form;
    if (form) {
      form.elements.hours.value = String(Math.floor(mins / 60));
      form.elements.minutes.value = String(mins % 60);
    }
    const readout = dialog.querySelector('[data-sleep-readout]');
    if (readout) readout.textContent = formatSleepDuration(mins, languageOf(state));
    for (const chip of dialog.querySelectorAll('[data-sleep-preset]')) {
      chip.setAttribute('aria-pressed', String(Number(chip.dataset.sleepPreset) === mins));
    }
    return;
  }
  if (dialog.dataset.sheet === 'fertility' && fertilitySheetState && event.target.matches('[data-fert-bbt-slider]')) {
    const temp = clampBbt(event.target.value);
    fertilitySheetState.bbt = temp;
    const form = event.target.form;
    if (form && temp != null) form.elements.bbt.value = temp.toFixed(2);
    const readout = dialog.querySelector('[data-fert-bbt-readout]');
    if (readout && temp != null) readout.textContent = `${temp.toFixed(2)} °C`;
    return;
  }
  if (dialog.dataset.sheet === 'habits' && habitsSheetState && event.target.matches('[data-habits-weight]')) {
    const raw = event.target.value.trim();
    const num = Number(raw);
    habitsSheetState.weightKg = raw && Number.isFinite(num) ? num : null;
  }
});

dialog.addEventListener('keydown', event => {
  if (dialog.dataset.sheet !== 'wrapped') return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    wrappedSlideIndex++;
    renderWrappedDialog('[data-wrapped-nav="1"]');
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    wrappedSlideIndex--;
    renderWrappedDialog('[data-wrapped-nav="-1"]');
  }
});

dialog.addEventListener('click', event => {
  if (dialog.dataset.sheet === 'wrapped') {
    const linkEl = event.target.closest('a[href]');
    if (linkEl) {
      closeDialogAnimated(dialog);
      return;
    }
    const nav = event.target.closest('[data-wrapped-nav]');
    if (nav && !nav.disabled) {
      wrappedSlideIndex += Number(nav.dataset.wrappedNav);
      triggerHaptic(6);
      renderWrappedDialog(`[data-wrapped-nav="${nav.dataset.wrappedNav}"]`);
      return;
    }
    const gotoBtn = event.target.closest('[data-wrapped-goto]');
    if (gotoBtn) {
      wrappedSlideIndex = Number(gotoBtn.dataset.wrappedGoto);
      triggerHaptic(6);
      renderWrappedDialog(`[data-wrapped-goto="${wrappedSlideIndex}"]`);
      return;
    }
  }

  if (dialog.dataset.sheet === 'sleep' && sleepSheetState) {
    const dateChip = event.target.closest('[data-sleep-date]');
    if (dateChip) {
      const picked = dateChip.dataset.sleepDate;
      const existing = state.sleep.find(entry => entry.date === picked);
      sleepSheetState.date = picked;
      sleepSheetState.minutes = existing ? existing.minutes : 450;
      sleepSheetState.quality = existing?.quality ?? 'Restful';
      triggerHaptic(6);
      renderSleepSheet(`[data-sleep-date="${picked}"]`);
      return;
    }
    const stepBtn = event.target.closest('[data-sleep-step]');
    if (stepBtn) {
      const delta = Number(stepBtn.dataset.sleepStep);
      sleepSheetState.minutes = clampSleepMinutes((sleepSheetState.minutes ?? 450) + delta);
      triggerHaptic(6);
      renderSleepSheet(`[data-sleep-step="${delta}"]`);
      return;
    }
    const presetBtn = event.target.closest('[data-sleep-preset]');
    if (presetBtn) {
      const val = Number(presetBtn.dataset.sleepPreset);
      sleepSheetState.minutes = clampSleepMinutes(val);
      triggerHaptic(6);
      renderSleepSheet(`[data-sleep-preset="${val}"]`);
      return;
    }
    const qualBtn = event.target.closest('[data-sleep-quality]');
    if (qualBtn) {
      sleepSheetState.quality = qualBtn.dataset.sleepQuality;
      triggerHaptic(6);
      renderSleepSheet(`[data-sleep-quality="${sleepSheetState.quality}"]`);
      return;
    }
  }

  if (dialog.dataset.sheet === 'fertility' && fertilitySheetState) {
    const dateChip = event.target.closest('[data-fert-date]');
    if (dateChip) {
      const picked = dateChip.dataset.fertDate;
      const existing = (state.fertility ?? []).find(entry => entry.date === picked);
      fertilitySheetState.date = picked;
      fertilitySheetState.bbt = existing?.bbt ?? null;
      fertilitySheetState.mucus = existing?.mucus ?? '';
      fertilitySheetState.lh = existing?.lh ?? '';
      fertilitySheetState.flow = existing?.flow ?? '';
      triggerHaptic(6);
      renderFertilitySheet(`[data-fert-date="${picked}"]`);
      return;
    }
    const bbtStep = event.target.closest('[data-fert-bbt-step]');
    if (bbtStep) {
      const delta = Number(bbtStep.dataset.fertBbtStep);
      const base = fertilitySheetState.bbt ?? 36.5;
      fertilitySheetState.bbt = clampBbt(base + delta);
      triggerHaptic(6);
      renderFertilitySheet(`[data-fert-bbt-step="${bbtStep.dataset.fertBbtStep}"]`);
      return;
    }
    if (event.target.closest('[data-fert-bbt-clear]')) {
      fertilitySheetState.bbt = null;
      triggerHaptic(6);
      renderFertilitySheet('[data-fert-bbt-step="0.05"]');
      return;
    }
    const flowBtn = event.target.closest('[data-fert-flow]');
    if (flowBtn) {
      const val = flowBtn.dataset.fertFlow;
      fertilitySheetState.flow = fertilitySheetState.flow === val ? '' : val;
      triggerHaptic(6);
      renderFertilitySheet(`[data-fert-flow="${val}"]`);
      return;
    }
    const lhBtn = event.target.closest('[data-fert-lh]');
    if (lhBtn) {
      const val = lhBtn.dataset.fertLh;
      fertilitySheetState.lh = fertilitySheetState.lh === val ? '' : val;
      triggerHaptic(6);
      renderFertilitySheet(`[data-fert-lh="${val}"]`);
      return;
    }
    const mucusBtn = event.target.closest('[data-fert-mucus]');
    if (mucusBtn) {
      const val = mucusBtn.dataset.fertMucus;
      fertilitySheetState.mucus = fertilitySheetState.mucus === val ? '' : val;
      triggerHaptic(6);
      renderFertilitySheet(`[data-fert-mucus="${val}"]`);
      return;
    }
  }

  if (dialog.dataset.sheet === 'habits' && habitsSheetState) {
    const dateChip = event.target.closest('[data-habits-date]');
    if (dateChip) {
      const picked = dateChip.dataset.habitsDate;
      hydrateHabitsSheetDate(picked);
      triggerHaptic(6);
      renderHabitsSheet(`[data-habits-date="${picked}"]`);
      return;
    }
    const waterStep = event.target.closest('[data-habits-water-step]');
    if (waterStep) {
      const delta = Number(waterStep.dataset.habitsWaterStep);
      const base = habitsSheetState.waterGlasses ?? (delta > 0 ? 0 : 1);
      habitsSheetState.waterGlasses = clampWaterGlasses(base + delta);
      triggerHaptic(6);
      renderHabitsSheet(`[data-habits-water-step="${waterStep.dataset.habitsWaterStep}"]`);
      return;
    }
    const waterBtn = event.target.closest('[data-habits-water]');
    if (waterBtn) {
      const val = waterBtn.dataset.habitsWater;
      habitsSheetState.waterGlasses = val === 'clear' ? null : clampWaterGlasses(val);
      triggerHaptic(6);
      renderHabitsSheet(val === 'clear' ? '[data-habits-water-step="1"]' : `[data-habits-water="${val}"]`);
      return;
    }
    const tagBtn = event.target.closest('[data-habits-tag]');
    if (tagBtn) {
      const val = tagBtn.dataset.habitsTag;
      const next = habitsSheetState.tags.includes(val)
        ? habitsSheetState.tags.filter(item => item !== val)
        : habitsSheetState.tags.length < 8
          ? [...habitsSheetState.tags, val]
          : habitsSheetState.tags;
      habitsSheetState.tags = next;
      triggerHaptic(6);
      renderHabitsSheet(`[data-habits-tag="${CSS.escape(val)}"]`);
      return;
    }
    const intimacyBtn = event.target.closest('[data-habits-intimacy]');
    if (intimacyBtn) {
      const val = intimacyBtn.dataset.habitsIntimacy;
      habitsSheetState.intimacy = habitsSheetState.intimacy === val ? '' : val;
      triggerHaptic(6);
      renderHabitsSheet(`[data-habits-intimacy="${val}"]`);
      return;
    }
  }

  if (!periodPickerState || dialog.dataset.sheet !== 'period') return;
  const today = dateKey(new Date());
  const dayBtn = event.target.closest('[data-period-day]');
  if (dayBtn && !dayBtn.disabled) {
    const picked = dayBtn.dataset.periodDay;
    if (!picked || picked > today) return;
    if (periodPickerState.selecting === 'start' || picked < periodPickerState.start) {
      periodPickerState.start = picked;
      if (periodPickerState.end && periodPickerState.end < picked) {
        periodPickerState.end = '';
      }
      periodPickerState.selecting = 'end';
    } else {
      periodPickerState.end = picked;
      periodPickerState.ongoing = false;
      periodPickerState.selecting = 'end';
    }
    triggerHaptic(6);
    renderPeriodSheet(`[data-period-day="${picked}"]`);
    return;
  }

  const navBtn = event.target.closest('[data-period-nav]');
  if (navBtn && !navBtn.disabled) {
    const delta = Number(navBtn.dataset.periodNav);
    const shifted = new Date(Date.UTC(periodPickerState.viewYear, periodPickerState.viewMonth + delta, 1));
    periodPickerState.viewYear = shifted.getUTCFullYear();
    periodPickerState.viewMonth = shifted.getUTCMonth();
    renderPeriodSheet(`[data-period-nav="${delta}"]`);
    return;
  }

  const fieldBtn = event.target.closest('[data-period-field]');
  if (fieldBtn) {
    const nextField = fieldBtn.dataset.periodField === 'start' ? 'start' : 'end';
    periodPickerState.selecting = nextField;
    if (nextField === 'end' && periodPickerState.ongoing) {
      periodPickerState.ongoing = false;
    }
    renderPeriodSheet(`[data-period-field="${nextField}"]`);
    return;
  }

  const quickBtn = event.target.closest('[data-period-quick]');
  if (quickBtn) {
    const mode = quickBtn.dataset.periodQuick;
    if (mode === 'today' || mode === 'yesterday') {
      const target = mode === 'today' ? today : addDaysIso(today, -1);
      periodPickerState.start = target;
      if (periodPickerState.end && periodPickerState.end < target) periodPickerState.end = '';
      periodPickerState.selecting = 'end';
      const [y, m] = target.split('-').map(Number);
      periodPickerState.viewYear = y;
      periodPickerState.viewMonth = m - 1;
    } else if (mode === 'ongoing') {
      periodPickerState.ongoing = !periodPickerState.ongoing;
      if (periodPickerState.ongoing) {
        periodPickerState.end = '';
        periodPickerState.selecting = 'end';
      } else {
        periodPickerState.end = periodPickerState.end || periodPickerState.start;
        periodPickerState.selecting = 'end';
      }
    }
    triggerHaptic(6);
    renderPeriodSheet(`[data-period-quick="${mode}"]`);
  }
});

dialog.addEventListener('change', event => {
  if (event.target.matches('[data-form="sleep"] input[name="date"]')) {
    const entry = state.sleep.find(record => record.date === event.target.value);
    event.target.form.elements.hours.value = entry ? Math.floor(entry.minutes / 60) : '';
    event.target.form.elements.minutes.value = entry ? entry.minutes % 60 : '0';
    event.target.form.elements.quality.value = entry?.quality ?? 'Restful';
    return;
  }
  if (event.target.matches('[data-form="fertility"] input[name="date"]')) {
    const entry = (state.fertility ?? []).find(record => record.date === event.target.value);
    event.target.form.elements.bbt.value = entry?.bbt ?? '';
    event.target.form.elements.mucus.value = entry?.mucus ?? '';
    event.target.form.elements.lh.value = entry?.lh ?? '';
    event.target.form.elements.flow.value = entry?.flow ?? '';
    return;
  }
  if (!event.target.matches('[data-form="symptom"] :is(select[name="name"], input[name="name"]:checked)')) return;
  const preview = event.target.form?.querySelector('[data-symptom-preview]');
  if (preview) preview.innerHTML = renderSymptomPreview(event.target.value, languageOf(state));
  const input = dialog.querySelector('[name="custom"]');
  const custom = event.target.value === 'Other';
  input.closest('[data-custom-symptom]').hidden = !custom;
  input.disabled = !custom;
  input.required = custom;
});

dialog.addEventListener('invalid', event => {
  const timing = event.target.closest('[data-symptom-timing]');
  if (timing) timing.open = true;
}, true);

function preferences(data) {
  return {
    name: data.get('name') ?? state.name, tracking: data.get('tracking') ?? state.account?.tracking ?? 'both',
    goalMode: data.get('goalMode') ?? state.account?.goalMode ?? 'cycle',
    language: data.get('language') ?? state.account?.language ?? state.language ?? 'en',
    contraceptionMethod: data.get('contraceptionMethod') ?? state.account?.contraceptionMethod ?? 'none',
    hormonalNoBleed: data.has('hormonalNoBleed'),
    irregularMode: data.has('irregularMode'),
    pregnancyStart: data.get('pregnancyStart') || null,
    reminderTime: data.get('reminderTime') || null,
    cycleLength: optionalNumber(data.get('cycleLength')), periodLength: optionalNumber(data.get('periodLength')),
    reduceMotion: data.has('motion'),
  };
}

function optionalNumber(value) {
  return value ? Number(value) : null;
}

const entryIds = new WeakMap();
function submissionId(form) {
  if (!entryIds.has(form)) entryIds.set(form, crypto.randomUUID());
  return entryIds.get(form);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const submit = {
  library(data) {
    const query = new URLSearchParams();
    const topic = data.get('topic');
    const search = String(data.get('search') ?? '').trim();
    if (topic && topic !== 'All') query.set('topic', topic);
    if (search) query.set('q', search);
    const target = '#/wellness' + (query.size ? '?' + query : '');
    if (location.hash !== target) location.hash = target;
  },
  async report(data) {
    const selection = { from:data.get('from'), to:data.get('to'), includeNotes:data.has('notes') };
    const error = reportRangeError(selection, dateKey(new Date()));
    if (error) throw new Error(error);
    state.report = selection;
    const intent = data.get('intent');
    if (!['pdf','csv'].includes(intent)) {
      render();
      document.querySelector('#report-preview')?.focus();
      return;
    }
    const blob = await api('report/export', { ...selection, format:intent }, true);
    downloadBlob(blob, reportFileName(selection, intent));
    if (routeFromHash(location.hash).name === 'report') render();
    notify(`${intent.toUpperCase()} report prepared.`);
  },
  async privacyConsent(data) {
    const granted = data.get('granted') === 'true';
    if (granted && !data.has('approved')) throw new Error('Confirm that you want to resume tracking.');
    await api('privacy/consent', { granted });
    closeAndUpdate('privacy-consent-dialog', granted ? 'Tracking resumed.' : 'Tracking consent withdrawn.');
  },
  async privacyExport(data) {
    const blob = await api('privacy/export', { password:data.get('password') }, true);
    downloadBlob(blob, 'lunara-account-data.json');
    dialog.close();
    notify('Account data prepared.');
  },
  async privacyDelete(data) {
    await api('privacy/delete', Object.fromEntries(data));
    dialog.close();
    location.replace('#/welcome');
    notify('Account deleted.');
  },
  async register(data) {
    const finishedIntro = state.step >= 4;
    const payload = await api('register', Object.fromEntries(data));
    if (finishedIntro) state.step = 4;
    showRecoveryCode(payload.recoveryCode, 'onboarding');
  },
  async login(data) {
    await api('login', Object.fromEntries(data));
    if (!state.account.onboarded) state.step = 4;
    location.hash = state.account.onboarded ? '/home' : '/onboarding';
    notify('Signed in.');
  },
  async recover(data) {
    const payload = await api('recover', Object.fromEntries(data));
    state = initialState();
    showRecoveryCode(payload.recoveryCode, 'login');
  },
  async setup(data) {
    await api('preferences', { ...preferences(data), complete: true, consent: data.has('consent'), lastPeriod: data.get('lastPeriod') });
    location.hash = '/home';
    notify('Tracking preferences saved.');
  },
  async journal(data, form) {
    await api('journal', { id: submissionId(form), date: dateKey(new Date()), note: data.get('entry') });
    entryIds.delete(form);
    form.reset();
    refreshMoodSummary();
    if (form.isConnected) form.elements.entry.focus();
    notify('Journal entry saved.');
  },
  async checkin(data) {
    if (!state.mood) throw new Error('Choose a mood before saving your check-in.');
    triggerHaptic(10);
    await api('mood', { date: dateKey(new Date()), mood: state.mood, energy: optionalNumber(data.get('energy')), stress: optionalNumber(data.get('stress')) });
    refreshMoodSummary();
    notify('Check-in saved.');
  },
  async period(data) {
    await api('period', Object.fromEntries(data));
    state.selectedDate = data.get('start');
    const [year, month] = state.selectedDate.split('-').map(Number);
    state.month = { year, month: month - 1 };
    const lang = languageOf(state);
    const est = state.analysis?.cycle?.next;
    const savedMsg = est?.status === 'estimated' && est.from && est.to
      ? `${t('Period saved.', lang)} ${t('Next estimate:', lang)} ${formatShortRange(est.from, est.to, lang)}.`
      : t('Period saved.', lang);
    closeAndUpdate(currentPeriodAction(), savedMsg);
  },
  async symptom(data, form) {
    await api('symptom', { ...Object.fromEntries(data), id: submissionId(form) });
    if (dialog.dataset.cycleEntry === 'true') state.selectedDate = data.get('date');
    closeAndUpdate('symptom-dialog', 'Symptom saved.', selectSavedWeekDay(data.get('date'), 'symptoms'));
  },
  async sleep(data) {
    await api('sleep', { date: data.get('date'), minutes: Number(data.get('hours')) * 60 + Number(data.get('minutes')), quality: data.get('quality') });
    if (dialog.dataset.cycleEntry === 'true') state.selectedDate = data.get('date');
    closeAndUpdate('sleep-dialog', t('Sleep saved.', languageOf(state)), selectSavedWeekDay(data.get('date'), 'sleep'));
  },
  async fertility(data) {
    await api('fertility', {
      date: data.get('date'),
      bbt: data.get('bbt') ? Number(data.get('bbt')) : null,
      mucus: data.get('mucus') || null,
      lh: data.get('lh') || null,
      flow: data.get('flow') || null,
    });
    if (dialog.dataset.cycleEntry === 'true') state.selectedDate = data.get('date');
    closeAndUpdate('fertility-dialog', t('Body signals saved.', languageOf(state)));
  },
  'habits-sheet': async data => {
    const rawTags = String(data.get('tags') ?? '').split(',').map(v => v.trim()).filter(Boolean);
    await api('habits', {
      date: data.get('date'),
      waterGlasses: optionalNumber(data.get('waterGlasses')),
      weightKg: data.get('weightKg') ? Number(data.get('weightKg')) : null,
      intimacy: data.get('intimacy') || null,
      tags: rawTags,
    });
    closeAndUpdate('habits-dialog', t('Habits saved.', languageOf(state)));
  },
  async care(data, form) {
    const care = state.care;
    const question = data.get('question').trim();
    const input = form.elements.question;
    if (!question) { input.value = ''; input.reportValidity(); return; }
    const pending = document.querySelector('[data-care-pending]');
    const empty = document.querySelector('[data-care-empty]');
    care.pending = question;
    input.readOnly = true;
    input.value = '';
    resizeCareInput(input);
    pending.querySelector('[data-care-message]').textContent = question;
    if (empty) empty.hidden = true;
    pending.hidden = false;
    pending.querySelector('[data-care-progress]').textContent = 'Lumi is preparing a reply…';
    clearTimeout(lumiIdleTimer);
    setLumiMood('thinking');
    playMascot(pending.querySelector('img'));
    reveal(pending, { y:6, duration:200 });
    pending.scrollIntoView({ block:'nearest' });
    try {
      const allowCloud = data.has('cloudConsent');
      state.cloudAiApproved = allowCloud;
      const beat = motionAllowed() ? new Promise(resolve => setTimeout(resolve, 650)) : Promise.resolve();
      const [payload] = await Promise.all([
        api('companion', {
          id:submissionId(form), revision:care.revision, question,
          language:data.get('language'), includeHistory:data.has('history'), allowCloud,
        }),
        beat,
      ]);
      delete care.pending;
      care.language = data.get('language');
      updateCare(care, payload);
    } catch (error) {
      delete care.pending;
      setLumiMood('idle');
      if (state.care === care && routeFromHash(location.hash).name === 'companion') {
        if (!form.isConnected) render();
        const composer = document.querySelector('[data-form="care"]');
        if (composer) {
          composer.elements.question.readOnly = false;
          composer.elements.question.value = question;
          composer.elements.language.value = data.get('language');
          composer.elements.history.checked = data.has('history');
          if (composer.elements.cloudConsent) composer.elements.cloudConsent.checked = data.has('cloudConsent');
          document.querySelector('[data-care-pending]').hidden = true;
          const greeting = document.querySelector('[data-care-empty]');
          if (greeting) greeting.hidden = false;
        }
      }
      throw error;
    }
  },
  async settings(data) {
    await api('preferences', preferences(data));
    try { localStorage.setItem('lunara-language', languageOf(state)); } catch {}
    document.documentElement.classList.toggle('reduce-motion', state.reduceMotion);
    render();
    checkReminder();
    notify('Preferences applied.');
  },
  async healthImport(data) {
    const file = data.get('file');
    let text = '';
    if (file && typeof file.size === 'number' && file.size > 0) {
      if (file.size > 65536) throw new Error('Import file must be 64 KB or smaller.');
      text = await file.text();
    } else {
      text = String(data.get('text') ?? '');
    }
    state.importPreview = parseHealthImport(text, dateKey(new Date()));
    render();
  },
  async habits(data) {
    const rawTags = String(data.get('tags') ?? '').split(',').map(v => v.trim()).filter(Boolean);
    await api('habits', {
      date: data.get('date'),
      waterGlasses: optionalNumber(data.get('waterGlasses')),
      weightKg: data.get('weightKg') ? Number(data.get('weightKg')) : null,
      intimacy: data.get('intimacy') || null,
      tags: rawTags,
    });
    render();
    notify('Habits saved.');
  },
  async medication(data, form) {
    await api('medication', { ...Object.fromEntries(data), id: submissionId(form) });
    entryIds.delete(form);
    form.reset();
    render();
    notify('Medication saved.');
  },
  async pinManage(data) {
    const intent = data.get('intent') === 'clear' ? 'clear' : 'set';
    const pin = String(data.get('pin') ?? '');
    if (intent === 'set' && !/^\d{4,6}$/.test(pin)) throw new Error('PIN must be 4 to 6 digits.');
    await api('security/pin', { action: intent, password: data.get('password'), pin: intent === 'set' ? pin : undefined });
    dialog.close();
    render();
    notify(intent === 'clear' ? 'PIN removed.' : 'PIN updated.');
  },
  async pinUnlock(data) {
    await api('security/pin/verify', { pin: data.get('pin') });
    state.locked = false;
    setLockedStorage(false);
    render(true);
    notify('App unlocked.');
  },
};

document.addEventListener('change', event => {
  const field = event.target;
  if (field.matches('form[data-form="checkin"] input[type="radio"][name="energy"], form[data-form="checkin"] input[type="radio"][name="stress"]')) {
    syncWellnessRatingCard(field);
    return;
  }
  if (field.matches('[data-checklist-item]')) {
    const itemId = field.dataset.checklistItem;
    const completed = field.checked;
    write(async () => {
      try {
        await api('pregnancy/checklist', { itemId, completed });
        render();
        notify(completed ? 'Checklist item completed.' : 'Checklist item updated.');
      } catch (error) {
        field.checked = !completed;
        throw error;
      }
    }, field);
    return;
  }
  const explorer = field.closest('[data-interval-explorer]');
  if (!explorer) return;
  const points = explorer.querySelector('[data-interval-points]');
  const options = [...points.querySelectorAll('.interval-option')];
  if (field.name === 'interval-range') {
    const first = field.value === 'recent' ? options.length - 3 : 0;
    options.forEach((option, index) => {
      option.hidden = index < first;
      option.firstElementChild.disabled = option.hidden;
    });
    points.style.setProperty('--count', options.length - first);
  }
  let selected = points.querySelector('input:checked:not(:disabled)');
  if (!selected) {
    selected = options.at(-1).firstElementChild;
    selected.checked = true;
  }
  if (field.name === 'interval-range') {
    const scroll = explorer.querySelector('[data-interval-scroll]');
    scroll.scrollLeft = selected.closest('label').offsetLeft - scroll.clientWidth / 2;
  }
  explorer.querySelector('[data-interval-days]').textContent = selected.value;
  explorer.querySelector('[data-interval-dates]').textContent = selected.dataset.dates;
  explorer.querySelector('[data-interval-comparison]').textContent = selected.dataset.comparison;
});

function resizeCareInput(field) {
  if (!field) return;
  field.style.height = 'auto';
  field.style.height = `${Math.min(Math.max(field.scrollHeight, 44), 136)}px`;
}

document.addEventListener('input', event => {
  const field = event.target.closest('[data-form="care"] textarea');
  if (!field) return;
  resizeCareInput(field);
  if (field.value.trim()) pulseLumiListening(1800);
  else { clearTimeout(lumiIdleTimer); setLumiMood('idle'); }
});

document.addEventListener('focusin', event => {
  const field = event.target.closest('[data-form="care"] textarea');
  if (field && field.value.trim() && !state.care.pending) pulseLumiListening(1800);
});

document.addEventListener('focusout', event => {
  const field = event.target.closest('[data-form="care"] textarea');
  if (field && !field.value.trim() && !state.care.pending) {
    clearTimeout(lumiIdleTimer);
    setLumiMood('idle');
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  const input = event.target.closest('[data-form="care"] textarea');
  if (!input) return;
  event.preventDefault();
  if (!pendingWrite && input.value.trim()) input.form.requestSubmit(input.form.querySelector('[type="submit"]'));
});

function evaluatePasswordStrength(value) {
  const text = String(value ?? '');
  if (!text) return { level: 'empty', label: 'Minimum 10 characters' };
  if (text.length < 10) return { level: 'weak', label: `Too short (${text.length}/10)` };
  let score = 1;
  if (/[a-z]/.test(text) && /[A-Z]/.test(text)) score++;
  if (/\d/.test(text)) score++;
  if (/[^a-zA-Z0-9\s]/.test(text) || text.length >= 14) score++;
  if (score <= 1) return { level: 'fair', label: 'Fair — add uppercase, digits, or symbols' };
  if (score <= 3) return { level: 'good', label: 'Good password' };
  return { level: 'strong', label: 'Strong password' };
}

function updatePasswordStrength(input) {
  const meter = input.closest('[data-field-group]')?.querySelector('[data-password-strength]');
  if (!meter) return;
  const { level, label } = evaluatePasswordStrength(input.value);
  meter.dataset.level = level;
  const caption = meter.querySelector('.strength-label');
  if (caption) caption.textContent = label;
}

function validateAuthField(input, { showError = true } = {}) {
  const name = input.name;
  const value = input.value;
  let error = '';
  if (name === 'name' && !value.trim()) {
    error = 'Enter your name.';
  } else if (name === 'email') {
    const trimmed = value.trim();
    if (!trimmed) error = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) error = 'Enter a valid email address.';
  } else if (name === 'recoveryCode' && !value.trim()) {
    error = 'Enter your recovery code.';
  } else if (name === 'password') {
    if (!value) error = 'Enter a password.';
    else if (value.length < 10) error = 'Password must be at least 10 characters.';
  }
  const group = input.closest('[data-field-group]');
  const hint = group?.querySelector(`[data-field-error="${name}"]`);
  const valid = !error && Boolean(value.trim() || (name === 'password' && value.length >= 10));
  input.classList.toggle('is-valid', valid);
  if (showError || input.dataset.touched === 'true') {
    input.setAttribute('aria-invalid', error ? 'true' : 'false');
    if (hint) hint.textContent = error;
  } else if (!error) {
    input.setAttribute('aria-invalid', 'false');
    if (hint) hint.textContent = '';
  }
  return error;
}

function validateAuthForm(form) {
  const formAlert = form.querySelector('.form-error');
  if (formAlert) formAlert.textContent = '';
  let firstInvalid = null;
  for (const input of form.querySelectorAll('input[name]')) {
    input.dataset.touched = 'true';
    const message = validateAuthField(input, { showError: true });
    if (message && !firstInvalid) firstInvalid = input;
  }
  if (firstInvalid) {
    if (formAlert) formAlert.textContent = 'Check the highlighted fields above.';
    firstInvalid.focus();
    return false;
  }
  return true;
}

document.addEventListener('input', event => {
  const input = event.target;
  const form = input?.closest?.('[data-form="register"], [data-form="login"], [data-form="recover"]');
  if (!form || !(input instanceof HTMLInputElement)) return;
  const formAlert = form.querySelector('.form-error');
  if (formAlert) formAlert.textContent = '';
  if (input.name === 'password') updatePasswordStrength(input);
  validateAuthField(input, { showError: input.dataset.touched === 'true' });
});

document.addEventListener('blur', event => {
  const input = event.target;
  const form = input?.closest?.('[data-form="register"], [data-form="login"], [data-form="recover"]');
  if (!form || !(input instanceof HTMLInputElement)) return;
  if (input.value || input.dataset.touched === 'true') {
    input.dataset.touched = 'true';
    validateAuthField(input, { showError: true });
  }
}, true);

document.addEventListener('submit', event => {
  if (!event.target.dataset.form) return;
  event.preventDefault();
  const formName = event.target.dataset.form;
  if (['register', 'login', 'recover'].includes(formName) && !validateAuthForm(event.target)) return;
  const handler = submit[formName];
  if (handler) {
    const data = new FormData(event.target);
    if (event.submitter?.name === 'intent') data.set('intent', event.submitter.value);
    write(() => handler(data, event.target), event.submitter ?? event.target.querySelector('[type="submit"]'), event.target);
  }
});

window.addEventListener('hashchange', () => {
  const previousTab = document.querySelector('.mobile-nav [aria-current="page"]')?.getAttribute('href');
  state.prefsSheetOpen = false;
  if (dialog.open) dialog.close();
  render(true);
  const nextTab = document.querySelector('.mobile-nav [aria-current="page"]');
  if (previousTab && nextTab?.getAttribute('href') !== previousTab) {
    reveal(nextTab?.querySelector('.icon'), { y:3, duration:160 });
  }
});

let breathingInterval = null;
const breathingPhases = [
  ['inhale', 'Inhale softly…', 4],
  ['hold', 'Hold gently…', 7],
  ['exhale', 'Exhale slowly…', 8],
];

function stopBreathing() {
  clearInterval(breathingInterval);
  breathingInterval = null;
  const orb = document.querySelector('[data-breathing-orb]');
  const timer = document.querySelector('[data-breathing-timer]');
  const cue = document.querySelector('[data-breathing-cue]');
  const btn = document.querySelector('[data-action="toggle-breathing"]');
  const lang = languageOf(state);
  if (orb) orb.className = 'breathing-orb';
  if (timer) timer.textContent = '4-7-8';
  if (cue) cue.textContent = t('Inhale 4s · Hold 7s · Exhale 8s to gently ease tension and cramps.', lang);
  if (btn) {
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = t('Start breathing', lang);
  }
}

function toggleBreathing(btn) {
  if (breathingInterval) { stopBreathing(); return; }
  const lang = languageOf(state);
  const orb = document.querySelector('[data-breathing-orb]');
  const timer = document.querySelector('[data-breathing-timer]');
  const cue = document.querySelector('[data-breathing-cue]');
  const roundsEl = document.querySelector('[data-breathing-rounds]');
  if (!orb || !timer || !cue) return;
  let phaseIdx = 0;
  let left = breathingPhases[0][2];
  let rounds = Number(roundsEl?.dataset.rounds ?? 0);
  const paint = () => {
    const [cls, cueKey] = breathingPhases[phaseIdx];
    orb.className = `breathing-orb is-${cls}`;
    timer.textContent = `${left}s`;
    cue.textContent = t(cueKey, lang);
  };
  btn.setAttribute('aria-pressed', 'true');
  btn.textContent = t('Stop breathing', lang);
  paint();
  breathingInterval = setInterval(() => {
    if (!orb.isConnected) { stopBreathing(); return; }
    left--;
    if (left <= 0) {
      phaseIdx = (phaseIdx + 1) % breathingPhases.length;
      if (phaseIdx === 0) {
        rounds++;
        if (roundsEl) {
          roundsEl.dataset.rounds = String(rounds);
          roundsEl.textContent = `${rounds} ${t('rounds', lang)}`;
        }
        burstCelebration(orb, 'lavender');
        notify(t('Round complete! Take a gentle breath.', lang));
      }
      left = breathingPhases[phaseIdx][2];
    }
    paint();
  }, 1000);
}

function checkReminder() {
  if (!state.account?.consent || !state.account?.reminderTime || state.notificationPermission !== 'granted') return;
  const key = 'lunara-reminder:' + state.account.id;
  let lastNotified = null;
  try { lastNotified = localStorage.getItem(key); } catch {}
  const now = new Date();
  if (!reminderDue(state.account.reminderTime, now, lastNotified)) return;
  try { localStorage.setItem(key, dateKey(now)); } catch {}
  const lang = languageOf(state);
  const noteTitle = state.camouflage ? 'Daily Notes' : 'LUNARA';
  const noteBody = t(state.camouflage ? 'Time for your daily note.' : 'Time for your daily check-in.', lang);
  const options = { body: noteBody, icon: '/assets/brand/logo-mark.svg', tag: 'lunara-daily' };
  if (navigator.serviceWorker) {
    navigator.serviceWorker.ready.then(reg => reg.showNotification(noteTitle, options)).catch(() => {
      if (typeof Notification !== 'undefined') new Notification(noteTitle, options);
    });
  } else if (typeof Notification !== 'undefined') {
    new Notification(noteTitle, options);
  }
}

async function start() {
  const initialReduced = !motionAllowed();
  app.innerHTML = renderOpeningSplash({ lang: languageOf(state), reduceMotion: initialReduced });
  const bootStart = performance.now();
  try {
    const [response] = await Promise.all([fetch('/assets/catalog.json', { cache:'no-cache' }), api('session')]);
    if (!response.ok) throw new Error('Asset catalog unavailable');
    image = createImage(await response.json());
    if (motionAllowed()) {
      const elapsed = performance.now() - bootStart;
      const minShowcaseMs = 900;
      if (elapsed < minShowcaseMs) {
        await new Promise(resolve => setTimeout(resolve, minShowcaseMs - elapsed));
      }
      const splash = app.querySelector('[data-opening-splash]');
      if (splash) {
        splash.classList.add('is-exiting');
        await new Promise(resolve => setTimeout(resolve, 290));
      }
    }
    render();
    checkReminder();
  } catch {
    app.innerHTML = renderOpeningSplash({ lang: languageOf(state), reduceMotion: !motionAllowed(), error: true });
    document.querySelector('#retry')?.addEventListener('click', start, { once: true });
  }
}

start();
setInterval(checkReminder, 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminder(); });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
window.addEventListener('offline', () => notify('Offline mode · cached screens remain available.'));
window.addEventListener('online', () => notify('Back online.'));

function clearCompanionHold() {
  clearTimeout(companionHoldTimer);
  companionHoldTimer = null;
}

document.addEventListener('pointerdown', event => {
  if (event.button && event.button !== 0) return;
  const trigger = event.target.closest('[data-companion-trigger]');
  if (!trigger) return;
  companionHoldTriggered = false;
  clearCompanionHold();
  companionHoldTimer = setTimeout(() => {
    if (!trigger.isConnected) return;
    companionHoldTriggered = true;
    companionTapTimestamps = [];
    triggerHaptic(12);
    triggerCompanionScene(trigger, { trigger: 'hold' });
  }, 500);
});

function updateTrendTooltip(point) {
  const card = point.closest('.insight-trend-card');
  const tip = card?.querySelector('[data-trend-tooltip]');
  if (!card || !tip) return;
  for (const btn of card.querySelectorAll('[data-trend-point]')) {
    btn.setAttribute('aria-pressed', String(btn === point));
  }
  const scrubLine = card.querySelector('[data-trend-scrub-line]');
  if (scrubLine && point.dataset.x) {
    scrubLine.setAttribute('x1', point.dataset.x);
    scrubLine.setAttribute('x2', point.dataset.x);
  }
  const lang = languageOf(state);
  const { date, mood, energy, stress } = point.dataset;
  const parts = [date, mood, energy ? `${t('Energy', lang)} ${energy}/5` : '', stress ? `${t('Stress', lang)} ${stress}/5` : ''].filter(Boolean);
  tip.textContent = parts.join(' · ');
}

function scrubTrendToPointer(stage, clientX) {
  const rect = stage.getBoundingClientRect();
  if (!rect.width) return;
  const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 100;
  let nearest = null;
  let bestDist = Infinity;
  for (const btn of stage.querySelectorAll('[data-trend-point]')) {
    const leftPct = parseFloat(btn.style.left || '0');
    const dist = Math.abs(leftPct - pct);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = btn;
    }
  }
  if (nearest && nearest.getAttribute('aria-pressed') !== 'true') {
    updateTrendTooltip(nearest);
    triggerHaptic(4);
  }
}

document.addEventListener('pointerdown', event => {
  const trendStage = event.target?.closest?.('[data-trend-stage]');
  if (trendStage) {
    activeTrendStage = trendStage;
    scrubTrendToPointer(trendStage, event.clientX);
    return;
  }
  const dragHandle = event.target?.closest?.('.period-sheet-handle, .period-sheet-head, .prefs-handle, .prefs-sheet-head');
  if (!dragHandle) return;
  const targetSheet = dragHandle.closest('dialog[data-sheet], .prefs-sheet');
  if (!targetSheet) return;
  sheetDragState = { sheet: targetSheet, startY: event.clientY, dy: 0 };
});

document.addEventListener('pointermove', event => {
  if (activeTrendStage) {
    scrubTrendToPointer(activeTrendStage, event.clientX);
    return;
  }
  if (sheetDragState) {
    const dy = Math.max(0, event.clientY - sheetDragState.startY);
    sheetDragState.dy = dy;
    sheetDragState.sheet.style.transition = 'none';
    sheetDragState.sheet.style.transform = `translateY(${dy}px)`;
  }
});

function finishGestures() {
  activeTrendStage = null;
  if (!sheetDragState) return;
  const { sheet, dy } = sheetDragState;
  sheetDragState = null;
  sheet.style.transition = '';
  if (dy >= 72) {
    sheet.style.transform = '';
    if (sheet === dialog && dialog.open && !pendingWrite) closeDialogAnimated(dialog);
    else if (sheet.classList.contains('prefs-sheet') && state.prefsSheetOpen) {
      state.prefsSheetOpen = false;
      render();
      document.querySelector('[data-action="toggle-preferences-sheet"]')?.focus({ preventScroll: true });
    }
    return;
  }
  sheet.style.transform = '';
}
document.addEventListener('pointerup', finishGestures);
document.addEventListener('pointercancel', finishGestures);

document.addEventListener('pointerenter', event => {
  const pt = event.target?.closest?.('[data-trend-point]');
  if (pt) updateTrendTooltip(pt);
}, true);

document.addEventListener('focusin', event => {
  const pt = event.target?.closest?.('[data-trend-point]');
  if (pt) updateTrendTooltip(pt);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open) {
    if (state.prefsSheetOpen) {
      state.prefsSheetOpen = false;
      render();
      document.querySelector('[data-action="toggle-preferences-sheet"]')?.focus({ preventScroll: true });
      return;
    }
    if (state.cycleSheetOpen) {
      state.cycleSheetOpen = false;
      render();
      document.querySelector(`[data-date="${state.selectedDate}"]`)?.focus({ preventScroll: true });
    }
  }
});

let scrollHeaderRaf = 0;
window.addEventListener('scroll', () => {
  if (scrollHeaderRaf) return;
  scrollHeaderRaf = requestAnimationFrame(() => {
    scrollHeaderRaf = 0;
    document.documentElement.classList.toggle('is-scrolled', window.scrollY > 14);
  });
}, { passive: true });

for (const evName of ['pointerup', 'pointercancel']) {
  document.addEventListener(evName, clearCompanionHold);
}

document.addEventListener('pointerout', event => {
  const trigger = event.target.closest('[data-companion-trigger]');
  if (trigger && (!event.relatedTarget || !trigger.contains(event.relatedTarget))) {
    clearCompanionHold();
  }
  const companion = event.target.closest('.mood-companion');
  if (companion && (!event.relatedTarget || !companion.contains(event.relatedTarget))) {
    const rig = companion.querySelector('.spirit-live-rig--hero');
    if (rig) {
      rig.style.setProperty('--look-x', '0');
      rig.style.setProperty('--look-y', '0');
    }
  }
});

document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !motionAllowed()) return;
  const companion = event.target.closest('.mood-companion');
  if (!companion) return;
  const rig = companion.querySelector('.spirit-live-rig--hero');
  if (!rig) return;
  if (companionLookRaf) cancelAnimationFrame(companionLookRaf);
  const { clientX, clientY } = event;
  companionLookRaf = requestAnimationFrame(() => {
    const rect = companion.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height - 0.5) * 2));
    rig.style.setProperty('--look-x', nx.toFixed(3));
    rig.style.setProperty('--look-y', ny.toFixed(3));
  });
});
