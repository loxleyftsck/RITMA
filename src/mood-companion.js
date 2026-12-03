export const SPIRIT_MOODS = ['Radiant', 'Calm', 'Tender', 'Tired', 'Low'];

const MOOD_TO_SPIRIT = {
  Radiant: 'Radiant',
  Happy: 'Radiant',
  Calm: 'Calm',
  Tender: 'Tender',
  Anxious: 'Tender',
  Stressed: 'Tender',
  Irritated: 'Tender',
  Tired: 'Tired',
  Low: 'Low',
  Sad: 'Low',
};

export function normalizeSpiritMood(mood) {
  if (typeof mood !== 'string') return '';
  return MOOD_TO_SPIRIT[mood] ?? '';
}

export function moodAssetSlug(mood) {
  const spirit = normalizeSpiritMood(mood);
  return spirit ? spirit.toLowerCase() : '';
}

export const MOOD_COMPANION_CONFIG = {
  default: {
    key: 'default',
    message: 'Bagaimana perasaanmu hari ini? ♡',
    headlineId: 'Aku di sini menemanimu',
    headlineEn: 'Here whenever you’re ready',
    supportId: 'Pilih salah satu karakter perasaan yang paling dekat dengan harimu saat ini.',
    supportEn: 'Pick whichever expression feels closest to your day right now.',
  },
  Radiant: {
    key: 'Radiant',
    message: 'Wah, hari ini terasa menyenangkan! ♡',
    headlineId: 'Senang melihatmu bersinar',
    headlineEn: 'Warm light fits you today',
    supportId: 'Rayakan energi cerahmu hari ini dengan penuh syukur dan tetap jaga ritmemu.',
    supportEn: 'Savor what feels bright today while keeping your gentle, balanced pace.',
  },
  Calm: {
    key: 'Calm',
    message: 'Nikmati ketenanganmu hari ini.',
    headlineId: 'Hati yang tenang dan seimbang',
    headlineEn: 'Grounded in quiet ease',
    supportId: 'Biarkan napasmu mengalir santai dan nikmati ruang damai di hari ini.',
    supportEn: 'Let your breath stay unhurried and enjoy the steady calm of today.',
  },
  Tender: {
    key: 'Tender',
    message: 'Peluk dirimu pelan-pelan hari ini, ya.',
    headlineId: 'Bersikap lembut pada diri sendiri',
    headlineEn: 'Be extra gentle with yourself',
    supportId: 'Tarik napas, satu hal dalam satu waktu. Tidak apa-apa bila hari ini terasa lebih sensitif.',
    supportEn: 'Take it one slow breath at a time. It is completely okay to feel tender today.',
  },
  Tired: {
    key: 'Tired',
    message: 'Istirahat sebentar, kamu sudah berusaha.',
    headlineId: 'Istirahat sebentar, ya ♡',
    headlineEn: 'Pause and recharge softly ♡',
    supportId: 'Tubuh dan pikiranmu sudah bekerja keras. Ambil napas dalam, kamu sudah melakukan yang terbaik.',
    supportEn: 'Your mind and body have worked hard. Take a slow breath — you did enough today.',
  },
  Low: {
    key: 'Low',
    message: 'Tidak apa-apa, kamu boleh merasa sedih.',
    headlineId: 'Ruang aman untuk perasaanmu',
    headlineEn: 'A gentle place to rest',
    supportId: 'Langkah kecil saja sudah cukup hari ini. Izinkan dirimu merasa tanpa tekanan.',
    supportEn: 'Small gentle steps are plenty today. Give yourself permission to simply be.',
  },
};

