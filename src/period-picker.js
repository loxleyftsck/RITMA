import { escapeHtml, icon } from './components.js';
import { t } from './i18n.js';

const DAY_MS = 86_400_000;
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

const monthTitleFmt = {
  en: new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
};
const pillDateFmt = {
  en: new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
};
const shortDayFmt = {
  en: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
};

export function toDayNumber(iso) {
  if (typeof iso !== 'string' || !ISO_RE.test(iso)) return null;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.floor(ms / DAY_MS) : null;
}

export function addDaysIso(iso, delta) {
  const day = toDayNumber(iso);
  if (day === null) return iso;
  return new Date((day + delta) * DAY_MS).toISOString().slice(0, 10);
}

function formatIso(iso, map, lang = 'en') {
  if (!ISO_RE.test(String(iso ?? ''))) return '';
  return (lang === 'id' ? map.id : map.en).format(new Date(`${iso}T00:00:00Z`));
}

export function formatShortRange(from, to, lang = 'en') {
  if (!ISO_RE.test(from) || !ISO_RE.test(to)) return '';
  const fromUtc = new Date(`${from}T00:00:00Z`);
  const toUtc = new Date(`${to}T00:00:00Z`);
  if (fromUtc.getUTCFullYear() === toUtc.getUTCFullYear() && fromUtc.getUTCMonth() === toUtc.getUTCMonth()) {
    const dayStart = fromUtc.getUTCDate();
    const dayEnd = toUtc.getUTCDate();
    if (lang === 'id') {
      const monthName = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(toUtc);
      return `${dayStart}–${dayEnd} ${monthName}`;
    }
    const monthName = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(toUtc);
    return `${monthName} ${dayStart}–${dayEnd}`;
  }
  return `${formatIso(from, shortDayFmt, lang)} – ${formatIso(to, shortDayFmt, lang)}`;
}

/**
 * Projects up to `monthsAhead` cycle windows forward using the median cycle interval.
 * Index 0 is the exact backend estimate; indices 1+ are multi-month calendar projections.
 */
export function projectCycleForecasts(analysis, monthsAhead = 3) {
  const next = analysis?.cycle?.next;
  const median = Number(analysis?.cycle?.medianDays || next?.cycleLengthUsed);
  if (next?.status !== 'estimated' || !ISO_RE.test(next.from) || !ISO_RE.test(next.to)) {
    return { periodWindows: [], fertileWindows: [] };
  }
  const step = Math.round(median);
  if (!Number.isFinite(step) || step < 18 || step > 90) {
    return {
      periodWindows: [{ from: next.from, to: next.to, date: next.date ?? next.from, projected: false }],
      fertileWindows: analysis?.cycle?.estimatedPhase?.fertileWindow
        ? [{ ...analysis.cycle.estimatedPhase.fertileWindow, projected: false }]
        : [],
    };
  }
  const count = Math.max(1, Math.min(6, Number(monthsAhead) || 3));
  const periodWindows = [];
  const fertileWindows = [];
  const baseFertile = analysis?.cycle?.estimatedPhase?.fertileWindow;
  for (let i = 0; i < count; i++) {
    const offset = i * step;
    periodWindows.push({
      from: addDaysIso(next.from, offset),
      to: addDaysIso(next.to, offset),
      date: addDaysIso(next.date ?? next.from, offset),
      projected: i > 0,
    });
    if (baseFertile && ISO_RE.test(baseFertile.from) && ISO_RE.test(baseFertile.to)) {
      fertileWindows.push({
        from: addDaysIso(baseFertile.from, offset),
        to: addDaysIso(baseFertile.to, offset),
        ovulationDay: ISO_RE.test(baseFertile.ovulationDay) ? addDaysIso(baseFertile.ovulationDay, offset) : undefined,
        projected: i > 0,
      });
    }
  }
  return { periodWindows, fertileWindows };
}

