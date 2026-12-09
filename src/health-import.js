const QUALITIES = new Set(['Restful', 'Mixed', 'Poor']);
const MAX_ENTRIES = 200;
const MAX_DAILY_ROWS = 2000;
const DAY_MS = 86_400_000;
const NON_BLEED_VALUES = new Set(['', 'none', '0', 'false', 'no', '-', 'null', 'na', 'n/a']);
const START_HEADERS = ['start_date', 'period_start', 'start', 'cycle_start', 'bleeding_start'];
const END_HEADERS = ['end_date', 'period_end', 'end', 'bleeding_end'];
const LENGTH_HEADERS = ['period_length', 'length', 'duration'];
const DAILY_DATE_HEADERS = ['date', 'day'];
const DAILY_BLEED_HEADERS = ['period', 'bleeding', 'flow', 'menstruation'];

function dayNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
  return time / DAY_MS;
}

const isoFromDay = day => new Date(day * DAY_MS).toISOString().slice(0, 10);

function validIsoDate(value, today) {
  return dayNumber(value) !== null && value >= '1900-01-01' && value <= today;
}

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function resolvePeriodEnd(start, rawEnd, rawLength, today, rowLabel) {
  const endText = typeof rawEnd === 'string' ? rawEnd.trim() : '';
  if (endText) {
    if (/^\d{1,2}$/.test(endText)) {
      const days = Number(endText);
      if (!Number.isInteger(days) || days < 1 || days > 21) {
        return { error: `${rowLabel}: period duration must be 1 to 21 days.` };
      }
      const computedEnd = isoFromDay(dayNumber(start) + days - 1);
      if (computedEnd > today) return { error: `${rowLabel}: period end date "${computedEnd}" is in the future.` };
      return { end: computedEnd };
    }
    if (!validIsoDate(endText, today)) return { error: `${rowLabel}: invalid or future end date "${endText}".` };
    if (endText < start) return { error: `${rowLabel}: end date "${endText}" is before start date "${start}".` };
    return { end: endText };
  }
  if (rawLength !== undefined && rawLength !== null && String(rawLength).trim() !== '') {
    const days = Number(String(rawLength).trim());
    if (!Number.isInteger(days) || days < 1 || days > 21) {
      return { error: `${rowLabel}: period duration must be 1 to 21 days.` };
    }
    const computedEnd = isoFromDay(dayNumber(start) + days - 1);
    if (computedEnd > today) return { error: `${rowLabel}: period end date "${computedEnd}" is in the future.` };
    return { end: computedEnd };
  }
  return { end: null };
}

function normalizeRow(item, index, today) {
  const rowLabel = `Row ${index + 1}`;
  if (!item || typeof item !== 'object') return { error: `${rowLabel}: expected an object.` };
  const type = typeof item.type === 'string' ? item.type.trim().toLowerCase() : '';
  if (type === 'period') {
    const start = typeof (item.start ?? item.date) === 'string' ? (item.start ?? item.date).trim() : '';
    if (!validIsoDate(start, today)) return { error: `${rowLabel}: invalid or future period start date "${start}".` };
    const endRes = resolvePeriodEnd(start, item.end ?? item.end_date ?? item.period_end ?? item.value, item.length ?? item.period_length ?? item.duration, today, rowLabel);
    if (endRes.error) return { error: endRes.error };
    return { entry: { type: 'period', date: start, start, end: endRes.end } };
  }
  const date = typeof item.date === 'string' ? item.date.trim() : '';
  if (!validIsoDate(date, today)) return { error: `${rowLabel}: invalid or future date "${date}".` };
  if (type === 'sleep') {
    const raw = item.minutes ?? item.value;
    const minutes = Number(raw);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
      return { error: `${rowLabel}: sleep minutes must be an integer from 0 to 1440.` };
    }
    const qRaw = typeof item.quality === 'string' && item.quality.trim() ? item.quality.trim() : 'Mixed';
    const quality = QUALITIES.has(qRaw) ? qRaw : [...QUALITIES].find(q => q.toLowerCase() === qRaw.toLowerCase());
    if (!quality) return { error: `${rowLabel}: sleep quality must be Restful, Mixed, or Poor.` };
    return { entry: { type: 'sleep', date, minutes, quality } };
  }
  if (type === 'bbt') {
    const raw = item.bbt ?? item.value;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 34 || value > 42) {
      return { error: `${rowLabel}: BBT must be between 34.0 and 42.0 °C.` };
    }
    return { entry: { type: 'bbt', date, bbt: Math.round(value * 100) / 100 } };
  }
  return { error: `${rowLabel}: type must be period, sleep, or bbt.` };
}

