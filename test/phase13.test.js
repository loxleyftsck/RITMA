import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHealthImport } from '../src/health-import.js';
import { reminderDue } from '../src/reminders.js';

test('parseHealthImport parses valid CSV and JSON and rejects invalid headers, values, dates, and oversize batches', () => {
  const csv = [
    'date,type,value,quality',
    '2026-11-28,sleep,450,Restful',
    '2026-11-29,bbt,36.55',
  ].join('\n');
  const parsedCsv = parseHealthImport(csv, '2026-12-01');
  assert.deepEqual(parsedCsv.errors, []);
  assert.deepEqual(parsedCsv.entries, [
    { type: 'sleep', date: '2026-11-28', minutes: 450, quality: 'Restful' },
    { type: 'bbt', date: '2026-11-29', bbt: 36.55 },
  ]);

  const json = JSON.stringify([
    { date: '2026-11-28', type: 'sleep', minutes: 420 },
    { date: '2026-11-29', type: 'bbt', bbt: 36.426 },
  ]);
  const parsedJson = parseHealthImport(json, '2026-12-01');
  assert.deepEqual(parsedJson.errors, []);
  assert.deepEqual(parsedJson.entries, [
    { type: 'sleep', date: '2026-11-28', minutes: 420, quality: 'Mixed' },
    { type: 'bbt', date: '2026-11-29', bbt: 36.43 },
  ]);

  assert.match(parseHealthImport('date,kind,amount\n2026-11-28,sleep,420', '2026-12-01').errors[0], /header/i);

  const invalid = parseHealthImport('date,type,value,quality\n2026-11-28,bbt,45.0\n2026-12-05,sleep,400', '2026-12-01');
  assert.equal(invalid.entries.length, 0);
  assert.equal(invalid.errors.length, 2);

  const manyRows = ['date,type,value', ...Array.from({ length: 201 }, () => '2026-11-28,bbt,36.5')].join('\n');
  const overLimit = parseHealthImport(manyRows, '2026-12-01');
  assert.equal(overLimit.entries.length, 0);
  assert.match(overLimit.errors[0], /200/);

  // Flo start_date/end_date CSV & length column
  const floCsv = [
    'start_date,end_date',
    '2026-10-01,2026-10-05',
    '2026-10-29,',
  ].join('\n');
  const parsedFlo = parseHealthImport(floCsv, '2026-12-01');
  assert.deepEqual(parsedFlo.errors, []);
  assert.deepEqual(parsedFlo.entries, [
    { type: 'period', date: '2026-10-01', start: '2026-10-01', end: '2026-10-05' },
    { type: 'period', date: '2026-10-29', start: '2026-10-29', end: null },
  ]);

  // Clue daily bleeding rows grouped into contiguous ranges
  const clueCsv = [
    'date,period',
    '2026-09-30,none',
    '2026-10-01,medium',
    '2026-10-02,heavy',
    '2026-10-03,light',
    '2026-10-04,0',
    '2026-11-01,medium',
    '2026-11-02,light',
  ].join('\n');
  const parsedClue = parseHealthImport(clueCsv, '2026-12-01');
  assert.deepEqual(parsedClue.errors, []);
  assert.deepEqual(parsedClue.entries, [
    { type: 'period', date: '2026-10-01', start: '2026-10-01', end: '2026-10-03' },
    { type: 'period', date: '2026-11-01', start: '2026-11-01', end: '2026-11-02' },
  ]);

  // Standard LUNARA period JSON & CSV with duration + reversed-date rejection
  const periodMixed = parseHealthImport('date,type,value\n2026-10-10,period,4\n2026-10-15,period,2026-10-12', '2026-12-01');
  assert.deepEqual(periodMixed.entries, [
    { type: 'period', date: '2026-10-10', start: '2026-10-10', end: '2026-10-13' },
  ]);
  assert.equal(periodMixed.errors.length, 1);
});

test('reminderDue evaluates local reminder time and daily deduplication', () => {
  const morning = new Date(2026, 11, 1, 8, 15, 0);
  const evening = new Date(2026, 11, 1, 20, 30, 0);
  assert.equal(reminderDue(null, evening, null), false);
  assert.equal(reminderDue('20:00', morning, null), false);
  assert.equal(reminderDue('20:00', evening, null), true);
  assert.equal(reminderDue('20:00', evening, '2026-11-30'), true);
  assert.equal(reminderDue('20:00', evening, '2026-12-01'), false);
});
