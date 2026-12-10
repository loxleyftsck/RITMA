import { escapeHtml, icon } from './components.js';
import { t } from './i18n.js';
import { addDaysIso, toDayNumber } from './period-picker.js';

const SLEEP_PRESETS = [
  { minutes: 360, labelEn: '6h', labelId: '6j' },
  { minutes: 420, labelEn: '7h', labelId: '7j' },
  { minutes: 450, labelEn: '7.5h', labelId: '7,5j' },
  { minutes: 480, labelEn: '8h', labelId: '8j' },
  { minutes: 540, labelEn: '9h', labelId: '9j' },
];

const SLEEP_QUALITIES = [
  { value: 'Restful', iconName: 'spark', label: 'Restful' },
  { value: 'Mixed', iconName: 'sleep-stars', label: 'Mixed' },
  { value: 'Poor', iconName: 'alert', label: 'Poor' },
];

const FLOW_LEVELS = [
  { value: 'Spotting', drops: 1 },
  { value: 'Light', drops: 2 },
  { value: 'Medium', drops: 3 },
  { value: 'Heavy', drops: 4 },
];

const MUCUS_TYPES = ['Dry', 'Sticky', 'Creamy', 'Watery', 'Egg-white'];
const LH_LEVELS = ['Negative', 'High', 'Peak'];

const weekdayFmt = {
  en: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }),
  id: new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: 'UTC' }),
};

function renderQuickDateStrip(selectedDate, today, attrName, lang = 'en') {
  const effectiveToday = selectedDate > today ? selectedDate : today;
  const dates = Array.from({ length: 7 }, (_, i) => addDaysIso(effectiveToday, i - 6));
  const list = dates.includes(selectedDate) ? dates : [selectedDate, ...dates.slice(1)];
  const wd = lang === 'id' ? weekdayFmt.id : weekdayFmt.en;
  return `<div class="sheet-date-strip" role="group" aria-label="${escapeHtml(t('Date', lang))}">
    ${list.map(d => {
      const active = d === selectedDate;
      const dt = new Date(`${d}T00:00:00Z`);
      const label = d === today ? t('Today', lang) : wd.format(dt);
      const dayNum = dt.getUTCDate();
      return `<button type="button" class="sheet-date-chip" ${attrName}="${d}" aria-pressed="${active}" ${d === today ? 'aria-current="date"' : ''}>
        <span>${escapeHtml(label)}</span><strong>${dayNum}</strong>
      </button>`;
    }).join('')}
  </div>`;
}

export function clampSleepMinutes(total) {
  const num = Number(total);
  if (!Number.isFinite(num)) return 450;
  return Math.max(0, Math.min(1440, Math.round(num / 15) * 15));
}

