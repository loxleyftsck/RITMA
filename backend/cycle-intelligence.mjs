const DAY = 86_400_000;
const HISTORY_SIZE = 7;
const MIN_INTERVALS = 3;
const MAX_SPREAD = 14;
const MAX_HORIZON = 90;
const MIN_PADDING = 2;
const WELLNESS_DAYS = 30;

function dayNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) return null;
  return timestamp / DAY;
}

const dateAt = day => new Date(day * DAY).toISOString().slice(0, 10);

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function normalizeCycles(cycles, today) {
  const unique = new Map();
  let needsReview = false;
  for (const range of cycles) {
    const start = dayNumber(range?.start);
    const end = dayNumber(range?.end);
    const open = range?.end == null;
    if (start === null || start > today || (!open && (end === null || end < start || end > today))) {
      needsReview = true;
      continue;
    }
    const hasDuration = end !== null && range.source !== 'start-only' && (range.source !== 'legacy' || start !== end);
    if (unique.has(start)) {
      if (unique.get(start).end !== end || unique.get(start).hasDuration !== hasDuration) needsReview = true;
      continue;
    }
    unique.set(start, { start, end, hasDuration });
  }
  return { records: [...unique.values()].sort((a, b) => a.start - b.start), needsReview };
}

function observedIntervals(records) {
  const intervals = [];
  let interrupted = false;
  for (let i = 1; i < records.length; i++) {
    const previous = records[i - 1];
    const current = records[i];
    if (previous.end === null || previous.end >= current.start) {
      interrupted = true;
      continue;
    }
    intervals.push({ from: dateAt(previous.start), to: dateAt(current.start), days: current.start - previous.start });
  }
  return { intervals, interrupted };
}

function estimate(recent, latest, today, needsReview, declaredCycleLength = null) {
  const none = status => ({ status });
  if (needsReview) return none('review-history');
  if (latest?.end === null) return none('open-period');
  if (recent.length < MIN_INTERVALS) {
    if (latest && Number.isInteger(declaredCycleLength) && declaredCycleLength >= 21 && declaredCycleLength <= 45) {
      const middle = declaredCycleLength;
      const from = latest.start + Math.max(1, middle - MIN_PADDING);
      const to = latest.start + middle + MIN_PADDING;
      if (from <= latest.end) return none('review-history');
      if (today > to) return none('expired-window');
      return {
        status: 'estimated',
        basis: 'declared-cycle',
        date: dateAt(latest.start + middle),
        from: dateAt(from),
        to: dateAt(to),
        intervalsUsed: 0,
        cycleLengthUsed: middle,
      };
    }
    return none('insufficient-history');
  }
  const values = recent.map(entry => entry.days);
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (high - low > MAX_SPREAD) return none('variable-history');
  const middle = Math.round(median(values));
  const from = latest.start + Math.max(1, Math.min(low, middle - MIN_PADDING));
  const to = latest.start + Math.max(high, middle + MIN_PADDING);
  if (to - latest.start > MAX_HORIZON) return none('outside-horizon');
  if (from <= latest.end) return none('review-history');
  if (today > to) return none('expired-window');
  return {
    status: 'estimated',
    date: dateAt(latest.start + middle),
    from: dateAt(from),
    to: dateAt(to),
    intervalsUsed: recent.length,
  };
}

function groupLogs(records, key, day) {
  const groups = new Map();
  for (const record of records) {
    const id = key(record);
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, { name: id, count: 0, dates: new Set() });
    const group = groups.get(id);
    group.count++;
    group.dates.add(day(record));
  }
  return [...groups.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))
    .map(group => ({ name: group.name, count: group.count, days: group.dates.size }));
}

function average(values) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
}

function metric(values) {
  return { count: values.length, average: average(values) };
}