function computeEffectiveStep({ start, previous = '', cycles = [], analysis = null }) {
  const existingMedian = Number(analysis?.cycle?.medianDays);
  const starts = [...new Set([
    ...cycles.filter(c => c?.start && c.start !== previous).map(c => c.start),
    ...(ISO_RE.test(start) ? [start] : []),
  ])].sort();
  if (starts.length >= 3) {
    const intervals = [];
    for (let i = 1; i < starts.length; i++) {
      const a = toDayNumber(starts[i - 1]);
      const b = toDayNumber(starts[i]);
      if (a !== null && b !== null && b - a >= 18 && b - a <= 90) intervals.push(b - a);
    }
    const recent = intervals.slice(-7).sort((a, b) => a - b);
    if (recent.length >= 2) {
      const mid = Math.floor(recent.length / 2);
      const med = recent.length % 2 ? recent[mid] : Math.round((recent[mid - 1] + recent[mid]) / 2);
      if (med >= 18 && med <= 90) return med;
    }
  }
  if (Number.isFinite(existingMedian) && existingMedian >= 18 && existingMedian <= 90) {
    return Math.round(existingMedian);
  }
  return null;
}

/**
 * Computes an instant live preview of the next period window when the user edits dates.
 */
export function previewNextEstimate({ start, end, ongoing, previous = '', cycles = [], analysis = null }) {
  if (ongoing || !end) return { status: 'ongoing' };
  if (analysis?.hormonalNoBleed || analysis?.irregularMode) return { status: 'paused' };
  const step = computeEffectiveStep({ start, previous, cycles, analysis });
  if (!step || !ISO_RE.test(start)) return { status: 'building' };
  const center = addDaysIso(start, step);
  return {
    status: 'estimated',
    date: center,
    from: addDaysIso(center, -2),
    to: addDaysIso(center, 2),
  };
}

function buildMonthSlots(year, month) {
  const firstUtc = new Date(Date.UTC(year, month, 1));
  const leadingBlanks = (firstUtc.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const slots = [];
  for (let i = 0; i < leadingBlanks; i++) slots.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    slots.push({
      day,
      date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    });
  }
  return slots;
}

