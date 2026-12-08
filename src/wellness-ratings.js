import { escapeHtml } from './components.js';

const ICONS = {
  batteryHeader: `<svg class="rating-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="6" y="4" width="12" height="17" rx="3"/><path d="M9.5 2.2h5"/><rect x="8.8" y="8.5" width="6.4" height="3" rx="0.8" fill="currentColor" stroke="none"/><rect x="8.8" y="13.2" width="6.4" height="3" rx="0.8" fill="currentColor" stroke="none" opacity="0.72"/></svg>`,
  brainHeader: `<svg class="rating-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5.2a3.4 3.4 0 0 0-6.2 1.9 3.1 3.1 0 0 0-1.6 4.7 3.2 3.2 0 0 0 1.3 5.2 3.3 3.3 0 0 0 6.5.6z"/><path d="M12 5.2a3.4 3.4 0 0 1 6.2 1.9 3.1 3.1 0 0 1 1.6 4.7 3.2 3.2 0 0 1-1.3 5.2 3.3 3.3 0 0 1-6.5.6z"/><path d="M8.3 9.7c.9.4 1.4 1.1 1.4 2M15.7 9.7c-.9.4-1.4 1.1-1.4 2M8.6 14.3c.7-.3 1.4-.2 1.9.3M15.4 14.3c-.7-.3-1.4-.2-1.9.3"/></svg>`,
  sparklePill: `<svg class="rating-pill-svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 1.5l1.6 4.9L14.5 8l-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z"/></svg>`,
  heartPill: `<svg class="rating-pill-svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 13.7s-4.9-3.1-5.8-6.4A3.3 3.3 0 0 1 8 4.4a3.3 3.3 0 0 1 5.8 2.9C12.9 10.6 8 13.7 8 13.7z"/></svg>`,
  sproutFeedback: `<svg class="rating-feedback-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20v-7"/><path d="M12 14c0-4.2 3.1-7 7.5-7 0 4.2-3 7-7.5 7z" fill="currentColor" fill-opacity="0.22"/><path d="M12 16c0-3.3-2.5-5.5-6-5.5 0 3.3 2.4 5.5 6 5.5z" fill="currentColor" fill-opacity="0.14"/></svg>`,
  heartFeedback: `<svg class="rating-feedback-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20.2s-7-4.5-8.4-9.2A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 8.4 4.2c-1.4 4.7-8.4 9.2-8.4 9.2z"/></svg>`,
  tileBurst: `<svg class="rating-tile-burst-svg" viewBox="0 0 22 18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4.5 14L2.5 9.5"/><path d="M11 12.2V6.8"/><path d="M17.5 14l2-4.5"/></svg>`,
  // Energy levels 1..5
  sleepyFace: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="13" r="7.5"/><path d="M7.8 12.2c.7.7 1.7.7 2.4 0M12.2 12.2c.7.7 1.7.7 2.4 0"/><path d="M9.6 16h2.8"/><path d="M16.5 4.5h3l-3 3.4h3" stroke-width="1.5"/></svg>`,
  lowBattery: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="7.5" width="16" height="9" rx="2.4"/><path d="M21 10.2v3.6"/><rect x="5.7" y="10" width="3.8" height="4" rx="0.8" fill="currentColor" stroke="none"/></svg>`,
  gentleSmile: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8"/><circle cx="9.3" cy="10.4" r="0.9" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.4" r="0.9" fill="currentColor" stroke="none"/><path d="M8.8 14a3.8 3.8 0 0 0 6.4 0"/></svg>`,
  lightningBolt: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.6 2.8L6.2 13h5.1l-1 8.2L17.8 11h-5.1z"/></svg>`,
  fullStar: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.9l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  // Stress levels 1..5
  lotusCalm: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="currentColor" fill-opacity="0.88" aria-hidden="true" focusable="false"><path d="M12 4.5c2 2.6 2.7 5.2 2.2 8-.7 1.3-1.4 2-2.2 2-.8 0-1.5-.7-2.2-2-.5-2.8.2-5.4 2.2-8z"/><path d="M8.7 13.7c-2.8-1-4.8-2.9-5.4-5.4 2.5-.1 4.5 1 6 3.1.4.8.2 1.6-.6 2.3z" fill-opacity="0.62"/><path d="M15.3 13.7c2.8-1 4.8-2.9 5.4-5.4-2.5-.1-4.5 1-6 3.1-.4.8-.2 1.6.6 2.3z" fill-opacity="0.62"/><path d="M5.5 16.5c2.1.4 4.2-.1 6.5-1.4 2.3 1.3 4.4 1.8 6.5 1.4-.9 2-3.5 3.1-6.5 3.1s-5.6-1.1-6.5-3.1z" fill-opacity="0.78"/></svg>`,
  calmSmile: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8"/><circle cx="9.2" cy="10.4" r="0.95" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.4" r="0.95" fill="currentColor" stroke="none"/><path d="M9.1 14.1c.8 1 1.8 1.5 2.9 1.5s2.1-.5 2.9-1.5"/></svg>`,
  neutralFace: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8"/><circle cx="9.3" cy="10.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.5" r="0.9" fill="currentColor" stroke="none"/><path d="M9.2 15h5.6"/></svg>`,
  worriedFace: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8"/><path d="M8.2 9.2l2 .6M15.8 9.2l-2 .6"/><circle cx="9.5" cy="11.4" r="0.85" fill="currentColor" stroke="none"/><circle cx="14.5" cy="11.4" r="0.85" fill="currentColor" stroke="none"/><path d="M9.1 16.1a3.6 3.6 0 0 1 5.8 0"/></svg>`,
  tangledSpiral: `<svg class="rating-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="12" cy="12" rx="7.2" ry="4.4" transform="rotate(24 12 12)"/><ellipse cx="12" cy="12" rx="7.2" ry="4.4" transform="rotate(-32 12 12)"/><ellipse cx="12" cy="12" rx="4.4" ry="7.2" transform="rotate(8 12 12)"/><circle cx="12" cy="12" r="2.2"/></svg>`,
};