function wellnessSummary({ moods, symptoms, sleep }, today) {
  const first = today - (WELLNESS_DAYS - 1);
  const withinWindow = record => {
    const day = dayNumber(record?.date);
    return day !== null && day >= first && day <= today;
  };
  const recentMoods = moods.filter(withinWindow);
  const recentSymptoms = symptoms.filter(withinWindow);
  const recentSleep = sleep.filter(withinWindow);
  const scores = key => recentMoods.map(record => record[key]).filter(value => Number.isInteger(value) && value >= 1 && value <= 5);
  const symptomGroups = groupLogs(recentSymptoms, record => {
    return typeof record.name === 'string' ? record.name.trim().toLocaleLowerCase('en') : null;
  }, record => record.date);
  const displayNames = new Map(recentSymptoms.filter(record => typeof record.name === 'string')
    .map(record => [record.name.trim().toLocaleLowerCase('en'), record.name.trim()]));
  return {
    from: dateAt(first),
    through: dateAt(today),
    moodDays: new Set(recentMoods.map(record => record.date)).size,
    moodCounts: groupLogs(recentMoods, record => record.mood, record => record.date),
    symptomCount: recentSymptoms.length,
    symptomDays: new Set(recentSymptoms.map(record => record.date)).size,
    symptomCounts: symptomGroups.map(group => ({ ...group, name: displayNames.get(group.name) })),
    energy: metric(scores('energy')),
    stress: metric(scores('stress')),
    sleepMinutes: metric(recentSleep.map(record => record.minutes).filter(value => Number.isInteger(value) && value >= 0 && value <= 1440)),
  };
}

const PHASE_DISCLAIMER = 'Planning estimates based on recorded dates only; not for contraception, fertility treatment, or medical diagnosis.';

function estimatePhase({ records, closed, next, medianDays, medianPeriodDays, today, asOf, recorded, estimated }) {
  const latest = records.at(-1);
  if (!latest || today < latest.start) {
    return { phase: 'undetermined', cycleDay: null, fertileWindow: null, disclaimer: PHASE_DISCLAIMER };
  }
  const cycleDay = today - latest.start + 1;
  if (recorded) {
    return { phase: 'menstrual', cycleDay, fertileWindow: null, disclaimer: PHASE_DISCLAIMER };
  }
  const effectiveCycleDays = medianDays ?? (next?.basis === 'declared-cycle' ? next.cycleLengthUsed : null);
  if (next.status !== 'estimated' || !effectiveCycleDays) {
    return {
      phase: estimated ? 'menstrual' : 'undetermined',
      cycleDay: cycleDay <= MAX_HORIZON ? cycleDay : null,
      fertileWindow: null,
      disclaimer: PHASE_DISCLAIMER,
    };
  }
  const cycleLen = Math.round(effectiveCycleDays);
  const periodLen = medianPeriodDays ? Math.round(medianPeriodDays) : 5;
  const ovOffset = Math.max(periodLen + 1, cycleLen - 14);
  const fertileFrom = latest.start + Math.max(periodLen, ovOffset - 5);
  const ovDay = latest.start + ovOffset;
  const fertileTo = latest.start + ovOffset + 1;
  const fertileWindow = { from: dateAt(fertileFrom), to: dateAt(fertileTo), ovulationDay: dateAt(ovDay) };

  let phase = 'undetermined';
  if (estimated) phase = 'menstrual';
  else if (today < fertileFrom) phase = 'follicular';
  else if (today >= fertileFrom && today <= fertileTo) phase = 'fertile';
  else if (today > fertileTo && today < dayNumber(next.from)) phase = 'luteal';
  else if (closed.some(r => r.start === latest.start && today <= r.end)) phase = 'menstrual';

  return { phase, cycleDay, fertileWindow, disclaimer: PHASE_DISCLAIMER };
}

function estimatePregnancy(pregnancyStart, today) {
  const start = dayNumber(pregnancyStart);
  if (start === null || start > today) return null;
  const elapsed = today - start;
  const weeks = Math.floor(elapsed / 7);
  const days = elapsed % 7;
  const trimester = weeks < 14 ? 1 : weeks < 28 ? 2 : 3;
  return {
    startDate: pregnancyStart,
    weeks,
    days,
    trimester,
    dueDate: dateAt(start + 280),
  };
}

