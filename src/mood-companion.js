import { escapeHtml } from './components.js';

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

export const MOOD_SCENE_CATALOG = {
  Radiant: {
    taps: ['radiant-cheer', 'radiant-twirl', 'radiant-sparkle'],
    combo: 'radiant-giggle',
    hold: 'radiant-sunhug',
    syncHigh: 'radiant-sparkle',
    syncLow: 'radiant-sunhug',
  },
  Calm: {
    taps: ['calm-inhale', 'calm-float', 'calm-zen'],
    combo: 'calm-ripple',
    hold: 'calm-ground',
    syncHigh: 'calm-float',
    syncLow: 'calm-inhale',
  },
  Tender: {
    taps: ['tender-blush', 'tender-startle', 'tender-sway'],
    combo: 'tender-fluster',
    hold: 'tender-embrace',
    syncHigh: 'tender-blush',
    syncLow: 'tender-embrace',
  },
  Tired: {
    taps: ['tired-yawn', 'tired-blink', 'tired-snooze'],
    combo: 'tired-groggy',
    hold: 'tired-blanket',
    syncHigh: 'tired-blink',
    syncLow: 'tired-yawn',
  },
  Low: {
    taps: ['low-sigh', 'low-peek', 'low-lean'],
    combo: 'low-nudge',
    hold: 'low-hold',
    syncHigh: 'low-peek',
    syncLow: 'low-sigh',
  },
};

export const COMPANION_SCENES = {
  // 1. Radiant (Cerah)
  'radiant-cheer': {
    mood: 'Radiant', kind: 'tap', durationMs: 1650, celebrate: 'blush',
    bubbleId: 'Yeay! Energi positif hari ini lagi full banget!',
    bubbleEn: 'Yay! Your bright energy is shining today!',
  },
  'radiant-twirl': {
    mood: 'Radiant', kind: 'tap', durationMs: 1800, celebrate: 'peach',
    bubbleId: 'Wiii~ ikut muter merayakan hari yang cerah!',
    bubbleEn: 'Wheee~ spinning to celebrate a bright day!',
  },
  'radiant-sparkle': {
    mood: 'Radiant', kind: 'tap', durationMs: 1700, celebrate: 'blush',
    bubbleId: 'Wahh, lihat deh—kamu bersinar banget hari ini!',
    bubbleEn: 'Whoa, look—you are glowing so brightly today!',
  },
  'radiant-giggle': {
    mood: 'Radiant', kind: 'combo', durationMs: 2050, celebrate: 'blush',
    bubbleId: 'Haha, stop~ geli tau, muter banget!',
    bubbleEn: 'Haha, stop~ that tickles, so dizzy!',
  },
  'radiant-sunhug': {
    mood: 'Radiant', kind: 'hold', durationMs: 2100, celebrate: 'blush',
    bubbleId: 'Pelukan hangat biar cahayamu makin awet ♡',
    bubbleEn: 'A warm sunlit hug to keep your glow going ♡',
  },

  // 2. Calm (Tenang)
  'calm-inhale': {
    mood: 'Calm', kind: 'tap', durationMs: 2200,
    bubbleId: 'Tarik napas pelan... biarkan bahumu turun...',
    bubbleEn: 'Inhale slowly... let your shoulders drop...',
  },
  'calm-float': {
    mood: 'Calm', kind: 'tap', durationMs: 2100, celebrate: 'sage',
    bubbleId: 'Mengalir tenang, nggak perlu buru-buru...',
    bubbleEn: 'Floating gently—no need to rush today...',
  },
  'calm-zen': {
    mood: 'Calm', kind: 'tap', durationMs: 1950,
    bubbleId: 'Damai sekali rasanya duduk sebentar di sini.',
    bubbleEn: 'It feels so peaceful just resting right here.',
  },
  'calm-ripple': {
    mood: 'Calm', kind: 'combo', durationMs: 1950,
    bubbleId: 'Pelan-pelan ya, kita jaga ritme tenangnya~',
    bubbleEn: 'Easy now~ let’s keep this calm rhythm gentle.',
  },
  'calm-ground': {
    mood: 'Calm', kind: 'hold', durationMs: 2200,
    bubbleId: 'Kamu aman dan tenang di sini. Nikmati jedamu ♡',
    bubbleEn: 'Safe and grounded here. Enjoy your quiet pause ♡',
  },

  // 3. Tender (Sensitif)
  'tender-blush': {
    mood: 'Tender', kind: 'tap', durationMs: 1850,
    bubbleId: 'Ih, disentuh pelan gini jadi hangat hatiku ♡',
    bubbleEn: 'Such a gentle tap warms my heart ♡',
  },
  'tender-startle': {
    mood: 'Tender', kind: 'tap', durationMs: 1650,
    bubbleId: 'Eh—kaget dikit, tapi makasih udah nyapa ya.',
    bubbleEn: 'Oh—a tiny startle, thank you for saying hi.',
  },
  'tender-sway': {
    mood: 'Tender', kind: 'tap', durationMs: 1950,
    bubbleId: 'Nggak apa-apa kok merasa sensitif hari ini.',
    bubbleEn: 'It is completely okay to feel tender today.',
  },
  'tender-fluster': {
    mood: 'Tender', kind: 'combo', durationMs: 1950,
    bubbleId: 'Aduh, pelan-pelan dong~ aku lagi gampang baper nih!',
    bubbleEn: 'Oh my, gently~ my heart is extra soft today!',
  },
  'tender-embrace': {
    mood: 'Tender', kind: 'hold', durationMs: 2150, celebrate: 'blush',
    bubbleId: 'Sini peluk dulu... satu langkah pelan aja ya ♡',
    bubbleEn: 'Come here for a gentle hug... one soft step at a time ♡',
  },

  // 4. Tired (Lelah)
  'tired-yawn': {
    mood: 'Tired', kind: 'tap', durationMs: 2150,
    bubbleId: 'Huaaah... ngantuk banget, rebahan yuk...',
    bubbleEn: 'Yaaawn... so sleepy, let’s rest a little...',
  },
  'tired-blink': {
    mood: 'Tired', kind: 'tap', durationMs: 1850,
    bubbleId: 'Hm? Eh aku masih melek kok... dikit lagi...',
    bubbleEn: 'Hmm? I’m still awake... mostly...',
  },
  'tired-snooze': {
    mood: 'Tired', kind: 'tap', durationMs: 2250,
    bubbleId: 'Zzz... isi ulang tenaga sebentar ya...',
    bubbleEn: 'Zzz... recharging softly for a moment...',
  },
  'tired-groggy': {
    mood: 'Tired', kind: 'combo', durationMs: 2050,
    bubbleId: 'Aduh jangan digoyang dulu~ kepalaku masih berat...',
    bubbleEn: 'Oof, easy on the wobble~ still so drowsy...',
  },
  'tired-blanket': {
    mood: 'Tired', kind: 'hold', durationMs: 2200,
    bubbleId: 'Istirahat aja di sini... kamu sudah hebat hari ini ♡',
    bubbleEn: 'Rest right here... you did more than enough today ♡',
  },

  // 5. Low (Rendah)
  'low-sigh': {
    mood: 'Low', kind: 'tap', durationMs: 2200,
    bubbleId: 'Hhh... nggak apa-apa kok kalau hari ini terasa berat.',
    bubbleEn: 'Sigh... it is okay if today feels heavy.',
  },
  'low-peek': {
    mood: 'Low', kind: 'tap', durationMs: 1950,
    bubbleId: 'Makasih ya... udah mau nemenin aku di sini.',
    bubbleEn: 'Thank you... for staying here beside me.',
  },
  'low-lean': {
    mood: 'Low', kind: 'tap', durationMs: 2100,
    bubbleId: 'Kita duduk pelan-pelan aja, nggak perlu buru-buru kuat.',
    bubbleEn: 'Let’s just sit quietly—no pressure to be strong.',
  },
  'low-nudge': {
    mood: 'Low', kind: 'combo', durationMs: 1950,
    bubbleId: 'Hehe... makasih udah nyolek aku biar nggak sendirian.',
    bubbleEn: 'Hehe... thank you for nudging me gently.',
  },
  'low-hold': {
    mood: 'Low', kind: 'hold', durationMs: 2250, celebrate: 'lavender',
    bubbleId: 'Aku di sini terus buat kamu. Peluk pelan-pelan ya ♡',
    bubbleEn: 'I’m right here with you. Holding space gently ♡',
  },
};