export const WELLNESS_RATING_CONFIG = {
  energy: {
    headerIcon: ICONS.batteryHeader,
    pillIcon: ICONS.sparklePill,
    feedbackIcon: ICONS.sproutFeedback,
    title: { id: 'Energi', en: 'Energy' },
    subtitle: { id: 'Bagaimana energimu hari ini?', en: 'How is your energy today?' },
    notLogged: { id: 'Belum dicatat', en: 'Not logged' },
    empty: {
      pill: { id: 'Belum dicatat', en: 'Not logged' },
      headline: { id: 'Pilih tingkat energimu hari ini.', en: 'Choose your energy level today.' },
      body: { id: 'Ketuk skala 1–5 untuk mencatat kondisi tubuhmu.', en: 'Tap a 1–5 card to record how your body feels.' },
    },
    levels: {
      1: {
        icon: ICONS.sleepyFace,
        label: { id: 'Lelah', en: 'Tired' },
        pill: { id: 'Rendah', en: 'Low' },
        headline: { id: 'Energi sedang rendah.', en: 'Your energy is low.' },
        body: { id: 'Energi sedang rendah. Jangan lupa beristirahat.', en: 'Remember to give yourself unhurried rest.' },
      },
      2: {
        icon: ICONS.lowBattery,
        label: { id: 'Lemah', en: 'Weak' },
        pill: { id: 'Pelan', en: 'Gentle' },
        headline: { id: 'Tidak apa-apa untuk melambat.', en: 'It is okay to slow down.' },
        body: { id: 'Tidak apa-apa untuk memperlambat langkah.', en: 'Take gentle steps and pace your day lightly.' },
      },
      3: {
        icon: ICONS.gentleSmile,
        label: { id: 'Cukup', en: 'Moderate' },
        pill: { id: 'Seimbang', en: 'Balanced' },
        headline: { id: 'Energi cukup seimbang hari ini.', en: 'Your energy feels balanced today.' },
        body: { id: 'Kamu punya energi yang stabil untuk dijalani.', en: 'You have a steady, balanced rhythm today.' },
      },
      4: {
        icon: ICONS.lightningBolt,
        label: { id: 'Baik', en: 'Good' },
        pill: { id: 'Baik', en: 'Good' },
        headline: { id: 'Energi kamu terlihat baik hari ini!', en: 'Your energy looks good today!' },
        body: { id: 'Ritme tubuhmu terasa hangat dan terjaga.', en: 'Your body feels steady, warm, and ready.' },
      },
      5: {
        icon: ICONS.fullStar,
        label: { id: 'Penuh', en: 'Full' },
        pill: { id: 'Penuh', en: 'Full' },
        headline: { id: 'Energi sedang penuh!', en: 'Your energy feels full!' },
        body: { id: 'Manfaatkan energi positifmu dengan bijak.', en: 'Channel your positive energy mindfully.' },
      },
    },
  },
  stress: {
    headerIcon: ICONS.brainHeader,
    pillIcon: ICONS.heartPill,
    feedbackIcon: ICONS.heartFeedback,
    title: { id: 'Stres', en: 'Stress' },
    subtitle: { id: 'Seberapa stres kamu hari ini?', en: 'How stressed do you feel today?' },
    notLogged: { id: 'Belum dicatat', en: 'Not logged' },
    empty: {
      pill: { id: 'Belum dicatat', en: 'Not logged' },
      headline: { id: 'Pilih tingkat stresmu hari ini.', en: 'Choose your stress level today.' },
      body: { id: 'Ketuk skala 1–5 sesuai beban pikiranmu.', en: 'Tap a 1–5 card to reflect your current load.' },
    },
    levels: {
      1: {
        icon: ICONS.lotusCalm,
        label: { id: 'Sangat Tenang', en: 'Very Calm' },
        pill: { id: 'Tenang', en: 'Calm' },
        headline: { id: 'Nikmati ketenanganmu hari ini.', en: 'Enjoy your sense of calm today.' },
        body: { id: 'Pikiran terasa lapang dan napas lebih lega.', en: 'Your mind feels spacious and settled today.' },
      },
      2: {
        icon: ICONS.calmSmile,
        label: { id: 'Ringan', en: 'Mild' },
        pill: { id: 'Rendah', en: 'Low' },
        headline: { id: 'Stres masih relatif ringan.', en: 'Stress stays within a mild range.' },
        body: { id: 'Tetap jaga keseimbangan dan beri ruang bernapas hari ini.', en: 'Keep protecting your calm and steady balance.' },
      },
      3: {
        icon: ICONS.neutralFace,
        label: { id: 'Sedang', en: 'Moderate' },
        pill: { id: 'Sedang', en: 'Moderate' },
        headline: { id: 'Ambil sedikit waktu untuk dirimu.', en: 'Take a little time for yourself.' },
        body: { id: 'Jeda singkat dapat membantu meredakan ketegangan.', en: 'A brief pause can soften the mental load.' },
      },
      4: {
        icon: ICONS.worriedFace,
        label: { id: 'Tinggi', en: 'High' },
        pill: { id: 'Tinggi', en: 'High' },
        headline: { id: 'Kamu mungkin membutuhkan waktu untuk beristirahat.', en: 'You may need time to rest.' },
        body: { id: 'Kurangi hal yang tidak mendesak agar napas lebih lega.', en: 'Pause non-urgent tasks so you can recover.' },
      },
      5: {
        icon: ICONS.tangledSpiral,
        label: { id: 'Sangat Stres', en: 'Very Stressed' },
        pill: { id: 'Berat', en: 'Heavy' },
        headline: { id: 'Tidak apa-apa untuk berhenti sejenak dan mencari dukungan.', en: 'It is okay to pause and seek support.' },
        body: { id: 'Tarik napas pelan; kamu tidak harus menanggungnya sendiri.', en: 'Breathe gently — you do not have to carry it alone.' },
      },
    },
  },
};