function wellbeingScore(wellness) {
  const parts = [];
  const factors = [];
  if (wellness.energy?.average != null) {
    parts.push((wellness.energy.average / 5) * 100);
    factors.push('energy');
  }
  if (wellness.stress?.average != null) {
    parts.push(((6 - wellness.stress.average) / 5) * 100);
    factors.push('stress');
  }
  if (wellness.sleepMinutes?.average != null) {
    const sleepRatio = Math.min(1, wellness.sleepMinutes.average / 480);
    parts.push(sleepRatio * 100);
    factors.push('sleep');
  }
  if (!parts.length) return { score: null, label: null, factors: [] };
  const score = Math.round(parts.reduce((sum, v) => sum + v, 0) / parts.length);
  const label = score >= 75 ? 'High' : score >= 50 ? 'Balanced' : 'Low';
  return { score, label, factors };
}

function fertilitySummary(fertility = [], today) {
  const first = today - (WELLNESS_DAYS - 1);
  const recent = fertility.filter(record => {
    const day = dayNumber(record?.date);
    return day !== null && day >= first && day <= today;
  });
  const bbtValues = recent.map(r => r.bbt).filter(v => typeof v === 'number' && Number.isFinite(v) && v >= 34 && v <= 42);
  const latest = recent.at(0) ?? null;
  return {
    count: recent.length,
    bbtCount: bbtValues.length,
    averageBbt: bbtValues.length ? Number((bbtValues.reduce((a, b) => a + b, 0) / bbtValues.length).toFixed(2)) : null,
    latestDate: latest?.date ?? null,
    latestBbt: latest?.bbt ?? null,
    latestMucus: latest?.mucus ?? null,
    latestLh: latest?.lh ?? null,
    latestFlow: latest?.flow ?? null,
  };
}

function cycleFlags(recent, closed) {
  const flags = [];
  const days = recent.map(entry => entry.days);
  if (days.some(d => d < 21)) {
    flags.push({ code: 'short-cycle', message: 'One or more recent cycle intervals were shorter than 21 days.' });
  }
  if (days.some(d => d > 35)) {
    flags.push({ code: 'long-cycle', message: 'One or more recent cycle intervals were longer than 35 days.' });
  }
  if (days.length >= 3 && (Math.max(...days) - Math.min(...days)) > 7) {
    flags.push({ code: 'high-variability', message: 'Recent cycle lengths varied by more than 7 days.' });
  }
  if (closed.some(r => (r.end - r.start + 1) > 7)) {
    flags.push({ code: 'prolonged-bleeding', message: 'One or more recorded periods lasted longer than 7 days.' });
  }
  return flags;
}

function phaseForDate(records, day) {
  let latest = null;
  for (const r of records) {
    if (r.start <= day) latest = r;
    else break;
  }
  if (!latest) return null;
  const offset = day - latest.start;
  if (offset > 45) return null;
  if ((latest.end !== null && day <= latest.end) || offset < 5) return 'menstrual';
  if (offset < 11) return 'follicular';
  if (offset < 16) return 'fertile';
  return 'luteal';
}

const PHASE_NAMES = {
  menstrual: 'Menstrual',
  follicular: 'Follicular',
  fertile: 'Ovulatory',
  luteal: 'Luteal',
};

function cycleConsistency(recent) {
  if (recent.length < 2) {
    return { status: 'building', label: 'Building baseline', spread: null, withinTypicalRange: null };
  }
  const days = recent.map(entry => entry.days);
  const spread = Math.max(...days) - Math.min(...days);
  const withinTypicalRange = days.every(d => d >= 21 && d <= 35);
  const status = spread <= 4 && withinTypicalRange
    ? 'steady'
    : spread <= 7 && withinTypicalRange
      ? 'moderate'
      : 'varying';
  const label = {
    steady: 'Steady rhythm',
    moderate: 'Balanced variation',
    varying: 'Varying rhythm',
  }[status];
  return { status, label, spread, withinTypicalRange };
}

