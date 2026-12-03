export const CYCLE_SYNC_PHASES = ['menstrual', 'follicular', 'fertile', 'luteal'];

export function resolveSyncPhase(analysis, account, paused = false) {
  if (paused) return 'neutral';
  if (account?.goalMode === 'pregnancy') return 'pregnancy';
  const recordedPeriod = analysis?.cycle?.phaseToday === 'recorded-menstrual-day';
  if (account?.irregularMode) return recordedPeriod ? 'menstrual' : 'neutral';
  if (recordedPeriod) return 'menstrual';
  const est = analysis?.cycle?.estimatedPhase?.phase;
  return CYCLE_SYNC_PHASES.includes(est) ? est : 'neutral';
}

const SYNC_DATA = {
  menstrual: {
    en: {
      phaseLabel: 'Menstrual phase',
      energyBadge: 'Rest & restore · Low energy',
      summary: 'Your body is shedding the uterine lining and conserving energy. Warmth, iron-rich foods, and light movement help ease tension.',
      pillars: {
        nutrition: {
          headline: 'Warm, iron-replenishing nourishment',
          items: [
            'Pair iron-rich foods (lentils, spinach, lean red meat, tofu) with vitamin C like citrus or bell pepper.',
            'Favor warm broths, ginger or chamomile tea, and magnesium snacks such as pumpkin seeds.',
            'Keep steady hydration to support circulation and reduce heaviness.',
          ],
          tip: 'Gentle warm meals digest more easily than icy drinks during heavier flow days.',
        },
        movement: {
          headline: 'Restorative, low-pressure motion',
          items: [
            'Choose 15–20 minutes of gentle walking, yin yoga, or hip-opening stretches.',
            'Pause high-impact sprints or max-load lifting if cramps or fatigue feel strong.',
            'Add diaphragmatic breathing or a warm compress before bedtime.',
          ],
          tip: 'Listen to your energy cues — light movement that reduces stiffness is enough today.',
        },
        focus: {
          headline: 'Quiet reflection & light pacing',
          items: [
            'Protect extra margin in your calendar and delegate non-urgent chores.',
            'Review what worked over the past month and journal without self-judgment.',
            'Prioritize an earlier wind-down window to support deeper sleep.',
          ],
          tip: 'Low outward energy often supports intuitive clarity and calm reflection.',
        },
      },
      microAction: {
        label: '2-minute belly warmth reset',
        detail: 'Sip a cup of warm water or herbal tea while placing a warm hand over your lower belly for 6 slow breaths.',
      },
      lumiQuestion: 'How can I adjust my nutrition, gentle movement, and rest during the menstrual phase?',
    },
    id: {
      phaseLabel: 'Fase menstruasi',
      energyBadge: 'Istirahat & pulih · Energi rendah',
      summary: 'Tubuh sedang meluruhkan lapisan rahim dan menghemat energi. Kehangatan, makanan kaya zat besi, dan gerak lembut membantu meredakan tegang.',
      pillars: {
        nutrition: {
          headline: 'Asupan hangat kaya zat besi',
          items: [
            'Padukan sumber zat besi (bayam, tempe, daging tanpa lemak, kacang-kacangan) dengan vitamin C seperti jeruk atau tomat.',
            'Pilih sup hangat, teh jahe atau kamomil, serta camilan kaya magnesium seperti biji labu atau kacang almon.',
            'Jaga asupan air putih hangat agar peredaran darah dan tubuh tetap nyaman.',
          ],
          tip: 'Makanan dan minuman hangat terasa lebih ramah di perut dibanding minuman dingin saat aliran deras.',
        },
        movement: {
          headline: 'Gerak restoratif tanpa tekanan',
          items: [
            'Lakukan 15–20 menit jalan santai, peregangan punggung, atau pose yoga pembuka pinggul.',
            'Tunda latihan intensitas tinggi bila kram atau lelah terasa dominan hari ini.',
            'Tutup sore hari dengan napas perut perlahan atau kompres hangat.',
          ],
          tip: 'Ikuti sinyal tubuh — gerak ringan yang melonggarkan otot sudah sangat cukup.',
        },
        focus: {
          headline: 'Ritme tenang & refleksi lembut',
          items: [
            'Sisakan ruang jeda di jadwal harian dan tunda pekerjaan yang belum mendesak.',
            'Catat refleksi singkat bulan lalu tanpa menekan diri.',
            'Mulai rutinitas tidur 30 menit lebih awal untuk pemulihan optimal.',
          ],
          tip: 'Energi tenang di awal siklus sangat mendukung refleksi yang jernih.',
        },
      },
      microAction: {
        label: 'Reset hangat 2 menit',
        detail: 'Minum beberapa teguk air hangat sambil meletakkan telapak tangan di perut bawah selama 6 tarikan napas perlahan.',
      },
      lumiQuestion: 'Bagaimana cara menyesuaikan nutrisi, olahraga ringan, dan istirahat saat fase menstruasi?',
    },
  },
  follicular: {
    en: {
      phaseLabel: 'Follicular phase',
      energyBadge: 'Rising momentum · Curious focus',
      summary: 'Rising estrogen often brings clearer morning focus, steadier stamina, and appetite for fresh, vibrant routines.',
      pillars: {
        nutrition: {
          headline: 'Fresh, fiber-balanced vitality',
          items: [
            'Fill plates with crisp greens, steamed broccoli, berries, and sprouted or fermented foods.',
            'Combine complex carbs (oats, quinoa, brown rice) with quality protein to sustain rising output.',
            'Include flaxseeds or avocado for balanced essential fats.',
          ],
          tip: 'Light, colorful meals match this phase’s slightly faster digestive pace.',
        },
        movement: {
          headline: 'Skill-building & moderate cardio',
          items: [
            'Try brisk outdoor walks, cycling, dance classes, or progressive strength sessions.',
            'Learn a new movement drill or gradually increase reps while recovery feels crisp.',
            'Keep warm-ups thorough as joints adjust to higher tempo.',
          ],
          tip: 'This is a rewarding window to test fresh workouts or rebuild consistency.',
        },
        focus: {
          headline: 'Brainstorming & fresh starts',
          items: [
            'Tackle creative projects, planning sessions, and complex problem-solving in morning blocks.',
            'Schedule collaborative check-ins or outline goals for the weeks ahead.',
            'Guard a steady bedtime so rising drive does not erode rest.',
          ],
          tip: 'Capture new ideas early before your task list grows too crowded.',
        },
      },
      microAction: {
        label: '2-minute sunlight & intention spark',
        detail: 'Step near natural daylight, roll your shoulders back 5 times, and name the one priority you feel curious to start.',
      },
      lumiQuestion: 'How can I make the most of rising energy, nutrition, and workouts in my follicular phase?',
    },
    id: {
      phaseLabel: 'Fase folikuler',
      energyBadge: 'Energi naik · Fokus kreatif',
      summary: 'Naiknya estrogen sering membawa kejernihan pikiran, stamina yang lebih stabil, dan semangat mencoba rutinitas segar.',
      pillars: {
        nutrition: {
          headline: 'Pangan segar kaya serat & protein',
          items: [
            'Perbanyak sayuran renyah, brokoli, buah beri, dan makanan fermentasi seperti tempe atau yoghurt.',
            'Kombinasikan karbohidrat kompleks (oat, beras merah, ubi) dengan protein berkualitas.',
            'Tambahkan biji chia, biji rami, atau alpukat untuk lemak sehat seimbang.',
          ],
          tip: 'Menu segar berwarna cerah cocok mengiringi laju energi yang mulai meningkat.',
        },
        movement: {
          headline: 'Kardio moderat & latihan teknik',
          items: [
            'Nikmati jalan cepat di luar ruang, bersepeda, atau latihan kekuatan progresif.',
            'Coba variasi gerak baru selagi pemulihan otot terasa lebih cepat.',
            'Awali sesi dengan pemanasan bertahap agar sendi siap berakselerasi.',
          ],
          tip: 'Fase ini ideal untuk membangun kembali konsistensi olahraga atau target baru.',
        },
        focus: {
          headline: 'Curah gagasan & rencana baru',
          items: [
            'Gunakan jam pagi untuk tugas kreatif, perencanaan, atau belajar hal baru.',
            'Susun daftar prioritas dua minggu ke depan dan kolaborasi tim.',
            'Tetap jaga jam tidur teratur agar antusiasme tidak membuat kelelahan.',
          ],
          tip: 'Catat ide segar di pagi hari sebelum agenda lain memenuhi hari.',
        },
      },
      microAction: {
        label: 'Percikan fokus & cahaya 2 menit',
        detail: 'Hampiri cahaya pagi sejenak, putar bahu ke belakang 5 kali, lalu pilih satu target kecil yang menarik untuk dimulai.',
      },
      lumiQuestion: 'Bagaimana cara memaksimalkan nutrisi, olahraga, dan fokus saat energi naik di fase folikuler?',
    },
  },
  fertile: {
    en: {
      phaseLabel: 'Ovulatory window',
      energyBadge: 'Peak expressive energy',
      summary: 'Estrogen and LH surge near ovulation, often supporting outward confidence, communication, and peak power output.',
      pillars: {
        nutrition: {
          headline: 'Antioxidant & hydration support',
          items: [
            'Load up on colorful antioxidants (berries, leafy greens, cruciferous veg) to support hormone metabolism.',
            'Choose lighter, cooling proteins such as fish, eggs, edamame, or lentils.',
            'Add extra fluids and electrolytes around warmer days or sweaty sessions.',
          ],
          tip: 'Cruciferous veggies and fiber help keep digestion light when appetite feels lower.',
        },
        movement: {
          headline: 'Peak power or joyful social play',
          items: [
            'Channel peak output into intervals, circuit training, group sports, or challenging hikes.',
            'Balance intense efforts with a generous 5-minute cool-down stretch.',
            'Notice ankle and knee alignment during sharp pivots or heavy lifts.',
          ],
          tip: 'Protect joints with controlled landings and deliberate hydration after peak sets.',
        },
        focus: {
          headline: 'Connection, talks & presentations',
          items: [
            'Place important pitches, interviews, or candid heart-to-heart talks in this window.',
            'Share clear expectations with partners or collaborators while vocal energy flows.',
            'Reserve a calm screen-free evening to unwind after social intensity.',
          ],
          tip: 'High outward energy shines brightest when balanced by evening quiet.',
        },
      },
      microAction: {
        label: '2-minute hydration & posture check',
        detail: 'Drink a full glass of water, lengthen your spine tall for 4 breaths, and send one kind note to someone you care about.',
      },
      lumiQuestion: 'What nutrition, peak workouts, and self-care support my body well around ovulation?',
    },
    id: {
      phaseLabel: 'Masa ovulasi',
      energyBadge: 'Puncak energi ekspresif',
      summary: 'Lonjakan estrogen dan LH menjelang ovulasi sering mendukung rasa percaya diri, komunikasi hangat, dan daya fisik maksimal.',
      pillars: {
        nutrition: {
          headline: 'Antioksidan segar & ekstra hidrasi',
          items: [
            'Perbanyak sayur silangan (kale, kembang kol, brokoli) dan buah tinggi antioksidan untuk metabolisme hormon.',
            'Pilih sumber protein ringan seperti ikan, telur, edamame, atau tahu.',
            'Tambah air putih dan elektrolit alami bila aktivitas sedang padat.',
          ],
          tip: 'Serat dan sayur segar membantu tubuh tetap ringan saat nafsu makan menurun.',
        },
        movement: {
          headline: 'Daya puncak & olahraga sosial',
          items: [
            'Salurkan energi lewat latihan kekuatan menantang, interval ringan, atau olahraga bersama teman.',
            'Lengkapi sesi aktif dengan pendinginan 5 menit yang terstruktur.',
            'Jaga kontrol lutut dan pergelangan kaki saat melakukan gerakan eksplosif.',
          ],
          tip: 'Pastikan pendaratan terkontrol dan rehidrasi segera setelah berkeringat banyak.',
        },
        focus: {
          headline: 'Komunikasi, presentasi & relasi',
          items: [
            'Jadwalkan diskusi penting, presentasi, atau percakapan mendalam di jendela hari ini.',
            'Manfaatkan energi sosial untuk memperjelas rencana bersama pasangan atau tim.',
            'Sisihkan waktu tenang tanpa layar di malam hari agar pikiran tetap seimbang.',
          ],
          tip: 'Energi sosial paling terasa sehat bila diimbangi jeda istirahat malam.',
        },
      },
      microAction: {
        label: 'Cek hidrasi & postur 2 menit',
        detail: 'Minum segelas penuh air putih, tegakkan punggung selama 4 tarikan napas, lalu kirim satu pesan hangat untuk orang terdekat.',
      },
      lumiQuestion: 'Nutrisi, olahraga, dan perawatan apa yang cocok untuk mendukung tubuh di masa ovulasi?',
    },
  },
  luteal: {
    en: {
      phaseLabel: 'Luteal phase',
      energyBadge: 'Winding down · Gentle stability',
      summary: 'Progesterone takes the lead, subtly raising resting temperature and calorie needs while inviting steadier blood sugar and softer pacing.',
      pillars: {
        nutrition: {
          headline: 'Steady blood sugar & B-vitamin calm',
          items: [
            'Anchor snacks with protein, fiber, and healthy fat (apple + nut butter, hummus + roasted veggies) to steady cravings.',
            'Include slow carbs (sweet potato, oats, chickpeas) plus vitamin B6 sources like salmon, banana, or sunflower seeds.',
            'Taper late caffeine and extra salt if bloating or breast tenderness rises.',
          ],
          tip: 'Eating every 3–4 hours prevents sharp energy dips that amplify premenstrual irritability.',
        },
        movement: {
          headline: 'Controlled strength & low-impact flow',
          items: [
            'Shift toward Pilates, barre, moderate dumbbell sets, or scenic walks.',
            'Swap all-out exhaustion workouts for controlled tempo and longer rest breaks.',
            'Stretch calves, glutes, and lower back if tension accumulates late afternoon.',
          ],
          tip: 'Strength maintenance without burnout supports calmer sleep before your period.',
        },
        focus: {
          headline: 'Closing loops & protecting calm',
          items: [
            'Channel detail-oriented energy into organizing files, wrapping loose ends, and prepping meals.',
            'Trim overstuffed evening obligations and honor earlier rest cues.',
            'Use 4-7-8 breathing when sensory overload or worry feels louder.',
          ],
          tip: 'Saying no cleanly now prevents overwhelm just before menstruation.',
        },
      },
      microAction: {
        label: '2-minute steady blood-sugar pause',
        detail: 'Take 5 unhurried slow breaths and pair water with a balanced savory or protein bite before tackling the next task.',
      },
      lumiQuestion: 'How can steady nutrition, gentle exercise, and sleep support me during the luteal phase?',
    },
    id: {
      phaseLabel: 'Fase luteal',
      energyBadge: 'Melambat · Jaga kestabilan',
      summary: 'Progesteron mendominasi sehingga suhu dasar dan kebutuhan kalori naik tipis; tubuh sangat terbantu oleh gula darah stabil dan ritme lebih kalem.',
      pillars: {
        nutrition: {
          headline: 'Gula darah stabil & vitamin B6',
          items: [
            'Padukan karbohidrat kompleks (ubi jalar, oat, kacang arab) dengan protein dan lemak sehat agar craving tidak memicu lemas.',
            'Tambahkan sumber vitamin B6 & magnesium seperti pisang, alpukat, ikan, atau biji bunga matahari.',
            'Kurangi kafein sore dan garam berlebih bila perut kembung atau payudara terasa sensitif.',
          ],
          tip: 'Makan teratur tiap 3–4 jam membantu mencegah lonjakan mood dan rasa lelah mendadak.',
        },
        movement: {
          headline: 'Kekuatan terkontrol & low-impact',
          items: [
            'Pilih pilates, jalan sore santai, atau latihan beban intensitas sedang dengan jeda istirahat lebih panjang.',
            'Hindari memaksakan kelelahan ekstrem menjelang hari haid.',
            'Renggangkan punggung bawah dan pinggul jika tubuh terasa kaku.',
          ],
          tip: 'Gerak terukur tanpa overtraining membantu kualitas tidur tetap nyenyak.',
        },
        focus: {
          headline: 'Merapikan tugas & jaga ketenangan',
          items: [
            'Gunakan ketelitian alami fase ini untuk menyelesaikan detail kecil dan persiapan mingguan.',
            'Saring komitmen malam agar ruang istirahat pribadi tetap terjaga.',
            'Gunakan teknik napas 4-7-8 bila rangsangan sekitar terasa melelahkan.',
          ],
          tip: 'Menjaga batas jadwal di fase luteal membantu mencegah kelelahan pramenstruasi.',
        },
      },
      microAction: {
        label: 'Jeda stabil 2 menit',
        detail: 'Tarik 5 napas pelan dan siapkan segelas air bersama camilan berprotein seimbang sebelum lanjut beraktivitas.',
      },
      lumiQuestion: 'Bagaimana nutrisi seimbang, olahraga ringan, dan tidur bisa membantu keluhan di fase luteal?',
    },
  },
  pregnancy: {
    en: {
      phaseLabel: 'Pregnancy rhythm',
      energyBadge: 'Gentle nourishment & pacing',
      summary: 'Daily cues center on hydration, micronutrient-dense meals, safe clinician-cleared movement, and restful pacing.',
      pillars: {
        nutrition: {
          headline: 'Frequent, nutrient-dense small meals',
          items: [
            'Keep balanced small bites handy to steady nausea and energy across the day.',
            'Emphasize folate-rich greens, protein, calcium, and omega-3 food sources.',
            'Sip water consistently alongside meals and rest breaks.',
          ],
          tip: 'Follow your prenatal clinician’s supplement and dietary safety plan.',
        },
        movement: {
          headline: 'Low-impact mobility & posture comfort',
          items: [
            'Opt for gentle daily walks, pelvic floor relaxation, or prenatal stretches as cleared by your clinician.',
            'Modify supine or straining core poses with supportive pillows.',
            'Pause promptly if dizziness, shortness of breath, or discomfort appears.',
          ],
          tip: 'Steady gentle circulation beats intensity every single week.',
        },
        focus: {
          headline: 'Rest cues & visit preparation',
          items: [
            'Break tasks into lighter chunks and build short afternoon pauses.',
            'Jot questions for your next prenatal visit directly in your checklist or journal.',
            'Wind down with calming evening breathing for restorative sleep.',
          ],
          tip: 'Use the Pregnancy checklist tab whenever you want weekly visit milestones.',
        },
      },
      microAction: {
        label: '2-minute comfort & hydration pause',
        detail: 'Sip cool or warm water comfortably supported by cushions and relax your jaw and shoulders for 5 slow breaths.',
      },
      lumiQuestion: 'How can I build safe everyday habits for hydration, rest, and prenatal visit prep?',
    },
    id: {
      phaseLabel: 'Ritme kehamilan',
      energyBadge: 'Nutrisi lembut & ritme tenang',
      summary: 'Fokus harian berpusat pada kecukupan cairan, porsi makan bergizi seimbang, gerak aman sesuai anjuran dokter, dan jeda istirahat.',
      pillars: {
        nutrition: {
          headline: 'Porsi kecil sering & kaya mikronutrien',
          items: [
            'Siapkan camilan sehat porsi kecil untuk menjaga energi dan meredakan mual.',
            'Utamakan sayuran hijau kaya folat, protein matang sempurna, kalsium, dan omega-3.',
            'Penuhi cairan harian secara bertahap sepanjang hari.',
          ],
          tip: 'Selalu ikuti anjuran suplemen dan panduan diet dari dokter atau bidan Anda.',
        },
        movement: {
          headline: 'Mobilitas ringan & kenyamanan postur',
          items: [
            'Pilih jalan kaki santai atau peregangan prenatal ringan bila diizinkan tenaga kesehatan.',
            'Gunakan bantal penopang agar punggung dan pinggul tetap nyaman.',
            'Segera berhenti berlatih bila muncul pusing, sesak, atau nyeri tidak biasa.',
          ],
          tip: 'Sirkulasi ringan yang konsisten jauh lebih nyaman daripada latihan berat.',
        },
        focus: {
          headline: 'Jeda istirahat & persiapan kontrol',
          items: [
            'Bagi aktivitas berat menjadi langkah kecil dengan jeda duduk di sela-sela.',
            'Catat pertanyaan untuk kontrol kehamilan berikutnya langsung di jurnal.',
            'Tutup malam dengan napas tenang agar tidur terasa lebih nyenyak.',
          ],
          tip: 'Gunakan halaman Daftar periksa kehamilan untuk memantau agenda mingguan.',
        },
      },
      microAction: {
        label: 'Jeda nyaman & hidrasi 2 menit',
        detail: 'Minum air putih secukupnya dengan posisi sandaran nyaman, lalu lemaskan bahu dan rahang selama 5 napas lambat.',
      },
      lumiQuestion: 'Kebiasaan harian aman apa yang mendukung hidrasi, istirahat, dan persiapan kontrol kehamilan?',
    },
  },
  neutral: {
    en: {
      phaseLabel: 'Everyday baseline rhythm',
      energyBadge: 'Steady daily foundation',
      summary: 'Even without cycle countdowns, tuning into hydration, balanced meals, comfortable movement, and sleep builds a reliable wellness baseline.',
      pillars: {
        nutrition: {
          headline: 'Balanced plate & steady hydration',
          items: [
            'Build meals around fiber, colorful produce, and a clear protein source for steady focus.',
            'Drink a glass of water first thing in the morning and alongside meals.',
            'Observe how different snacks affect afternoon alertness in your daily check-in.',
          ],
          tip: 'Consistency across small meals helps stabilize energy regardless of cycle regularity.',
        },
        movement: {
          headline: 'Mood-matching daily movement',
          items: [
            'Match activity to your morning energy rating: gentle stretching on low days, brisk walks on high days.',
            'Take short 5-minute mobility breaks between long seated blocks.',
            'Keep strength or aerobic goals adaptable instead of all-or-nothing.',
          ],
          tip: 'Logging symptoms and energy beside workouts helps you spot personal patterns faster.',
        },
        focus: {
          headline: 'Mindful check-ins & sleep anchor',
          items: [
            'Anchor sleep and wake windows within roughly 30 minutes each day.',
            'Take one brief midday pause to notice mood and stress levels honestly.',
            'Write short reflections whenever something shifts your rhythm.',
          ],
          tip: 'Your logged check-ins gradually reveal helpful personal trends in Insights.',
        },
      },
      microAction: {
        label: '2-minute mindful check-in breath',
        detail: 'Roll your shoulders down, take 4 calm breaths, and sip water before naming one gentle goal for today.',
      },
      lumiQuestion: 'How do daily sleep, nutrition, and movement habits shape a steady wellness rhythm?',
    },
    id: {
      phaseLabel: 'Ritme dasar harian',
      energyBadge: 'Fondasi seimbang setiap hari',
      summary: 'Meskipun tanpa hitung mundur siklus, memperhatikan hidrasi, makan seimbang, gerak nyaman, dan tidur teratur membentuk ritme kesehatan yang stabil.',
      pillars: {
        nutrition: {
          headline: 'Piring seimbang & hidrasi teratur',
          items: [
            'Isi piring dengan serat, sayur buah berwarna, dan protein cukup agar fokus terjaga.',
            'Biasakan minum segelas air putih setelah bangun tidur dan di sela aktivitas.',
            'Perhatikan pengaruh camilan tertentu terhadap energi sore hari saat check-in.',
          ],
          tip: 'Jadwal makan teratur membantu menstabilkan energi meski pola haid beragam.',
        },
        movement: {
          headline: 'Gerak sesuai skor energi hari ini',
          items: [
            'Sesuaikan latihan dengan tingkat energi: peregangan ringan saat lelah, jalan cepat saat bugar.',
            'Ambil jeda gerak 5 menit di sela waktu duduk terlalu lama.',
            'Buat target olahraga fleksibel sesuai kondisi harian tubuh.',
          ],
          tip: 'Mencatat gejala dan energi membantu Anda mengenali pola pribadi lebih cepat.',
        },
        focus: {
          headline: 'Check-in sadar & jam tidur konsisten',
          items: [
            'Jaga jam tidur dan bangun tetap konsisten dalam rentang sekitar 30 menit.',
            'Ambil jeda singkat di tengah hari untuk mengenali suasana hati dan tingkat stres.',
            'Tulis catatan singkat kapan pun ada perubahan ritme yang terasa berarti.',
          ],
          tip: 'Catatan check-in Anda perlahan akan membentuk wawasan pola yang akurat.',
        },
      },
      microAction: {
        label: 'Napas check-in sadar 2 menit',
        detail: 'Turunkan bahu dengan santai, tarik 4 napas tenang, lalu minum air sebelum memilih satu target ringan hari ini.',
      },
      lumiQuestion: 'Bagaimana kebiasaan tidur, nutrisi, dan gerak membantu menjaga ritme kesehatan harian yang stabil?',
    },
  },
};

