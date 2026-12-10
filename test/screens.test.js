import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { createImage } from '../src/components.js';
import { bbtChart, dateKey, monthDays, renderAppHeader, renderPreferencesSheet, renderScreen, routeFromHash, routes, symptoms } from '../src/screens.js';
import { CYCLE_SYNC_PHASES, getCycleSyncPlan, resolveSyncPhase } from '../src/cycle-sync-data.js';
import { COMPANION_SCENES, MOOD_SCENE_CATALOG, SPIRIT_MOODS, MOOD_COMPANION_CONFIG, getCompanionScene, moodAssetSlug, normalizeSpiritMood, renderMoodCompanion, renderSpiritRig } from '../src/mood-companion.js';
import { SYMPTOM_VISUALS, renderSymptomIcon, renderSymptomPreview } from '../src/symptom-visuals.js';
import { getRatingFeedback, renderWellnessRatingCard } from '../src/wellness-ratings.js';
import { renderOpeningSplash } from '../src/opening-loader.js';
import { clampWaterGlasses, renderHabitsSheetMarkup } from '../src/wellness-sheets.js';
import { appServer } from '../server.mjs';
import { analyzeHistory } from '../backend/cycle-intelligence.mjs';

const assetRoot = new URL('../public/assets/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('catalog.json', assetRoot), 'utf8'));
const image = createImage(catalog);
const preview = {
  step: 0, name: '<visitor>', mood: 'Calm', journal: [], symptoms: [], cycles: [], sleep: [], moods: [],
  selectedDate: '', month: { year: 2024, month: 1 }, companionTopic: -1, reduceMotion: false,
};

test('all 22 routes render a page heading and resolve every artwork reference', async () => {
  assert.equal(routes.size, 22);
  for (const route of routes) {
    const markup = renderScreen(routeFromHash('#/' + route), image, preview);
    assert.match(markup, /<h1 id="page-title"/, route);
    for (const match of markup.matchAll(/<img [^>]*src="\/assets\/([^"]+)"[^>]*alt="[^"]*"/g)) {
      await stat(new URL(match[1], assetRoot));
    }
    assert.equal(markup.match(/<img /g)?.length ?? 0, [...markup.matchAll(/<img [^>]*alt="/g)].length);
    assert.doesNotMatch(markup, /<visitor>/);
  }
});

test('calendar lays out February correctly in leap and common years', () => {
  const leap = monthDays(2024, 1);
  assert.deepEqual(leap.slice(0, 5), [null, null, null, 1, 2]);
  assert.equal(leap.at(-1), 29);
  assert.equal(monthDays(2025, 1).at(-1), 28);
  assert.equal(dateKey(new Date(2024, 1, 9)), '2024-02-09');
});

test('mobile mood artwork decorates labeled controls and paused tracking suppresses forecasts', () => {
  for (const route of ['home', 'mood']) {
    const screen = renderScreen(routeFromHash('#/' + route), image, preview);
    const choices = [...screen.matchAll(/data-mood="(\w+)" aria-pressed="(true|false)"[^>]*><span[^>]*>[\s\S]*?src="\/assets\/mood\/(\w+)(?:-clean)?\.webp"[^>]*alt=""/g)];
    assert.equal(choices.length, 5);
    assert.ok(choices.every(([, label, selected, slug]) => label.toLowerCase() === slug && (selected === 'true') === (label === 'Calm')));
    if (route === 'home') {
      assert.match(screen, /\/assets\/editorial\/chiffon-orbit\.webp/);
    } else {
      assert.match(screen, /data-mood-hero[^>]*>.*data-companion-mood="Calm"/s);
      assert.match(screen, /data-spirit-rig="Calm"/);
      assert.match(screen, /src="\/assets\/mood\/calm-clean\.webp"/);
      assert.match(screen, /Nikmati ketenanganmu hari ini\./);
    }
  }
  const paused = renderScreen(routeFromHash('#/home'),image,{ ...preview, account:{ consent:false } });
  const empty = renderScreen(routeFromHash('#/home'),image,preview);
  assert.match(empty, /Saved period starts appear here/);
  assert.doesNotMatch(empty, /class="estimate-date"/);
  assert.match(paused, /Tracking is paused/);
  assert.equal([...paused.matchAll(/data-mood="\w+" aria-pressed="\w+" disabled/g)].length, 5);
  assert.doesNotMatch(paused, /Next period estimate/);
});

test('Phase 12 renders daily insight, fertility, pregnancy mode, and partner screens', () => {
  const today = dateKey(new Date());
  const home = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: true, goalMode: 'ttc' },
    analysis: {
      goalMode: 'ttc',
      cycle: { phaseToday: 'undetermined', estimatedPhase: { phase: 'fertile', cycleDay: 14 }, next: { status: 'insufficient-history' } },
      wellness: { wellbeing: { score: 82, label: 'High', factors: ['energy', 'sleep'] } },
    },
  });
  assert.match(home, /Trying to conceive \(TTC\)/);
  assert.match(home, /data-phase="fertile"/);
  assert.match(home, /data-action="fertility-dialog"/);

  const fertility = renderScreen(routeFromHash('#/fertility'), image, {
    ...preview,
    fertility: [{ date: today, bbt: 36.55, mucus: 'Egg-white', lh: 'Peak', flow: null }],
  });
  assert.match(fertility, /36\.55°C/);
  assert.match(fertility, /LH: Peak/);

  const partner = renderScreen(routeFromHash('#/partner?token=sampletoken1234567890123456789012'), image, {
    ...preview,
    partnerView: { name: 'Ayu', phase: 'follicular', cycleDay: 8, disclaimer: 'Planning only.' },
  });
  assert.match(partner, /Ayu’s summary/);
  assert.match(partner, /Cycle day 8/);
});

