import { escapeHtml, icon, link } from './components.js';
import { t } from './i18n.js';
import { moodAssetSlug } from './mood-companion.js';

export function buildWrappedSlides(state, lang = 'en') {
  const analysis = state?.analysis ?? {};
  const cycle = analysis.cycle ?? {};
  const wellness = analysis.wellness ?? {};
  const moods = [...(wellness.moodCounts ?? [])].sort((a, b) => b.days - a.days);
  const topMood = moods[0] ?? null;
  const totalMoodDays = moods.reduce((sum, item) => sum + item.days, 0);
  const topSlug = topMood ? (moodAssetSlug(topMood.name) || 'calm') : 'calm';

  const energyAvg = wellness.energy?.average;
  const sleepMin = wellness.sleepMinutes;
  const sleepHours = sleepMin?.count ? (sleepMin.average / 60).toFixed(1) : null;

  const consistencyLabel = cycle.consistency?.label ? t(cycle.consistency.label, lang) : '';
  const medianStr = cycle.medianDays != null
    ? (lang === 'id' ? `${Math.round(cycle.medianDays)} hari` : `${Math.round(cycle.medianDays)} days`)
    : t('Building baseline', lang);

  const gentleNote = (() => {
    if (topMood?.name === 'Tired' || topMood?.name === 'Low') {
      return lang === 'id'
        ? 'Tubuhmu banyak memberi sinyal butuh jeda lembut bulan ini. Menghargai ritme pelan adalah bagian penting dari merawat diri.'
        : 'Your logs reflect a month that asked for extra softness and rest. Honoring a slower pace is meaningful self-care.';
    }
    if (topMood?.name === 'Radiant') {
      return lang === 'id'
        ? 'Banyak hari terasa cerah dan berenergi. Simpan catatan ini sebagai referensi alami tentang hal-hal yang mendukung ritmemu.'
        : 'Many of your days carried bright energy. Keep noticing which sleep and cycle rhythms support that steadiness.';
    }
    return lang === 'id'
      ? 'Setiap catatan singkat membantumu mengenal pola tubuh tanpa tekanan. Lumi selalu siap mendiskusikan polamu kapan saja.'
      : 'Every small check-in builds a clearer picture of your own rhythm without pressure. Lumi is here whenever you want to reflect.';
  })();

  const hasData = Boolean(
    cycle.loggedPeriods || wellness.moodDays || wellness.symptomCount || sleepMin?.count,
  );
  if (!hasData) return [];

  return [
    {
      id: 'rhythm',
      tone: 'berry',
      kicker: t('Monthly rhythm', lang),
      title: medianStr,
      subtitle: cycle.medianDays != null
        ? (consistencyLabel || t('Median cycle length', lang))
        : (lang === 'id' ? `${cycle.loggedPeriods ?? 0} periode tercatat sejauh ini` : `${cycle.loggedPeriods ?? 0} periods logged so far`),
      detail: cycle.intervals?.length
        ? (lang === 'id'
          ? `Dihitung dari ${cycle.intervals.length} interval siklus nyata yang tersimpan.`
          : `Calculated strictly from ${cycle.intervals.length} recorded cycle intervals.`)
        : (lang === 'id'
          ? 'Catat periode berikutnya untuk membuka ringkasan konsistensi siklus.'
          : 'Log upcoming periods to unlock cycle consistency comparisons.'),
      asset: 'cycle/follicular',
    },
    {
      id: 'mood',
      tone: topSlug,
      kicker: t('Dominant mood color', lang),
      title: topMood ? t(topMood.name, lang) : t('Not logged', lang),
      subtitle: topMood
        ? (lang === 'id'
          ? `${topMood.days} dari ${totalMoodDays} hari check-in bulan ini`
          : `${topMood.days} of ${totalMoodDays} check-in days in the last 30 days`)
        : (lang === 'id' ? 'Belum ada check-in suasana hati 30 hari ini' : 'No mood check-ins in the last 30 days'),
      bars: moods.slice(0, 4).map(m => ({
        name: t(m.name, lang),
        slug: moodAssetSlug(m.name) || 'calm',
        pct: totalMoodDays ? Math.round((m.days / totalMoodDays) * 100) : 0,
      })),
      asset: `mood/${topSlug}`,
    },
    {
      id: 'energy-sleep',
      tone: 'sage',
      kicker: t('Energy & sleep balance', lang),
      title: sleepHours
        ? (lang === 'id' ? `${sleepHours} jam / malam` : `${sleepHours} h / night`)
        : (energyAvg != null ? `${energyAvg.toFixed(1)} / 5 ${t('Energy', lang)}` : t('Not logged', lang)),
      subtitle: [
        energyAvg != null ? `${t('Average energy', lang)}: ${energyAvg.toFixed(1)}/5` : '',
        sleepMin?.count ? (lang === 'id' ? `${sleepMin.count} malam tercatat` : `${sleepMin.count} nights logged`) : '',
      ].filter(Boolean).join(' · ') || (lang === 'id' ? 'Catat tidur atau energi untuk melihat keseimbangan.' : 'Log sleep or energy to track balance.'),
      detail: wellness.symptomCount
        ? (lang === 'id'
          ? `Bersama ${wellness.symptomCount} catatan gejala fisik di jendela 30 hari ini.`
          : `Alongside ${wellness.symptomCount} logged physical symptom entries in this 30-day window.`)
        : (lang === 'id' ? 'Belum ada gejala fisik tercatat pada periode ini.' : 'No symptom entries logged during this window.'),
      asset: 'editorial/today-sleep',
    },
    {
      id: 'reflection',
      tone: 'lilac',
      kicker: t('Lumi reflection', lang),
      title: lang === 'id' ? 'Terima kasih sudah menyapa tubuhmu' : 'Thank you for checking in with yourself',
      subtitle: gentleNote,
      detail: lang === 'id'
        ? 'Ringkasan hanya merangkum statistik terhitung di perangkatmu, tanpa isi jurnal pribadi.'
        : 'Compiled strictly from your saved metrics on this device — private journal text is excluded.',
      asset: 'care/lumi',
    },
  ];
}

