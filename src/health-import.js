const QUALITIES = new Set(['Restful', 'Mixed', 'Poor']);
const MAX_ENTRIES = 200;

function validIsoDate(value, today) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value && value >= '1900-01-01' && value <= today;
}

function normalizeRow(item, index, today) {
  const rowLabel = `Row ${index + 1}`;
  if (!item || typeof item !== 'object') return { error: `${rowLabel}: expected an object.` };
  const date = typeof item.date === 'string' ? item.date.trim() : '';
  if (!validIsoDate(date, today)) return { error: `${rowLabel}: invalid or future date "${date}".` };
  const type = typeof item.type === 'string' ? item.type.trim().toLowerCase() : '';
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
  return { error: `${rowLabel}: type must be sleep or bbt.` };
}

export function parseHealthImport(text, today) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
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
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const dateIdx = headers.indexOf('date');
    const typeIdx = headers.indexOf('type');
    const valueIdx = headers.indexOf('value');
    const qualityIdx = headers.indexOf('quality');
    if (dateIdx < 0 || typeIdx < 0 || valueIdx < 0) {
      return { entries: [], errors: ['CSV header must include date, type, and value columns.'] };
    }
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      rawRows.push({
        date: cols[dateIdx] ?? '',
        type: cols[typeIdx] ?? '',
        value: cols[valueIdx] ?? '',
        quality: qualityIdx >= 0 ? cols[qualityIdx] : undefined,
      });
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