test('Today combines observed cycle data with real daily logs and consent-aware actions', () => {
  const route = routeFromHash('#/home');
  const today = dateKey(new Date());
  const populated = { ...preview, mood:'Calm', cycles:[{ start:today, end:today }],
    moods:[{ date:today, mood:'Calm', energy:4, stress:2 }], sleep:[{ date:today, minutes:462 }],
    symptoms:[{ date:today, name:'Cramps', severity:'Mild', time:'09:15' }, { date:'2000-01-01' }],
    analysis:{ cycle:{ phaseToday:'recorded-menstrual-day', next:{ status:'estimated', from:today, to:today } } },
  };
  const home = renderScreen(route, image, populated);
  assert.equal([...home.matchAll(/class="today-log-art" src="\/assets\/editorial\/today-(symptoms|sleep|fertility|habits)\.webp"[^>]* alt=""/g)].length, 4);
  assert.match(home, /cycle-glance[\s\S]*Day<\/span><strong>1[\s\S]*cycle-estimate[\s\S]*>Estimate</);
  assert.match(home, /Calm logged[\s\S]*Energy 4\/5[\s\S]*Stress 2\/5/);
  assert.match(home, /data-action="symptom-dialog"[^>]*>[\s\S]*1 entry today/);
  assert.match(home, /data-action="sleep-dialog"[^>]*>[\s\S]*7 h 42 min/);
  assert.match(home, /today-care" href="#\/companion\?prompt=insights-symptoms"/);
  const draft = renderScreen(routeFromHash('#/companion?prompt=phase'), image, { ...preview, care:{ status:'ready', turns:[] } });
  assert.match(draft, /aria-label="Message Lumi"[^>]*>What do cycle phases mean\?<\/textarea>/);
  const empty = renderScreen(route, image, preview);
  assert.match(empty, /Log first period/);
  assert.doesNotMatch(empty, /class="cycle-estimate"|class="today-energy"/);
  const paused = renderScreen(route, image, { ...populated, account:{ consent:false } });
  assert.match(paused, /Manage tracking[\s\S]*Symptom history[\s\S]*Sleep history/);
  assert.doesNotMatch(paused, /data-action="(?:today-period|symptom|sleep)-dialog"|class="cycle-estimate"/);
});

test('AI Care shows Lumi in empty and populated chat and keeps the latest reply focusable', () => {
  const render = (care) => renderScreen(routeFromHash('#/companion'),image,{ ...preview, care });
  const base = { status:'ready', language:'en', turns:[] };
  assert.match(render(base), /aria-label="Wave to Lumi"><span class="lumi-live-rig care-portrait"[\s\S]*?<img class="lumi-base-img" src="\/assets\/care\/lumi\.webp"[^>]*alt="Lumi,[^>]*data-mascot-motion="\/assets\/care\/lumi-wave\.gif"/);
  const turn = { question:'Can you explain this?', language:'en', reply:{ kind:'education', sources:[], paragraphs:['Reply'] } };
  const populated = render({ ...base, turns:[turn] });
  assert.match(populated, /class="care-reply"><span class="lumi-live-rig care-avatar"[\s\S]*?<img class="lumi-base-img" src="\/assets\/care\/lumi\.webp"[^>]*alt=""/);
  assert.match(populated, /id="latest-answer" tabindex="-1"/);
  assert.doesNotMatch(populated, /data-care-prompt=/);
  const waiting = render({ ...base, pending:'A <draft> question' });
  assert.match(waiting, /data-care-empty hidden/);
  assert.match(waiting, /A &lt;draft&gt; question/);
  assert.match(waiting, /class="care-reply care-waiting"><span class="lumi-live-rig care-avatar" data-lumi-rig data-lumi-mode="thinking"[\s\S]*?<img[^>]*data-mascot-motion="\/assets\/care\/lumi-thinking\.gif"/);
  assert.match(waiting, /aria-label="Send message" disabled/);
  assert.match(waiting, /data-care-progress>Lumi is preparing a reply/);
  assert.match(render({ status:'error' }), /role="alert"/);
});

test('energy and stress offer exclusive 1–5 selections and a reversible unlogged state', () => {
  const route = routeFromHash('#/mood');
  const entry = { date:dateKey(new Date()), mood:'Calm', energy:4, stress:2 };
  const populated = renderScreen(route,image,{ ...preview, moods:[entry] });
  for (const [name, selected] of [['energy',4],['stress',2]]) {
    const inputs = [...populated.matchAll(new RegExp(`type="radio" name="${name}" value="(\\d*)"[^>]*>`, 'g'))];
    assert.deepEqual(inputs.map(match => match[1]), ['1','2','3','4','5','']);
    assert.deepEqual(inputs.filter(match => match[0].includes(' checked')).map(match => match[1]), [String(selected)]);
    assert.match(renderScreen(route,image,preview), new RegExp(`name="${name}" value="" checked`));
  }
});

test('route filters work and unrecognized addresses return the welcome screen', () => {
  const wellness = routeFromHash('#/wellness?topic=Cycle%20basics');
  assert.equal(wellness.query.get('topic'), 'Cycle basics');
  const markup = renderScreen(wellness, image, preview);
  assert.match(markup, /Exploring cycle language/);
  assert.doesNotMatch(markup, /Sleep & recovery/);
  assert.equal(routeFromHash('#/unknown').name, 'welcome');
});

test('local server serves application entry points and artwork', async () => {
  const events = [];
  const server = appServer({ logRequest:event => events.push(event) });
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [path, kind] of [
      ['/', 'text/html'], ['/src/app.js', 'text/javascript'], ['/src/styles.css', 'text/css'],
      ['/assets/catalog.json', 'application/json'], ['/assets/editorial/hero-fabric.webp', 'image/webp'],
      ['/assets/care/lumi-wave.gif?play=1', 'image/gif'], ['/assets/care/lumi-listening.gif', 'image/gif'], ['/assets/care/lumi-thinking.gif', 'image/gif'],
      ['/assets/fonts/fraunces-latin.woff2', 'font/woff2'],
      ['/assets/fonts/plus-jakarta-sans-latin.woff2', 'font/woff2'],
    ]) {
      const response = await fetch(origin + path);
      assert.equal(response.status, 200, path);
      assert.ok(response.headers.get('content-type').startsWith(kind));
      assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
      assert.match(response.headers.get('content-security-policy'), /font-src 'self'/);
      assert.equal(response.headers.get('x-frame-options'), 'DENY');
      await response.arrayBuffer();
    }
    assert.equal((await fetch(origin + '/missing')).status, 404);
    const health = await fetch(origin + '/healthz?probe=synthetic-marker');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await health.json(), { status:'ok' });
    const healthHead = await fetch(origin + '/healthz', { method:'HEAD' });
    assert.equal(healthHead.status, 200);
    assert.equal(await healthHead.text(), '');
    assert.equal((await fetch(origin + '/healthz', { method:'POST' })).status, 405);
    assert.ok(events.some(event => event.route === 'health' && event.status === 200));
    for (const event of events) {
      assert.deepEqual(Object.keys(event).sort(), ['duration_ms','event','route','status']);
      assert.ok(Number.isFinite(event.duration_ms));
    }
    assert.doesNotMatch(JSON.stringify(events), /synthetic-marker/);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('static assets revalidate without transferring the image body or caching private responses', async () => {
  const server = appServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    const url = origin + '/assets/editorial/hero-fabric.webp';
    const image = await fetch(url);
    const bytes = await image.arrayBuffer();
    assert.ok(bytes.byteLength > 50_000);
    const tag = image.headers.get('etag');
    assert.match(tag, /^W\//);
    assert.equal(image.headers.get('cache-control'), 'public, max-age=300');
    const head = await fetch(url, { method:'HEAD' });
    assert.equal(head.headers.get('etag'), tag);
    assert.equal(Number(head.headers.get('content-length')), bytes.byteLength);
    assert.equal(await head.text(), '');
    const cached = await fetch(url, { headers:{ 'If-None-Match':'"old", ' + tag.slice(2) } });
    assert.equal(cached.status, 304);
    assert.equal(await cached.text(), '');
    const stale = await fetch(url, { headers:{ 'If-None-Match':'"old"' } });
    assert.equal(stale.status, 200);
    await stale.arrayBuffer();
    const session = await fetch(origin + '/api/session', { headers:{ 'If-None-Match':tag } });
    assert.equal(session.status, 200);
    assert.equal(session.headers.get('cache-control'), 'no-store');
    assert.equal(session.headers.get('etag'), null);
    assert.deepEqual(await session.json(), { user:null });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('Insights selects the latest observed interval and retains all recorded intervals', () => {
  const intervals = [
    { from:'2026-10-17', to:'2026-11-15', days:29 },
  ];
  const analysis = { cycle:{ loggedPeriods:2, medianDays:29, medianPeriodDays:5, intervals }, wellness:{
    from:'2026-10-30', through:'2026-11-28', moodDays:0, symptomCount:0, sleepMinutes:{ count:0 },
  } };
  const markup = renderScreen(routeFromHash('#/insights'), image, { ...preview, insightsTab: 'trends', analysis });
  assert.match(markup, /class="insight-figure">29/);
  assert.match(markup, /src="\/assets\/editorial\/insights-crescent\.webp"[^>]*alt=""/);
  assert.match(markup, /data-insight="interval" data-value="2026-11-15" aria-pressed="true"/);
  assert.match(markup, /View all dates/);
  const reportTabMarkup = renderScreen(routeFromHash('#/insights'), image, { ...preview, insightsTab: 'report', analysis });
  assert.match(reportTabMarkup, /href="#\/report">Open health report/);
});

test('Insights keeps the selected day across filters and renders zero sleep and multiple symptoms', () => {
  const day = '2026-11-15';
  const analysis = { cycle:{ loggedPeriods:0, medianDays:null, medianPeriodDays:null, intervals:[] }, wellness:{
    from:'2026-10-30', through:'2026-11-28', moodDays:1, symptomCount:2, sleepMinutes:{ count:1 },
  } };
  const state = { ...preview, insightsTab: 'trends', analysis, insights:{ filter:'sleep', day }, moods:[{ date:'2026-11-20', mood:'Calm', energy:0, stress:null }],
    symptoms:[{date:day,name:'Cramps',severity:'Mild'},{date:day,name:'<Custom>',severity:'Moderate'}],
    sleep:[{date:day,minutes:0,quality:'Poor'}],
  };
  const markup = renderScreen(routeFromHash('#/insights'), image, state);
  assert.equal([...markup.matchAll(/data-insight="day"/g)].length, 30);
  assert.match(markup, /data-insight="filter" data-value="sleep" aria-pressed="true"/);
  assert.match(markup, /data-insight="day" data-value="2026-11-15" aria-pressed="true"/);
  assert.match(markup, /Cramps.*Mild.*&lt;Custom&gt;.*Moderate/s);
  assert.match(markup, /0 h 0 min · Poor/);
  assert.equal([...markup.matchAll(/class="insight-metric-icon"/g)].length, 3);
  assert.match(markup, /href="#\/companion\?prompt=insights-symptoms"/);
  const noData = renderScreen(routeFromHash('#/insights'), image, { ...state, account:{ consent:false } });
  assert.match(noData, /No personal insights yet/);
  assert.doesNotMatch(noData, /data-insight="day"/);
});

test('Lumi shortcuts open editable education drafts without opting into saved history', () => {
  const state = { ...preview, care:{ status:'ready', turns:[], language:'en' } };
  const markup = renderScreen(routeFromHash('#/companion?prompt=insights-sleep'), image, state);
  assert.match(markup, /name="question"[^>]*>What can I look for in my sleep patterns\?<\/textarea>/);
  assert.match(markup, /<input type="checkbox" name="history" aria-describedby="care-history-scope">/);
  assert.doesNotMatch(renderScreen(routeFromHash('#/companion?prompt=private-data'), image, state), /private-data/);
});

test('Today week renders seven local dates across a year boundary, with detail and consent-aware actions', async () => {
  const { renderTodayWeek } = await import('../src/screens.js');
  const today = '2026-01-03';
  const symptoms = [
    {date:today,name:'<Cramps>',severity:'Moderate',time:'09:15'},
    {date:today,name:'Headache',severity:'Mild',time:'08:30'},
    {date:'2025-12-27',name:'Older symptom',severity:'Mild',time:'08:00'},
  ];
  const state = { ...preview, symptoms, sleep:[{date:today,minutes:0,quality:'Poor'}] };
  const markup = renderTodayWeek(image,state,today);
  assert.deepEqual([...markup.matchAll(/data-today-week-day="([^"]+)"/g)].map(match => match[1]),
    ['2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03']);
  assert.match(markup, /data-today-week-day="2026-01-03" aria-pressed="true" aria-current="date"/);
  assert.match(markup, /No records/);
  assert.match(markup, /&lt;Cramps&gt; · Moderate · 09:15/);
  assert.match(markup, /Headache · Mild · 08:30/);
  assert.match(markup, /0 h 0 min · Poor/);
  assert.doesNotMatch(markup, /Older symptom|<Cramps>/);
  const empty = { ...state, todayWeekDay:'2025-12-29' };
  assert.match(renderTodayWeek(image,empty,today), /data-action="week-symptom-dialog" data-week-date="2025-12-29"/);
  assert.match(renderTodayWeek(image,empty,today), /data-action="week-sleep-dialog" data-week-date="2025-12-29"/);
  assert.doesNotMatch(renderTodayWeek(image,{...empty,account:{consent:false}},today), /data-action="week-/);
  assert.match(renderTodayWeek(image,{...state,todayWeekDay:'2025-12-27'},today), /2026-01-03" aria-pressed="true"/);
});

test('Today quick symptom form requires an explicit symptom and severity with editable timing', async () => {
  const { symptomForm } = await import('../src/screens.js');
  const quick = symptomForm({today:'2026-11-29',time:'09:15',quick:true});
  for (const name of ['name','severity']) {
    assert.match(quick, new RegExp('type="radio" name="' + name + '"[^>]* required'));
  }
  assert.doesNotMatch(quick, /\bchecked\b/);
  assert.match(quick, /<details data-symptom-timing>[\s\S]*name="date"[^>]*value="2026-11-29"[\s\S]*name="time"[^>]*value="09:15"/);
  assert.match(quick, /data-custom-symptom hidden[\s\S]*name="custom"[^>]*disabled/);
  assert.match(symptomForm({today:'2026-11-29',time:'09:15'}), /<select name="name"/);
});

test('Phase 13 renders BBT curve chart, Indonesian UI, pregnancy checklist, and settings controls', () => {
  const emptyCurve = bbtChart([{ date: '2026-11-29', bbt: 36.45 }], null, '2026-12-01', 'en');
  assert.match(emptyCurve, /Log at least two BBT readings/);

  const curve = bbtChart([
    { date: '2026-11-28', bbt: 36.4 },
    { date: '2026-11-29', bbt: 36.55 },
    { date: '2026-11-30', bbt: 36.7 },
  ], { from: '2026-11-28', to: '2026-11-30' }, '2026-12-01', 'en');
  assert.match(curve, /<svg /);
  assert.match(curve, /<polyline /);
  assert.equal([...curve.matchAll(/class="bbt-point"/g)].length, 3);

  const idHome = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: true, language: 'id', goalMode: 'perimenopause' },
    analysis: { goalMode: 'perimenopause', cycle: { phaseToday: 'undetermined', estimatedPhase: { phase: 'undetermined' }, next: { status: 'insufficient-history' } }, wellness: {} },
  });
  assert.match(idHome, /Selamat datang/);
  assert.match(idHome, /Check-in harian/);
  assert.match(idHome, /Perimenopause/);

  const preg = renderScreen(routeFromHash('#/pregnancy'), image, {
    ...preview,
    account: { consent: true, goalMode: 'pregnancy' },
    pregnancyChecklist: ['folic-acid'],
    analysis: { goalMode: 'pregnancy', pregnancy: { weeks: 10, days: 2, trimester: 1, dueDate: '2027-06-28' }, cycle: { next: {} }, wellness: {} },
  });
  assert.match(preg, /data-checklist-item="folic-acid" checked/);

  const settingsMarkup = renderScreen(routeFromHash('#/settings'), image, preview);
  assert.match(settingsMarkup, /<select name="language"/);
  assert.match(settingsMarkup, /data-form="healthImport"/);
});

test('Phase 14 renders habits, kick counter, insights correlations/flags/perimenopause, PIN settings, and Indonesian screens', () => {
  const today = dateKey(new Date());
  const habitsMarkup = renderScreen(routeFromHash('#/habits'), image, {
    ...preview,
    account: { consent: true, contraceptionMethod: 'pill', language: 'id' },
    habits: [{ date: today, waterGlasses: 8, weightKg: 58.5, intimacy: 'protected', tags: ['Caffeine'] }],
    medications: [{ date: today, time: '08:00', name: 'Birth control pill', category: 'contraception', status: 'taken' }],
  });
  assert.match(habitsMarkup, /Kebiasaan &amp; obat|Kebiasaan & obat/);
  assert.match(habitsMarkup, /8 glasses/);
  assert.match(habitsMarkup, /Birth control pill/);

  const pregMarkup = renderScreen(routeFromHash('#/pregnancy'), image, {
    ...preview,
    account: { consent: true, goalMode: 'pregnancy' },
    kickSession: { kicks: 4, startedAt: '10:15' },
    kicks: [{ date: today, startedAt: '09:00', kicks: 10, durationSec: 300 }],
    analysis: { goalMode: 'pregnancy', pregnancy: { weeks: 28, days: 1, trimester: 3, dueDate: '2027-02-20' }, cycle: { next: {} }, wellness: {} },
  });
  assert.match(pregMarkup, /data-kick-counter/);
  assert.match(pregMarkup, /<strong>4<\/strong> kicks/);
  assert.match(pregMarkup, /10 kicks/);

  const insightsPatterns = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    insightsTab: 'patterns',
    account: { consent: true, goalMode: 'perimenopause' },
    analysis: {
      goalMode: 'perimenopause',
      cycle: {
        loggedPeriods: 2,
        intervals: [{ from: '2026-10-01', to: '2026-10-20', days: 19 }],
        medianDays: 19,
        medianPeriodDays: 5,
        flags: [{ code: 'short-cycle', message: 'One or more recent cycle intervals were shorter than 21 days.' }],
        next: { status: 'insufficient-history' },
      },
      wellness: { from: '2026-11-01', through: '2026-11-30', moodDays: 1, moodCounts: [], symptomCount: 1, symptomDays: 1, symptomCounts: [], energy: { count: 0, average: null }, stress: { count: 0, average: null }, sleepMinutes: { count: 0, average: null } },
      correlations: { symptomsByPhase: { menstrual: [{ name: 'Cramps', count: 2 }] }, averagesByPhase: { menstrual: { energy: 2, stress: 4, sleepHours: 7, days: 1 } } },
      perimenopause: { recent30: { hotFlashes: 3, nightSweats: 1, poorSleep: 2, total: 6 }, trend: 'increasing' },
      habitsSummary: { loggedDays: 2, averageWater: 7.5, latestWeight: 58.2, intimacyDays: 1, topTags: [{ name: 'Workout', count: 2 }], medsTaken: 2, medsMissed: 0 },
    },
  });
  const insightsReport = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    insightsTab: 'report',
    account: { consent: true, goalMode: 'perimenopause' },
    analysis: {
      goalMode: 'perimenopause',
      cycle: {
        loggedPeriods: 2,
        intervals: [{ from: '2026-10-01', to: '2026-10-20', days: 19 }],
        medianDays: 19,
        medianPeriodDays: 5,
        flags: [{ code: 'short-cycle', message: 'One or more recent cycle intervals were shorter than 21 days.' }],
        next: { status: 'insufficient-history' },
      },
      wellness: { from: '2026-11-01', through: '2026-11-30', moodDays: 1, moodCounts: [], symptomCount: 1, symptomDays: 1, symptomCounts: [], energy: { count: 0, average: null }, stress: { count: 0, average: null }, sleepMinutes: { count: 0, average: null } },
      correlations: { symptomsByPhase: { menstrual: [{ name: 'Cramps', count: 2 }] }, averagesByPhase: { menstrual: { energy: 2, stress: 4, sleepHours: 7, days: 1 } } },
      perimenopause: { recent30: { hotFlashes: 3, nightSweats: 1, poorSleep: 2, total: 6 }, trend: 'increasing' },
      habitsSummary: { loggedDays: 2, averageWater: 7.5, latestWeight: 58.2, intimacyDays: 1, topTags: [{ name: 'Workout', count: 2 }], medsTaken: 2, medsMissed: 0 },
    },
  });
  assert.match(insightsReport, /Cycle pattern notices/);
  assert.match(insightsPatterns, /Phase patterns & correlations/);
  assert.match(insightsPatterns, /Perimenopause 30-day trend/);
  assert.match(insightsPatterns, /Habits & meds summary/);

  const settingsMarkup = renderScreen(routeFromHash('#/settings'), image, { ...preview, account: { consent: true, hasPin: true } });
  assert.match(settingsMarkup, /<select name="contraceptionMethod"/);
  assert.match(settingsMarkup, /name="hormonalNoBleed"/);
  assert.match(settingsMarkup, /data-action="pin-dialog"/);

  for (const [route, expected] of [['#/mood', /Pelacak suasana hati/], ['#/symptoms', /Pelacak gejala/], ['#/sleep', /Pelacak tidur/]]) {
    assert.match(renderScreen(routeFromHash(route), image, { ...preview, account: { consent: true, language: 'id' } }), expected);
  }
});

