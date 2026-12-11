// Run: node --test test/core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseTime, normDate, addDays, zonedNow, zonedToEpoch, iqamahFor, buildDay, stateAt, hijriOf,
  toParams, fromParams, DEFAULTS, clone, parseAnnouncements, normalise,
} from '../web/js/core.js';

const sample = JSON.parse(readFileSync(new URL('../web/data/demo-london.json', import.meta.url)));
const ramadan = JSON.parse(readFileSync(new URL('../web/data/demo-ramadan.json', import.meta.url)));
const daysOf = (d) => Object.fromEntries(d.items.map((x) => [normDate(x.date_for), x]));
const TZ = 'Europe/London';
const cfg = (over = {}) => ({ ...clone(DEFAULTS), ...over });
const at = (date, hhmm, tz = TZ) => zonedToEpoch(date, parseTime(hhmm), tz);

test('parses the API time formats', () => {
  assert.equal(parseTime('6:11 am'), 371);
  assert.equal(parseTime('12:05 am'), 5);
  assert.equal(parseTime('12:05 pm'), 725);
  assert.equal(parseTime('3:54 pm'), 954);
  assert.equal(parseTime('18:05'), 1085);
  assert.equal(parseTime('nonsense'), null);
  assert.equal(normDate('2027-2-1'), '2027-02-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
});

test('zone conversion uses the place, not the device, and handles DST', () => {
  const t = zonedToEpoch('2026-12-11', parseTime('6:11 am'), 'America/New_York');
  assert.equal(new Date(t).toISOString(), '2026-12-11T11:11:00.000Z');
  // London springs forward on 2027-03-28 at 01:00 -> 02:00.
  const a = zonedToEpoch('2027-03-28', parseTime('00:30'), TZ);
  const b = zonedToEpoch('2027-03-28', parseTime('03:00'), TZ);
  assert.equal((b - a) / 60000, 90);
  assert.deepEqual(zonedNow(b, TZ), { date: '2027-03-28', min: 180, sec: 0 });
  // Karachi has no DST.
  assert.equal(new Date(zonedToEpoch('2026-06-01', 0, 'Asia/Karachi')).toISOString(), '2026-05-31T19:00:00.000Z');
});

test('iqamah rules', () => {
  assert.equal(iqamahFor(371, { m: 'after', n: 20 }), 391);
  assert.equal(iqamahFor(371, { m: 'after', n: 20 }, 15), 405);
  assert.equal(iqamahFor(371, { m: 'fixed', t: '06:45', n: 20 }), 405);
  assert.equal(iqamahFor(420, { m: 'fixed', t: '06:45', n: 20 }), 440, 'fixed time before adhan falls back');
  assert.equal(iqamahFor(371, { m: 'none' }), null);
});

test('a Friday shows Jumuah in place of Dhuhr', () => {
  const days = daysOf(sample);
  const rows = buildDay(days['2026-12-11'], '2026-12-11', cfg({ jumuah: ['13:15', '12:30'] }));
  const j = rows.find((r) => r.key === 'jumuah');
  assert.ok(j.jumuah);
  assert.deepEqual(j.iqamahs, [750, 795]);
  const thu = buildDay(days['2026-12-10'], '2026-12-10', cfg({ jumuah: ['13:15'] }));
  assert.ok(thu.find((r) => r.key === 'dhuhr'));
});

test('state across the day: next adhan, iqamah countdown, phones, prayer, after Isha', () => {
  const days = daysOf(sample);
  const c = cfg({ count: 60, phones: true, dim: 10 });
  // 11 Dec 2026, London: Asr 1:37 pm, iqamah +15 = 1:52 pm.
  let s = stateAt(at('2026-12-11', '13:00'), days, TZ, c);
  assert.equal(s.target.kind, 'adhan');
  assert.equal(s.target.row.key, 'asr');
  assert.equal(s.current.key, 'jumuah', '11 Dec 2026 is a Friday');
  assert.equal(s.current.prayer, 'dhuhr');
  s = stateAt(at('2026-12-11', '13:40'), days, TZ, c);
  assert.equal(s.target.kind, 'iqamah');
  assert.equal(s.phase, 'normal');
  s = stateAt(at('2026-12-11', '13:51') + 30000, days, TZ, c);
  assert.equal(s.phase, 'countdown');
  s = stateAt(at('2026-12-11', '13:52') + 10000, days, TZ, c);
  assert.equal(s.phase, 'iqamah');
  s = stateAt(at('2026-12-11', '13:58'), days, TZ, c);
  assert.equal(s.phase, 'prayer');
  s = stateAt(at('2026-12-11', '14:05'), days, TZ, c);
  assert.equal(s.phase, 'normal');
  assert.equal(s.target.row.key, 'maghrib');
  // After Isha's iqamah: tomorrow's Fajr.
  s = stateAt(at('2026-12-11', '22:00'), days, TZ, c);
  assert.equal(s.nextTomorrow, true);
  assert.equal(s.target.row.key, 'fajr');
  assert.equal(s.current.key, 'isha');
  // Day change: just after midnight it is the 12th and Fajr is next today.
  s = stateAt(at('2026-12-12', '00:01'), days, TZ, c);
  assert.equal(s.today, '2026-12-12');
  assert.equal(s.nextTomorrow, false);
  assert.equal(s.target.row.key, 'fajr');
  assert.equal(s.current, null);
});

test('missing day is reported, not guessed', () => {
  const s = stateAt(at('2027-06-01', '12:00'), daysOf(sample), TZ, cfg());
  assert.equal(s.missing, true);
});

test('Ramadan: Suhoor and Iftar, the day number, and the eve of the first day', () => {
  const days = daysOf(ramadan);
  const first = Object.keys(days).find((d) => days[d].hijri_date.endsWith('-09-01'));
  const eve = addDays(first, -1);
  let s = stateAt(at(first, '12:00'), days, TZ, cfg());
  assert.equal(s.ramadan.day, 1);
  assert.equal(s.ramadan.iftar.date, first);
  assert.equal(s.ramadan.suhoor.date, addDays(first, 1));
  s = stateAt(at(eve, '21:00'), days, TZ, cfg());
  assert.ok(s.ramadan, 'the night before the first fast shows the first Suhoor');
  assert.equal(s.ramadan.suhoor.date, first);
  assert.equal(s.ramadan.iftar.date, first, 'and the first Iftar, tomorrow');
  s = stateAt(at(eve, '10:00'), days, TZ, cfg());
  assert.equal(s.ramadan, null);
  assert.equal(stateAt(at(first, '12:00'), days, TZ, cfg({ ram: 'off' })).ramadan, null);
  // Adjustment by a day moves the start.
  assert.equal(hijriOf(days, first, -1).m, 8);
});

test('settings survive a link round trip and the link stays short and readable', () => {
  const s = clone(DEFAULTS);
  Object.assign(s, { place: 'London', key: 'ms_abc', name: 'East Mosque', jumuah: ['13:15', '14:00'], theme: 'light', dim: 0, ann: 'Eid\nSaturday 8am' });
  s.iq.fajr = { m: 'fixed', t: '06:30', n: 20 };
  s.iq.maghrib = { m: 'none', n: 7, t: '' };
  const q = toParams(s);
  assert.match(q, /iq=06:30~20,15,15,-,15/);
  assert.match(q, /jumuah=13:15,14:00/);
  const back = fromParams(q);
  assert.deepEqual(back, s);
  assert.equal(fromParams('utm_source=x'), null);
  assert.deepEqual(fromParams('place=Leeds').iq, DEFAULTS.iq);
  assert.deepEqual(normalise({ place: 'X', iq: { fajr: { m: 'after', n: 30 } } }).iq.fajr, { m: 'after', n: 30, t: '' });
});

test('announcements split into slides', () => {
  const a = parseAnnouncements('Eid prayer\nSaturday 8:00 am\n\nhttps://example.org/poster.jpg\n\n\nQuran class\nEvery Sunday');
  assert.equal(a.length, 3);
  assert.equal(a[0].title, 'Eid prayer');
  assert.equal(a[0].body, 'Saturday 8:00 am');
  assert.equal(a[1].image, 'https://example.org/poster.jpg');
});
