import { escapeHtml } from './components.js';
import { t } from './i18n.js';

const STROKE = '#5a223b';

export const SYMPTOM_VISUALS = {
  Cramps: {
    tone: 'blush',
    motion: 'pulse',
    descId: 'Rasa kram atau nyeri berdenyut di perut bagian bawah.',
    descEn: 'Cramping or pulsing tightness in the lower belly.',
    svg: `<circle cx="20" cy="20" r="14" fill="#fbe2ec"/><path d="M12 21c2.5-3.2 5.5-3.2 8 0s5.5 3.2 8 0" fill="none" stroke="#98345e" stroke-width="2.4" stroke-linecap="round"/><path d="M14 15c1.8-2 4.2-2 6 0m1 10c1.8 2 4.2 2 6 0" fill="none" stroke="${STROKE}" stroke-width="1.8" stroke-linecap="round"/><circle cx="20" cy="20" r="2.2" fill="#e67aa3"/>`,
  },
  Headache: {
    tone: 'lavender',
    motion: 'pulse',
    descId: 'Nyeri berdenyut atau rasa tegang di kepala & pelipis.',
    descEn: 'Throbbing discomfort or tight pressure across your head.',
    svg: `<circle cx="20" cy="21" r="10.5" fill="#ede4f7" stroke="${STROKE}" stroke-width="1.8"/><path d="M9.5 11.5l3.5 3m17.5-3l-3.5 3M20 6.5v4" stroke="#8a64ad" stroke-width="2.2" stroke-linecap="round"/><path d="M16.5 21.5h7" stroke="${STROKE}" stroke-width="2" stroke-linecap="round"/>`,
  },
  Bloating: {
    tone: 'peach',
    motion: 'float',
    descId: 'Perut terasa penuh, kencang, atau bergas.',
    descEn: 'Fullness, swelling, or gentle pressure around your tummy.',
    svg: `<path d="M13 28h14a6 6 0 0 0 1-11.9 7.5 7.5 0 0 0-14.5-1.6A5.5 5.5 0 0 0 13 28Z" fill="#fce8dc" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/><path d="M16.5 22.5q3.5 2.5 7 0" fill="none" stroke="#c86b52" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="18.5" r="1.2" fill="${STROKE}"/><circle cx="25" cy="18.5" r="1.2" fill="${STROKE}"/>`,
  },
  Acne: {
    tone: 'peach',
    motion: 'glow',
    descId: 'Jerawat ringan atau pori meradang di area wajah atau tubuh.',
    descEn: 'Surface breakouts or small blemishes on face or body.',
    svg: `<circle cx="20" cy="20" r="13" fill="#fdebe2" stroke="${STROKE}" stroke-width="1.6"/><circle cx="16.5" cy="17.5" r="2.4" fill="#d9758d"/><circle cx="24" cy="22.5" r="1.8" fill="#d9758d"/><circle cx="22.5" cy="15.5" r="1.2" fill="#e598a9"/>`,
  },
  Fatigue: {
    tone: 'lavender',
    motion: 'sway',
    descId: 'Tubuh terasa lemas, mengantuk, atau kehabisan tenaga.',
    descEn: 'Low physical stamina, heaviness, or feeling drained.',
    svg: `<rect x="8" y="13" width="21" height="14" rx="4" fill="#ece4f6" stroke="${STROKE}" stroke-width="1.8"/><path d="M31 17.5v5" stroke="${STROKE}" stroke-width="2.4" stroke-linecap="round"/><rect x="11" y="16" width="6.5" height="8" rx="1.8" fill="#9a7bc2"/><path d="M21 19.5q2.5 2 5 0" fill="none" stroke="${STROKE}" stroke-width="1.7" stroke-linecap="round"/>`,
  },
  Backache: {
    tone: 'blush',
    motion: 'sway',
    descId: 'Pegal atau nyeri pada punggung bawah maupun pinggang.',
    descEn: 'Ache, stiffness, or soreness in your lower back.',
    svg: `<path d="M18.5 8c-2.5 4.2-2.5 8.4 0 12.2s2.5 7.8 0 11.8" fill="none" stroke="${STROKE}" stroke-width="2.4" stroke-linecap="round"/><circle cx="17.5" cy="12" r="2" fill="#df82a1"/><circle cx="19.5" cy="19.5" r="2.6" fill="#98345e"/><circle cx="18" cy="27.5" r="2" fill="#df82a1"/><path d="M25.5 16c2 2.2 2 5 0 7.2M29 14c2.8 3.4 2.8 7.6 0 11" fill="none" stroke="#c7547f" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  'Breast Tenderness': {
    tone: 'blush',
    motion: 'pulse',
    descId: 'Area dada terasa sensitif, bengkak, atau nyeri saat disentuh.',
    descEn: 'Sensitivity, fullness, or soreness around breast tissue.',
    svg: `<path d="M20 31s-10-6.2-10-13.2A5.6 5.6 0 0 1 20 14.5a5.6 5.6 0 0 1 10 3.3C30 24.8 20 31 20 31Z" fill="#fadce7" stroke="#98345e" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15.5" cy="18.5" r="1.8" fill="#ffffff" opacity=".8"/><circle cx="24.5" cy="18.5" r="1.8" fill="#ffffff" opacity=".8"/>`,
  },
  Nausea: {
    tone: 'sage',
    motion: 'wave',
    descId: 'Rasa mual, enek, atau perut terasa berputar.',
    descEn: 'Queasy stomach or an unsettled spinning sensation.',
    svg: `<circle cx="20" cy="20" r="13.5" fill="#e2f0e6"/><path d="M20 12.5a7.5 7.5 0 1 1-7.2 9.4 4.8 4.8 0 1 0 5-6" fill="none" stroke="#2e6b52" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="20" r="2" fill="#2e6b52"/>`,
  },
  Cravings: {
    tone: 'peach',
    motion: 'float',
    descId: 'Keinginan kuat menyantap rasa atau makanan tertentu.',
    descEn: 'Strong appetite pulls toward comforting foods or flavors.',
    svg: `<path d="M10 19h20a10 10 0 0 1-20 0Z" fill="#fbe2d5" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 14c0-2.5 2-2.5 2-5m5 5c0-2.5 2-2.5 2-5" fill="none" stroke="#c86b52" stroke-width="1.8" stroke-linecap="round"/><circle cx="20" cy="24" r="1.5" fill="#d96b6b"/>`,
  },
  Spotting: {
    tone: 'blush',
    motion: 'float',
    descId: 'Bercak darah ringan di luar hari aliran haid penuh.',
    descEn: 'Light droplets or occasional spotting outside full flow.',
    svg: `<path d="M15.5 11c0 0-4.5 5.4-4.5 8.5a4.5 4.5 0 1 0 9 0c0-3.1-4.5-8.5-4.5-8.5Z" fill="#f3bdd0" stroke="#98345e" stroke-width="1.7"/><path d="M25.5 18.5c0 0-3.2 3.8-3.2 6a3.2 3.2 0 1 0 6.4 0c0-2.2-3.2-6-3.2-6Z" fill="#fce4ed" stroke="#98345e" stroke-width="1.5"/>`,
  },
  'Digestive Shift': {
    tone: 'sage',
    motion: 'wave',
    descId: 'Perubahan pola buang air, sensitivitas perut, atau mulas.',
    descEn: 'Changes in bowel rhythm, digestion speed, or sensitivity.',
    svg: `<circle cx="20" cy="20" r="13.5" fill="#e6f2ea"/><path d="M14 16h11m-2.5-3 3 3-3 3M26 24H15m2.5-3-3 3 3 3" fill="none" stroke="#2e6b52" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  Exercise: {
    tone: 'sage',
    motion: 'pulse',
    descId: 'Aktivitas gerak fisik, olahraga, atau peregangan hari ini.',
    descEn: 'Movement, workout intensity, or stretching completed today.',
    svg: `<circle cx="20" cy="20" r="13.5" fill="#dff0e5"/><path d="M9 21h4.5l2.5-6 4 10 3-7 2 3H31" fill="none" stroke="#2e6b52" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  Discharge: {
    tone: 'lavender',
    motion: 'float',
    descId: 'Cairan serviks bening, lembut, atau berubah tekstur.',
    descEn: 'Changes in cervical mucus clarity, stretch, or moisture.',
    svg: `<path d="M20 8.5C20 8.5 11 18.2 11 24a9 9 0 0 0 18 0c0-5.8-9-15.5-9-15.5Z" fill="#efe9fa" stroke="#7d59a8" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.8 23.5a4.5 4.5 0 0 0 4.2 4.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  'Hot Flashes': {
    tone: 'peach',
    motion: 'glow',
    descId: 'Gelombang hawa panas mendadak di wajah, leher, atau dada.',
    descEn: 'Sudden waves of body warmth across face, neck, or chest.',
    svg: `<circle cx="20" cy="21" r="7" fill="#f7b792" stroke="#b9562f" stroke-width="1.7"/><path d="M20 7.5v3m0 21v3M7.5 21h3m19 0h3M11.2 12.2l2.1 2.1m13.4 13.4 2.1 2.1M28.8 12.2l-2.1 2.1M13.3 27.7l-2.1 2.1" stroke="#c86b52" stroke-width="2.1" stroke-linecap="round"/>`,
  },
  'Night Sweats': {
    tone: 'lavender',
    motion: 'sway',
    descId: 'Keringat berlebih saat tidur malam hari.',
    descEn: 'Excess sweating or overheating episodes during sleep.',
    svg: `<path d="M24 26A9.5 9.5 0 0 1 16 11a9.8 9.8 0 1 0 11 13.5 9 9 0 0 1-3 1.5Z" fill="#e6dcf6" stroke="${STROKE}" stroke-width="1.7"/><path d="M25.5 11.5c0 0-2.5 3-2.5 4.7a2.5 2.5 0 1 0 5 0c0-1.7-2.5-4.7-2.5-4.7Z" fill="#b7d4ee" stroke="#5377a6" stroke-width="1.4"/>`,
  },
  'Brain Fog': {
    tone: 'lavender',
    motion: 'float',
    descId: 'Pikiran terasa berkabut, pelupa, atau sulit berkonsentrasi.',
    descEn: 'Mental cloudiness, slower recall, or difficulty focusing.',
    svg: `<path d="M13 26.5h14a5.5 5.5 0 0 0 1-10.9 7 7 0 0 0-13.4-1.7A5 5 0 0 0 13 26.5Z" fill="#ebe3f7" stroke="#7d59a8" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 20.5h9M17.5 23.5h5" stroke="#7d59a8" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  'Sensory Overload': {
    tone: 'blush',
    motion: 'wave',
    descId: 'Lebih peka terhadap suara bising, cahaya terang, atau keramaian.',
    descEn: 'Heightened sensitivity to noise, bright light, or busy rooms.',
    svg: `<circle cx="20" cy="20" r="4.5" fill="#98345e"/><circle cx="20" cy="20" r="9" fill="none" stroke="#c45c86" stroke-width="1.8" stroke-dasharray="4 3"/><circle cx="20" cy="20" r="14" fill="none" stroke="#e4a9c1" stroke-width="1.6" stroke-dasharray="5 4"/>`,
  },
  Irritability: {
    tone: 'blush',
    motion: 'sway',
    descId: 'Emosi lebih pendek, mudah terpicu, atau cepat gelisah.',
    descEn: 'Short temper, frustration spikes, or feeling easily on edge.',
    svg: `<circle cx="20" cy="20" r="13" fill="#fbe2ec" stroke="${STROKE}" stroke-width="1.6"/><path d="M13.5 15.5l4.5 2m8.5-2l-4.5 2" stroke="#98345e" stroke-width="2" stroke-linecap="round"/><path d="M14.5 25l3-2.5 2.5 2.5 2.5-2.5 3 2.5" fill="none" stroke="${STROKE}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'Cystic Acne': {
    tone: 'peach',
    motion: 'pulse',
    descId: 'Benjolan jerawat hormonal yang terasa dalam atau nyeri di dagu/rahang.',
    descEn: 'Deep, tender hormonal breakouts often along chin or jawline.',
    svg: `<circle cx="20" cy="20" r="13.5" fill="#fce4e8" stroke="${STROKE}" stroke-width="1.6"/><circle cx="20" cy="20" r="7" fill="#efb2c2"/><circle cx="20" cy="20" r="3.4" fill="#98345e"/>`,
  },
  'Sugar Cravings': {
    tone: 'peach',
    motion: 'float',
    descId: 'Dorongan kuat mengonsumsi makanan manis atau karbohidrat cepat.',
    descEn: 'Noticeable urge for sweet treats or quick carbohydrate boosts.',
    svg: `<rect x="11" y="13" width="18" height="15" rx="4.5" fill="#f7dfd3" stroke="${STROKE}" stroke-width="1.8"/><path d="M11 19.5h18M17 13v15m6-15v15" stroke="#c88d76" stroke-width="1.5"/><circle cx="28" cy="11" r="2.2" fill="#e67aa3"/>`,
  },
  Other: {
    tone: 'sage',
    motion: 'glow',
    descId: 'Catat gejala spesifik lainnya sesuai kondisi tubuhmu hari ini.',
    descEn: 'Log any personal symptom or observation in your own words.',
    svg: `<circle cx="20" cy="20" r="13" fill="#eff5f0" stroke="${STROKE}" stroke-width="1.6"/><path d="M20 13.5v13M13.5 20h13" stroke="#2e6b52" stroke-width="2.4" stroke-linecap="round"/>`,
  },
};

const DEFAULT_META = {
  tone: 'blush',
  motion: 'glow',
  descId: 'Pilih gejala di bawah untuk mencatat apa yang tubuhmu rasakan hari ini.',
  descEn: 'Tap a symptom below to describe how your body feels today.',
  svg: `<circle cx="20" cy="20" r="13.5" fill="#fce8f0" stroke="${STROKE}" stroke-width="1.6"/><path d="M20 11c0 4.5-2.5 7-7 7 4.5 0 7 2.5 7 7 0-4.5 2.5-7 7-7-4.5 0-7-2.5-7-7Z" fill="#df82a1"/>`,
};

export function getSymptomMeta(name) {
  if (typeof name === 'string' && Object.hasOwn(SYMPTOM_VISUALS, name)) {
    return SYMPTOM_VISUALS[name];
  }
  return DEFAULT_META;
}

export function renderSymptomIcon(name, { animated = false, size = 'sm' } = {}) {
  const meta = getSymptomMeta(name);
  const animClass = animated ? ` is-animated symptom-anim--${meta.motion}` : '';
  return `<svg class="symptom-svg symptom-svg--${size}${animClass}" viewBox="0 0 40 40" aria-hidden="true">${meta.svg}</svg>`;
}

export function renderSymptomPreview(name = '', lang = 'en') {
  const hasSelection = typeof name === 'string' && name.length > 0;
  const meta = hasSelection ? getSymptomMeta(name) : DEFAULT_META;
  const title = hasSelection ? t(name, lang) : t('Symptom', lang);
  const desc = lang === 'id' ? meta.descId : meta.descEn;
  return `<div class="symptom-preview-card${hasSelection ? ' has-selection' : ''}" data-tone="${meta.tone}">
    <div class="symptom-preview-badge" data-tone="${meta.tone}" aria-hidden="true">${renderSymptomIcon(name, { animated: true, size: 'lg' })}</div>
    <div class="symptom-preview-copy">
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(desc)}</p>
    </div>
  </div>`;
}