test('Cycle calendar renders continuous range capsules, layer modes, live Day Inspector, and visual history bars', () => {
  // February 2024: 2024-02-01 is Thursday (col 3), 2024-02-03 is Saturday (col 5), 2024-02-04 is Sunday (col 6), 2024-02-05 is Monday (col 0)
  const baseCycleState = {
    ...preview,
    month: { year: 2024, month: 1 },
    selectedDate: '2024-02-04',
    account: { consent: true, goalMode: 'cycle' },
    cycles: [
      { start: '2024-01-05', end: '2024-01-09', source: 'range' },
      { start: '2024-02-02', end: '2024-02-05', source: 'range' },
    ],
    moods: [{ date: '2024-02-04', mood: 'Radiant', energy: 4, stress: 2 }],
    symptoms: [{ date: '2024-02-04', name: 'Cramps', severity: 'Mild', time: '09:30' }],
    sleep: [{ date: '2024-02-04', minutes: 450, quality: 'Restful' }],
    fertility: [{ date: '2024-02-04', bbt: 36.42, mucus: 'Creamy', lh: 'Negative', flow: 'Medium' }],
    analysis: {
      goalMode: 'cycle',
      cycle: {
        loggedPeriods: 2,
        phaseToday: 'follicular',
        next: { status: 'estimated', date: '2024-02-22', from: '2024-02-20', to: '2024-02-22', intervalsUsed: 3 },
        estimatedPhase: { phase: 'fertile', fertileWindow: { from: '2024-02-14', to: '2024-02-15' } },
      },
      wellness: {},
    },
  };

  const allMarkup = renderScreen(routeFromHash('#/cycle'), image, baseCycleState);
  // Continuous logged period range splits cleanly across Sunday/Monday boundary
  assert.match(allMarkup, /data-date="2024-02-02"[^>]*class="cal-cell logged range-start"/);
  assert.match(allMarkup, /data-date="2024-02-03"[^>]*class="cal-cell logged range-mid"/);
  assert.match(allMarkup, /data-date="2024-02-04"[^>]*aria-pressed="true"[^>]*class="cal-cell logged range-end"/);
  assert.match(allMarkup, /data-date="2024-02-05"[^>]*class="cal-cell logged range-single"/);
  // Estimated start & fertile windows keep continuous range classes
  assert.match(allMarkup, /data-date="2024-02-20"[^>]*class="cal-cell predicted range-start"/);
  assert.match(allMarkup, /data-date="2024-02-14"[^>]*class="cal-cell fertile range-start"/);
  assert.match(allMarkup, /data-date="2024-02-15"[^>]*class="cal-cell fertile range-end"/);

  // Layer "all" includes mini mood art + symptom + body dots
  assert.match(allMarkup, /data-layer="all" aria-pressed="true"/);
  assert.match(allMarkup, /class="cal-mood-mini" src="\/assets\/mood\/radiant\.webp"[^>]*alt=""/);
  assert.match(allMarkup, /cal-dot--symptom/);
  assert.match(allMarkup, /cal-dot--body/);

  // Layer "cycle" hides mini mood art and shows Today quick jump
  const cycleMarkup = renderScreen(routeFromHash('#/cycle'), image, { ...baseCycleState, calendarLayer: 'cycle' });
  assert.match(cycleMarkup, /data-layer="cycle" aria-pressed="true"/);
  assert.match(cycleMarkup, /data-action="month-today"/);
  assert.doesNotMatch(cycleMarkup, /class="cal-mood-mini/);

  // Layer "mood" highlights focused mood icon
  const moodLayerMarkup = renderScreen(routeFromHash('#/cycle'), image, { ...baseCycleState, calendarLayer: 'mood' });
  assert.match(moodLayerMarkup, /class="cal-mood-mini cal-mood-mini--focus"/);

  // Live Day Inspector displays all recorded health details for 2024-02-04 and quick-log actions
  assert.match(allMarkup, /data-cycle-inspector[\s\S]*Feb 4, 2024[\s\S]*Radiant · Energy 4\/5 · Stress 2\/5[\s\S]*Cramps · Mild · 09:30[\s\S]*7 h 30 min · Restful[\s\S]*BBT 36\.42°C · Creamy · LH Negative/);
  assert.match(allMarkup, /data-action="cycle-symptom-dialog" data-cycle-date="2024-02-04"/);
  assert.match(allMarkup, /data-action="cycle-sleep-dialog" data-cycle-date="2024-02-04"/);
  assert.match(allMarkup, /data-action="cycle-fertility-dialog" data-cycle-date="2024-02-04"/);

  // Cycle History renders proportional bars + Edit buttons
  assert.match(allMarkup, /class="cycle-bars"[\s\S]*class="period-bar-row"[\s\S]*data-period-start="2024-02-02"[\s\S]*28 days cycle/);

  // Paused consent suppresses forecasts & quick-add buttons in inspector
  const pausedMarkup = renderScreen(routeFromHash('#/cycle'), image, { ...baseCycleState, account: { consent: false } });
  assert.doesNotMatch(pausedMarkup, /class="cal-cell predicted|class="cal-cell fertile/);
  assert.doesNotMatch(pausedMarkup, /data-action="cycle-/);
  assert.match(pausedMarkup, /Tracking is paused/);
});

test('Insights Storytelling Hub renders Body Stories, SVG rhythm curve, Symptom & Mood Detective, 4-phase map, and Doctor Prep', async () => {
  const { careDraft } = await import('../src/screens.js');
  assert.match(careDraft('visit'), /doctor visit/i);

  const insightsState = {
    ...preview,
    insights: { detective: 'mood:radiant' },
    moods: [
      { date: '2026-11-12', mood: 'Tired', energy: 2, stress: 4 },
      { date: '2026-11-20', mood: 'Radiant', energy: 5, stress: 1 },
    ],
    sleep: [
      { date: '2026-11-12', minutes: 360, quality: 'Poor' },
      { date: '2026-11-20', minutes: 480, quality: 'Restful' },
    ],
    symptoms: [{ date: '2026-11-12', name: 'Cramps', severity: 'Moderate' }],
    analysis: {
      cycle: {
        loggedPeriods: 4,
        medianDays: 28,
        medianPeriodDays: 5,
        consistency: { status: 'steady', label: 'Steady rhythm', spread: 1, withinTypicalRange: true },
        intervals: [
          { from: '2026-08-20', to: '2026-09-17', days: 28 },
          { from: '2026-09-17', to: '2026-10-16', days: 29 },
          { from: '2026-10-16', to: '2026-11-13', days: 28 },
        ],
      },
      wellness: {
        from: '2026-10-30',
        through: '2026-11-28',
        moodDays: 2,
        symptomCount: 1,
        symptomDays: 1,
        symptomCounts: [{ name: 'Cramps', count: 1, days: 1 }],
        sleepMinutes: { count: 2, average: 420 },
      },
      correlations: {
        symptomsByPhase: { menstrual: [{ name: 'Cramps', count: 1 }] },
        averagesByPhase: {
          menstrual: { energy: 2, stress: 4, sleepHours: 6, days: 1, dominantMood: 'Tired' },
          follicular: { energy: 5, stress: 1, sleepHours: 8, days: 1, dominantMood: 'Radiant' },
        },
        detective: [
          { id: 'symptom:cramps', kind: 'symptom', name: 'Cramps', total: 2, peakPhase: 'menstrual', byPhase: { menstrual: 2, follicular: 0, fertile: 0, luteal: 0 } },
          { id: 'mood:radiant', kind: 'mood', name: 'Radiant', total: 3, peakPhase: 'follicular', byPhase: { menstrual: 0, follicular: 2, fertile: 1, luteal: 0 } },
        ],
      },
      stories: [
        { id: 'cycle-rhythm', kind: 'cycle', phase: 'follicular', headline: 'Steady rhythm (28d median)', metric: '±1d', detail: 'Across 3 recent intervals.', prompt: 'visit' },
        { id: 'energy-peak', kind: 'energy', phase: 'follicular', headline: 'Energy peaks in Follicular', metric: '5/5 vs 2/5', detail: 'Higher energy.', prompt: 'insights-mood' },
      ],
    },
  };

  const enOverview = renderScreen(routeFromHash('#/insights'), image, insightsState);
  assert.match(enOverview, /Your body stories[\s\S]*±1d[\s\S]*Steady rhythm \(28d median\)/);
  assert.match(enOverview, /Ask Lumi about my patterns/);
  assert.match(enOverview, /class="surface insight-doctor-card"[\s\S]*href="#\/report">Open health report[\s\S]*href="#\/companion\?prompt=visit"[\s\S]*Encrypted locally on this device/);

  const enTrends = renderScreen(routeFromHash('#/insights'), image, { ...insightsState, insightsTab: 'trends' });
  assert.match(enTrends, /class="insight-rhythm-svg"[\s\S]*class="rhythm-band"[\s\S]*class="rhythm-line"/);
  assert.match(enTrends, /data-status="steady">Steady rhythm · ±1d/);

  const enPatterns = renderScreen(routeFromHash('#/insights'), image, { ...insightsState, insightsTab: 'patterns' });
  assert.match(enPatterns, /data-insight="detective" data-value="mood:radiant" aria-pressed="true"/);
  assert.match(enPatterns, /data-insight-detail="detective"[\s\S]*Most frequent in Follicular/);
  assert.match(enPatterns, /class="phase-corr-card" data-phase="menstrual"[\s\S]*class="phase-mood-art"[^>]*alt=""[\s\S]*Cramps \(1\)/);

  const idOverview = renderScreen(routeFromHash('#/insights'), image, { ...insightsState, account: { consent: true, language: 'id' } });
  assert.match(idOverview, /Cerita tubuh Anda/);
  assert.match(idOverview, /Persiapan konsultasi dokter/);
  assert.match(idOverview, /Terenkripsi lokal di perangkat ini/);

  const idPatterns = renderScreen(routeFromHash('#/insights'), image, { ...insightsState, insightsTab: 'patterns', account: { consent: true, language: 'id' } });
  assert.match(idPatterns, /Detektif gejala &amp; suasana hati|Detektif gejala & suasana hati/);
});

test('Home renders Phase-Adaptive Companion Hero, SVG progress ring, empathetic whispers, and mood validation', () => {
  const today = dateKey(new Date());
  const d11 = new Date();
  d11.setDate(d11.getDate() - 10);
  const start = dateKey(d11);
  const fertileHome = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    mood: 'Radiant',
    cycles: [{ start, end: start }],
    moods: [{ date: today, mood: 'Radiant', energy: 4, stress: 2 }],
    analysis: {
      cycle: { phaseToday: 'undetermined', estimatedPhase: { phase: 'fertile', cycleDay: 11 }, medianDays: 28, next: { status: 'estimated', from: today, to: today } },
      wellness: {},
    },
  });
  assert.match(fertileHome, /class="surface cycle-glance" data-phase="fertile"/);
  assert.match(fertileHome, /class="cycle-progress-svg"[\s\S]*class="cycle-ring-fill"/);
  assert.match(fertileHome, /class="cycle-companion-art" src="\/assets\/cycle\/ovulatory-live\.gif"[^>]*alt=""/);
  assert.match(fertileHome, /Bright, expressive window — enjoy your rhythm\./);
  assert.match(fertileHome, /class="mood-validation">Love that bright energy today\./);

  const idMenstrual = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    mood: 'Tired',
    account: { consent: true, language: 'id' },
    cycles: [{ start: today, end: today }],
    moods: [{ date: today, mood: 'Tired' }],
    analysis: { cycle: { phaseToday: 'recorded-menstrual-day', next: { status: 'insufficient-history' } }, wellness: {} },
  });
  assert.match(idMenstrual, /class="surface cycle-glance" data-phase="menstrual"/);
  assert.match(idMenstrual, /Istirahat lembut dan jaga kehangatan tubuh hari ini\./);
  assert.match(idMenstrual, /Istirahat juga berarti — jalani hari ini pelan-pelan saja\./);

  const pausedNeutral = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: false },
    cycles: [{ start, end: start }],
    analysis: { cycle: { phaseToday: 'recorded-menstrual-day', next: { status: 'estimated', from: today, to: today } }, wellness: {} },
  });
  assert.match(pausedNeutral, /class="surface cycle-glance" data-phase="neutral"/);
  assert.match(pausedNeutral, /onboarding\/self-care\.webp/);
});