export function formatSleepDuration(totalMinutes, lang = 'en') {
  const safe = Math.max(0, Math.min(1440, Math.round(Number(totalMinutes) || 0)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return lang === 'id' ? `${h}j ${m}m` : `${h} h ${m} min`;
}

export function clampBbt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const clamped = Math.max(34, Math.min(42, num));
  return Math.round(clamped * 100) / 100;
}

export function renderSleepSheetMarkup({
  date,
  minutes = 450,
  quality = 'Restful',
  today,
  lang = 'en',
}) {
  const safeMinutes = Math.max(0, Math.min(1440, Math.round(Number(minutes) || 0)));
  const hours = Math.floor(safeMinutes / 60);
  const remMins = safeMinutes % 60;
  const safeQuality = ['Restful', 'Mixed', 'Poor'].includes(quality) ? quality : 'Restful';

  return `<form data-form="sleep" class="period-sheet-form wellness-sheet-form">
    <div class="period-sheet-handle" aria-hidden="true"><span></span></div>
    <div class="period-sheet-head">
      <div class="sheet-title-wrap">
        <span class="sheet-art-pill" aria-hidden="true">${icon('sleep-stars')}</span>
        <h2 id="dialog-title">${escapeHtml(t('Log sleep', lang))}</h2>
      </div>
      <button type="button" class="icon-button period-sheet-close" data-action="close-dialog" aria-label="${escapeHtml(t('Close', lang))}">${icon('close')}</button>
    </div>
    <p class="form-error" role="alert"></p>
    <input type="hidden" name="date" value="${escapeHtml(date)}">
    <input type="hidden" name="hours" value="${hours}">
    <input type="hidden" name="minutes" value="${remMins}">
    <input type="hidden" name="quality" value="${escapeHtml(safeQuality)}">
    ${renderQuickDateStrip(date, today, 'data-sleep-date', lang)}
    <div class="sleep-dial-card">
      <div class="sleep-dial-head">
        <span class="sheet-section-label">${escapeHtml(t('Sleep duration', lang))}</span>
        <div class="sleep-stepper-row">
          <button type="button" class="sheet-step-btn" data-sleep-step="-15" aria-label="${escapeHtml(t('Decrease 15 minutes', lang))}">−15m</button>
          <strong class="sleep-duration-readout" data-sleep-readout>${escapeHtml(formatSleepDuration(safeMinutes, lang))}</strong>
          <button type="button" class="sheet-step-btn" data-sleep-step="15" aria-label="${escapeHtml(t('Increase 15 minutes', lang))}">+15m</button>
        </div>
      </div>
      <input type="range" class="sheet-range-slider" data-sleep-slider min="0" max="1440" step="15" value="${safeMinutes}" aria-label="${escapeHtml(t('Sleep duration', lang))}">
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Quick presets', lang))}">
        ${SLEEP_PRESETS.map(p => `<button type="button" class="period-chip" data-sleep-preset="${p.minutes}" aria-pressed="${safeMinutes === p.minutes}">${escapeHtml(lang === 'id' ? p.labelId : p.labelEn)}</button>`).join('')}
      </div>
    </div>
    <div class="sheet-section-block">
      <span class="sheet-section-label">${escapeHtml(t('Sleep quality', lang))}</span>
      <div class="sleep-quality-grid" role="group" aria-label="${escapeHtml(t('Sleep quality', lang))}">
        ${SLEEP_QUALITIES.map(q => `<button type="button" class="sleep-quality-card" data-sleep-quality="${q.value}" aria-pressed="${safeQuality === q.value}">
          <span class="sleep-quality-icon" aria-hidden="true">${icon(q.iconName)}</span>
          <strong>${escapeHtml(t(q.label, lang))}</strong>
        </button>`).join('')}
      </div>
    </div>
    <div class="period-sheet-footer">
      <button class="action primary period-save-btn" type="submit">${escapeHtml(t('Save sleep', lang))}</button>
    </div>
  </form>`;
}

export function renderFertilitySheetMarkup({
  date,
  bbt = null,
  mucus = '',
  lh = '',
  flow = '',
  today,
  lang = 'en',
}) {
  const validBbt = clampBbt(bbt);
  const sliderVal = validBbt != null ? Math.max(35.5, Math.min(38.0, validBbt)) : 36.5;
  const safeMucus = MUCUS_TYPES.includes(mucus) ? mucus : '';
  const safeLh = LH_LEVELS.includes(lh) ? lh : '';
  const safeFlow = FLOW_LEVELS.some(f => f.value === flow) ? flow : '';

  return `<form data-form="fertility" class="period-sheet-form wellness-sheet-form">
    <div class="period-sheet-handle" aria-hidden="true"><span></span></div>
    <div class="period-sheet-head">
      <div class="sheet-title-wrap">
        <span class="sheet-art-pill" aria-hidden="true">${icon('cycle')}</span>
        <h2 id="dialog-title">${escapeHtml(t('Log body signals', lang))}</h2>
      </div>
      <button type="button" class="icon-button period-sheet-close" data-action="close-dialog" aria-label="${escapeHtml(t('Close', lang))}">${icon('close')}</button>
    </div>
    <p class="form-error" role="alert"></p>
    <input type="hidden" name="date" value="${escapeHtml(date)}">
    <input type="hidden" name="bbt" value="${validBbt != null ? validBbt.toFixed(2) : ''}">
    <input type="hidden" name="mucus" value="${escapeHtml(safeMucus)}">
    <input type="hidden" name="lh" value="${escapeHtml(safeLh)}">
    <input type="hidden" name="flow" value="${escapeHtml(safeFlow)}">
    ${renderQuickDateStrip(date, today, 'data-fert-date', lang)}
    <div class="sleep-dial-card">
      <div class="sleep-dial-head">
        <span class="sheet-section-label">${escapeHtml(t('Basal body temperature', lang))}</span>
        <div class="sleep-stepper-row">
          <button type="button" class="sheet-step-btn" data-fert-bbt-step="-0.05" aria-label="${escapeHtml(t('Decrease temperature', lang))}">−0.05°</button>
          <strong class="sleep-duration-readout" data-fert-bbt-readout>${validBbt != null ? `${validBbt.toFixed(2)} °C` : escapeHtml(t('Not logged', lang))}</strong>
          <button type="button" class="sheet-step-btn" data-fert-bbt-step="0.05" aria-label="${escapeHtml(t('Increase temperature', lang))}">+0.05°</button>
          ${validBbt != null ? `<button type="button" class="sheet-step-btn sheet-clear-btn" data-fert-bbt-clear aria-label="${escapeHtml(t('Clear temperature', lang))}">${icon('close')}</button>` : ''}
        </div>
      </div>
      <input type="range" class="sheet-range-slider" data-fert-bbt-slider min="35.50" max="38.00" step="0.05" value="${sliderVal.toFixed(2)}" aria-label="${escapeHtml(t('Basal body temperature', lang))}">
    </div>
    <div class="sheet-section-block">
      <span class="sheet-section-label">${escapeHtml(t('Flow intensity', lang))}</span>
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Flow intensity', lang))}">
        ${FLOW_LEVELS.map(f => `<button type="button" class="period-chip sheet-flow-chip" data-fert-flow="${f.value}" aria-pressed="${safeFlow === f.value}">
          <span class="flow-drops" aria-hidden="true">${'●'.repeat(f.drops)}</span><span>${escapeHtml(t(f.value, lang))}</span>
        </button>`).join('')}
      </div>
    </div>
    <div class="sheet-section-block">
      <span class="sheet-section-label">${escapeHtml(t('LH ovulation test', lang))}</span>
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('LH ovulation test', lang))}">
        ${LH_LEVELS.map(item => `<button type="button" class="period-chip" data-fert-lh="${item}" aria-pressed="${safeLh === item}">${escapeHtml(t(item, lang))}</button>`).join('')}
      </div>
    </div>
    <div class="sheet-section-block">
      <span class="sheet-section-label">${escapeHtml(t('Cervical mucus', lang))}</span>
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Cervical mucus', lang))}">
        ${MUCUS_TYPES.map(item => `<button type="button" class="period-chip" data-fert-mucus="${item}" aria-pressed="${safeMucus === item}">${escapeHtml(t(item, lang))}</button>`).join('')}
      </div>
    </div>
    <div class="period-sheet-footer">
      <button class="action primary period-save-btn" type="submit">${escapeHtml(t('Save body signals', lang))}</button>
    </div>
  </form>`;
}

export const HABIT_PRESET_TAGS = ['Caffeine', 'Workout', 'Travel', 'Meditation', 'Iron-rich', 'Late screen', 'Alcohol', 'Rest day'];

const WATER_PRESETS = [4, 6, 8, 10];
const INTIMACY_CHOICES = [
  { value: 'protected', label: 'Protected' },
  { value: 'unprotected', label: 'Unprotected' },
];

export function clampWaterGlasses(value) {
  if (value === '' || value === null || value === undefined) return null;
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(30, num));
}

