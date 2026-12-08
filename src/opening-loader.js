import { escapeHtml } from './components.js';

const OPENING_COPY = {
  id: {
    tagline: 'Pahami tubuhmu. Ikuti ritmemu.',
    status: 'Menyiapkan ruang pribadimu…',
    privacy: 'Privat · Lokal di perangkat',
    errorTitle: 'LUNARA tidak dapat dimuat',
    errorBody: 'Muat ulang halaman untuk mencoba kembali.',
    retry: 'Muat ulang',
  },
  en: {
    tagline: 'Understand your body. Own your rhythm.',
    status: 'Preparing your private space…',
    privacy: 'Private · Local on device',
    errorTitle: 'LUNARA couldn’t load',
    errorBody: 'Reload to try again.',
    retry: 'Reload',
  },
};

export function renderOpeningSplash({ lang = 'en', reduceMotion = false, error = false } = {}) {
  const safeLang = lang === 'id' ? 'id' : 'en';
  const copy = OPENING_COPY[safeLang];
  const lockSvg = `<svg class="opening-lock-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="7" width="9" height="6.5" rx="1.8"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>`;

  return `<main id="main" class="lunara-opening${reduceMotion ? ' is-reduced' : ''}${error ? ' is-error' : ''}" tabindex="-1"${error ? '' : ' aria-busy="true"'} data-opening-splash>
    <div class="opening-ambient" aria-hidden="true"></div>
    <section class="opening-stage">
      <div class="opening-emblem" aria-hidden="true">
        <span class="opening-halo"></span>
        <span class="opening-orbit">
          <span class="opening-pearl opening-pearl--peach"></span>
          <span class="opening-pearl opening-pearl--rose"></span>
          <span class="opening-pearl opening-pearl--sage"></span>
          <span class="opening-pearl opening-pearl--lavender"></span>
        </span>
        <span class="opening-medallion">
          <svg class="opening-brand-svg" viewBox="0 0 120 120" focusable="false">
            <path class="opening-crescent" d="M65 18C37 19 18 41 18 66c0 24 19 40 43 40 20 0 36-12 43-28-11 10-28 15-42 9C35 76 39 36 65 18Z"/>
            <g class="opening-lotus">
              <path d="M74 37c6 8 8 18 4 28-4-9-4-19-4-28Z" opacity=".76"/>
              <path d="M59 77c0-20 13-35 35-41-3 21-15 34-35 41Z"/>
              <path d="M54 71c-7-10-6-22 2-31 4 9 3 21-2 31Z" opacity=".82"/>
              <path d="M66 79c11-3 21-11 26-22-9 2-19 10-26 22Z" opacity=".72"/>
            </g>
          </svg>
        </span>
      </div>
      <div class="opening-copy">
        <h1 class="opening-wordmark">LUNARA</h1>
        <p class="opening-tagline">${escapeHtml(copy.tagline)}</p>
      </div>
      ${error
        ? `<div class="opening-error-box">
            <h2 class="opening-error-title">${escapeHtml(copy.errorTitle)}</h2>
            <p class="opening-error-body">${escapeHtml(copy.errorBody)}</p>
            <button class="action primary" type="button" id="retry">${escapeHtml(copy.retry)}</button>
          </div>`
        : `<div class="opening-loader">
            <div class="opening-pulse" aria-hidden="true">
              <span class="opening-pulse-dot"></span>
              <span class="opening-pulse-dot"></span>
              <span class="opening-pulse-dot"></span>
            </div>
            <p class="opening-status" role="status">${escapeHtml(copy.status)}</p>
          </div>`}
    </section>
    <p class="opening-privacy">${lockSvg}<span>${escapeHtml(copy.privacy)}</span></p>
  </main>`;
}