test('Comfort theme picker, night dark logo, discreet privacy blur control, and CVD meter icons render cleanly', () => {
  const settingsEn = renderScreen(routeFromHash('#/settings'), image, {
    ...preview,
    theme: 'sage',
    discreet: true,
    account: { consent: true },
  });
  assert.match(settingsEn, /data-action="set-theme" data-theme="blush" aria-pressed="false"/);
  assert.match(settingsEn, /data-action="set-theme" data-theme="sage" aria-pressed="true"/);
  assert.match(settingsEn, /data-action="set-theme" data-theme="night" aria-pressed="false"/);
  assert.match(settingsEn, /data-action="toggle-discreet" aria-pressed="true"/);
  assert.match(settingsEn, /Botanical Sage/);

  const settingsId = renderScreen(routeFromHash('#/settings'), image, {
    ...preview,
    theme: 'night',
    discreet: false,
    account: { consent: true, language: 'id' },
  });
  assert.match(settingsId, /Warna &amp; kenyamanan mata|Warna & kenyamanan mata/);
  assert.match(settingsId, /Malam Hangat/);
  assert.match(settingsId, /Blur privasi cepat/);

  const nightWelcome = renderScreen(routeFromHash('#/welcome'), image, { ...preview, theme: 'night' });
  assert.match(nightWelcome, /\/assets\/brand\/logo-dark\.svg/);

  const cvdInsights = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    insightsTab: 'patterns',
    analysis: {
      cycle: { loggedPeriods: 2, medianDays: 28, intervals: [{ from: '2026-10-01', to: '2026-10-29', days: 28 }] },
      wellness: { from: '2026-10-01', through: '2026-10-30', moodDays: 1, symptomCount: 0, symptomDays: 0, sleepMinutes: { count: 1, average: 420 } },
      correlations: { symptomsByPhase: {}, averagesByPhase: { menstrual: { energy: 2, stress: 4, sleepHours: 7, days: 1, dominantMood: 'Tired' } } },
    },
  });
  assert.match(cvdInsights, /class="phase-meter-label"><svg class="icon"[\s\S]*Energy[\s\S]*class="phase-meter-label"><svg class="icon"[\s\S]*Stress/);
});

test('Lumi AI Care renders redesigned companion sanctuary, contextual follow-ups, safety cards, and ID labels', () => {
  const emptyEn = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'en', turns: [] },
    analysis: { cycle: { loggedPeriods: 2, phaseToday: 'follicular', estimatedPhase: { phase: 'follicular' } } },
  });
  assert.match(emptyEn, /class="care-trust-pill">[\s\S]*Chat saved on LUNARA’s server/);
  assert.match(emptyEn, /data-mascot-listening="\/assets\/care\/lumi-listening\.gif"/);
  assert.match(emptyEn, /data-mascot-thinking="\/assets\/care\/lumi-thinking\.gif"/);
  assert.match(emptyEn, /class="care-phase-badge">Estimated follicular phase/);
  assert.equal([...emptyEn.matchAll(/class="action secondary care-prompt-card" type="button" data-care-prompt="/g)].length, 4);
  assert.match(emptyEn, /class="care-history-pill"><input type="checkbox" name="history" aria-describedby="care-history-scope">/);
  assert.match(emptyEn, /<select name="language"/);

  const eduTurn = {
    question: 'What do cycle phases mean?',
    language: 'en',
    reply: {
      kind: 'education',
      topic: 'phases',
      provider: 'library',
      sources: [{ title: 'OWH', url: 'https://womenshealth.gov/pregnancy/menstrual-cycle' }],
      paragraphs: ['Phases explained.'],
      context: { asOf: '2026-12-02', lines: ['Saved periods: 2'] },
    },
  };
  const popEn = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'en', turns: [eduTurn] },
  });
  assert.match(popEn, /data-action="copy-care"/);
  assert.match(popEn, /data-mascot-motion="\/assets\/care\/lumi-wave\.gif"/);
  assert.match(popEn, /LUNARA guide/);
  assert.match(popEn, /Saved history included/);
  assert.match(popEn, /class="action secondary care-followup-chip" data-care-followup="/);
  assert.doesNotMatch(popEn, /data-care-prompt=/);
  assert.match(popEn, /href="#\/insights">Open Insights/);

  const boundaryReply = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'en', turns: [{ question: 'Am I pregnant?', language: 'en', reply: { kind: 'boundary', topic: null, provider: 'safety', sources: [], paragraphs: ['Consult a clinician.'], context: null } }] },
  });
  assert.match(boundaryReply, /class="care-answer care-boundary"/);
  assert.match(boundaryReply, /Clinician guidance/);
  assert.match(boundaryReply, /href="#\/report">Open Health report/);

  const urgentReply = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'en', turns: [{ question: 'Severe pain', language: 'en', reply: { kind: 'urgent', topic: null, provider: 'safety', sources: [], paragraphs: ['Seek care now.'], context: null } }] },
  });
  assert.match(urgentReply, /class="care-answer care-urgent"/);
  assert.match(urgentReply, /Safety notice/);

  const emptyId = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    care: { status: 'ready', language: 'id', turns: [] },
  });
  assert.match(emptyId, /Lumi · Pendamping kesehatan/);
  assert.match(emptyId, /Chat tersimpan di server LUNARA/);
  assert.match(emptyId, /Sertakan ringkasan catatan/);
  assert.match(emptyId, /Hai, aku Lumi\./);
});

test('KOMPE 1-3: offline sw assets, progressive setup, camouflage, PMDD luteal shift, Partner Care card, 4-7-8 breathing, and ID UI', async () => {
  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const required of ['/src/screens.js', '/src/i18n.js', '/assets/catalog.json', '/assets/fonts/fraunces-latin.woff2']) {
    assert.ok(swSource.includes(required), `Service worker missing ${required}`);
  }

  const setupHtml = renderScreen(routeFromHash('#/onboarding'), image, {
    ...preview,
    step: 4,
    account: { consent: false, goalMode: 'cycle', tracking: 'both' },
  });
  assert.match(setupHtml, /class="setup-optional"/);
  assert.match(setupHtml, /name="irregularMode"/);
  assert.match(setupHtml, /name="lastPeriod"/);

  const settingsHtml = renderScreen(routeFromHash('#/settings'), image, {
    ...preview,
    camouflage: true,
    account: { consent: true, irregularMode: true },
  });
  assert.match(settingsHtml, /data-action="toggle-camouflage" aria-pressed="true"/);
  assert.match(settingsHtml, /name="irregularMode" checked/);

  const insightsPmdd = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    insightsTab: 'report',
    account: { consent: true, language: 'id' },
    analysis: {
      cycle: { loggedPeriods: 2, intervals: [{ from: '2026-10-01', to: '2026-10-29', days: 28 }] },
      wellness: { from: '2026-10-01', through: '2026-10-30', moodDays: 3, symptomCount: 0, symptomDays: 0, sleepMinutes: { count: 0, average: null } },
      correlations: { symptomsByPhase: {}, averagesByPhase: { luteal: { energy: 2, stress: 4, sleepHours: 6.5, days: 2, dominantMood: 'Low' } } },
      lutealShift: { detected: true, lutealStress: 4, follicularStress: 1, lutealLowShare: 1 },
    },
  });
  assert.match(insightsPmdd, /class="surface prose luteal-shift-card"/);
  assert.match(insightsPmdd, /Pergeseran mood &amp; stres fase luteal|Pergeseran mood & stres fase luteal/);

  const partnerView = renderScreen(routeFromHash('#/partner?token=sampletoken1234567890123456789012'), image, {
    ...preview,
    partnerView: { name: 'Nara', phase: 'luteal', cycleDay: 22, disclaimer: 'Estimate only.' },
  });
  assert.match(partnerView, /class="surface prose partner-care-card"/);
  assert.match(partnerView, /cycle\/luteal\.webp/);
  assert.match(partnerView, /How to support her today/);
  assert.match(partnerView, /Journals, raw symptoms, and private notes are never shared\./);

  const wellnessId = renderScreen(routeFromHash('#/wellness'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
  });
  assert.match(wellnessId, /data-breathing-widget/);
  assert.match(wellnessId, /data-action="toggle-breathing"/);
  assert.match(wellnessId, /Ritual Napas Tenang 4-7-8/);
  assert.match(wellnessId, /Mulai napas tenang/);

  const symHtml = renderScreen(routeFromHash('#/symptoms'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    symptoms: [{ date: '2026-12-01', time: '09:00', name: 'Brain Fog', severity: 'Mild' }],
  });
  assert.match(symHtml, /Sulit fokus \(Brain fog\)/);
  assert.match(symHtml, /Ringan/);
});

