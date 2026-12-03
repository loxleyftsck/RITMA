import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { createImage } from '../src/components.js';
import { bbtChart, dateKey, monthDays, renderScreen, routeFromHash, routes } from '../src/screens.js';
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
  for (const route of ['home','mood']) {
    const screen = renderScreen(routeFromHash('#/' + route), image, preview);
    const choices = [...screen.matchAll(/data-mood="(\w+)" aria-pressed="(true|false)"[^>]*><span[^>]*><img[^>]*src="\/assets\/mood\/(\w+)\.webp"[^>]*alt=""/g)];
    assert.equal(choices.length, 5);
    assert.ok(choices.every(([, label, selected, slug]) => label.toLowerCase() === slug && (selected === 'true') === (label === 'Calm')));
    if (route === 'home') assert.match(screen, /\/assets\/editorial\/chiffon-orbit\.webp/);
    else assert.match(screen, /data-mood-hero[^>]*>.*\/assets\/mood\/calm\.webp.*<p>Calm<\/p>/);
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
  assert.match(home, /daily-insight-heading/);
  assert.match(home, /Well-being 82\/100/);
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
  assert.match(render(base), /aria-label="Wave to Lumi"><img class="care-portrait" src="\/assets\/care\/lumi\.webp"[^>]*alt="Lumi,[^>]*data-mascot-motion="\/assets\/care\/lumi-wave\.gif"/);
  const turn = { question:'Can you explain this?', language:'en', reply:{ kind:'education', sources:[], paragraphs:['Reply'] } };
  const populated = render({ ...base, turns:[turn] });
  assert.match(populated, /class="care-reply"><img class="care-avatar" src="\/assets\/care\/lumi\.webp"[^>]*alt=""/);
  assert.match(populated, /id="latest-answer" tabindex="-1"/);
  assert.doesNotMatch(populated, /data-care-prompt=/);
  const waiting = render({ ...base, pending:'A <draft> question' });
  assert.match(waiting, /data-care-empty hidden/);
  assert.match(waiting, /A &lt;draft&gt; question/);
  assert.match(waiting, /class="care-reply care-waiting"><img[^>]*data-mascot-motion="\/assets\/care\/lumi-thinking\.gif"/);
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
  const markup = renderScreen(routeFromHash('#/insights'), image, { ...preview, analysis });
  assert.match(markup, /class="insight-figure">29/);
  assert.match(markup, /src="\/assets\/editorial\/insights-crescent\.webp"[^>]*alt=""/);
  assert.match(markup, /data-insight="interval" data-value="2026-11-15" aria-pressed="true"/);
  assert.match(markup, /View all dates/);
  assert.match(markup, /href="#\/report">Open health report/);
});

test('Insights keeps the selected day across filters and renders zero sleep and multiple symptoms', () => {
  const day = '2026-11-15';
  const analysis = { cycle:{ loggedPeriods:0, medianDays:null, medianPeriodDays:null, intervals:[] }, wellness:{
    from:'2026-10-30', through:'2026-11-28', moodDays:1, symptomCount:2, sleepMinutes:{ count:1 },
  } };
  const state = { ...preview, analysis, insights:{ filter:'sleep', day }, moods:[{ date:'2026-11-20', mood:'Calm', energy:0, stress:null }],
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
  assert.match(markup, /href="#\/companion\?prompt=insights-sleep"/);
  const noData = renderScreen(routeFromHash('#/insights'), image, { ...state, account:{ consent:false } });
  assert.match(noData, /No personal insights yet/);
  assert.doesNotMatch(noData, /data-insight="day"/);
});

test('Lumi shortcuts open editable education drafts without opting into saved history', () => {
  const state = { ...preview, care:{ status:'ready', turns:[], language:'en' } };
  const markup = renderScreen(routeFromHash('#/companion?prompt=insights-sleep'), image, state);
  assert.match(markup, /name="question"[^>]*>What can I look for in my sleep patterns\?<\/textarea>/);
  assert.match(markup, /<input type="checkbox" name="history">/);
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
  assert.match(idHome, /Perimenopause: jarak antar-siklus/);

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

  const insightsMarkup = renderScreen(routeFromHash('#/insights'), image, {
    ...preview,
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
  assert.match(insightsMarkup, /Cycle pattern notices/);
  assert.match(insightsMarkup, /Phase patterns & correlations/);
  assert.match(insightsMarkup, /Perimenopause 30-day trend/);
  assert.match(insightsMarkup, /Habits & meds summary/);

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

  const enMarkup = renderScreen(routeFromHash('#/insights'), image, insightsState);
  assert.match(enMarkup, /Your body stories[\s\S]*Steady rhythm \(28d median\)[\s\S]*±1d/);
  assert.match(enMarkup, /class="insight-rhythm-svg"[\s\S]*class="rhythm-band"[\s\S]*class="rhythm-line"/);
  assert.match(enMarkup, /data-status="steady">Steady rhythm · ±1d/);
  assert.match(enMarkup, /data-insight="detective" data-value="mood:radiant" aria-pressed="true"/);
  assert.match(enMarkup, /data-insight-detail="detective"[\s\S]*Most frequent in Follicular/);
  assert.match(enMarkup, /class="phase-corr-card" data-phase="menstrual"[\s\S]*class="phase-mood-art"[^>]*alt=""[\s\S]*Cramps \(1\)/);
  assert.match(enMarkup, /class="surface insight-doctor-card"[\s\S]*href="#\/report">Open health report[\s\S]*href="#\/companion\?prompt=visit"[\s\S]*Encrypted locally on this device/);

  const idMarkup = renderScreen(routeFromHash('#/insights'), image, { ...insightsState, account: { consent: true, language: 'id' } });
  assert.match(idMarkup, /Cerita tubuh Anda/);
  assert.match(idMarkup, /Detektif gejala &amp; suasana hati|Detektif gejala & suasana hati/);
  assert.match(idMarkup, /Persiapan konsultasi dokter/);
  assert.match(idMarkup, /Terenkripsi lokal di perangkat ini/);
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
  assert.match(fertileHome, /class="cycle-companion-art" src="\/assets\/cycle\/ovulatory\.webp"[^>]*alt=""/);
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
  assert.match(emptyEn, /class="care-trust-pill">[\s\S]*Private · On-device/);
  assert.match(emptyEn, /data-mascot-listening="\/assets\/care\/lumi-listening\.gif"/);
  assert.match(emptyEn, /data-mascot-thinking="\/assets\/care\/lumi-thinking\.gif"/);
  assert.match(emptyEn, /class="care-phase-badge">Estimated follicular phase/);
  assert.equal([...emptyEn.matchAll(/class="action secondary care-prompt-card" type="button" data-care-prompt="/g)].length, 4);
  assert.match(emptyEn, /class="care-history-pill"><input type="checkbox" name="history">/);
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
  assert.match(popEn, /Reviewed guide/);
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
  assert.match(emptyId, /Privat · Lokal di perangkat/);
  assert.match(emptyId, /Sertakan ringkasanku/);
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