const PILLAR_META = {
  nutrition: { id: 'nutrition', icon: 'spark', tone: 'peach', labelEn: 'Nutrition', labelId: 'Nutrisi' },
  movement: { id: 'movement', icon: 'cycle', tone: 'sage', labelEn: 'Movement', labelId: 'Olahraga' },
  focus: { id: 'focus', icon: 'insights', tone: 'lavender', labelEn: 'Energy & Focus', labelId: 'Fokus & Energi' },
};

const DISCLAIMER = {
  en: 'General wellness inspiration only — adapt meals and movement to what feels comfortable or recommended by your clinician.',
  id: 'Panduan kebugaran umum — sesuaikan pilihan makan dan olahraga dengan kenyamanan tubuh serta saran dokter Anda.',
};

export function getCycleSyncPlan(phaseKey, lang = 'en') {
  const safeKey = Object.hasOwn(SYNC_DATA, phaseKey) ? phaseKey : 'neutral';
  const safeLang = lang === 'id' ? 'id' : 'en';
  const raw = SYNC_DATA[safeKey][safeLang];
  const pillars = {};
  for (const id of ['nutrition', 'movement', 'focus']) {
    const meta = PILLAR_META[id];
    const p = raw.pillars[id];
    pillars[id] = {
      id,
      label: safeLang === 'id' ? meta.labelId : meta.labelEn,
      icon: meta.icon,
      tone: meta.tone,
      headline: p.headline,
      items: p.items,
      tip: p.tip,
    };
  }
  return {
    key: safeKey,
    phaseLabel: raw.phaseLabel,
    energyBadge: raw.energyBadge,
    summary: raw.summary,
    pillars,
    microAction: raw.microAction,
    lumiQuestion: raw.lumiQuestion,
    disclaimer: DISCLAIMER[safeLang],
  };
}