test('KOMPE 4: Cycle Syncing module, Home coaching card, Wellness 4-phase explorer, Lumi prefill, ID UI, and sw precache', async () => {
  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(swSource, /lunara-shell-v8/);
  assert.ok(swSource.includes('/src/cycle-sync-data.js'));

  assert.equal(resolveSyncPhase({ cycle: { phaseToday: 'recorded-menstrual-day' } }, { consent: true }, false), 'menstrual');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'follicular' } } }, { consent: true }, false), 'follicular');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'fertile' } } }, { consent: true }, false), 'fertile');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'luteal' } } }, { consent: true }, false), 'luteal');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'luteal' } } }, { goalMode: 'pregnancy' }, false), 'pregnancy');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'luteal' } } }, { irregularMode: true }, false), 'neutral');
  assert.equal(resolveSyncPhase({ cycle: { phaseToday: 'recorded-menstrual-day' } }, { irregularMode: true }, false), 'menstrual');
  assert.equal(resolveSyncPhase({ cycle: { estimatedPhase: { phase: 'luteal' } } }, { consent: true }, true), 'neutral');
  assert.equal(resolveSyncPhase(null, {}, false), 'neutral');

  for (const key of [...CYCLE_SYNC_PHASES, 'pregnancy', 'neutral']) {
    for (const lang of ['en', 'id']) {
      const plan = getCycleSyncPlan(key, lang);
      assert.equal(plan.key, key);
      assert.ok(plan.phaseLabel && plan.energyBadge && plan.summary && plan.lumiQuestion && plan.disclaimer);
      assert.ok(plan.microAction?.label && plan.microAction?.detail);
      for (const pillarId of ['nutrition', 'movement', 'focus']) {
        const pillar = plan.pillars[pillarId];
        assert.equal(pillar.items.length, 3);
        assert.ok(pillar.headline && pillar.tip && pillar.label && pillar.icon);
      }
    }
  }

  const today = dateKey(new Date());
  const homeEn = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: true, goalMode: 'cycle', language: 'en' },
    syncTab: 'movement',
    syncDoneDate: today,
    analysis: {
      cycle: { loggedPeriods: 2, estimatedPhase: { phase: 'follicular', cycleDay: 8 } },
      wellness: { wellbeing: { score: 80, label: 'High' } },
    },
  });
  assert.match(homeEn, /data-cycle-sync data-phase="follicular"/);
  assert.match(homeEn, /Today’s Cycle Sync/);
  assert.match(homeEn, /id="sync-tab-movement"[^>]*aria-selected="true"/);
  assert.match(homeEn, /data-action="toggle-sync-done" aria-pressed="true"[^>]*>.*Done today/);
  assert.match(homeEn, /href="#\/wellness\?tab=cycle-sync"/);
  assert.match(homeEn, /href="#\/companion\?prompt=cycle-sync"/);

  const wellnessId = renderScreen(routeFromHash('#/wellness'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    syncExplorerPhase: 'luteal',
    analysis: { cycle: { estimatedPhase: { phase: 'luteal' } } },
  });
  assert.match(wellnessId, /data-sync-explorer data-phase="luteal"/);
  assert.match(wellnessId, /Panduan Cycle Syncing/);
  assert.match(wellnessId, /Fase Anda saat ini/);
  assert.equal((wellnessId.match(/data-action="sync-phase"/g) ?? []).length, 4);
  assert.equal((wellnessId.match(/class="sync-pillar"/g) ?? []).length, 3);

  const companionSyncId = renderScreen(routeFromHash('#/companion?prompt=cycle-sync'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    analysis: { cycle: { estimatedPhase: { phase: 'fertile' } } },
    care: { status: 'ready', language: 'id', turns: [] },
  });
  assert.match(companionSyncId, /Nutrisi, olahraga, dan perawatan apa yang cocok untuk mendukung tubuh di masa ovulasi\?/);
});

test('Mood Companion renders all 5 animated 24-frame 3D spirits, reduced motion fallback, empty/restored states, and GIF endpoints', async () => {
  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(swSource, /lunara-shell-v8/);
  assert.ok(swSource.includes('/src/mood-companion.js'));

  const expectedMessages = {
    Radiant: 'Wah, hari ini terasa menyenangkan! ♡',
    Calm: 'Nikmati ketenanganmu hari ini.',
    Tender: 'Peluk dirimu pelan-pelan hari ini, ya.',
    Tired: 'Istirahat sebentar, kamu sudah berusaha.',
    Low: 'Tidak apa-apa, kamu boleh merasa sedih.',
  };

  for (const spirit of SPIRIT_MOODS) {
    const slug = spirit.toLowerCase();
    assert.equal(MOOD_COMPANION_CONFIG[spirit].message, expectedMessages[spirit]);
    assert.equal(moodAssetSlug(spirit), slug);
    await stat(new URL(`mood/${slug}-clean.webp`, assetRoot));
    assert.ok(catalog.some(entry => entry.id === `mood/${slug}-clean` && entry.format === 'webp'));

    const liveHtml = renderMoodCompanion(image, spirit, { lang: 'id', animate: true });
    assert.match(liveHtml, new RegExp(`data-companion-mood="${spirit}"`));
    assert.match(liveHtml, new RegExp(`data-spirit-rig="${spirit}"`));
    assert.match(liveHtml, new RegExp(`src="/assets/mood/${slug}-clean\\.webp"`));
    assert.match(liveHtml, /class="spirit-face-svg"/);
    assert.ok(liveHtml.includes(expectedMessages[spirit]), `Missing message for ${spirit}`);
    assert.match(liveHtml, /class="mood-companion is-reacting"/);

    const staticHtml = renderMoodCompanion(image, spirit, { lang: 'id', reduceMotion: true });
    assert.match(staticHtml, new RegExp(`src="/assets/mood/${slug}\\.webp"`));
  }

  assert.equal(normalizeSpiritMood('Happy'), 'Radiant');
  assert.equal(normalizeSpiritMood('Anxious'), 'Tender');
  assert.equal(normalizeSpiritMood('Sad'), 'Low');

  const emptyMoodHtml = renderScreen(routeFromHash('#/mood'), image, { ...preview, mood: '', moods: [] });
  assert.match(emptyMoodHtml, /data-companion-mood="default"/);
  assert.match(emptyMoodHtml, /Bagaimana perasaanmu hari ini\? ♡/);

  const restoredMoodHtml = renderScreen(routeFromHash('#/mood'), image, {
    ...preview,
    mood: '',
    moods: [{ date: '2026-12-01', mood: 'Tired', energy: 2, stress: 4 }],
  });
  assert.match(restoredMoodHtml, /data-companion-mood="Tired"/);
  assert.match(restoredMoodHtml, /Istirahat sebentar, kamu sudah berusaha\./);

  const srv = appServer();
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  try {
    for (const slug of ['radiant', 'calm', 'tender', 'tired', 'low']) {
      const res = await fetch(`http://127.0.0.1:${port}/assets/mood/${slug}-clean.webp`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-type'), 'image/webp');
    }
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('Symptom Visuals renders unique animated illustrations for all 21 symptoms, live preview, history badges, and sw precache', async () => {
  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(swSource, /lunara-shell-v8/);
  assert.ok(swSource.includes('/src/symptom-visuals.js'));
  assert.ok(swSource.includes('/src/wellness-ratings.js'));

  assert.equal(symptoms.length, 21);
  for (const name of symptoms) {
    assert.ok(Object.hasOwn(SYMPTOM_VISUALS, name), `Missing visual metadata for ${name}`);
    const svg = renderSymptomIcon(name, { animated: true, size: 'lg' });
    assert.match(svg, /class="symptom-svg symptom-svg--lg is-animated symptom-anim--/);
    const prevId = renderSymptomPreview(name, 'id');
    assert.match(prevId, /class="symptom-preview-card has-selection"/);
    assert.ok(prevId.includes(SYMPTOM_VISUALS[name].descId.replace(/&/g, '&amp;')));
  }

  const { symptomForm } = await import('../src/screens.js');
  const quickId = symptomForm({ today: '2026-12-03', time: '11:35', quick: true, lang: 'id' });
  assert.match(quickId, /data-symptom-preview/);
  assert.match(quickId, /<legend>Gejala<\/legend>/);
  assert.match(quickId, /<legend>Tingkat keparahan<\/legend>/);
  assert.equal((quickId.match(/class="symptom-tile"/g) ?? []).length, 21);
  assert.equal((quickId.match(/class="symptom-icon-badge"/g) ?? []).length, 21);

  const historyHtml = renderScreen(routeFromHash('#/symptoms'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    symptoms: [{ date: '2026-12-03', time: '11:35', name: 'Hot Flashes', severity: 'Moderate' }],
  });
  assert.match(historyHtml, /class="symptom-entry-badge" data-tone="peach"/);
  assert.match(historyHtml, /Sensasi panas/);
});

test('Interactive Motion Polish: 4 cycle-phase GIFs, interactive Home hero, active Home mood GIF, progress ring, and reduced-motion fallbacks', async () => {
  const srv = appServer();
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  try {
    for (const slug of ['menstrual', 'follicular', 'ovulatory', 'luteal']) {
      await stat(new URL(`cycle/${slug}-live.gif`, assetRoot));
      assert.ok(catalog.some(entry => entry.id === `cycle/${slug}-live` && entry.format === 'gif'));
      const res = await fetch(`http://127.0.0.1:${port}/assets/cycle/${slug}-live.gif`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('content-type'), 'image/gif');
    }
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }

  const today = dateKey(new Date());
  const homeLive = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    mood: 'Calm',
    cycles: [{ start: today, end: today }],
    analysis: {
      cycle: { phaseToday: 'undetermined', estimatedPhase: { phase: 'follicular', cycleDay: 7 }, next: { status: 'insufficient-history' }, medianDays: 28 },
      wellness: { wellbeing: { score: 80, label: 'High' } },
    },
  });
  assert.match(homeLive, /<button type="button" class="cycle-companion-medallion" data-action="tap-phase-spirit"/);
  assert.match(homeLive, /src="\/assets\/cycle\/follicular-live\.gif"/);
  assert.match(homeLive, /data-ring-target="/);
  assert.match(homeLive, /data-spirit-rig="Calm"/);
  assert.match(homeLive, /src="\/assets\/mood\/calm-clean\.webp"/);

  const homeReduced = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    reduceMotion: true,
    mood: 'Calm',
    cycles: [{ start: today, end: today }],
    analysis: {
      cycle: { phaseToday: 'undetermined', estimatedPhase: { phase: 'follicular', cycleDay: 7 }, next: { status: 'insufficient-history' }, medianDays: 28 },
      wellness: { wellbeing: { score: 80, label: 'High' } },
    },
  });
  assert.match(homeReduced, /src="\/assets\/cycle\/follicular\.webp"/);
  assert.match(homeReduced, /src="\/assets\/mood\/calm\.webp"/);
  assert.doesNotMatch(homeReduced, /-live\.gif/);
  assert.doesNotMatch(homeReduced, /spirit-live-rig/);
  assert.doesNotMatch(homeReduced, /lumi-live-rig/);

  assert.match(homeLive, /data-lumi-rig data-lumi-mode="idle"/);
  const compLive = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'id', turns: [] },
  });
  assert.match(compLive, /class="lumi-live-rig care-avatar" data-lumi-rig data-lumi-mode="idle"/);
  assert.match(compLive, /class="lumi-live-rig care-portrait" data-lumi-rig data-lumi-mode="idle"/);
  assert.match(compLive, /data-lumi-rig data-lumi-mode="thinking"/);
  assert.match(compLive, /class="lumi-face-svg"/);

  const compReduced = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    reduceMotion: true,
    care: { status: 'ready', language: 'id', turns: [] },
  });
  assert.doesNotMatch(compReduced, /lumi-live-rig/);
  assert.match(compReduced, /src="\/assets\/care\/lumi\.webp"/);
});