export function renderPeriodPickerMarkup({
  start,
  end = '',
  ongoing = false,
  selecting = 'end',
  viewYear,
  viewMonth,
  today,
  cycles = [],
  analysis = null,
  record = null,
  lang = 'en',
}) {
  const yesterday = addDaysIso(today, -1);
  const startDay = toDayNumber(start);
  const endDay = !ongoing && end ? toDayNumber(end) : null;
  const durationDays = startDay !== null && endDay !== null && endDay >= startDay ? (endDay - startDay + 1) : null;
  const durationLabel = ongoing
    ? t('Open', lang)
    : durationDays !== null
      ? (lang === 'id' ? `${durationDays} hari` : `${durationDays} ${durationDays === 1 ? 'day' : 'days'}`)
      : '—';

  const startLabel = formatIso(start, pillDateFmt, lang);
  const endLabel = ongoing
    ? t('Ongoing', lang)
    : end
      ? formatIso(end, pillDateFmt, lang)
      : t('Ongoing', lang);

  const monthTitle = (lang === 'id' ? monthTitleFmt.id : monthTitleFmt.en).format(new Date(Date.UTC(viewYear, viewMonth, 1)));
  const [todayY, todayM] = today.split('-').map(Number);
  const canGoNext = viewYear < todayY || (viewYear === todayY && viewMonth < todayM - 1);
  const weekdays = lang === 'id'
    ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const otherLoggedDay = date => cycles.some(c => {
    if (!c?.start || c.start === record?.start) return false;
    const closedEnd = c.end && c.source !== 'start-only' ? c.end : c.start;
    return c.start <= date && date <= closedEnd;
  });

  const slots = buildMonthSlots(viewYear, viewMonth);
  const dayButtons = slots.map(slot => {
    if (!slot) return '<span class="period-cal-blank" aria-hidden="true"></span>';
    const { day, date } = slot;
    const isFuture = date > today;
    const hasClosedRange = !ongoing && Boolean(end) && end >= start;
    const isSingle = date === start && (!hasClosedRange || end === start);
    const isStart = hasClosedRange && end > start && date === start;
    const isEnd = hasClosedRange && end > start && date === end;
    const isInRange = hasClosedRange && date > start && date < end;
    const isToday = date === today;
    const isExisting = !isSingle && !isStart && !isEnd && !isInRange && otherLoggedDay(date);
    const classes = [
      'period-cal-day',
      isSingle ? 'is-single' : '',
      isStart ? 'is-start' : '',
      isEnd ? 'is-end' : '',
      isInRange ? 'is-in-range' : '',
      isToday ? 'is-today' : '',
      isExisting ? 'is-existing' : '',
    ].filter(Boolean).join(' ');
    const ariaSelected = isSingle || isStart || isEnd || isInRange;
    return `<button type="button" class="${classes}" data-period-day="${date}" aria-pressed="${ariaSelected}" ${isToday ? 'aria-current="date"' : ''} ${isFuture ? 'disabled' : ''} aria-label="${escapeHtml(`${day} ${monthTitle}`)}"><span>${day}</span></button>`;
  }).join('');

  const nextPreview = previewNextEstimate({
    start,
    end: ongoing ? '' : (end || start),
    ongoing,
    previous: record?.start ?? '',
    cycles,
    analysis,
  });
  let noteText = '';
  if (nextPreview.status === 'estimated') {
    noteText = `${t('Next estimate automatically adjusts to', lang)} ${formatShortRange(nextPreview.from, nextPreview.to, lang)}.`;
  } else if (nextPreview.status === 'ongoing') {
    noteText = t('Next estimate will update once this period ends.', lang);
  } else if (nextPreview.status === 'paused') {
    noteText = t('Estimates adjust automatically whenever you log a period.', lang);
  } else {
    noteText = t('Log a few cycles to unlock automatic period forecasts.', lang);
  }

  return `<form data-form="period" class="period-sheet-form">
    <div class="period-sheet-handle" aria-hidden="true"><span></span></div>
    <div class="period-sheet-head">
      <h2 id="dialog-title">${escapeHtml(t(record ? 'Edit a period' : 'Log a period', lang))}</h2>
      <button type="button" class="icon-button period-sheet-close" data-action="close-dialog" aria-label="${escapeHtml(t('Close', lang))}">${icon('close')}</button>
    </div>
    <p class="form-error" role="alert"></p>
    <input type="hidden" name="previous" value="${escapeHtml(record?.start ?? '')}">
    <input type="hidden" name="start" value="${escapeHtml(start)}">
    <input type="hidden" name="end" value="${escapeHtml(ongoing ? '' : (end ?? ''))}">
    <div class="period-range-summary">
      <button type="button" class="period-range-pill" data-period-field="start" aria-pressed="${selecting === 'start'}">
        <span class="period-range-label">${escapeHtml(t('Start', lang))}</span>
        <strong>${escapeHtml(startLabel)}</strong>
      </button>
      <span class="period-range-arrow" aria-hidden="true">→</span>
      <button type="button" class="period-range-pill" data-period-field="end" aria-pressed="${!ongoing && selecting === 'end'}">
        <span class="period-range-label">${escapeHtml(t('End', lang))}</span>
        <strong>${escapeHtml(endLabel)}</strong>
      </button>
      <span class="period-duration-pill">${escapeHtml(durationLabel)}</span>
    </div>
    <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Start', lang))}">
      <button type="button" class="period-chip" data-period-quick="today" aria-pressed="${start === today}">${escapeHtml(t('Today', lang))}</button>
      <button type="button" class="period-chip" data-period-quick="yesterday" aria-pressed="${start === yesterday}">${escapeHtml(t('Yesterday', lang))}</button>
      <button type="button" class="period-chip" data-period-quick="ongoing" aria-pressed="${Boolean(ongoing)}">${escapeHtml(t('Ongoing', lang))}</button>
    </div>
    <div class="period-mini-cal">
      <div class="period-cal-nav">
        <button type="button" class="icon-button" data-period-nav="-1" aria-label="${escapeHtml(t('Previous month', lang))}">${icon('chevronBack')}</button>
        <strong>${escapeHtml(monthTitle)}</strong>
        <button type="button" class="icon-button" data-period-nav="1" ${canGoNext ? '' : 'disabled'} aria-label="${escapeHtml(t('Next month', lang))}">${icon('chevron')}</button>
      </div>
      <div class="period-cal-weekdays" aria-hidden="true">${weekdays.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="period-cal-grid" role="group" aria-label="${escapeHtml(monthTitle)}">${dayButtons}</div>
    </div>
    <p class="period-adaptive-note">${escapeHtml(noteText)}</p>
    <div class="period-sheet-footer">
      <button class="action primary period-save-btn" type="submit">${escapeHtml(t('Save period', lang))}</button>
      ${record ? `<button type="button" class="action text period-remove-btn" data-action="remove-period">${escapeHtml(t('Remove period', lang))}</button>` : ''}
    </div>
  </form>`;
}