function phaseCorrelations(records, moods, symptoms, sleep) {
  const phaseKeys = ['menstrual', 'follicular', 'fertile', 'luteal'];
  const symptomMaps = Object.fromEntries(phaseKeys.map(p => [p, new Map()]));
  const allSymptoms = new Map();
  const displayNames = new Map();
  for (const s of symptoms) {
    const day = dayNumber(s?.date);
    if (day === null || typeof s?.name !== 'string') continue;
    const phase = phaseForDate(records, day);
    if (!phase) continue;
    const trimmed = s.name.trim();
    const key = trimmed.toLocaleLowerCase('en');
    if (!key) continue;
    displayNames.set(key, trimmed);
    symptomMaps[phase].set(key, (symptomMaps[phase].get(key) ?? 0) + 1);
    if (!allSymptoms.has(key)) {
      allSymptoms.set(key, { key, name: trimmed, total: 0, byPhase: { menstrual: 0, follicular: 0, fertile: 0, luteal: 0 } });
    }
    const item = allSymptoms.get(key);
    item.total++;
    item.byPhase[phase]++;
  }
  const symptomsByPhase = {};
  for (const p of phaseKeys) {
    symptomsByPhase[p] = [...symptomMaps[p].entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
      .slice(0, 3)
      .map(([key, count]) => ({ name: displayNames.get(key), count }));
  }

  const buckets = Object.fromEntries(phaseKeys.map(p => [p, { energy: [], stress: [], sleep: [], moods: new Map(), dates: new Set() }]));
  const allMoods = new Map();
  for (const m of moods) {
    const day = dayNumber(m?.date);
    if (day === null) continue;
    const phase = phaseForDate(records, day);
    if (!phase) continue;
    buckets[phase].dates.add(m.date);
    if (typeof m.mood === 'string' && m.mood.trim()) {
      const moodName = m.mood.trim();
      buckets[phase].moods.set(moodName, (buckets[phase].moods.get(moodName) ?? 0) + 1);
      const moodKey = moodName.toLocaleLowerCase('en');
      if (!allMoods.has(moodKey)) {
        allMoods.set(moodKey, { key: moodKey, name: moodName, total: 0, byPhase: { menstrual: 0, follicular: 0, fertile: 0, luteal: 0 } });
      }
      const mItem = allMoods.get(moodKey);
      mItem.total++;
      mItem.byPhase[phase]++;
    }
    if (Number.isInteger(m.energy) && m.energy >= 1 && m.energy <= 5) buckets[phase].energy.push(m.energy);
    if (Number.isInteger(m.stress) && m.stress >= 1 && m.stress <= 5) buckets[phase].stress.push(m.stress);
  }
  for (const sl of sleep) {
    const day = dayNumber(sl?.date);
    if (day === null || !Number.isInteger(sl?.minutes) || sl.minutes < 0 || sl.minutes > 1440) continue;
    const phase = phaseForDate(records, day);
    if (!phase) continue;
    buckets[phase].dates.add(sl.date);
    buckets[phase].sleep.push(sl.minutes / 60);
  }
  const averagesByPhase = {};
  const round1 = v => v === null ? null : Math.round(v * 10) / 10;
  for (const p of phaseKeys) {
    const b = buckets[p];
    const moodCounts = [...b.moods.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
      .map(([name, count]) => ({ name, count }));
    if (b.dates.size || b.energy.length || b.stress.length || b.sleep.length || moodCounts.length) {
      averagesByPhase[p] = {
        energy: round1(average(b.energy)),
        stress: round1(average(b.stress)),
        sleepHours: round1(average(b.sleep)),
        days: b.dates.size,
        dominantMood: moodCounts[0]?.name ?? null,
        moodCounts,
      };
    }
  }

  const peakFor = byPhase => phaseKeys.reduce((best, p) => (byPhase[p] > byPhase[best] ? p : best), 'menstrual');
  const detective = [
    ...[...allSymptoms.values()].map(item => ({
      id: `symptom:${item.key}`,
      kind: 'symptom',
      name: item.name,
      total: item.total,
      peakPhase: peakFor(item.byPhase),
      byPhase: item.byPhase,
    })),
    ...[...allMoods.values()].map(item => ({
      id: `mood:${item.key}`,
      kind: 'mood',
      name: item.name,
      total: item.total,
      peakPhase: peakFor(item.byPhase),
      byPhase: item.byPhase,
    })),
  ]
    .sort((a, b) => b.total - a.total || (a.kind === b.kind ? a.name.localeCompare(b.name, 'en') : a.kind === 'symptom' ? -1 : 1))
    .slice(0, 8);

  return { symptomsByPhase, averagesByPhase, detective };
}

function buildStories({ recent, medianDays, consistency, correlations, moods = [], sleep = [] }) {
  const stories = [];
  if (recent.length >= 2 && medianDays != null) {
    stories.push({
      id: 'cycle-rhythm',
      kind: 'cycle',
      phase: 'follicular',
      headline: `${consistency.label} (${Math.round(medianDays)}d median)`,
      metric: `±${consistency.spread}d`,
      detail: `Across ${recent.length} recent intervals (${consistency.withinTypicalRange ? 'all within the 21–35 day reference range' : 'varying around the 21–35 day reference range'}).`,
      prompt: 'visit',
    });
  }

  const phaseKeys = ['menstrual', 'follicular', 'fertile', 'luteal'];
  const energyPhases = phaseKeys
    .map(p => ({ phase: p, energy: correlations.averagesByPhase?.[p]?.energy }))
    .filter(item => typeof item.energy === 'number');
  if (energyPhases.length >= 2) {
    const peak = energyPhases.reduce((best, item) => (item.energy > best.energy ? item : best));
    const dip = energyPhases.reduce((low, item) => (item.energy < low.energy ? item : low));
    if (peak.energy - dip.energy >= 0.8) {
      const peakTitle = PHASE_NAMES[peak.phase];
      const dipTitle = PHASE_NAMES[dip.phase];
      stories.push({
        id: 'energy-peak',
        kind: 'energy',
        phase: peak.phase,
        headline: `Energy peaks in ${peakTitle}`,
        metric: `${peak.energy}/5 vs ${dip.energy}/5`,
        detail: `Average energy reaches ${peak.energy}/5 in your ${peakTitle.toLowerCase()} days vs ${dip.energy}/5 in ${dipTitle.toLowerCase()} days.`,
        prompt: 'insights-mood',
      });
    }
  }

  const topSymptom = (correlations.detective ?? []).find(item => item.kind === 'symptom' && item.total >= 2);
  if (topSymptom) {
    const phaseName = PHASE_NAMES[topSymptom.peakPhase];
    stories.push({
      id: 'symptom-cluster',
      kind: 'symptom',
      phase: topSymptom.peakPhase,
      headline: `${topSymptom.name} clusters in ${phaseName}`,
      metric: `${topSymptom.byPhase[topSymptom.peakPhase]} of ${topSymptom.total}`,
      detail: `${topSymptom.byPhase[topSymptom.peakPhase]} of ${topSymptom.total} logged ${topSymptom.name.toLowerCase()} entries occurred in your ${phaseName.toLowerCase()} window.`,
      prompt: 'insights-symptoms',
    });
  }

  const sleepByDate = new Map();
  for (const sl of sleep) {
    if (typeof sl?.date === 'string' && Number.isInteger(sl?.minutes) && sl.minutes >= 0 && sl.minutes <= 1440) {
      sleepByDate.set(sl.date, sl.minutes);
    }
  }
  const calmSleep = [];
  const stressedSleep = [];
  for (const m of moods) {
    const mins = sleepByDate.get(m?.date);
    if (mins == null || !Number.isInteger(m?.stress)) continue;
    if (m.stress <= 2) calmSleep.push(mins);
    else if (m.stress >= 4) stressedSleep.push(mins);
  }
  if (calmSleep.length >= 1 && stressedSleep.length >= 1) {
    const avgCalm = average(calmSleep);
    const avgStressed = average(stressedSleep);
    const diffMin = avgCalm - avgStressed;
    if (Math.abs(diffMin) >= 20) {
      const round1 = v => Math.round((v / 60) * 10) / 10;
      stories.push({
        id: 'sleep-stress',
        kind: 'sleep',
        phase: 'luteal',
        headline: diffMin > 0 ? 'More sleep on calmer days' : 'Longer sleep on higher-stress days',
        metric: `${diffMin > 0 ? '+' : ''}${Math.round(diffMin)} min`,
        detail: `Logged sleep averages ${round1(avgCalm)} h on low-stress days (1–2/5) vs ${round1(avgStressed)} h on high-stress days (4–5/5).`,
        prompt: 'insights-sleep',
      });
    }
  }

  return stories.slice(0, 4);
}

function perimenopauseTrend(symptoms, sleep, today) {
  const countWindow = (from, to) => {
    let hotFlashes = 0, nightSweats = 0, poorSleep = 0;
    for (const s of symptoms) {
      const d = dayNumber(s?.date);
      if (d === null || d < from || d > to || typeof s?.name !== 'string') continue;
      const lower = s.name.trim().toLocaleLowerCase('en');
      if (lower === 'hot flashes') hotFlashes++;
      else if (lower === 'night sweats') nightSweats++;
    }
    for (const sl of sleep) {
      const d = dayNumber(sl?.date);
      if (d === null || d < from || d > to) continue;
      if (sl.quality === 'Poor') poorSleep++;
    }
    return { hotFlashes, nightSweats, poorSleep, total: hotFlashes + nightSweats + poorSleep };
  };
  const recent30 = countWindow(today - 29, today);
  const prior30 = countWindow(today - 59, today - 30);
  let trend = 'steady';
  if (recent30.total === 0 && prior30.total === 0) trend = 'insufficient-data';
  else if (recent30.total > prior30.total + 1) trend = 'increasing';
  else if (recent30.total + 1 < prior30.total) trend = 'decreasing';
  return { recent30, prior30, trend };
}

function habitsSummary(habits = [], medications = [], today) {
  const first = today - (WELLNESS_DAYS - 1);
  const inWindow = r => {
    const d = dayNumber(r?.date);
    return d !== null && d >= first && d <= today;
  };
  const recentHabits = habits.filter(inWindow);
  const recentMeds = medications.filter(inWindow);
  const waterValues = recentHabits.map(h => h.waterGlasses).filter(v => Number.isInteger(v) && v >= 0 && v <= 30);
  const weighted = recentHabits
    .filter(h => typeof h.weightKg === 'number' && Number.isFinite(h.weightKg))
    .sort((a, b) => b.date.localeCompare(a.date));
  const tagCounts = new Map();
  for (const h of recentHabits) {
    for (const tag of (Array.isArray(h.tags) ? h.tags : [])) {
      if (typeof tag === 'string' && tag.trim()) {
        const clean = tag.trim();
        tagCounts.set(clean, (tagCounts.get(clean) ?? 0) + 1);
      }
    }
  }
  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));
  const avgWater = average(waterValues);
  return {
    loggedDays: new Set(recentHabits.map(h => h.date)).size,
    averageWater: avgWater === null ? null : Math.round(avgWater * 10) / 10,
    latestWeight: weighted[0]?.weightKg ?? null,
    intimacyDays: recentHabits.filter(h => h.intimacy === 'protected' || h.intimacy === 'unprotected').length,
    topTags,
    medsTaken: recentMeds.filter(m => m.status === 'taken').length,
    medsMissed: recentMeds.filter(m => m.status === 'missed').length,
  };
}