function localeKey(lang) {
  return lang === 'en' ? 'en' : 'id';
}

function normalizeLevel(value) {
  if (value === '' || value == null) return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 && num <= 5 ? num : null;
}

export function getRatingFeedback(fieldName, value, lang = 'id') {
  const config = WELLNESS_RATING_CONFIG[fieldName] || WELLNESS_RATING_CONFIG.energy;
  const l = localeKey(lang);
  const level = normalizeLevel(value);
  if (!level) {
    return {
      hasValue: false,
      pill: config.empty.pill[l],
      headline: config.empty.headline[l],
      body: config.empty.body[l],
    };
  }
  const entry = config.levels[level];
  return {
    hasValue: true,
    pill: entry.pill[l],
    headline: entry.headline[l],
    body: entry.body[l],
  };
}

export function renderWellnessRatingCard(fieldName, current, lang = 'id') {
  const config = WELLNESS_RATING_CONFIG[fieldName] || WELLNESS_RATING_CONFIG.energy;
  const l = localeKey(lang);
  const selected = normalizeLevel(current);
  const feedback = getRatingFeedback(fieldName, selected, l);
  const title = config.title[l];
  const subtitle = config.subtitle[l];
  const notLogged = config.notLogged[l];
  const levels = [1, 2, 3, 4, 5];

  return `<fieldset class="level-picker level-picker--${fieldName} glass-rating-card" data-rating-card="${fieldName}" data-rating-value="${selected ?? ''}">
    <div class="rating-card-head">
      <div class="rating-header-main">
        <span class="rating-header-icon" aria-hidden="true">${config.headerIcon}</span>
        <div class="rating-header-copy">
          <legend class="rating-card-title">${escapeHtml(title)}</legend>
          <p class="rating-card-sub">${escapeHtml(subtitle)}</p>
        </div>
      </div>
      <span class="rating-status-pill" data-rating-pill data-empty="${!feedback.hasValue}">${config.pillIcon}<span data-rating-pill-text>${escapeHtml(feedback.pill)}</span></span>
    </div>
    <div class="level-options rating-tile-grid">${levels.map(level => {
      const item = config.levels[level];
      const label = item.label[l];
      const endpoint = l === 'id'
        ? (level === 1 ? ', Rendah' : level === 5 ? ', Tinggi' : '')
        : (level === 1 ? ', Low' : level === 5 ? ', High' : '');
      const scaleAria = l === 'id' ? `${level} dari 5${endpoint}, ${escapeHtml(label)}` : `${level} of 5${endpoint}, ${escapeHtml(label)}`;
      return `<label class="level-option rating-tile"><input type="radio" name="${fieldName}" value="${level}" aria-label="${scaleAria}" ${selected === level ? 'checked' : ''}><span class="rating-tile-face"><span class="rating-tile-burst" aria-hidden="true">${ICONS.tileBurst}</span><span class="rating-tile-icon" aria-hidden="true">${item.icon}</span><strong class="rating-tile-num">${level}</strong><small class="rating-tile-label">${escapeHtml(label)}</small></span></label>`;
    }).join('')}</div>
    <div class="rating-feedback" data-rating-feedback aria-live="polite">
      <span class="rating-feedback-icon" aria-hidden="true">${config.feedbackIcon}</span>
      <span class="rating-feedback-copy"><strong data-rating-headline>${escapeHtml(feedback.headline)}</strong><span data-rating-body>${escapeHtml(feedback.body)}</span></span>
    </div>
    <div class="level-caption"><label class="level-option level-empty"><input type="radio" name="${fieldName}" value="" ${selected == null ? 'checked' : ''}><span>${escapeHtml(notLogged)}</span></label></div>
  </fieldset>`;
}