function groupDailyBleedingRows(lines, headers, dateIdx, bleedIdx, today) {
  if (lines.length - 1 > MAX_DAILY_ROWS) {
    return { entries: [], errors: [`Daily bleeding log is limited to ${MAX_DAILY_ROWS} rows.`] };
  }
  const daySet = new Set();
  const errors = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const dateVal = cols[dateIdx] ?? '';
    if (!validIsoDate(dateVal, today)) {
      errors.push(`Row ${i}: invalid or future date "${dateVal}".`);
      continue;
    }
    const bleedVal = (cols[bleedIdx] ?? '').trim().toLowerCase();
    if (!NON_BLEED_VALUES.has(bleedVal)) {
      daySet.add(dayNumber(dateVal));
    }
  }
  const sorted = [...daySet].sort((a, b) => a - b);
  const entries = [];
  for (const day of sorted) {
    const prev = entries.at(-1);
    if (prev && day === prev._endDay + 1) {
      prev._endDay = day;
      prev.end = isoFromDay(day);
    } else {
      const iso = isoFromDay(day);
      entries.push({ type: 'period', date: iso, start: iso, end: iso, _endDay: day });
    }
  }
  for (const entry of entries) delete entry._endDay;
  if (!entries.length && !errors.length) {
    errors.push('No period bleeding days found in CSV.');
  }
  if (entries.length > MAX_ENTRIES) {
    return { entries: [], errors: [`Import is limited to ${MAX_ENTRIES} valid entries at once (found ${entries.length}).`] };
  }
  return { entries, errors };
}

export function parseHealthImport(text, today) {
  const trimmed = typeof text === 'string' ? text.replace(/^\uFEFF/, '').trim() : '';
  if (!trimmed) return { entries: [], errors: ['Provide CSV or JSON data to preview.'] };
  let rawRows = [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      rawRows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.entries) ? parsed.entries : null;
      if (!rawRows) return { entries: [], errors: ['JSON must be an array or an object with an "entries" array.'] };
    } catch {
      return { entries: [], errors: ['Could not parse JSON input.'] };
    }
  } else {
    const lines = trimmed.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length < 2) return { entries: [], errors: ['CSV needs a header row and at least one data row.'] };
    const headers = splitCsvLine(lines[0]).map(h => h.toLowerCase());
    const dateIdx = headers.indexOf('date');
    const typeIdx = headers.indexOf('type');
    const valueIdx = headers.indexOf('value');
    const qualityIdx = headers.indexOf('quality');

    if (dateIdx >= 0 && typeIdx >= 0 && valueIdx >= 0) {
      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvLine(lines[i]);
        rawRows.push({
          date: cols[dateIdx] ?? '',
          type: cols[typeIdx] ?? '',
          value: cols[valueIdx] ?? '',
          quality: qualityIdx >= 0 ? cols[qualityIdx] : undefined,
        });
      }
    } else {
      const findCol = candidates => candidates.map(c => headers.indexOf(c)).find(idx => idx >= 0) ?? -1;
      const startIdx = findCol(START_HEADERS);
      const endIdx = findCol(END_HEADERS);
      const lenIdx = findCol(LENGTH_HEADERS);
      if (startIdx >= 0) {
        for (let i = 1; i < lines.length; i++) {
          const cols = splitCsvLine(lines[i]);
          rawRows.push({
            type: 'period',
            start: cols[startIdx] ?? '',
            end: endIdx >= 0 ? (cols[endIdx] ?? '') : undefined,
            length: lenIdx >= 0 ? (cols[lenIdx] ?? '') : undefined,
          });
        }
      } else {
        const dailyDateIdx = findCol(DAILY_DATE_HEADERS);
        const bleedIdx = findCol(DAILY_BLEED_HEADERS);
        if (dailyDateIdx >= 0 && bleedIdx >= 0) {
          return groupDailyBleedingRows(lines, headers, dailyDateIdx, bleedIdx, today);
        }
        return { entries: [], errors: ['CSV header must include date, type, and value (or period start_date/end_date) columns.'] };
      }
    }
  }

  const entries = [];
  const errors = [];
  for (let i = 0; i < rawRows.length; i++) {
    const result = normalizeRow(rawRows[i], i, today);
    if (result.error) errors.push(result.error);
    else entries.push(result.entry);
  }
  if (entries.length > MAX_ENTRIES) {
    return { entries: [], errors: [`Import is limited to ${MAX_ENTRIES} valid entries at once (found ${entries.length}).`] };
  }
  return { entries, errors };
}