function computeLutealShift(correlations) {
  const fol = correlations?.averagesByPhase?.follicular;
  const lut = correlations?.averagesByPhase?.luteal;
  if (!lut || (!lut.days && !lut.moodCounts?.length)) return { detected: false };
  const lutMoodTotal = (lut.moodCounts ?? []).reduce((s, m) => s + m.count, 0);
  const heavyMoods = new Set(['Low', 'Tired', 'Tender', 'Sad', 'Anxious', 'Stressed', 'Irritated']);
  const lutLowCount = (lut.moodCounts ?? [])
    .filter(m => heavyMoods.has(m.name))
    .reduce((s, m) => s + m.count, 0);
  const lutealLowShare = lutMoodTotal > 0 ? Math.round((lutLowCount / lutMoodTotal) * 100) / 100 : 0;
  const hasStressJump = typeof lut.stress === 'number' && typeof fol?.stress === 'number' && (lut.stress - fol.stress) >= 0.8;
  const hasLowShare = lutMoodTotal >= 2 && lutealLowShare >= 0.5;
  const detected = Boolean(lutMoodTotal >= 1 && fol && (hasStressJump || hasLowShare));
  return {
    detected,
    lutealStress: lut.stress ?? null,
    follicularStress: fol?.stress ?? null,
    lutealLowShare,
    lutealDays: lut.days ?? 0,
    follicularDays: fol?.days ?? 0,
  };
}