export function getCompanionScene(moodKey, stepIndex = 0, { trigger = 'tap', overrideScene = '', lang = 'id' } = {}) {
  const safeMood = normalizeSpiritMood(moodKey) || 'Calm';
  const entry = MOOD_SCENE_CATALOG[safeMood] ?? MOOD_SCENE_CATALOG.Calm;
  let chosen = '';
  if (overrideScene && Object.hasOwn(COMPANION_SCENES, overrideScene)) {
    chosen = overrideScene;
  } else if (trigger === 'combo') {
    chosen = entry.combo;
  } else if (trigger === 'hold') {
    chosen = entry.hold;
  } else if (trigger === 'sync-high') {
    chosen = entry.syncHigh;
  } else if (trigger === 'sync-low') {
    chosen = entry.syncLow;
  } else {
    chosen = entry.taps[Math.abs(Number(stepIndex) || 0) % entry.taps.length];
  }
  const meta = COMPANION_SCENES[chosen];
  return {
    scene: chosen,
    mood: meta.mood,
    durationMs: meta.durationMs,
    celebrate: meta.celebrate ?? '',
    message: lang === 'en' ? meta.bubbleEn : meta.bubbleId,
  };
}

function moodSceneOverlays(key) {
  switch (key) {
    case 'Radiant':
      return `
        <g class="rig-scene-layer rig-scene--radiant-cheer">
          <circle cx="89" cy="121" r="8.2" fill="#75302c"/>
          <circle cx="91.8" cy="118.4" r="2.8" fill="#fcf9f6"/>
          <path d="M148 122 Q166 102 184 122" fill="none" stroke="#75302c" stroke-width="6.4" stroke-linecap="round"/>
          <ellipse cx="71" cy="136" rx="10.5" ry="5.2" fill="#f08f7b" opacity=".52"/>
          <ellipse cx="185" cy="136" rx="10.5" ry="5.2" fill="#f08f7b" opacity=".52"/>
          <path d="M101 138 H155 Q155 172 128 172 Q101 172 101 138 Z" fill="#e58678" stroke="#75302c" stroke-width="5.2" stroke-linejoin="round"/>
          <path class="rig-scene-star-pop" d="M210 60 L213.5 69 L222.5 72.5 L213.5 76 L210 85 L206.5 76 L197.5 72.5 L206.5 69 Z" fill="#f4b888"/>
        </g>
        <g class="rig-scene-layer rig-scene--radiant-twirl">
          <path d="M72 122 Q89 102 106 122" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
          <path d="M149 122 Q166 102 183 122" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
          <ellipse cx="70" cy="136" rx="10.5" ry="5.2" fill="#f08f7b" opacity=".55"/>
          <ellipse cx="185" cy="136" rx="10.5" ry="5.2" fill="#f08f7b" opacity=".55"/>
          <path d="M106 140 H150 Q150 170 128 170 Q106 170 106 140 Z" fill="#e58678" stroke="#75302c" stroke-width="5" stroke-linejoin="round"/>
          <g class="rig-scene-orbit-twirl">
            <path class="rig-sparkle rig-sparkle--a" d="M35 62 L38 70 L46 73 L38 76 L35 84 L32 76 L24 73 L32 70 Z" fill="#f4b888"/>
            <path class="rig-sparkle rig-sparkle--b" d="M216 68 L219 76 L227 79 L219 82 L216 90 L213 82 L205 79 L213 76 Z" fill="#e786a7"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--radiant-sparkle">
          <path class="rig-star-eye rig-star-eye--l" d="M89 107 L93 117 L103 121 L93 125 L89 135 L85 125 L75 121 L85 117 Z" fill="#75302c"/>
          <path class="rig-star-eye rig-star-eye--r" d="M166 107 L170 117 L180 121 L170 125 L166 135 L162 125 L152 121 L162 117 Z" fill="#75302c"/>
          <circle cx="89" cy="121" r="2.4" fill="#ffe8be"/>
          <circle cx="166" cy="121" r="2.4" fill="#ffe8be"/>
          <path d="M111 146 Q128 164 145 146" fill="none" stroke="#75302c" stroke-width="5.2" stroke-linecap="round"/>
          <path class="rig-scene-star-pop" d="M38 66 L41.5 75 L50.5 78.5 L41.5 82 L38 91 L34.5 82 L25.5 78.5 L34.5 75 Z" fill="#f4b888"/>
          <path class="rig-scene-star-pop" d="M214 140 L217 147 L224 149.5 L217 152 L214 159 L211 152 L204 149.5 L211 147 Z" fill="#e991af"/>
        </g>
        <g class="rig-scene-layer rig-scene--radiant-giggle">
          <g class="rig-dizzy-eye rig-dizzy-eye--l" fill="none" stroke="#75302c" stroke-width="4.4" stroke-linecap="round">
            <path d="M89 121 m0,-2 a2,2 0 1,1 -2,2 a4.5,4.5 0 1,1 5,4.5 a7.5,7.5 0 1,1 -8,-7"/>
          </g>
          <g class="rig-dizzy-eye rig-dizzy-eye--r" fill="none" stroke="#75302c" stroke-width="4.4" stroke-linecap="round">
            <path d="M166 121 m0,-2 a2,2 0 1,1 -2,2 a4.5,4.5 0 1,1 5,4.5 a7.5,7.5 0 1,1 -8,-7"/>
          </g>
          <path d="M107 143 H149 Q149 170 128 170 Q107 170 107 143 Z" fill="#e58678" stroke="#75302c" stroke-width="4.8" stroke-linejoin="round"/>
          <g class="rig-dizzy-orbit">
            <path d="M96 42 L99 49 L106 52 L99 55 L96 62 L93 55 L86 52 L93 49 Z" fill="#f4b888"/>
            <path d="M162 46 L164.5 52 L170.5 54.5 L164.5 57 L162 63 L159.5 57 L153.5 54.5 L159.5 52 Z" fill="#e786a7"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--radiant-sunhug">
          <path d="M72 122 Q89 104 106 121" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
          <path d="M149 121 Q166 104 183 122" fill="none" stroke="#75302c" stroke-width="6.2" stroke-linecap="round"/>
          <ellipse class="rig-blush-pulse" cx="70" cy="136" rx="13" ry="6.5" fill="#e58ca8" opacity=".68"/>
          <ellipse class="rig-blush-pulse" cx="185" cy="136" rx="13" ry="6.5" fill="#e58ca8" opacity=".68"/>
          <path d="M112 145 Q128 160 144 145" fill="none" stroke="#75302c" stroke-width="5.2" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M42 82c0-4.2 5.8-5.8 8-1.6 2.2-4.2 8-2.6 8 1.6 0 4.8-8 10.2-8 10.2S42 86.8 42 82Z" fill="#f4b888"/>
            <path class="rig-ch-2" d="M204 70c0-4.6 6.4-6.4 8.8-1.8 2.4-4.6 8.8-2.8 8.8 1.8 0 5.4-8.8 11.2-8.8 11.2S204 75.4 204 70Z" fill="#e786a7"/>
            <path class="rig-ch-3" d="M121 44c0-3.6 5-5 7-1.4 2-3.6 7-2.2 7 1.4 0 4.2-7 8.8-7 8.8S121 48.2 121 44Z" fill="#f4b888"/>
          </g>
        </g>`;
    case 'Calm':
      return `
        <g class="rig-scene-layer rig-scene--calm-inhale">
          <path d="M74 134 Q89 145 104 134" fill="none" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round"/>
          <path d="M153 134 Q168 145 183 134" fill="none" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round"/>
          <ellipse class="rig-breathe-mouth" cx="129" cy="156" rx="6.2" ry="5" fill="none" stroke="#5e3b51" stroke-width="4.4"/>
          <g class="rig-breathe-breeze" fill="none" stroke="#8cb99b" stroke-width="3.6" stroke-linecap="round" opacity=".84">
            <path d="M30 112 Q44 102 54 114"/>
            <path d="M204 110 Q218 100 228 112"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--calm-float">
          <path d="M74 134 Q89 124 104 134" fill="none" stroke="#5e3b51" stroke-width="5.2" stroke-linecap="round"/>
          <path d="M153 134 Q168 124 183 134" fill="none" stroke="#5e3b51" stroke-width="5.2" stroke-linecap="round"/>
          <path d="M115 153 Q129 165 143 153" fill="none" stroke="#5e3b51" stroke-width="4.8" stroke-linecap="round"/>
          <g class="rig-scene-orbit-twirl">
            <path class="rig-sparkle rig-sparkle--a" d="M38 72 L40.5 79 L47.5 81.5 L40.5 84 L38 91 L35.5 84 L28.5 81.5 L35.5 79 Z" fill="#c6afe2"/>
            <path class="rig-sparkle rig-sparkle--b" d="M218 68 L220 74 L226 76 L220 78 L218 84 L216 78 L210 76 L216 74 Z" fill="#a2ceb2"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--calm-zen">
          <path d="M74 134 Q89 144 104 134" fill="none" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round"/>
          <path d="M153 134 Q168 144 183 134" fill="none" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round"/>
          <ellipse cx="72" cy="147" rx="9" ry="4.8" fill="#d9a8c6" opacity=".46"/>
          <ellipse cx="185" cy="147" rx="9" ry="4.8" fill="#d9a8c6" opacity=".46"/>
          <path d="M117 154 Q129 164 141 154" fill="none" stroke="#5e3b51" stroke-width="4.8" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M40 76 L42.5 82 L48.5 84.5 L42.5 87 L40 93 L37.5 87 L31.5 84.5 L37.5 82 Z" fill="#a2ceb2"/>
            <path class="rig-ch-2" d="M214 70 L216.5 76 L222.5 78.5 L216.5 81 L214 87 L211.5 81 L205.5 78.5 L211.5 76 Z" fill="#c6afe2"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--calm-ripple">
          <circle cx="89" cy="134" r="6" fill="#5e3b51"/>
          <circle cx="168" cy="134" r="6" fill="#5e3b51"/>
          <circle cx="91" cy="131.8" r="2.1" fill="#fcf9f6"/>
          <circle cx="170" cy="131.8" r="2.1" fill="#fcf9f6"/>
          <ellipse cx="72" cy="147" rx="9.5" ry="5" fill="#d9a8c6" opacity=".5"/>
          <ellipse cx="185" cy="147" rx="9.5" ry="5" fill="#d9a8c6" opacity=".5"/>
          <path d="M118 154 Q129 163 140 154" fill="none" stroke="#5e3b51" stroke-width="4.6" stroke-linecap="round"/>
        </g>
        <g class="rig-scene-layer rig-scene--calm-ground">
          <path d="M74 134 Q89 145 104 134" fill="none" stroke="#5e3b51" stroke-width="5.6" stroke-linecap="round"/>
          <path d="M153 134 Q168 145 183 134" fill="none" stroke="#5e3b51" stroke-width="5.6" stroke-linecap="round"/>
          <ellipse class="rig-blush-pulse" cx="72" cy="147" rx="11.5" ry="6" fill="#e58ca8" opacity=".56"/>
          <ellipse class="rig-blush-pulse" cx="185" cy="147" rx="11.5" ry="6" fill="#e58ca8" opacity=".56"/>
          <path d="M115 153 Q129 165 143 153" fill="none" stroke="#5e3b51" stroke-width="4.8" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M44 82c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S44 86.5 44 82Z" fill="#a2ceb2"/>
            <path class="rig-ch-2" d="M204 72c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S204 76.5 204 72Z" fill="#c6afe2"/>
          </g>
        </g>`;
    case 'Tender':
      return `
        <g class="rig-scene-layer rig-scene--tender-blush">
          <g stroke="#6e3741" stroke-width="4" stroke-linecap="round" fill="none">
            <path d="M85 112 Q96 105 106 104"/>
            <path d="M170 112 Q159 105 149 104"/>
          </g>
          <circle cx="99" cy="130" r="7" fill="#6e3741"/>
          <circle cx="155" cy="131" r="7" fill="#6e3741"/>
          <circle cx="101.4" cy="127.4" r="2.5" fill="#fcf9f6"/>
          <circle cx="157.4" cy="128.4" r="2.5" fill="#fcf9f6"/>
          <ellipse class="rig-blush-pulse" cx="76" cy="143" rx="13" ry="6.8" fill="#e58ca8" opacity=".72"/>
          <ellipse class="rig-blush-pulse" cx="177" cy="143" rx="13" ry="6.8" fill="#e58ca8" opacity=".72"/>
          <path d="M117 146 Q123 153 127 146 Q131 153 137 146" fill="none" stroke="#6e3741" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path class="rig-scene-heart-rise" d="M208 68c0-4.4 6-6 8.4-1.6 2.4-4.4 8.4-2.8 8.4 1.6 0 5-8.4 10.6-8.4 10.6S208 73 208 68Z" fill="#e786a7"/>
        </g>
        <g class="rig-scene-layer rig-scene--tender-startle">
          <g stroke="#6e3741" stroke-width="4" stroke-linecap="round" fill="none">
            <path d="M85 108 Q96 101 106 101"/>
            <path d="M170 108 Q159 101 149 101"/>
          </g>
          <circle cx="99" cy="129" r="9" fill="#6e3741"/>
          <circle cx="155" cy="130" r="9" fill="#6e3741"/>
          <circle cx="101.8" cy="125.6" r="3" fill="#fcf9f6"/>
          <circle cx="157.8" cy="126.6" r="3" fill="#fcf9f6"/>
          <ellipse class="rig-surprised-mouth" cx="127" cy="148" rx="6.2" ry="7.8" fill="#e58678" stroke="#6e3741" stroke-width="4"/>
          <g class="rig-scene-exclaim" stroke="#6e3741" stroke-width="3.8" stroke-linecap="round">
            <line x1="202" y1="70" x2="212" y2="55"/>
            <line x1="213" y1="80" x2="225" y2="71"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--tender-sway">
          <g stroke="#6e3741" stroke-width="4" stroke-linecap="round" fill="none">
            <path d="M85 113 Q96 106 106 105"/>
            <path d="M170 113 Q159 106 149 105"/>
          </g>
          <path d="M90 131 Q99 122 108 131" fill="none" stroke="#6e3741" stroke-width="5" stroke-linecap="round"/>
          <path d="M146 131 Q155 122 164 131" fill="none" stroke="#6e3741" stroke-width="5" stroke-linecap="round"/>
          <ellipse cx="78" cy="143" rx="11" ry="5.8" fill="#e58ca8" opacity=".58"/>
          <ellipse cx="175" cy="143" rx="11" ry="5.8" fill="#e58ca8" opacity=".58"/>
          <path d="M117 146 Q127 154 137 146" fill="none" stroke="#6e3741" stroke-width="4.4" stroke-linecap="round"/>
          <path class="rig-heart-float" d="M42 74c0-3.8 5.2-5.2 7.2-1.4 2-3.8 7.2-2.4 7.2 1.4 0 4.4-7.2 9.2-7.2 9.2S42 78.4 42 74Z" fill="#e991af"/>
        </g>
        <g class="rig-scene-layer rig-scene--tender-fluster">
          <path d="M86 112 L106 106" fill="none" stroke="#6e3741" stroke-width="4" stroke-linecap="round"/>
          <path d="M168 112 L148 106" fill="none" stroke="#6e3741" stroke-width="4" stroke-linecap="round"/>
          <path d="M91 128 L106 132 L91 136" fill="none" stroke="#6e3741" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M163 128 L148 132 L163 136" fill="none" stroke="#6e3741" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
          <ellipse class="rig-blush-pulse" cx="76" cy="144" rx="14" ry="7" fill="#e58ca8" opacity=".78"/>
          <ellipse class="rig-blush-pulse" cx="177" cy="144" rx="14" ry="7" fill="#e58ca8" opacity=".78"/>
          <path d="M117 148 Q127 143 137 148" fill="none" stroke="#6e3741" stroke-width="4.2" stroke-linecap="round"/>
          <g class="rig-dizzy-orbit">
            <path d="M206 66c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S206 70.5 206 66Z" fill="#e786a7"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--tender-embrace">
          <path d="M89 130 Q99 116 109 130" fill="none" stroke="#6e3741" stroke-width="5.4" stroke-linecap="round"/>
          <path d="M145 131 Q155 117 165 131" fill="none" stroke="#6e3741" stroke-width="5.4" stroke-linecap="round"/>
          <ellipse class="rig-blush-pulse" cx="76" cy="143" rx="13" ry="6.8" fill="#e58ca8" opacity=".72"/>
          <ellipse class="rig-blush-pulse" cx="177" cy="143" rx="13" ry="6.8" fill="#e58ca8" opacity=".72"/>
          <path d="M116 146 Q127 156 138 146" fill="none" stroke="#6e3741" stroke-width="4.6" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M44 82c0-4.2 5.8-5.8 8-1.6 2.2-4.2 8-2.6 8 1.6 0 4.8-8 10.2-8 10.2S44 86.8 44 82Z" fill="#e786a7"/>
            <path class="rig-ch-2" d="M204 70c0-4.6 6.4-6.4 8.8-1.8 2.4-4.6 8.8-2.8 8.8 1.8 0 5.4-8.8 11.2-8.8 11.2S204 75.4 204 70Z" fill="#e991af"/>
            <path class="rig-ch-3" d="M121 44c0-3.6 5-5 7-1.4 2-3.6 7-2.2 7 1.4 0 4.2-7 8.8-7 8.8S121 48.2 121 44Z" fill="#f0a8c0"/>
          </g>
        </g>`;
    case 'Tired':
      return `
        <g class="rig-scene-layer rig-scene--tired-yawn">
          <g stroke="#624865" stroke-width="5.2" stroke-linecap="round" fill="none">
            <path d="M70 124 Q88 135 107 124"/>
            <path d="M149 124 Q167 135 186 124"/>
          </g>
          <ellipse cx="76" cy="145" rx="9" ry="5" fill="#d3a6cb" opacity=".52"/>
          <ellipse cx="179" cy="145" rx="9" ry="5" fill="#d3a6cb" opacity=".52"/>
          <ellipse class="rig-mouth-yawn" cx="128" cy="155" rx="10" ry="13.5" fill="#8b6d92" stroke="#624865" stroke-width="4.4"/>
          <g class="rig-zzz-float" fill="#9a7bc2">
            <circle cx="204" cy="70" r="5" opacity=".82"/>
            <circle cx="218" cy="52" r="3.6" opacity=".68"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--tired-blink">
          <g stroke="#624865" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M70 124 Q88 134 107 124"/>
          </g>
          <path d="M150 122 L185 122" stroke="#624865" stroke-width="4.6" stroke-linecap="round"/>
          <path d="M156 123 A10 10 0 0 0 176 123 Z" fill="#624865"/>
          <circle cx="169" cy="127" r="2" fill="#fcf9f6"/>
          <path d="M120 153 Q128 157 136 153" fill="none" stroke="#624865" stroke-width="4.4" stroke-linecap="round"/>
        </g>
        <g class="rig-scene-layer rig-scene--tired-snooze">
          <g stroke="#624865" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M70 124 Q88 135 107 124"/>
            <path d="M75 129 L70 133 M88 131 L88 136 M102 129 L107 133" stroke-width="3.2"/>
            <path d="M149 124 Q167 135 186 124"/>
            <path d="M154 129 L149 133 M167 131 L167 136 M181 129 L186 133" stroke-width="3.2"/>
          </g>
          <ellipse cx="76" cy="145" rx="9.5" ry="5" fill="#d3a6cb" opacity=".55"/>
          <ellipse cx="179" cy="145" rx="9.5" ry="5" fill="#d3a6cb" opacity=".55"/>
          <circle cx="128" cy="153" r="4.8" fill="#624865"/>
          <circle class="rig-sleep-bubble" cx="144" cy="147" r="14" fill="#ebe3f7" fill-opacity=".86" stroke="#b9a4d8" stroke-width="3"/>
          <g class="rig-zzz-float" fill="#9a7bc2">
            <path d="M198 62 H211 L198 76 H211" fill="none" stroke="#9a7bc2" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M217 44 H226 L217 54 H226" fill="none" stroke="#b39ad8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--tired-groggy">
          <g class="rig-dizzy-eye rig-dizzy-eye--l" fill="none" stroke="#624865" stroke-width="4" stroke-linecap="round">
            <path d="M88 125 m0,-2 a2,2 0 1,1 -2,2 a4,4 0 1,1 4.5,4 a6.5,6.5 0 1,1 -7,-6"/>
          </g>
          <g class="rig-dizzy-eye rig-dizzy-eye--r" fill="none" stroke="#624865" stroke-width="4" stroke-linecap="round">
            <path d="M167 125 m0,-2 a2,2 0 1,1 -2,2 a4,4 0 1,1 4.5,4 a6.5,6.5 0 1,1 -7,-6"/>
          </g>
          <path d="M116 154 Q122 149 128 154 Q134 159 140 154" fill="none" stroke="#624865" stroke-width="4.2" stroke-linecap="round"/>
          <g class="rig-zzz-float" fill="#b39ad8">
            <circle cx="204" cy="68" r="4" opacity=".7"/>
            <circle cx="52" cy="74" r="3.5" opacity=".7"/>
          </g>
        </g>
        <g class="rig-scene-layer rig-scene--tired-blanket">
          <g stroke="#624865" stroke-width="5.2" stroke-linecap="round" fill="none">
            <path d="M70 124 Q88 133 107 124"/>
            <path d="M149 124 Q167 133 186 124"/>
          </g>
          <ellipse class="rig-blush-pulse" cx="76" cy="145" rx="11.5" ry="6" fill="#d3a6cb" opacity=".68"/>
          <ellipse class="rig-blush-pulse" cx="179" cy="145" rx="11.5" ry="6" fill="#d3a6cb" opacity=".68"/>
          <path d="M118 152 Q128 161 138 152" fill="none" stroke="#624865" stroke-width="4.6" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M40 78 L42.5 84 L48.5 86.5 L42.5 89 L40 95 L37.5 89 L31.5 86.5 L37.5 84 Z" fill="#c6afe2"/>
            <path class="rig-ch-2" d="M210 66c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S210 70.5 210 66Z" fill="#e5a6c7"/>
          </g>
        </g>`;
    case 'Low':
    default:
      return `
        <g class="rig-scene-layer rig-scene--low-sigh">
          <g stroke="#52465d" stroke-width="4.2" stroke-linecap="round" fill="none">
            <path d="M84 129 Q97 120 109 117"/>
            <path d="M173 129 Q160 120 148 117"/>
          </g>
          <ellipse cx="101" cy="145" rx="6.4" ry="7" fill="#52465d"/>
          <ellipse cx="157" cy="145" rx="6.4" ry="7" fill="#52465d"/>
          <circle cx="103" cy="142.2" r="2.2" fill="#fcf9f6"/>
          <circle cx="159" cy="142.2" r="2.2" fill="#fcf9f6"/>
          <path class="rig-tear-drop" d="M167 152 C171 158 171 164 167 165 C163 164 163 158 167 152 Z" fill="#a8c7e8"/>
          <path d="M119 166 Q129 158 140 166" fill="none" stroke="#52465d" stroke-width="4.6" stroke-linecap="round"/>
        </g>
        <g class="rig-scene-layer rig-scene--low-peek">
          <g stroke="#52465d" stroke-width="4.2" stroke-linecap="round" fill="none">
            <path d="M86 126 Q98 119 109 118"/>
            <path d="M171 126 Q159 119 148 118"/>
          </g>
          <ellipse cx="101" cy="145" rx="6.8" ry="7.2" fill="#52465d"/>
          <ellipse cx="157" cy="145" rx="6.8" ry="7.2" fill="#52465d"/>
          <circle cx="103.5" cy="142" r="2.6" fill="#fcf9f6"/>
          <circle cx="159.5" cy="142" r="2.6" fill="#fcf9f6"/>
          <ellipse cx="83" cy="157" rx="8.5" ry="4.5" fill="#d9a8c6" opacity=".46"/>
          <ellipse cx="174" cy="157" rx="8.5" ry="4.5" fill="#d9a8c6" opacity=".46"/>
          <path d="M120 163 Q129 170 138 163" fill="none" stroke="#52465d" stroke-width="4.5" stroke-linecap="round"/>
        </g>
        <g class="rig-scene-layer rig-scene--low-lean">
          <path d="M90 144 Q101 152 112 144" fill="none" stroke="#52465d" stroke-width="4.8" stroke-linecap="round"/>
          <path d="M146 144 Q157 152 168 144" fill="none" stroke="#52465d" stroke-width="4.8" stroke-linecap="round"/>
          <ellipse cx="84" cy="157" rx="8.5" ry="4.5" fill="#d9a8c6" opacity=".44"/>
          <ellipse cx="174" cy="157" rx="8.5" ry="4.5" fill="#d9a8c6" opacity=".44"/>
          <path d="M121 164 Q129 167 137 164" fill="none" stroke="#52465d" stroke-width="4.4" stroke-linecap="round"/>
          <path class="rig-heart-float" d="M206 72c0-3.8 5.2-5.2 7.2-1.4 2-3.8 7.2-2.4 7.2 1.4 0 4.4-7.2 9.2-7.2 9.2S206 76.4 206 72Z" fill="#b4c2df"/>
        </g>
        <g class="rig-scene-layer rig-scene--low-nudge">
          <g stroke="#52465d" stroke-width="4" stroke-linecap="round" fill="none">
            <path d="M86 124 Q98 117 109 117"/>
            <path d="M171 124 Q159 117 148 117"/>
          </g>
          <circle cx="101" cy="144" r="6.8" fill="#52465d"/>
          <circle cx="157" cy="144" r="6.8" fill="#52465d"/>
          <circle cx="103" cy="141.5" r="2.4" fill="#fcf9f6"/>
          <circle cx="159" cy="141.5" r="2.4" fill="#fcf9f6"/>
          <ellipse class="rig-blush-pulse" cx="82" cy="156" rx="10" ry="5" fill="#e58ca8" opacity=".55"/>
          <ellipse class="rig-blush-pulse" cx="175" cy="156" rx="10" ry="5" fill="#e58ca8" opacity=".55"/>
          <path d="M119 162 Q129 170 139 162" fill="none" stroke="#52465d" stroke-width="4.6" stroke-linecap="round"/>
          <path class="rig-sparkle rig-sparkle--a" d="M40 74 L42.5 80 L48.5 82.5 L42.5 85 L40 91 L37.5 85 L31.5 82.5 L37.5 80 Z" fill="#b4c2df"/>
        </g>
        <g class="rig-scene-layer rig-scene--low-hold">
          <path d="M90 144 Q101 132 112 144" fill="none" stroke="#52465d" stroke-width="5.2" stroke-linecap="round"/>
          <path d="M146 144 Q157 132 168 144" fill="none" stroke="#52465d" stroke-width="5.2" stroke-linecap="round"/>
          <ellipse class="rig-blush-pulse" cx="82" cy="156" rx="11" ry="5.5" fill="#e58ca8" opacity=".6"/>
          <ellipse class="rig-blush-pulse" cx="175" cy="156" rx="11" ry="5.5" fill="#e58ca8" opacity=".6"/>
          <path d="M117 161 Q129 171 141 161" fill="none" stroke="#52465d" stroke-width="4.8" stroke-linecap="round"/>
          <g class="rig-cuddle-hearts">
            <path class="rig-ch-1" d="M44 82c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S44 86.5 44 82Z" fill="#b4c2df"/>
            <path class="rig-ch-2" d="M204 70c0-4.4 6-6 8.4-1.6 2.4-4.4 8.4-2.8 8.4 1.6 0 5-8.4 10.6-8.4 10.6S204 75 204 70Z" fill="#e786a7"/>
            <path class="rig-ch-3" d="M121 44c0-3.6 5-5 7-1.4 2-3.6 7-2.2 7 1.4 0 4.2-7 8.8-7 8.8S121 48.2 121 44Z" fill="#c6afe2"/>
          </g>
        </g>`;
  }
}

