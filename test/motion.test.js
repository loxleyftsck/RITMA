import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { createImage } from '../src/components.js';
import {
  MOTION_TOKENS, attachHeroParallax, closeDialogAnimated, directionalSlide,
  fadeThrough, fadeUp, isMobileViewport, isMotionAllowed, modalEnter,
  observeReveals, scaleTransition, sharedLayout, staggerReveal, successState,
  toastEnter,
} from '../src/motion.js';
import { renderScreen, routeFromHash } from '../src/screens.js';

const assetRoot = new URL('../public/assets/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('catalog.json', assetRoot), 'utf8'));
const image = createImage(catalog);
const preview = {
  step: 0, name: '', mood: '', journal: [], symptoms: [], cycles: [], sleep: [], moods: [],
  selectedDate: '', month: { year: 2026, month: 10 }, companionTopic: -1, reduceMotion: false,
};

test('MOTION_TOKENS align with specification ranges and motion helpers run safely in Node', async () => {
  assert.ok(MOTION_TOKENS.button >= 100 && MOTION_TOKENS.button <= 150);
  assert.ok(MOTION_TOKENS.input >= 150 && MOTION_TOKENS.input <= 200);
  assert.ok(MOTION_TOKENS.hover >= 150 && MOTION_TOKENS.hover <= 180);
  assert.ok(MOTION_TOKENS.card >= 220 && MOTION_TOKENS.card <= 280);
  assert.ok(MOTION_TOKENS.modal >= 220 && MOTION_TOKENS.modal <= 280);
  assert.ok(MOTION_TOKENS.routeMobile >= 280 && MOTION_TOKENS.routeMobile <= 350);
  assert.ok(MOTION_TOKENS.routeDesktop >= 160 && MOTION_TOKENS.routeDesktop <= 220);
  assert.ok(MOTION_TOKENS.ambient >= 6000 && MOTION_TOKENS.ambient <= 10000);

  assert.equal(isMotionAllowed(false), false);
  assert.equal(isMobileViewport(), false);
  assert.equal(fadeUp(null), null);
  assert.equal(fadeThrough(null), null);
  assert.deepEqual(staggerReveal([]), []);
  assert.equal(directionalSlide(null, 1), null);
  assert.equal(scaleTransition(null), null);
  assert.equal(sharedLayout(null, null), null);
  assert.equal(toastEnter(null), null);
  assert.equal(successState(null), null);
  assert.equal(modalEnter(null), null);
  assert.equal(await closeDialogAnimated(null), undefined);
  assert.equal(typeof attachHeroParallax(null, null), 'function');
  assert.equal(typeof observeReveals(null), 'function');
});

test('Phase 02 new editorial assets exist on disk and are registered in catalog', async () => {
  for (const id of ['editorial/register-portrait', 'editorial/ambient-petals', 'editorial/log-success']) {
    const entry = catalog.find(item => item.id === id);
    assert.ok(entry, `Missing catalog entry for ${id}`);
    await stat(new URL(entry.src.replace(/^\/assets\//, ''), assetRoot));
  }
});

test('Welcome screen renders staggered headline lines, pillars, ambient motifs, and LUNARA brand only', () => {
  const html = renderScreen(routeFromHash('#/welcome'), image, preview);
  assert.match(html, /class="headline-line">Understand your body\./);
  assert.match(html, /class="headline-line">Own your rhythm\./);
  assert.match(html, /editorial\/ambient-petals\.webp/);
  assert.match(html, /class="welcome-pillars"/);
  assert.equal([...html.matchAll(/class="surface welcome-pillar"/g)].length, 3);
  assert.doesNotMatch(html, /RITMA/i);
});

test('Onboarding renders connected 4-phase interactive cycle wheel without fixed-regularity claims', () => {
  for (let step = 0; step < 4; step++) {
    const html = renderScreen(routeFromHash('#/onboarding'), image, { ...preview, step });
    assert.match(html, /data-onboarding-wheel/);
    assert.equal([...html.matchAll(/data-action="onboard-step"/g)].length, 4);
    assert.match(html, new RegExp(`data-action="onboard-step" data-step="${step}" aria-pressed="true"`));
    assert.match(html, /class="onboarding-progress-fill"/);
    assert.match(html, /Skip introduction/);
  }
  const ovulatory = renderScreen(routeFromHash('#/onboarding'), image, { ...preview, step: 2 });
  assert.match(ovulatory, /never assumes ovulation occurs on a set calendar day/i);
  assert.match(ovulatory, /class="phase-mood-cue">Peak shift/);
});

test('Registration and recovery use distinct artwork and include password toggle, strength meter, and validation hooks', () => {
  const register = renderScreen(routeFromHash('#/register'), image, preview);
  const login = renderScreen(routeFromHash('#/login'), image, preview);
  const recover = renderScreen(routeFromHash('#/recovery'), image, preview);
  assert.match(register, /\/assets\/editorial\/register-portrait\.webp/);
  assert.match(login, /\/assets\/editorial\/hero-fabric\.webp/);
  assert.match(recover, /\/assets\/backgrounds\/blush-mauve-veil\.webp/);
  assert.match(register, /data-action="toggle-password" aria-label="Show password" aria-pressed="false"/);
  assert.match(register, /data-password-strength/);
  assert.match(register, /data-field-error="email"/);
  assert.match(register, /data-field-error="password"/);
});