export function analyzeHistory({ cycles = [], moods = [], symptoms = [], sleep = [], fertility = [], habits = [], medications = [], kicks = [], goalMode = 'cycle', pregnancyStart = null, hormonalNoBleed = false, irregularMode = false, declaredCycleLength = null }, asOf) {
  const today = dayNumber(asOf);
  if (today === null) throw new TypeError('Provide a valid local calendar date');
  const { records, needsReview } = normalizeCycles(cycles, today);
  const { intervals, interrupted } = observedIntervals(records);
  const latest = records.at(-1);
  const recent = intervals.slice(-HISTORY_SIZE);
  const closed = records.filter(record => record.hasDuration);
  const suppressed = Boolean(hormonalNoBleed);
  const irregular = Boolean(irregularMode) && !suppressed;
  const next = suppressed
    ? { status: 'hormonal-suppression' }
    : irregular
      ? { status: 'irregular-mode' }
      : estimate(recent, latest, today, needsReview || interrupted, declaredCycleLength);
  const recorded = closed.some(record => record.start <= today && today <= record.end) || latest?.start === today;
  const estimated = !suppressed && !irregular && next.status === 'estimated' && next.from <= asOf && asOf <= next.to;
  const medianDays = median(intervals.map(entry => entry.days));
  const medianPeriodDays = median(closed.map(entry => entry.end - entry.start + 1));
  const wellness = wellnessSummary({ moods, symptoms, sleep }, today);
  const estimatedPhase = suppressed
    ? { phase: 'undetermined', cycleDay: null, fertileWindow: null, disclaimer: 'Cycle forecasts are paused while hormonal no-bleed tracking is enabled.' }
    : estimatePhase({ records, closed, next, medianDays, medianPeriodDays, today, asOf, recorded, estimated });
  const consistency = cycleConsistency(recent);
  const correlations = phaseCorrelations(records, moods, symptoms, sleep);
  return {
    asOf,
    goalMode,
    hormonalNoBleed: suppressed,
    irregularMode: irregular,
    pregnancy: goalMode === 'pregnancy' ? estimatePregnancy(pregnancyStart, today) : null,
    cycle: {
      loggedPeriods: records.length,
      closedPeriods: closed.length,
      latestStart: latest ? dateAt(latest.start) : null,
      openPeriod: Boolean(latest && latest.end === null),
      intervals,
      medianDays,
      medianPeriodDays,
      consistency,
      phaseToday: suppressed ? 'undetermined' : recorded ? 'recorded-menstrual-day' : estimated ? 'estimated-menstrual-start' : 'undetermined',
      estimatedPhase,
      flags: cycleFlags(recent, closed),
      next,
    },
    wellness: {
      ...wellness,
      wellbeing: wellbeingScore(wellness),
    },
    fertility: fertilitySummary(fertility, today),
    correlations,
    lutealShift: computeLutealShift(correlations),
    stories: buildStories({ recent, medianDays, consistency, correlations, moods, sleep }),
    perimenopause: perimenopauseTrend(symptoms, sleep, today),
    habitsSummary: habitsSummary(habits, medications, today),
    kicksCount: Array.isArray(kicks) ? kicks.length : 0,
  };
}