function faceRigSvg(key, { includeScenes = false } = {}) {
  let idleMarkup = '';
  switch (key) {
    case 'Radiant':
      idleMarkup = `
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
        <path class="rig-sparkle rig-sparkle--b" d="M222 140 L224.5 147 L231.5 149.5 L224.5 152 L222 159 L219.5 152 L212.5 149.5 L219.5 147 Z" fill="#e991af"/>`;
      break;
    case 'Calm':
      idleMarkup = `
        <g class="rig-eyes-breath" stroke="#5e3b51" stroke-width="5.4" stroke-linecap="round" fill="none">
          <path d="M74 134 Q89 144 104 134"/>
          <path d="M153 134 Q168 144 183 134"/>
        </g>
        <path class="rig-mouth-calm" d="M116 154 Q129 164 142 154" fill="none" stroke="#5e3b51" stroke-width="4.8" stroke-linecap="round"/>
        <path class="rig-sparkle rig-sparkle--a" d="M38 72 L40.5 79 L47.5 81.5 L40.5 84 L38 91 L35.5 84 L28.5 81.5 L35.5 79 Z" fill="#c6afe2"/>
        <path class="rig-sparkle rig-sparkle--b" d="M218 68 L220 74 L226 76 L220 78 L218 84 L216 78 L210 76 L216 74 Z" fill="#a2ceb2"/>`;
      break;
    case 'Tender':
      idleMarkup = `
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
        <path class="rig-heart-float" d="M212 66c0-4 5.5-5.5 7.5-1.5 2-4 7.5-2.5 7.5 1.5 0 4.5-7.5 9.5-7.5 9.5S212 70.5 212 66Z" fill="#e786a7"/>`;
      break;
    case 'Tired':
      idleMarkup = `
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
        </g>`;
      break;
    case 'Low':
    default:
      idleMarkup = `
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
        <path class="rig-sparkle rig-sparkle--a" d="M40 74 L42.5 80 L48.5 82.5 L42.5 85 L40 91 L37.5 85 L31.5 82.5 L37.5 80 Z" fill="#b4c2df"/>`;
      break;
  }

  return `<svg class="spirit-face-svg" viewBox="0 0 256 256" aria-hidden="true">
    <g class="rig-face-idle">${idleMarkup}</g>
    ${includeScenes ? moodSceneOverlays(key) : ''}
  </svg>`;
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
  return `<div class="spirit-live-rig spirit-live-rig--${size}" data-spirit-rig="${spirit}" data-scene="idle" aria-hidden="true">
    <div class="spirit-rig-body">
      ${image(`mood/${slug}-clean`, { className: 'spirit-clean-img', eager: true, decorative: true })}
      ${faceRigSvg(spirit, { includeScenes: size === 'hero' })}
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
  const triggerLabel = safeLang === 'id'
    ? 'Ketuk atau tahan karakter pendamping suasana hati untuk melihat ekspresi'
    : 'Tap or hold the mood companion character to play expressions';
  const hint = safeLang === 'id'
    ? 'Ketuk atau tahan karakter untuk berinteraksi'
    : 'Tap or hold character to interact';

  return `<div class="mood-companion${animate ? ' is-reacting' : ''}" data-companion-mood="${cfg.key}" data-active-scene="idle">
    <div class="companion-bubble" data-companion-bubble data-default-message="${escapeHtml(cfg.message)}" role="status" aria-live="polite">
      <p>${escapeHtml(cfg.message)}</p>
    </div>
    <div class="companion-dots" aria-hidden="true"><span></span><span></span></div>
    <button type="button" class="companion-stage companion-trigger" data-action="play-companion-scene" data-companion-trigger aria-label="${escapeHtml(triggerLabel)}">
      <span class="companion-aura" aria-hidden="true"></span>
      ${renderSpiritRig(image, rigKey, { reduceMotion, size: 'hero' })}
      <div class="companion-shadow" aria-hidden="true"></div>
    </button>
    <p class="companion-hint">${escapeHtml(hint)}</p>
    <h3 class="companion-headline">${escapeHtml(headline)}</h3>
    <p class="companion-subcopy">${escapeHtml(support)}</p>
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
