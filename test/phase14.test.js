import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeHistory } from '../backend/cycle-intelligence.mjs';
import { t } from '../src/i18n.js';

test('analyzeHistory computes phase correlations, irregularity flags, hormonal suppression, perimenopause trend, and habits summary', () => {
  const cycles = [
    { start: '2026-08-01', end: '2026-08-05', source: 'range' },
    { start: '2026-08-19', end: '2026-08-27', source: 'range' }, // 18d (<21 short) & 9d (>7 prolonged)
    { start: '2026-09-28', end: '2026-10-02', source: 'range' }, // 40d (>35 long, variability 22 > 7)
    { start: '2026-10-26', end: '2026-10-30', source: 'range' }, // 28d
  ];
  const moods = [
    { date: '2026-10-27', mood: 'Tired', energy: 2, stress: 4 },
    { date: '2026-11-04', mood: 'Calm', energy: 4, stress: 2 },
  ];
  const symptoms = [
    { date: '2026-10-27', name: 'Cramps' },
    { date: '2026-10-28', name: 'Cramps' },
    { date: '2026-11-18', name: 'Hot Flashes' },
    { date: '2026-11-20', name: 'Hot Flashes' },
    { date: '2026-11-22', name: 'Night Sweats' },
  ];
  const sleep = [
    { date: '2026-10-27', minutes: 420, quality: 'Mixed' },
    { date: '2026-11-21', minutes: 330, quality: 'Poor' },
  ];
  const habits = [
    { date: '2026-11-25', waterGlasses: 8, weightKg: 58.5, intimacy: 'protected', tags: ['Caffeine', 'Workout'] },
    { date: '2026-11-26', waterGlasses: 6, weightKg: 58.2, intimacy: 'none', tags: ['Workout'] },
  ];
  const medications = [
    { date: '2026-11-25', name: 'Birth control pill', category: 'contraception', status: 'taken' },
    { date: '2026-11-26', name: 'Birth control pill', category: 'contraception', status: 'missed' },
  ];

  const analysis = analyzeHistory({ cycles, moods, symptoms, sleep, habits, medications, goalMode: 'perimenopause' }, '2026-11-30');
  const flagCodes = analysis.cycle.flags.map(f => f.code);
  assert.ok(flagCodes.includes('short-cycle'));
  assert.ok(flagCodes.includes('long-cycle'));
  assert.ok(flagCodes.includes('high-variability'));
  assert.ok(flagCodes.includes('prolonged-bleeding'));

  assert.equal(analysis.correlations.symptomsByPhase.menstrual[0].name, 'Cramps');
  assert.equal(analysis.correlations.symptomsByPhase.menstrual[0].count, 2);
  assert.equal(analysis.correlations.averagesByPhase.menstrual.energy, 2);
  assert.equal(analysis.correlations.averagesByPhase.menstrual.dominantMood, 'Tired');
  assert.equal(analysis.correlations.averagesByPhase.follicular.energy, 4);
  assert.equal(analysis.correlations.averagesByPhase.follicular.dominantMood, 'Calm');

  assert.equal(analysis.cycle.consistency.status, 'varying');
  const crampsDetective = analysis.correlations.detective.find(item => item.id === 'symptom:cramps');
  assert.equal(crampsDetective.total, 2);
  assert.equal(crampsDetective.peakPhase, 'menstrual');

  const energyStory = analysis.stories.find(s => s.id === 'energy-peak');
  assert.ok(energyStory);
  assert.equal(energyStory.phase, 'follicular');
  const symptomStory = analysis.stories.find(s => s.id === 'symptom-cluster');
  assert.ok(symptomStory);
  assert.match(symptomStory.headline, /Cramps clusters in Menstrual/);

  const steady = analyzeHistory({
    cycles: [
      { start: '2026-08-01', end: '2026-08-05', source: 'range' },
      { start: '2026-08-29', end: '2026-09-02', source: 'range' },
      { start: '2026-09-27', end: '2026-10-01', source: 'range' },
      { start: '2026-10-25', end: '2026-10-29', source: 'range' },
    ],
    moods: [
      { date: '2026-10-26', mood: 'Tired', energy: 2, stress: 4 },
      { date: '2026-11-02', mood: 'Radiant', energy: 5, stress: 1 },
    ],
    sleep: [
      { date: '2026-10-26', minutes: 360, quality: 'Poor' },
      { date: '2026-11-02', minutes: 480, quality: 'Restful' },
    ],
  }, '2026-11-10');
  assert.equal(steady.cycle.consistency.status, 'steady');
  assert.ok(steady.stories.some(s => s.id === 'cycle-rhythm'));
  assert.ok(steady.stories.some(s => s.id === 'sleep-stress' && s.metric === '+120 min'));

  assert.equal(analysis.perimenopause.recent30.hotFlashes, 2);
  assert.equal(analysis.perimenopause.recent30.nightSweats, 1);
  assert.equal(analysis.perimenopause.recent30.poorSleep, 1);
  assert.equal(analysis.perimenopause.trend, 'increasing');

  assert.equal(analysis.habitsSummary.loggedDays, 2);
  assert.equal(analysis.habitsSummary.averageWater, 7);
  assert.equal(analysis.habitsSummary.latestWeight, 58.2);
  assert.equal(analysis.habitsSummary.intimacyDays, 1);
  assert.equal(analysis.habitsSummary.topTags[0].name, 'Workout');
  assert.equal(analysis.habitsSummary.medsTaken, 1);
  assert.equal(analysis.habitsSummary.medsMissed, 1);

  const suppressed = analyzeHistory({ cycles, hormonalNoBleed: true }, '2026-11-30');
  assert.equal(suppressed.cycle.next.status, 'hormonal-suppression');
  assert.equal(suppressed.cycle.estimatedPhase.phase, 'undetermined');
});