test('Glassmorphism Energy and Stress rating cards render states, feedback, and saved selections', () => {
  const today = dateKey(new Date());
  const idEmpty = renderScreen(routeFromHash('#/mood'), image, {
    ...preview,
    language: 'id',
    account: { language: 'id', consent: true },
  });
  assert.match(idEmpty, /class="wellness-glass-stage"/);
  assert.match(idEmpty, /data-rating-card="energy" data-rating-value=""/);
  assert.match(idEmpty, /data-rating-card="stress" data-rating-value=""/);
  for (const label of ['Lelah', 'Lemah', 'Cukup', 'Baik', 'Penuh', 'Sangat Tenang', 'Ringan', 'Sedang', 'Tinggi', 'Sangat Stres']) {
    assert.match(idEmpty, new RegExp(`>${label}</small>`));
  }
  assert.match(idEmpty, /name="energy" value="" checked/);
  assert.match(idEmpty, /name="stress" value="" checked/);

  const idSaved = renderScreen(routeFromHash('#/mood'), image, {
    ...preview,
    language: 'id',
    account: { language: 'id', consent: true },
    moods: [{ date: today, mood: 'Calm', energy: 4, stress: 2 }],
  });
  assert.match(idSaved, /data-rating-card="energy" data-rating-value="4"/);
  assert.match(idSaved, /data-rating-card="stress" data-rating-value="2"/);
  assert.match(idSaved, /Energi kamu terlihat baik hari ini!/);
  assert.match(idSaved, /Stres masih relatif ringan\./);

  for (const level of [1, 2, 3, 4, 5]) {
    const energyFeedback = getRatingFeedback('energy', level, 'id');
    const stressFeedback = getRatingFeedback('stress', level, 'id');
    assert.equal(energyFeedback.hasValue, true);
    assert.equal(stressFeedback.hasValue, true);
    assert.ok(energyFeedback.pill.length > 0 && energyFeedback.headline.length > 0);
    assert.ok(stressFeedback.pill.length > 0 && stressFeedback.headline.length > 0);
  }
  const stressCardFive = renderWellnessRatingCard('stress', 5, 'id');
  assert.match(stressCardFive, /value="5"[^>]*checked/);
  assert.match(stressCardFive, /Tidak apa-apa untuk berhenti sejenak dan mencari dukungan\./);
});

test('Lumi renders two localized clarification chips without checking saved history', () => {
  const reply = { kind:'education', topic:'other', provider:'library', paragraphs:['Mana yang ingin kamu bahas dulu?'],
    sources:[], context:null, clarificationTopics:['sleep','mood'] };
  const state = { ...preview, account:{ consent:true, language:'id' },
    care:{ status:'ready', turns:[{ question:'Mood atau tidur?', language:'id', reply }] } };
  const markup = renderScreen(routeFromHash('#/companion'), image, state);
  assert.equal([...markup.matchAll(/data-care-followup=/g)].length, 2);
  assert.match(markup, /data-care-followup="Apa yang bisa kulihat dari pola tidurku\?"/);
  assert.match(markup, /<input type="checkbox" name="history" aria-describedby="care-history-scope">/);
});

test('Today Lumi draft reflects the chosen day and last successful save', async () => {
  const { renderTodayCare } = await import('../src/screens.js');
  const today = '2026-12-03';
  const yesterday = '2026-12-02';
  const state = { ...preview, todayWeekDay:yesterday,
    symptoms:[{ date:today, name:'Cramps' }, { date:yesterday, name:'Cramps' }],
    moods:[{ date:yesterday, mood:'Calm' }], sleep:[{ date:yesterday, minutes:432 }] };
  assert.match(renderTodayCare(image,state,today), /href="#\/companion\?prompt=insights-symptoms"/);
  assert.match(renderTodayCare(image,{ ...state, todayCareEntry:{date:yesterday,topic:'sleep'} },today), /prompt=insights-sleep/);
  assert.match(renderTodayCare(image,{ ...state, todayWeekDay:'2026-12-01' },today), /prompt=phase/);
  assert.match(renderTodayCare(image,{ ...state, symptoms:[], sleep:[] },today), /prompt=insights-mood/);
  assert.match(renderTodayCare(image,{ ...state, symptoms:[] },today), /prompt=insights-sleep/);
  assert.doesNotMatch(renderTodayCare(image,{ ...state, account:{consent:false} },today), /\?prompt=/);
});

test('Lumi explains chat storage, per-message consent, and public emergency help', () => {
  const state = { ...preview, localInstallation:true, account:{consent:true,language:'id'},
    care:{status:'ready',language:'id',modelConfigured:true,turns:[]} };
  const ready = renderScreen(routeFromHash('#/companion'), image, state);
  assert.match(ready, /Chat tersimpan di perangkat ini/);
  assert.match(ready, /aria-describedby="care-message-storage"/);
  assert.match(ready, /id="care-message-storage">Pesanmu tersimpan sebagai bagian dari chat/);
  assert.match(ready, /id="care-history-scope">Centang untuk menyertakan ringkasan catatan hanya pada pesan ini/);
  assert.match(ready, /<input type="checkbox" name="history" aria-describedby="care-history-scope">/);
  assert.match(ready, /Model bisa menerima teks pertanyaanmu/);
  for (const name of ['welcome','login','register']) {
    const publicMarkup = renderScreen(routeFromHash('#/'+name), image, {...preview,language:'id'});
    assert.match(publicMarkup, /<summary>Bantuan medis darurat<\/summary>/);
    assert.match(publicMarkup, /href="tel:119"/);
  }
  const paused = renderScreen(routeFromHash('#/companion'), image, {...state,account:{consent:false,language:'id'}});
  assert.match(paused, /href="tel:119"/);
  assert.doesNotMatch(paused, /data-form="care"/);
});

test('Interactive Mood Companion renders 25 mood-unique 60fps scenes, trigger dispatch, and reduced-motion fallback', () => {
  assert.equal(Object.keys(COMPANION_SCENES).length, 25);
  const allSceneIds = new Set();

  for (const spirit of SPIRIT_MOODS) {
    const entry = MOOD_SCENE_CATALOG[spirit];
    const moodScenes = [...entry.taps, entry.combo, entry.hold];
    assert.equal(new Set(moodScenes).size, 5, `${spirit} must have 5 unique scenes`);
    for (const id of moodScenes) {
      assert.ok(!allSceneIds.has(id), `Duplicate scene id across moods: ${id}`);
      allSceneIds.add(id);
    }

    const tap0 = getCompanionScene(spirit, 0, { trigger: 'tap', lang: 'id' });
    const tap1 = getCompanionScene(spirit, 1, { trigger: 'tap', lang: 'id' });
    const tap2 = getCompanionScene(spirit, 2, { trigger: 'tap', lang: 'id' });
    const combo = getCompanionScene(spirit, 0, { trigger: 'combo', lang: 'id' });
    const hold = getCompanionScene(spirit, 0, { trigger: 'hold', lang: 'en' });
    const syncHigh = getCompanionScene(spirit, 0, { trigger: 'sync-high', lang: 'id' });
    const syncLow = getCompanionScene(spirit, 0, { trigger: 'sync-low', lang: 'id' });

    assert.equal(tap0.mood, spirit);
    assert.equal(tap1.mood, spirit);
    assert.equal(tap2.mood, spirit);
    assert.equal(combo.mood, spirit);
    assert.equal(hold.mood, spirit);
    assert.equal(syncHigh.mood, spirit);
    assert.equal(syncLow.mood, spirit);
    assert.equal(new Set([tap0.scene, tap1.scene, tap2.scene, combo.scene, hold.scene]).size, 5);
    assert.ok(hold.message.length > 0 && combo.message.length > 0);

    const heroHtml = renderMoodCompanion(image, spirit, { lang: 'id' });
    assert.match(heroHtml, /<button type="button" class="companion-stage companion-trigger" data-action="play-companion-scene" data-companion-trigger/);
    assert.match(heroHtml, /data-active-scene="idle"/);
    assert.match(heroHtml, /data-scene="idle"/);
    for (const scene of moodScenes) {
      assert.match(heroHtml, new RegExp(`rig-scene--${scene}`));
    }
    for (const otherMood of SPIRIT_MOODS.filter(m => m !== spirit)) {
      const otherCombo = MOOD_SCENE_CATALOG[otherMood].combo;
      assert.doesNotMatch(heroHtml, new RegExp(`rig-scene--${otherCombo}`));
    }

    const miniHtml = renderSpiritRig(image, spirit, { size: 'mini' });
    assert.doesNotMatch(miniHtml, /rig-scene-layer/);
  }
  assert.equal(allSceneIds.size, 25);

  const reducedHero = renderMoodCompanion(image, 'Tired', { lang: 'id', reduceMotion: true });
  assert.match(reducedHero, /data-action="play-companion-scene"/);
  assert.match(reducedHero, /src="\/assets\/mood\/tired\.webp"/);
});