export function renderHabitsSheetMarkup({
  date,
  waterGlasses = null,
  weightKg = null,
  intimacy = '',
  tags = [],
  today,
  lang = 'en',
}) {
  const safeWater = clampWaterGlasses(waterGlasses);
  const safeIntimacy = INTIMACY_CHOICES.some(item => item.value === intimacy) ? intimacy : '';
  const safeTags = Array.isArray(tags) ? tags.filter(tag => typeof tag === 'string' && tag.trim()).slice(0, 8) : [];
  const safeWeight = typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg >= 20 && weightKg <= 300
    ? Number(weightKg.toFixed(1))
    : '';
  const allTags = [...HABIT_PRESET_TAGS, ...safeTags.filter(tag => !HABIT_PRESET_TAGS.includes(tag))];

  return `<form data-form="habits-sheet" class="period-sheet-form wellness-sheet-form">
    <div class="period-sheet-handle" aria-hidden="true"><span></span></div>
    <div class="period-sheet-head">
      <div class="sheet-title-wrap">
        <span class="sheet-art-pill" aria-hidden="true">${icon('heart')}</span>
        <h2 id="dialog-title">${escapeHtml(t('Log daily habits', lang))}</h2>
      </div>
      <button type="button" class="icon-button period-sheet-close" data-action="close-dialog" aria-label="${escapeHtml(t('Close', lang))}">${icon('close')}</button>
    </div>
    <p class="form-error" role="alert"></p>
    <input type="hidden" name="date" value="${escapeHtml(date)}">
    <input type="hidden" name="waterGlasses" value="${safeWater != null ? safeWater : ''}">
    <input type="hidden" name="intimacy" value="${escapeHtml(safeIntimacy)}">
    <input type="hidden" name="tags" value="${escapeHtml(safeTags.join(', '))}">
    ${renderQuickDateStrip(date, today, 'data-habits-date', lang)}
    <div class="sleep-dial-card">
      <div class="sleep-dial-head">
        <span class="sheet-section-label">${escapeHtml(t('Daily hydration', lang))}</span>
        <div class="sleep-stepper-row">
          <button type="button" class="sheet-step-btn" data-habits-water-step="-1" aria-label="${escapeHtml(t('Decrease hydration', lang))}">−1</button>
          <strong class="sleep-duration-readout" data-habits-water-readout>${safeWater != null ? `${safeWater} ${escapeHtml(t('glasses', lang))}` : escapeHtml(t('Not logged', lang))}</strong>
          <button type="button" class="sheet-step-btn" data-habits-water-step="1" aria-label="${escapeHtml(t('Increase hydration', lang))}">+1</button>
          ${safeWater != null ? `<button type="button" class="sheet-step-btn sheet-clear-btn" data-habits-water="clear" aria-label="${escapeHtml(t('Clear hydration', lang))}">${icon('close')}</button>` : ''}
        </div>
      </div>
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Quick presets', lang))}">
        ${WATER_PRESETS.map(count => `<button type="button" class="period-chip" data-habits-water="${count}" aria-pressed="${safeWater === count}">${count} ${escapeHtml(t('gl', lang))}</button>`).join('')}
      </div>
    </div>
    <div class="sheet-section-block">
      <span class="sheet-section-label">${escapeHtml(t('Daily tags', lang))}</span>
      <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Daily tags', lang))}">
        ${allTags.map(tag => `<button type="button" class="period-chip" data-habits-tag="${escapeHtml(tag)}" aria-pressed="${safeTags.includes(tag)}">${escapeHtml(t(tag, lang))}</button>`).join('')}
      </div>
    </div>
    <div class="habits-sheet-extras">
      <div class="sheet-section-block">
        <span class="sheet-section-label">${escapeHtml(t('Intimacy', lang))}</span>
        <div class="period-quick-chips" role="group" aria-label="${escapeHtml(t('Intimacy', lang))}">
          ${INTIMACY_CHOICES.map(item => `<button type="button" class="period-chip" data-habits-intimacy="${item.value}" aria-pressed="${safeIntimacy === item.value}">${escapeHtml(t(item.label, lang))}</button>`).join('')}
        </div>
      </div>
      <label class="field habits-weight-field">
        <span>${escapeHtml(t('Weight (kg)', lang))}</span>
        <input type="number" name="weightKg" data-habits-weight step="0.1" min="20" max="300" placeholder="—" value="${safeWeight}">
      </label>
    </div>
    <div class="period-sheet-footer habits-sheet-footer">
      <button class="action primary period-save-btn" type="submit">${escapeHtml(t('Save habits', lang))}</button>
      <a class="action secondary" href="#/habits" data-action="close-habits-link">${escapeHtml(t('Medications & history', lang))}</a>
    </div>
  </form>`;
}