import { openDatabase } from '../backend/db.mjs';

test('i18n translates key Phase 14 and secondary screen strings into Indonesian', () => {
  assert.equal(t('Habits & meds', 'en'), 'Habits & meds');
  assert.equal(t('Habits & meds', 'id'), 'Kebiasaan & obat');
  assert.equal(t('Last 7 days', 'id'), '7 hari terakhir');
  assert.equal(t('Fetal kick counter', 'id'), 'Penghitung gerakan janin');
  assert.equal(t('Unlock LUNARA', 'id'), 'Buka LUNARA');
  assert.equal(t('4-7-8 Calm Breathing Ritual', 'id'), 'Ritual Napas Tenang 4-7-8');
});

test('KOMPE: schema v8 migration adds irregular_mode and analyzeHistory handles irregularMode and lutealShift', () => {
  const db = openDatabase(':memory:');
  try {
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 8);
    const cols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
    assert.ok(cols.includes('irregular_mode'));
  } finally {
    db.close();
  }

  const cycles = [
    { start: '2026-08-01', end: '2026-08-05', source: 'range' },
    { start: '2026-08-29', end: '2026-09-02', source: 'range' },
    { start: '2026-09-26', end: '2026-09-30', source: 'range' },
    { start: '2026-10-24', end: '2026-10-28', source: 'range' },
  ];
  const moods = [
    { date: '2026-11-01', mood: 'Calm', energy: 4, stress: 1 }, // follicular
    { date: '2026-11-15', mood: 'Tired', energy: 2, stress: 4 }, // luteal
    { date: '2026-11-17', mood: 'Low', energy: 2, stress: 4 }, // luteal
  ];
  const analysis = analyzeHistory({ cycles, moods, irregularMode: true }, '2026-11-20');
  assert.equal(analysis.irregularMode, true);
  assert.equal(analysis.cycle.next.status, 'irregular-mode');
  assert.equal(analysis.lutealShift.detected, true);
  assert.ok(analysis.lutealShift.lutealStress >= 4);
  assert.ok(analysis.lutealShift.lutealLowShare >= 0.5);
});