export function renderWrappedEntryCard(state, lang = 'en') {
  const slides = buildWrappedSlides(state, lang);
  if (!slides.length) return '';
  return `<button type="button" class="surface wrapped-entry-card" data-action="open-wrapped">
    <span class="wrapped-entry-glow" aria-hidden="true">${icon('spark')}</span>
    <span class="wrapped-entry-copy">
      <span class="wrapped-entry-kicker">${escapeHtml(t('Lunar Wrapped · Last 30 days', lang))}</span>
      <strong>${escapeHtml(t('Open your monthly story summary', lang))}</strong>
      <span>${escapeHtml(t('4 visual cards from your real logs', lang))}</span>
    </span>
    <span class="wrapped-entry-arrow" aria-hidden="true">${icon('chevron')}</span>
  </button>`;
}

export function renderWrappedModal(image, state, slideIndex = 0, lang = 'en') {
  const slides = buildWrappedSlides(state, lang);
  if (!slides.length) return '';
  const idx = Math.max(0, Math.min(slides.length - 1, Number(slideIndex) || 0));
  const slide = slides[idx];

  const barsMarkup = slide.bars?.length
    ? `<ul class="wrapped-bars">${slide.bars.map(b => `<li>
        <span>${escapeHtml(b.name)}</span>
        <span class="wrapped-bar-track"><span class="wrapped-bar-fill" data-mood-tone="${b.slug}" style="width:${Math.max(8, b.pct)}%"></span></span>
        <strong>${b.pct}%</strong>
      </li>`).join('')}</ul>`
    : '';

  return `<div class="wrapped-deck" data-wrapped-slide="${idx}" data-tone="${slide.tone}">
    <div class="wrapped-progress" aria-label="${escapeHtml(t('Story progress', lang))}">
      ${slides.map((s, i) => `<button type="button" class="wrapped-progress-seg" data-wrapped-goto="${i}" aria-current="${i === idx}" aria-label="${escapeHtml(`${t('Slide', lang)} ${i + 1}: ${s.kicker}`)}"></button>`).join('')}
    </div>
    <div class="wrapped-top-row">
      <span class="wrapped-kicker">${escapeHtml(slide.kicker)}</span>
      <button type="button" class="icon-button wrapped-close" data-action="close-dialog" aria-label="${escapeHtml(t('Close', lang))}">${icon('close')}</button>
    </div>
    <div class="wrapped-body">
      <div class="wrapped-art">${image(slide.asset, { eager: true, decorative: true })}</div>
      <h2 id="dialog-title">${escapeHtml(slide.title)}</h2>
      <p class="wrapped-subtitle">${escapeHtml(slide.subtitle)}</p>
      ${barsMarkup}
      ${slide.detail ? `<p class="wrapped-detail">${escapeHtml(slide.detail)}</p>` : ''}
    </div>
    <div class="wrapped-footer">
      <button type="button" class="action secondary" data-wrapped-nav="-1" ${idx === 0 ? 'disabled' : ''}>${icon('chevronBack')}<span>${escapeHtml(t('Previous', lang))}</span></button>
      ${idx < slides.length - 1
        ? `<button type="button" class="action primary" data-wrapped-nav="1"><span>${escapeHtml(t('Next', lang))}</span>${icon('chevron')}</button>`
        : link('companion?prompt=insights-mood', t('Reflect with Lumi', lang), { glyph: 'spark' })}
    </div>
  </div>`;
}