function faceRigSvg(key) {
  switch (key) {
    case 'Radiant':
      return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
        <path class="rig-eye-smile" d="M72 122 Q89 104 106 121" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
        <path class="rig-eye-wink" d="M149 121 Q166 104 183 122" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
        <g class="rig-mouth-laugh">
          <path d="M103 138 H153 Q153 171 128 171 Q103 171 103 138 Z" fill="#e58678" stroke="#75302c" stroke-width="5.2" stroke-linejoin="round"/>
          <path d="M112 158 Q128 151 144 158 Q138 168 128 168 Q118 168 112 158 Z" fill="#f3a99c"/>
        </g>
        <g class="rig-ticks" stroke="#75302c" stroke-width="4.4" stroke-linecap="round">
          <line x1="184" y1="101" x2="191" y2="87"/>
          <line x1="193" y1="108" x2="205" y2="100"/>
        </g>
        <path class="rig-sparkle rig-sparkle--a" d="M36 66 L39 74 L47 77 L39 80 L36 88 L33 80 L25 77 L33 74 Z" fill="#f4b888"/>
        <path class="rig-sparkle rig-sparkle--b" d="M222 140 L224.5 147 L231.5 149.5 L224.5 152 L222 159 L219.5 152 L212.5 149.5 L219.5 147 Z" fill="#e991af"/>
      </svg>`;
    case 'Calm':
      return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
        <g class="rig-eyes-breath" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round" fill="none">
          <path d="M74 134 Q89 144 104 134"/>
          <path d="M153 134 Q168 144 183 134"/>
        </g>
        <path class="rig-mouth-calm" d="M116 154 Q129 164 142 154" fill="none" stroke="#5e3b51" stroke-width="4.8" stroke-linecap="round"/>
        <path class="rig-sparkle rig-sparkle--a" d="M38 72 L40.5 79 L47.5 81.5 L40.5 84 L38 91 L35.5 84 L28.5 81.5 L35.5 79 Z" fill="#c6afe2"/>
        <path class="rig-sparkle rig-sparkle--b" d="M218 68 L220 74 L226 76 L220 78 L218 84 L216 78 L210 76 L216 74 Z" fill="#a2ceb2"/>
      </svg>`;
    case 'Tender':
      return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
        <g class="rig-brows-tender" stroke="#6e3741" stroke-width="4" stroke-linecap="round" fill="none">
          <path d="M85 113 Q96 106 106 105"/>
          <path d="M170 113 Q159 106 149 105"/>
        </g>
        <g class="rig-eyes-blink">
          <circle cx="99" cy="130" r="6.4" fill="#6e3741"/>
          <circle cx="155" cy="131" r="6.4" fill="#6e3741"/>
          <circle class="rig-catchlight" cx="101.2" cy="127.6" r="2.2" fill="#fcf9f6"/>
          <circle class="rig-catchlight" cx="157.2" cy="128.6" r="2.2" fill="#fcf9f6"/>
        </g>
        <ellipse class="rig-blush-pulse" cx="79" cy="143" rx="9" ry="5" fill="#e58ca8" opacity=".46"/>
        <ellipse class="rig-blush-pulse" cx="174" cy="143" rx="9" ry="5" fill="#e58ca8" opacity=".46"/>
        <path class="rig-mouth-tender" d="M118 145 Q127 152 136 145" fill="none" stroke="#6e3741" stroke-width="4.4" stroke-linecap="round"/>
        <path class="rig-heart-float" d="M212 66c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S212 70.5 212 66Z" fill="#e786a7"/>
      </svg>`;
    case 'Tired':
      return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
        <g class="rig-eyes-sleepy" stroke="#624865" stroke-width="5" stroke-linecap="round" fill="none">
          <path d="M70 124 Q88 134 107 124"/>
          <path d="M74 128 L69 132 M88 130 L88 135 M103 128 L108 132" stroke-width="3.2"/>
          <path d="M149 124 Q167 134 186 124"/>
          <path d="M153 128 L148 132 M167 130 L167 135 M182 128 L187 132" stroke-width="3.2"/>
        </g>
        <ellipse class="rig-blush-pulse" cx="76" cy="145" rx="8.5" ry="4.8" fill="#d3a6cb" opacity=".45"/>
        <ellipse class="rig-blush-pulse" cx="179" cy="145" rx="8.5" ry="4.8" fill="#d3a6cb" opacity=".45"/>
        <ellipse class="rig-mouth-yawn" cx="128" cy="154" rx="8.2" ry="11.2" fill="#8b6d92" stroke="#624865" stroke-width="4.2"/>
        <g class="rig-zzz-float" fill="#9a7bc2">
          <circle cx="204" cy="70" r="4.5" opacity=".78"/>
          <circle cx="216" cy="54" r="3.2" opacity=".62"/>
        </g>
      </svg>`;
    case 'Low':
    default:
      return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
        <g class="rig-brows-low" stroke="#52465d" stroke-width="4.2" stroke-linecap="round" fill="none">
          <path d="M84 129 Q97 120 109 117"/>
          <path d="M173 129 Q160 120 148 117"/>
        </g>
        <g class="rig-eyes-low">
          <g class="rig-pupils-glance">
            <ellipse cx="101" cy="145" rx="6.2" ry="6.8" fill="#52465d"/>
            <ellipse cx="157" cy="145" rx="6.2" ry="6.8" fill="#52465d"/>
            <circle cx="103" cy="142.5" r="2" fill="#fcf9f6"/>
            <circle cx="159" cy="142.5" r="2" fill="#fcf9f6"/>
          </g>
        </g>
        <path class="rig-mouth-sigh" d="M119 165 Q129 156 140 165" fill="none" stroke="#52465d" stroke-width="4.6" stroke-linecap="round"/>
        <path class="rig-sparkle rig-sparkle--a" d="M40 74 L42.5 80 L48.5 82.5 L42.5 85 L40 91 L37.5 85 L31.5 82.5 L37.5 80 Z" fill="#b4c2df"/>
      </svg>`;
  }
}

export function renderSpiritRig(image, moodKey, { reduceMotion = false, size = 'hero' } = {}) {
  const spirit = normalizeSpiritMood(moodKey) || 'Calm';
  const slug = spirit.toLowerCase();
  if (reduceMotion) {
    return image(`mood/${slug}`, {
      className: size === 'hero' ? 'companion-spirit-art' : '',
      eager: true,
      decorative: true,
    });
  }
  return `<div class="spirit-live-rig spirit-live-rig--${size}" data-spirit-rig="${spirit}" aria-hidden="true">
    <div class="spirit-rig-body">
      ${image(`mood/${slug}-clean`, { className: 'spirit-clean-img', eager: true, decorative: true })}
      ${faceRigSvg(spirit)}
    </div>
  </div>`;
}

export function renderMoodCompanion(image, selectedMood, { lang = 'en', latestMood = '', reduceMotion = false, animate = false } = {}) {
  const effectiveKey = normalizeSpiritMood(selectedMood) || normalizeSpiritMood(latestMood);
  const cfg = MOOD_COMPANION_CONFIG[effectiveKey] ?? MOOD_COMPANION_CONFIG.default;
  const safeLang = lang === 'id' ? 'id' : 'en';
  const headline = safeLang === 'id' ? cfg.headlineId : cfg.headlineEn;
  const support = safeLang === 'id' ? cfg.supportId : cfg.supportEn;
  const rigKey = effectiveKey || 'Calm';

  return `<div class="mood-companion${animate ? ' is-reacting' : ''}" data-companion-mood="${cfg.key}">
    <div class="companion-bubble" role="status" aria-live="polite">
      <p>${cfg.message}</p>
    </div>
    <div class="companion-dots" aria-hidden="true"><span></span><span></span></div>
    <div class="companion-stage" aria-hidden="true">
      ${renderSpiritRig(image, rigKey, { reduceMotion, size: 'hero' })}
      <div class="companion-shadow"></div>
    </div>
    <h3 class="companion-headline">${headline}</h3>
    <p class="companion-subcopy">${support}</p>
  </div>`;
}

export function renderLumiRig(image, { className = 'care-avatar', decorative = true, mode = 'idle', reduceMotion = false, motion } = {}) {
  const safeMode = ['idle', 'listening', 'thinking', 'wave'].includes(mode) ? mode : 'idle';
  if (reduceMotion) {
    return image('care/lumi', { className, decorative, eager: true, motion });
  }
  return `<span class="lumi-live-rig ${className}" data-lumi-rig data-lumi-mode="${safeMode}"${decorative ? ' aria-hidden="true"' : ''}>
    <span class="lumi-rig-body">
      ${image('care/lumi', { className: 'lumi-base-img', decorative, eager: true, motion })}
      <svg class="lumi-face-svg" viewBox="0 0 384 384" aria-hidden="true">
        <g class="lumi-blink-lids">
          <ellipse cx="211" cy="153" rx="25" ry="18" fill="#e6beb9"/>
          <path d="M188 155 Q211 167 234 155" fill="none" stroke="#591f37" stroke-width="5.2" stroke-linecap="round"/>
          <ellipse cx="288" cy="143" rx="12" ry="16" fill="#f3d3c5"/>
          <path d="M278 145 Q288 153 298 144" fill="none" stroke="#591f37" stroke-width="4.6" stroke-linecap="round"/>
        </g>
        <g class="lumi-happy-eyes">
          <ellipse cx="211" cy="153" rx="26" ry="19" fill="#e6beb9"/>
          <path d="M190 158 Q211 138 232 157" fill="none" stroke="#591f37" stroke-width="5.6" stroke-linecap="round"/>
          <ellipse cx="288" cy="143" rx="12.5" ry="16.5" fill="#f3d3c5"/>
          <path d="M278 147 Q288 133 298 146" fill="none" stroke="#591f37" stroke-width="4.8" stroke-linecap="round"/>
        </g>
        <g class="lumi-cheek-glow">
          <ellipse cx="195" cy="184" rx="20" ry="11" fill="#e58ca8"/>
          <ellipse cx="298" cy="168" rx="13" ry="8" fill="#ea9ab4"/>
        </g>
        <g class="lumi-listen-waves" fill="none" stroke="#b96d95" stroke-width="4.5" stroke-linecap="round">
          <path d="M308 92 Q322 104 316 122"/>
          <path d="M324 80 Q344 98 335 126" stroke-width="4" opacity=".75"/>
        </g>
        <g class="lumi-think-props">
          <path d="M308 72A14 14 0 0 1 296 50A14.5 14.5 0 1 0 314 70Z" fill="#c8a8dc"/>
          <circle class="lumi-dot-1" cx="258" cy="68" r="5" fill="#d98fb1"/>
          <circle class="lumi-dot-2" cx="272" cy="54" r="6.5" fill="#c8a8dc"/>
          <circle class="lumi-dot-3" cx="290" cy="40" r="8" fill="#e8b89f"/>
        </g>
        <g class="lumi-wave-sparkles">
          <path class="lumi-sp-1" d="M72 114 L76 125 L87 129 L76 133 L72 144 L68 133 L57 129 L68 125 Z" fill="#f2bc8e"/>
          <path class="lumi-sp-2" d="M322 166 L325.5 175 L334.5 178.5 L325.5 182 L322 191 L318.5 182 L309.5 178.5 L318.5 175 Z" fill="#e58ca8"/>
        </g>
      </svg>
    </span>
  </span>`;
}