test('Opening splash & loading screen renders 60fps Glassmorphism shell, CSP-safe boot script, and sw precache', async () => {
  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(swSource, /lunara-shell-v8/);
  assert.ok(swSource.includes('/src/boot.js'));
  assert.ok(swSource.includes('/src/opening-loader.js'));

  const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /<script src="\/src\/boot\.js"><\/script>/);
  assert.doesNotMatch(indexHtml, /<script>(?![^<]*src=)/);
  assert.match(indexHtml, /class="lunara-opening"/);

  const idSplash = renderOpeningSplash({ lang: 'id' });
  assert.match(idSplash, /aria-busy="true"/);
  assert.match(idSplash, /class="opening-medallion"/);
  assert.match(idSplash, /class="opening-orbit"/);
  assert.equal((idSplash.match(/class="opening-pearl /g) ?? []).length, 4);
  assert.match(idSplash, /class="opening-brand-svg"/);
  assert.match(idSplash, /class="opening-pulse"/);
  assert.doesNotMatch(idSplash, /opening-loader-track/);
  assert.match(idSplash, /Pahami tubuhmu\. Ikuti ritmemu\./);
  assert.match(idSplash, /Menyiapkan ruang pribadimu…/);
  assert.match(idSplash, /Privat · Lokal di perangkat/);

  const enSplash = renderOpeningSplash({ lang: 'en', reduceMotion: true });
  assert.match(enSplash, /class="lunara-opening is-reduced"/);
  assert.match(enSplash, /Understand your body\. Own your rhythm\./);
  assert.match(enSplash, /Preparing your private space…/);

  const errSplash = renderOpeningSplash({ lang: 'id', error: true });
  assert.match(errSplash, /class="lunara-opening is-error"/);
  assert.doesNotMatch(errSplash, /aria-busy="true"/);
  assert.match(errSplash, /id="retry"/);

  const srv = appServer();
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  try {
    for (const file of ['/src/boot.js', '/src/opening-loader.js']) {
      const res = await fetch(`http://127.0.0.1:${port}${file}`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/javascript/);
    }
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('Next-Generation Redesign renders palette tokens, adaptive Home bento, Mood, Cycle Week/ID, Insights charts, and Lumi tools', async () => {
  const cssSource = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
  for (const hex of ['#85234D', '#FAF7F2', '#CFDFD2', '#DCD2EB', '#241B2D']) {
    assert.ok(cssSource.includes(hex), `Missing palette token ${hex}`);
  }
  assert.match(cssSource, /border-radius:\s*28px/);

  // Home reduced to 6 focused sections without duplicated bento or redundant insight box
  const homeEmptyId = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    language: 'id',
  });
  assert.doesNotMatch(homeEmptyId, /class="home-bento-metrics"/);
  assert.doesNotMatch(homeEmptyId, /class="surface today-insight"/);
  assert.match(homeEmptyId, /class="surface cycle-glance"/);
  assert.match(homeEmptyId, /class="surface check-in"/);
  assert.match(homeEmptyId, /class="today-logs"/);
  assert.match(homeEmptyId, /class="surface cycle-sync-card"/);
  assert.match(homeEmptyId, /class="surface today-week"/);
  assert.match(homeEmptyId, /class="surface today-care"/);
  assert.match(homeEmptyId, /Belum ada catatan hari ini/);
  assert.match(homeEmptyId, /7 hari terakhir/);

  // Mood Stress level 2 without duplicate Indonesian sentence & collapsed optional journal
  const stress2 = getRatingFeedback('stress', 2, 'id');
  assert.equal(stress2.headline, 'Stres masih relatif ringan.');
  assert.notEqual(stress2.body, 'Stres masih relatif ringan. Tetap jaga keseimbangan.');
  const moodId = renderScreen(routeFromHash('#/mood'), image, { ...preview, language: 'id' });
  assert.doesNotMatch(moodId, /class="mood-optional-row"/);
  assert.match(moodId, /<details class="mood-journal-disclosure">/);
  assert.match(moodId, /1 dari 5, Rendah/);

  // Cycle localized ID weekdays + week view + non-contraceptive note + adaptive prompt
  const cycleId = renderScreen(routeFromHash('#/cycle'), image, {
    ...preview,
    language: 'id',
    calendarView: 'month',
    analysis: { cycle: { medianDays: 28, next: { status: 'estimated', date: '2026-12-23', from: '2026-12-23', to: '2026-12-27', intervalsUsed: 3 }, estimatedPhase: { fertileWindow: { from: '2026-12-08', to: '2026-12-13' } } } },
  });
  assert.match(cycleId, /<span>Sen<\/span><span>Sel<\/span>/);
  assert.match(cycleId, /data-action="calendar-view" data-view="week"/);
  assert.match(cycleId, /data-action="close-day-sheet"/);
  assert.match(cycleId, /bukan metode kontrasepsi yang dapat diandalkan/);
  assert.match(cycleId, /class="calendar-adaptive-card"/);
  assert.match(cycleId, /data-action="quick-period-today"/);

  const cycleWeekId = renderScreen(routeFromHash('#/cycle'), image, {
    ...preview,
    language: 'id',
    calendarView: 'week',
  });
  assert.match(cycleWeekId, /class="calendar-week-timeline"/);

  // Insights mutually-focused 4 tabs: overview (KPIs), trends (SVG + 30-day), patterns, report
  const insightsRichBase = {
    ...preview,
    language: 'id',
    moods: [
      { date: '2026-12-06', mood: 'Calm', energy: 4, stress: 2 },
      { date: '2026-12-08', mood: 'Radiant', energy: 5, stress: 1 },
    ],
    sleep: [{ date: '2026-12-08', minutes: 450, quality: 'Restful' }],
    analysis: {
      cycle: { loggedPeriods: 4, medianDays: 28, consistency: { label: 'Steady' }, intervals: [{ from: '2026-10-01', to: '2026-10-29', days: 28 }, { from: '2026-10-29', to: '2026-11-26', days: 28 }] },
      wellness: {
        from: '2026-11-09',
        through: '2026-12-08',
        moodDays: 2,
        symptomCount: 0,
        symptomDays: 0,
        sleepMinutes: { count: 1, average: 450 },
        energy: { average: 4.5 },
        stress: { average: 1.5 },
        moodCounts: [{ name: 'Calm', days: 1 }, { name: 'Radiant', days: 1 }],
      },
      correlations: { detective: [], symptomsByPhase: {}, averagesByPhase: {} },
    },
  };
  const insightsRich = renderScreen(routeFromHash('#/insights'), image, insightsRichBase);
  assert.match(insightsRich, /class="insights-tabs"/);
  assert.doesNotMatch(insightsRich, /class="surface insight-hero-banner"/);
  assert.match(insightsRich, /class="insight-kpi-grid"/);

  const insightsTrends = renderScreen(routeFromHash('#/insights'), image, { ...insightsRichBase, insightsTab: 'trends' });
  assert.match(insightsTrends, /class="trend-svg"/);
  assert.match(insightsTrends, /data-trend-tooltip/);
  assert.match(insightsTrends, /class="insight-card insight-cycle"/);
  assert.match(insightsTrends, /class="insight-card insight-wellness"/);

  const insightsSparse = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    insightsTab: 'trends',
    language: 'id',
    moods: [{ date: '2026-12-08', mood: 'Calm', energy: 3, stress: 2 }],
    analysis: {
      cycle: { loggedPeriods: 1, intervals: [] },
      wellness: { from: '2026-11-09', through: '2026-12-08', moodDays: 1, symptomCount: 0, symptomDays: 0, sleepMinutes: { count: 0, average: 0 }, moodCounts: [{ name: 'Calm', days: 1 }] },
    },
  });
  assert.match(insightsSparse, /Catat minimal 2 check-in energi atau stres untuk menampilkan grafik tren/);

  // Lumi AI Care contextual companion tools & preserved 4 prompt cards
  const careRedesigned = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    language: 'id',
    care: { status: 'ready', language: 'id', turns: [] },
    careBreathingOpen: true,
  });
  assert.match(careRedesigned, /class="care-companion-tools"/);
  assert.match(careRedesigned, /class="care-breathing-drawer"/);
  assert.equal([...careRedesigned.matchAll(/class="action secondary care-prompt-card" type="button" data-care-prompt="/g)].length, 4);
});

test('Premium Header & Preferences Bottom Sheet relocate all secondary actions cleanly', () => {
  const headerEn = renderAppHeader(image, { ...preview, discreet: false, prefsSheetOpen: false }, 'en');
  assert.match(headerEn, /src="\/assets\/brand\/logo-mark\.svg"/);
  assert.match(headerEn, /<span class="header-wordmark">LUNARA<\/span>/);
  assert.equal([...headerEn.matchAll(/class="header-action /g)].length, 2);
  assert.match(headerEn, /data-action="toggle-discreet"/);
  assert.match(headerEn, /data-action="toggle-preferences-sheet"/);
  assert.doesNotMatch(headerEn, /cycle-theme|toggle-language|href="#\/wellness"|href="#\/settings"/);

  const closedSheet = renderPreferencesSheet({ ...preview, prefsSheetOpen: false }, 'id');
  assert.equal(closedSheet, '');

  const openSheet = renderPreferencesSheet({
    ...preview,
    name: 'Nara',
    theme: 'sage',
    discreet: true,
    camouflage: false,
    reduceMotion: true,
    notificationPermission: 'default',
    prefsSheetOpen: true,
    account: { hasPin: true, reminderTime: '20:30' },
  }, 'id');
  assert.match(openSheet, /role="dialog"/);
  assert.match(openSheet, /Preferensi cepat/);
  assert.match(openSheet, /Privasi &amp; keamanan|Privasi & keamanan/);
  assert.match(openSheet, /Kamuflase aplikasi cepat/);
  assert.match(openSheet, /Bahasa/);
  assert.match(openSheet, /Panduan &amp; pengaturan|Panduan & pengaturan/);
  assert.doesNotMatch(openSheet, />Personalisasi</);
  assert.match(openSheet, /data-action="toggle-discreet" aria-pressed="true"/);
  assert.match(openSheet, /data-action="toggle-camouflage" aria-pressed="false"/);
  assert.match(openSheet, /data-action="lock-app"/);
  assert.match(openSheet, /href="#\/privacy"/);
  assert.match(openSheet, /data-action="set-theme" data-theme="blush"/);
  assert.match(openSheet, /data-action="set-theme" data-theme="sage" aria-pressed="true"/);
  assert.match(openSheet, /data-action="set-theme" data-theme="night"/);
  assert.match(openSheet, /data-action="select-pref-language" data-language="id" aria-pressed="true"/);
  assert.match(openSheet, /data-action="select-pref-language" data-language="en"/);
  assert.match(openSheet, /href="#\/settings"/);
  assert.match(openSheet, /href="#\/wellness"/);
  assert.match(openSheet, /data-action="reminder-permission"/);
  assert.match(openSheet, /data-action="toggle-reduce-motion" aria-pressed="true"/);
});

test('Adaptive Cycle Calendar projections and Modern Period Tap-Range Picker render accurately in ID and EN', async () => {
  const { previewNextEstimate, projectCycleForecasts, renderPeriodPickerMarkup } = await import('../src/period-picker.js');

  const analysis = {
    cycle: {
      medianDays: 28,
      next: { status: 'estimated', date: '2026-12-25', from: '2026-12-23', to: '2026-12-27' },
      estimatedPhase: { fertileWindow: { from: '2026-12-09', to: '2026-12-14' } },
    },
  };
  const forecasts = projectCycleForecasts(analysis, 3);
  assert.equal(forecasts.periodWindows.length, 3);
  assert.deepEqual(forecasts.periodWindows[0], { from: '2026-12-23', to: '2026-12-27', date: '2026-12-25', projected: false });
  assert.deepEqual(forecasts.periodWindows[1], { from: '2027-01-20', to: '2027-01-24', date: '2027-01-22', projected: true });
  assert.equal(forecasts.fertileWindows[1].from, '2027-01-06');

  // Cycle calendar viewing Jan 2027 highlights projected predicted dates & suppresses them when paused
  const janState = {
    ...preview,
    language: 'id',
    month: { year: 2027, month: 0 },
    cycles: [{ start: '2026-11-26', end: '2026-11-30', source: 'range' }],
    analysis,
  };
  const janMarkup = renderScreen(routeFromHash('#/cycle'), image, janState);
  assert.match(janMarkup, /data-date="2027-01-20"[^>]*class="cal-cell predicted/);
  assert.match(janMarkup, /data-date="2027-01-06"[^>]*class="cal-cell fertile/);

  const pausedJan = renderScreen(routeFromHash('#/cycle'), image, { ...janState, account: { consent: false } });
  assert.doesNotMatch(pausedJan, /class="cal-cell predicted|class="cal-cell fertile|quick-period-today/);

  // Tap-range Period Picker renders sequential Dec 1..31 without native <input type="date">
  const sheetHtml = renderPeriodPickerMarkup({
    start: '2026-12-01',
    end: '2026-12-05',
    ongoing: false,
    selecting: 'end',
    viewYear: 2026,
    viewMonth: 11,
    today: '2026-12-08',
    cycles: [{ start: '2026-12-01', end: '2026-12-05', source: 'range' }],
    analysis,
    record: { start: '2026-12-01', end: '2026-12-05', source: 'range' },
    lang: 'id',
  });
  assert.doesNotMatch(sheetHtml, /type="date"/);
  assert.equal([...sheetHtml.matchAll(/data-period-day="/g)].length, 31);
  assert.match(sheetHtml, />5 hari</);
  assert.match(sheetHtml, /class="period-cal-day is-start" data-period-day="2026-12-01"/);
  assert.match(sheetHtml, /class="period-cal-day is-in-range" data-period-day="2026-12-03"/);
  assert.match(sheetHtml, /class="period-cal-day is-end" data-period-day="2026-12-05"/);
  assert.match(sheetHtml, /Perkiraan berikutnya otomatis disesuaikan ke 27–31 Des\./);
  assert.match(sheetHtml, /data-action="remove-period"/);

  const liveEst = previewNextEstimate({ start: '2026-12-08', end: '2026-12-12', ongoing: false, analysis });
  assert.equal(liveEst.status, 'estimated');
  assert.equal(liveEst.date, '2027-01-05');
});

test('AI Care screen shows Cloudflare opt-in and disclosure only when configured', () => {
  const localOnly = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    care: { status: 'ready', language: 'id', turns: [], modelConfigured: false, aiProvider: null },
  });
  assert.doesNotMatch(localOnly, /name="cloudConsent"|care-cloud-badge/);

  const withCloudflare = renderScreen(routeFromHash('#/companion'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    cloudAiApproved: true,
    care: {
      status: 'ready',
      language: 'id',
      modelConfigured: true,
      aiProvider: 'cloudflare',
      turns: [{
        question: 'Kenapa sering lelah saat luteal?',
        language: 'id',
        reply: { kind: 'education', provider: 'cloudflare', topic: 'phases', paragraphs: ['Paragraf edukasi Lumi.'], sources: [] },
      }],
    },
  });
  assert.match(withCloudflare, /class="care-phase-badge care-cloud-badge">AI Cloudflare · Tanpa Retensi/);
  assert.match(withCloudflare, /<input type="checkbox" name="cloudConsent" checked>/);
  assert.match(withCloudflare, /Gunakan AI Cloudflare \(Tanpa Retensi\)/);
  assert.match(withCloudflare, /class="care-kind-pill">Lumi AI · Cloudflare/);
});

test('Waves 1-3: Modern Sleep/BBT sheets, Interactive Orbit, Lunar Wrapped, Scrubbable Trend, Mood Heatmap & localized flags', async () => {
  const { renderSleepSheetMarkup, renderFertilitySheetMarkup } = await import('../src/wellness-sheets.js');
  const { buildWrappedSlides, renderWrappedModal } = await import('../src/lunar-wrapped.js');

  const swSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.ok(swSource.includes('/src/wellness-sheets.js'));
  assert.ok(swSource.includes('/src/lunar-wrapped.js'));

  // Wave 1: Sleep & Fertility Sheets replace native <input type="date"> and <select>
  const sleepHtml = renderSleepSheetMarkup({ date: '2026-12-09', minutes: 450, quality: 'Restful', today: '2026-12-09', lang: 'id' });
  assert.doesNotMatch(sleepHtml, /type="date"|<select/);
  assert.match(sleepHtml, /data-sleep-readout>7j 30m/);
  assert.match(sleepHtml, /data-sleep-slider[^>]*value="450"/);
  assert.match(sleepHtml, /data-sleep-preset="480"/);
  assert.match(sleepHtml, /data-sleep-quality="Mixed"/);
  assert.match(sleepHtml, /Simpan tidur/);

  const fertHtml = renderFertilitySheetMarkup({ date: '2026-12-09', bbt: 36.55, mucus: 'Creamy', lh: 'High', flow: 'Light', today: '2026-12-09', lang: 'id' });
  assert.doesNotMatch(fertHtml, /type="date"|<select/);
  assert.match(fertHtml, /data-fert-bbt-readout>36\.55 °C/);
  assert.match(fertHtml, /data-fert-flow="Light" aria-pressed="true"/);
  assert.match(fertHtml, /data-fert-lh="High" aria-pressed="true"/);
  assert.match(fertHtml, /data-fert-mucus="Creamy" aria-pressed="true"/);
  assert.match(fertHtml, /Simpan sinyal tubuh/);

  // Wave 2: Interactive Cycle Orbit on Home
  const homeOrbit = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    language: 'id',
    orbitPreviewPhase: 'luteal',
    analysis: { cycle: { loggedPeriods: 2, estimatedPhase: { phase: 'follicular', cycleDay: 9 }, next: { status: 'insufficient-history' } }, wellness: {} },
  });
  assert.match(homeOrbit, /class="orbit-phase-strip"/);
  assert.match(homeOrbit, /data-action="preview-orbit-phase" data-orbit-phase="luteal" aria-pressed="true"/);
  assert.match(homeOrbit, /Luteal · Pratinjau fase/);

  // Wave 1 QC Polish: Localized calendar aria-labels & localized cycleFlags in Laporan tab
  const cycleId = renderScreen(routeFromHash('#/cycle'), image, { ...preview, language: 'id' });
  assert.match(cycleId, /aria-label="Bulan sebelumnya"/);
  assert.match(cycleId, /aria-label="Lapisan kalender"/);

  const reportTabId = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
    language: 'id',
    insightsTab: 'report',
    analysis: {
      cycle: {
        loggedPeriods: 4,
        medianDays: 28,
        intervals: [{ from: '2026-10-01', to: '2026-10-20', days: 19 }],
        flags: [{ code: 'short-cycle', message: 'One or more recent cycle intervals were shorter than 21 days.' }],
      },
      wellness: { moodDays: 1, symptomCount: 0, sleepMinutes: { count: 0 } },
    },
  });
  assert.match(reportTabId, /Satu atau beberapa interval siklus terakhir lebih pendek dari 21 hari\./);
  assert.doesNotMatch(reportTabId, /One or more recent cycle intervals/);

  // Wave 2 + Wave 3: Lunar Wrapped, Scrubbable Trend Chart & Mood Color Heatmap
  const richInsightsState = {
    ...preview,
    language: 'id',
    journal: [{ date: '2026-12-08', note: 'SECRET_PRIVATE_JOURNAL_LINE' }],
    moods: [
      { date: '2026-12-07', mood: 'Calm', energy: 4, stress: 2 },
      { date: '2026-12-08', mood: 'Radiant', energy: 5, stress: 1 },
    ],
    sleep: [{ date: '2026-12-08', minutes: 450, quality: 'Restful' }],
    analysis: {
      cycle: { loggedPeriods: 4, medianDays: 28, consistency: { label: 'Steady rhythm' }, intervals: [{ from: '2026-11-10', to: '2026-12-08', days: 28 }] },
      wellness: {
        from: '2026-11-09',
        through: '2026-12-08',
        moodDays: 2,
        symptomCount: 0,
        symptomDays: 0,
        energy: { average: 4.5 },
        sleepMinutes: { count: 1, average: 450 },
        moodCounts: [{ name: 'Calm', days: 1 }, { name: 'Radiant', days: 1 }],
      },
      correlations: { detective: [], symptomsByPhase: {}, averagesByPhase: {} },
    },
  };
  assert.equal(buildWrappedSlides(richInsightsState, 'id').length, 4);
  const overviewWithWrapped = renderScreen(routeFromHash('#/insights'), image, richInsightsState);
  assert.match(overviewWithWrapped, /data-action="open-wrapped"/);
  const modalSlide1 = renderWrappedModal(image, richInsightsState, 1, 'id');
  assert.match(modalSlide1, /data-wrapped-slide="1"/);
  assert.match(modalSlide1, /Warna mood dominan/);
  assert.doesNotMatch(modalSlide1, /SECRET_PRIVATE_JOURNAL_LINE/);

  const trendsTab = renderScreen(routeFromHash('#/insights'), image, { ...richInsightsState, insightsTab: 'trends' });
  assert.match(trendsTab, /data-trend-stage/);
  assert.match(trendsTab, /data-trend-scrub-line/);
  assert.match(trendsTab, /data-mood-tone="calm"/);
  assert.match(trendsTab, /data-mood-tone="radiant"/);
});

test('Competitive roadmap: cold-start initial estimate badge, Flo/Clue preview, Indonesian auth, and enriched Indonesian wellness articles', () => {
  const coldState = {
    ...preview,
    language: 'id',
    cycles: [{ start: '2026-12-01', end: '2026-12-05', source: 'range' }],
    analysis: {
      cycle: {
        loggedPeriods: 1,
        estimatedPhase: { phase: 'follicular', cycleDay: 8 },
        next: {
          status: 'estimated',
          basis: 'declared-cycle',
          date: '2026-12-29',
          from: '2026-12-27',
          to: '2026-12-31',
          intervalsUsed: 0,
          cycleLengthUsed: 28,
        },
      },
      wellness: {},
    },
  };
  const homeInitial = renderScreen(routeFromHash('#/home'), image, coldState);
  assert.match(homeInitial, /Perkiraan awal/);
  const cycleInitial = renderScreen(routeFromHash('#/cycle'), image, coldState);
  assert.match(cycleInitial, /Perkiraan awal/);
  assert.match(cycleInitial, /panjang siklus pilihan Anda \(28 hari\)/);

  const settingsPreview = renderScreen(routeFromHash('#/settings'), image, {
    ...preview,
    language: 'id',
    importPreview: {
      entries: [{ type: 'period', date: '2026-10-01', start: '2026-10-01', end: '2026-10-05' }],
      errors: [],
    },
  });
  assert.match(settingsPreview, /Flo, Clue, atau LUNARA/);
  assert.match(settingsPreview, /Haid: 1/);
  assert.match(settingsPreview, /2026-10-01 – 2026-10-05/);

  const loginId = renderScreen(routeFromHash('#/login'), image, { ...preview, account: null, language: 'id' });
  assert.match(loginId, /Selamat datang kembali/);
  assert.match(loginId, /Tampilkan kata sandi/);
  assert.match(loginId, /data-action="set-language" data-language="id"/);

  const registerId = renderScreen(routeFromHash('#/register'), image, { ...preview, account: null, language: 'id' });
  assert.match(registerId, /Buat akun Anda/);
  assert.match(registerId, /Minimal 10 karakter/);

  const recoveryId = renderScreen(routeFromHash('#/recovery'), image, { ...preview, account: null, language: 'id' });
  assert.match(recoveryId, /Atur ulang kata sandi/);
  assert.match(recoveryId, /Kode pemulihan/);

  const wellnessId = renderScreen(routeFromHash('#/wellness'), image, { ...preview, language: 'id' });
  assert.match(wellnessId, /Siklus tidak teratur & mengenal PCOS/);
  assert.match(wellnessId, /Zat besi, anemia & nutrisi saat menstruasi/);
  assert.match(wellnessId, /Nyeri haid berat & kapan curiga endometriosis/);
  assert.match(wellnessId, /Memahami siklus setelah menghentikan KB hormonal/);

  const pcosArticle = renderScreen(routeFromHash('#/wellness?article=pcos-and-irregular-cycles'), image, { ...preview, language: 'id' });
  assert.match(pcosArticle, /Memahami variasi panjang siklus/);
  assert.match(pcosArticle, /Sumber/);
});

test('Habits & Hydration bottom sheet, Quick Log modal trigger, and full secondary ID localization render cleanly', () => {
  assert.equal(clampWaterGlasses(''), null);
  assert.equal(clampWaterGlasses(35), 30);
  assert.equal(clampWaterGlasses(-2), 0);

  const sheetId = renderHabitsSheetMarkup({
    date: '2026-12-09',
    waterGlasses: 8,
    weightKg: 54.5,
    intimacy: 'protected',
    tags: ['Workout', 'Iron-rich'],
    today: '2026-12-09',
    lang: 'id',
  });
  assert.match(sheetId, /data-form="habits-sheet"/);
  assert.match(sheetId, /Catat kebiasaan harian/);
  assert.match(sheetId, /data-habits-water="8" aria-pressed="true"/);
  assert.match(sheetId, /data-habits-tag="Workout" aria-pressed="true">Olahraga/);
  assert.match(sheetId, /data-habits-intimacy="protected" aria-pressed="true">Terproteksi/);
  assert.match(sheetId, /value="54.5"/);
  assert.match(sheetId, /href="#\/habits" data-action="close-habits-link"/);

  const activeHome = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: true, language: 'id' },
    analysis: { cycle: { next: { status: 'insufficient-history' }, estimatedPhase: { phase: 'undetermined' } }, wellness: {} },
  });
  assert.match(activeHome, /data-action="habits-dialog"/);

  const pausedHome = renderScreen(routeFromHash('#/home'), image, {
    ...preview,
    account: { consent: false, language: 'id' },
    analysis: null,
  });
  assert.doesNotMatch(pausedHome, /data-action="habits-dialog"/);
  assert.match(pausedHome, /href="#\/habits"/);

  const privacyId = renderScreen(routeFromHash('#/privacy'), image, {
    ...preview,
    account: { onboarded: true, consent: true, language: 'id' },
  });
  assert.match(privacyId, /Kembali ke pengaturan/);
  assert.match(privacyId, /Pelacakan dan AI Care aktif/);
  assert.doesNotMatch(privacyId, /Back to settings|Download a JSON file/);

  const detailId = renderScreen(routeFromHash('#/cycle-details?phase=follicular'), image, {
    ...preview,
    language: 'id',
  });
  assert.match(detailId, /Kembali ke pelacak siklus/);
  assert.match(detailId, /Fase folikular/);
  assert.match(detailId, /Pengamatan Anda/);
  assert.match(detailId, /Buka pelacak gejala/);

  const publicPartnerId = renderScreen(routeFromHash('#/partner?token=demo123'), image, {
    ...preview,
    account: null,
    language: 'id',
    partnerView: {
      name: 'Nara',
      phase: 'luteal',
      cycleDay: 22,
      disclaimer: 'Planning estimates based on recorded dates only; not for contraception, fertility treatment, or medical diagnosis.',
    },
  });
  assert.match(publicPartnerId, /Ringkasan Nara/);
  assert.match(publicPartnerId, /data-action="set-language" data-language="id"/);
  assert.match(publicPartnerId, /Perkiraan perencanaan hanya berdasarkan tanggal tercatat/);
});
