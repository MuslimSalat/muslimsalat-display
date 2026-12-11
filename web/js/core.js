// Pure logic: parsing the API's times, time zones, iqamah rules and what the screen shows at a moment.
// No DOM here, so Node can test it (test/core.test.mjs).

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** "6:11 am", "12:05 pm", "18:05" -> minutes after midnight, or null. */
export function parseTime(s) {
  const m = /^\s*(\d{1,2}):(\d{2})\s*([ap])?\.?m?\.?\s*$/i.exec(String(s || ''));
  if (!m) return null;
  let h = +m[1];
  const min = +m[2];
  if (h > 23 || min > 59) return null;
  if (m[3]) {
    const pm = m[3].toLowerCase() === 'p';
    if (h === 12) h = pm ? 12 : 0;
    else if (pm) h += 12;
  }
  return h * 60 + min;
}

/** "2027-2-1" -> "2027-02-01". */
export function normDate(s) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

/** Date string plus n days (calendar arithmetic, no zone). */
export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Day of the week of a date string, 0 = Sunday. */
export function weekday(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Days since 1970-01-01 of a date string. */
export function dayNumber(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

const fmtCache = new Map();
function partsFmt(tz) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Wall clock at the place: { date: "YYYY-MM-DD", min: minutes after midnight, sec }. */
export function zonedNow(epochMs, tz) {
  const p = {};
  for (const x of partsFmt(tz).formatToParts(new Date(epochMs))) p[x.type] = x.value;
  const h = +p.hour % 24;
  return { date: `${p.year}-${p.month}-${p.day}`, min: h * 60 + +p.minute, sec: +p.second };
}

/** Offset of the zone from UTC at an instant, in ms. */
function offsetAt(epochMs, tz) {
  const z = zonedNow(epochMs, tz);
  const [y, m, d] = z.date.split('-').map(Number);
  const asUtc = Date.UTC(y, m - 1, d, 0, z.min, z.sec);
  return asUtc - Math.floor(epochMs / 1000) * 1000;
}

/** Wall-clock minutes on a date at the place -> epoch ms. Handles DST. */
export function zonedToEpoch(date, minutes, tz) {
  const [y, m, d] = date.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  let t = guess - offsetAt(guess, tz);
  t = guess - offsetAt(t, tz);
  return t;
}

/**
 * Iqamah time from a rule.
 * rule: { m: 'after', n } | { m: 'fixed', t: 'HH:MM', n } | { m: 'none' }
 * A fixed time before the adhan falls back to the adhan plus n minutes.
 * round: round "after" times up to this many minutes (0 = none).
 */
export function iqamahFor(adhan, rule, round = 0) {
  if (adhan == null || !rule || rule.m === 'none') return null;
  const n = Math.max(0, Number(rule.n) || 0);
  if (rule.m === 'fixed') {
    const t = parseTime(rule.t);
    if (t != null && t >= adhan) return t;
  }
  let v = adhan + n;
  if (round > 1) v = Math.ceil(v / round) * round;
  return v;
}

/** Hijri "1448-09-03" -> { y, m, d } or null. */
export function parseHijri(s) {
  const m = /^(\d{3,4})-(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}

/**
 * Hijri date of a Gregorian date, with the screen's adjustment (local moon sighting).
 * Uses the neighbouring day's hijri_date from the timetable when it is there, so month ends come out right.
 */
export function hijriOf(days, date, adjust = 0) {
  const adj = Math.max(-3, Math.min(3, Math.round(Number(adjust) || 0)));
  const shifted = days[addDays(date, adj)];
  if (shifted) return parseHijri(shifted.hijri_date);
  const own = days[date] && parseHijri(days[date].hijri_date);
  if (!own) return null;
  return { y: own.y, m: own.m, d: Math.max(1, Math.min(30, own.d + adj)) };
}

/**
 * The rows of one day. Each row: { key, adhan, iqamahs: [minutes], jumuah }.
 * key is fajr, sunrise, dhuhr (or jumuah on Friday), asr, maghrib, isha.
 */
export function buildDay(item, date, cfg) {
  if (!item) return null;
  const rows = [];
  const friday = weekday(date) === 5;
  const jum = (cfg.jumuah || []).map(parseTime).filter((x) => x != null).sort((a, b) => a - b);
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const adhan = parseTime(item[k === 'sunrise' ? 'shurooq' : k]);
    if (k === 'sunrise') { rows.push({ key: k, adhan, iqamahs: [] }); continue; }
    if (k === 'dhuhr' && friday && jum.length) {
      rows.push({ key: 'jumuah', prayer: 'dhuhr', adhan, iqamahs: jum, jumuah: true });
      continue;
    }
    const iq = iqamahFor(adhan, (cfg.iq || {})[k], cfg.round || 0);
    rows.push({ key: friday && k === 'dhuhr' ? 'jumuah' : k, prayer: k, adhan, iqamahs: iq == null ? [] : [iq], jumuah: friday && k === 'dhuhr' });
  }
  return rows;
}

/**
 * Everything the screen shows at one instant.
 * days: { "YYYY-MM-DD": item }, tz: IANA zone, cfg: settings.
 * Returns null when the timetable has no row for today.
 */
export function stateAt(nowMs, days, tz, cfg) {
  const z = zonedNow(nowMs, tz);
  const today = z.date;
  const rows = buildDay(days[today], today, cfg);
  if (!rows) return { today, missing: true };
  const tomorrow = addDays(today, 1);
  const rowsTomorrow = buildDay(days[tomorrow], tomorrow, cfg);
  const at = (date, min) => zonedToEpoch(date, min, tz);

  for (const r of rows) {
    r.adhanAt = r.adhan == null ? null : at(today, r.adhan);
    r.iqamahAt = r.iqamahs.map((m) => at(today, m));
  }
  const prayers = rows.filter((r) => r.key !== 'sunrise');
  const sunrise = rows.find((r) => r.key === 'sunrise');

  // Current prayer: its time has begun and the next one has not (Fajr ends at sunrise).
  let current = null;
  for (let i = 0; i < prayers.length; i++) {
    const r = prayers[i];
    if (r.adhanAt == null || nowMs < r.adhanAt) continue;
    const end = r.prayer === 'fajr' ? sunrise && sunrise.adhanAt : (prayers[i + 1] ? prayers[i + 1].adhanAt : Infinity);
    if (end == null || nowMs < end) current = r;
  }
  if (!current && prayers[0].adhanAt != null && nowMs < prayers[0].adhanAt) {
    current = null; // before Fajr: Isha of the night before is still on, but its row is yesterday's
  }

  // Next adhan today, else tomorrow's Fajr.
  let next = prayers.find((r) => r.adhanAt != null && r.adhanAt > nowMs) || null;
  let nextTomorrow = false;
  if (!next && rowsTomorrow) {
    const f = rowsTomorrow.find((r) => r.key === 'fajr');
    if (f && f.adhan != null) {
      f.adhanAt = at(tomorrow, f.adhan);
      f.iqamahAt = f.iqamahs.map((m) => at(tomorrow, m));
      next = f;
      nextTomorrow = true;
    }
  }

  // Phases around an iqamah: waiting (adhan given, iqamah to come), then iqamah screen, then prayer (dimmed).
  const countSec = Number(cfg.count) || 0;
  const dimMs = (Number(cfg.dim) || 0) * 60000;
  const phonesMs = cfg.phones ? 60000 : 0;
  let phase = 'normal';
  let target = next ? { row: next, kind: 'adhan', at: next.adhanAt, tomorrow: nextTomorrow } : null;
  for (const r of prayers) {
    if (r.adhanAt == null || nowMs < r.adhanAt) continue;
    const pending = r.iqamahAt.find((t) => t > nowMs);
    const endOfWindow = next && !nextTomorrow ? next.adhanAt : Infinity;
    if (pending != null && pending < endOfWindow) {
      target = { row: r, kind: 'iqamah', at: pending, tomorrow: false };
      if (countSec > 0 && pending - nowMs <= countSec * 1000) phase = 'countdown';
    }
    for (const t of r.iqamahAt) {
      if (nowMs >= t && nowMs < t + Math.max(phonesMs, 0) && phonesMs) phase = 'iqamah';
      else if (nowMs >= t + phonesMs && nowMs < t + dimMs) phase = 'prayer';
      if (nowMs >= t && nowMs < t + Math.max(phonesMs, dimMs)) target = { ...target, inPrayer: r };
    }
  }

  for (const r of rows) {
    r.past = r.adhanAt != null && r.adhanAt <= nowMs && r !== current;
    r.current = r === current;
    r.next = !nextTomorrow && r === next;
  }

  // Ramadan: the next Suhoor end (Fajr) and the next Iftar (Maghrib), each with its own date.
  const pick = (key) => {
    for (const [date, rs] of [[today, rows], [tomorrow, rowsTomorrow]]) {
      if (!rs) continue;
      const r = rs.find((x) => (x.prayer || x.key) === key);
      if (!r || r.adhan == null) continue;
      const t = at(date, r.adhan);
      if (t > nowMs || (key === 'maghrib' && date === today && nowMs - t < 30 * 60000)) {
        const item = days[date];
        return { date, at: t, min: r.adhan, imsak: parseTime(item.imsak), tomorrow: date !== today };
      }
    }
    return null;
  };
  const suhoor = pick('fajr');
  const iftar = pick('maghrib');
  const hijri = hijriOf(days, today, cfg.hadj);
  const inRamadan = (d) => { const h = d && hijriOf(days, d, cfg.hadj); return !!h && h.m === 9; };
  let ramadan = null;
  const mode = cfg.ram || 'auto';
  // Ramadan begins at the Maghrib before its first day: from then the first Suhoor is shown.
  const maghribToday = rows.find((r) => r.key === 'maghrib');
  const eve = inRamadan(tomorrow) && maghribToday && maghribToday.adhanAt != null && nowMs >= maghribToday.adhanAt;
  if (mode === 'on' || (mode === 'auto' && (inRamadan(today) || eve))) {
    ramadan = {
      day: hijri && hijri.m === 9 ? hijri.d : null,
      suhoor: suhoor && (mode === 'on' || inRamadan(suhoor.date)) ? suhoor : null,
      iftar: iftar && (mode === 'on' || inRamadan(iftar.date)) ? iftar : null,
    };
  }

  return {
    today, nowMin: z.min, nowSec: z.sec, weekday: weekday(today),
    rows, current, next, nextTomorrow, target, phase, hijri, ramadan,
    friday: weekday(today) === 5,
  };
}

/** Seconds -> [h, m, s]. */
export function splitDuration(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
}

// ---- Settings: defaults, and the link format (readable, so a mosque can edit it by hand) ----

export const DEFAULTS = Object.freeze({
  name: '', place: '', key: '', demo: '', method: '', asr: '',
  iq: {
    fajr: { m: 'after', n: 20, t: '' }, dhuhr: { m: 'after', n: 15, t: '' }, asr: { m: 'after', n: 15, t: '' },
    maghrib: { m: 'after', n: 7, t: '' }, isha: { m: 'after', n: 15, t: '' },
  },
  round: 0, jumuah: [],
  lang: '', arabic: true, digits: '', clock: '',
  theme: 'astrolabe', orient: 'auto',
  ann: '', slide: 12, full: 0,
  ram: 'auto', hadj: 0,
  count: 60, phones: true, dim: 10, beep: false, pin: '',
});

export function clone(x) { return JSON.parse(JSON.stringify(x)); }

function iqToText(r) {
  if (!r || r.m === 'none') return '-';
  if (r.m === 'fixed') return `${r.t}~${r.n}`;
  return String(r.n);
}
function iqFromText(s, dflt) {
  s = String(s || '').trim();
  if (s === '-' || s === 'none') return { m: 'none', n: dflt.n, t: '' };
  const f = /^(\d{1,2}:\d{2})(?:~(\d{1,3}))?$/.exec(s);
  if (f) return { m: 'fixed', t: f[1].padStart(5, '0'), n: f[2] != null ? +f[2] : dflt.n };
  if (/^\d{1,3}$/.test(s)) return { m: 'after', n: +s, t: '' };
  return clone(dflt);
}

const BOOL = (v) => v === '1' || v === 'true' || v === 'on' || v === 'yes';
const NUM = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d; };

/** Settings -> URL parameters (only what differs from the defaults). */
export function toParams(s) {
  const d = DEFAULTS;
  const p = new URLSearchParams();
  for (const k of ['name', 'place', 'key', 'demo', 'method', 'asr', 'lang', 'digits', 'clock', 'pin']) if (s[k] && s[k] !== d[k]) p.set(k, s[k]);
  const iq = PRAYERS.map((k) => iqToText(s.iq[k]));
  if (iq.join(',') !== PRAYERS.map((k) => iqToText(d.iq[k])).join(',')) p.set('iq', iq.join(','));
  if (s.round) p.set('round', s.round);
  if (s.jumuah && s.jumuah.length) p.set('jumuah', s.jumuah.join(','));
  if (s.arabic !== d.arabic) p.set('arabic', s.arabic ? '1' : '0');
  if (s.theme !== d.theme) p.set('theme', s.theme);
  if (s.orient !== d.orient) p.set('orient', s.orient);
  if (s.ann) p.set('ann', s.ann);
  for (const k of ['slide', 'full', 'hadj', 'count', 'dim']) if (s[k] !== d[k]) p.set(k, s[k]);
  if (s.ram !== d.ram) p.set('ram', s.ram);
  if (s.phones !== d.phones) p.set('phones', s.phones ? '1' : '0');
  if (s.beep !== d.beep) p.set('beep', s.beep ? '1' : '0');
  return p.toString().replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%7E/gi, '~');
}

const SETTING_KEYS = ['name', 'place', 'key', 'demo', 'method', 'asr', 'iq', 'round', 'jumuah', 'lang', 'arabic', 'digits', 'clock',
  'theme', 'orient', 'ann', 'slide', 'full', 'ram', 'hadj', 'count', 'phones', 'dim', 'beep', 'pin'];

/** URL parameters -> settings (a link is a whole setup: what it leaves out is the default). Null if it has no setting. */
export function fromParams(str) {
  const p = new URLSearchParams(str);
  if (!SETTING_KEYS.some((k) => p.has(k))) return null;
  const s = clone(DEFAULTS);
  const txt = (k, max = 200) => { if (p.has(k)) s[k] = String(p.get(k)).slice(0, max).trim(); };
  ['name', 'place', 'key', 'method', 'lang', 'pin'].forEach((k) => txt(k));
  if (p.has('demo')) s.demo = p.get('demo') === 'ramadan' ? 'ramadan' : (BOOL(p.get('demo')) ? '1' : '');
  if (p.has('asr')) s.asr = ['hanafi', 'shafi'].includes(p.get('asr')) ? p.get('asr') : '';
  if (p.has('digits')) s.digits = ['w', 'n'].includes(p.get('digits')) ? p.get('digits') : '';
  if (p.has('clock')) s.clock = ['12', '12ampm', '24'].includes(p.get('clock')) ? p.get('clock') : '';
  if (p.has('iq')) {
    const parts = String(p.get('iq')).split(',');
    PRAYERS.forEach((k, i) => { if (parts[i] != null && parts[i] !== '') s.iq[k] = iqFromText(parts[i], DEFAULTS.iq[k]); });
  }
  if (p.has('round')) s.round = [0, 5, 10, 15].includes(+p.get('round')) ? +p.get('round') : 0;
  if (p.has('jumuah')) s.jumuah = String(p.get('jumuah')).split(',').map((x) => x.trim()).filter((x) => parseTime(x) != null).slice(0, 3);
  if (p.has('arabic')) s.arabic = BOOL(p.get('arabic'));
  if (p.has('theme')) s.theme = ['astrolabe', 'light', 'dark'].includes(p.get('theme')) ? p.get('theme') : 'astrolabe';
  if (p.has('orient')) s.orient = ['auto', 'right', 'left'].includes(p.get('orient')) ? p.get('orient') : 'auto';
  if (p.has('ann')) s.ann = String(p.get('ann')).slice(0, 5000);
  if (p.has('slide')) s.slide = NUM(p.get('slide'), 4, 120, 12);
  if (p.has('full')) s.full = NUM(p.get('full'), 0, 120, 0);
  if (p.has('ram')) s.ram = ['auto', 'on', 'off'].includes(p.get('ram')) ? p.get('ram') : 'auto';
  if (p.has('hadj')) s.hadj = NUM(p.get('hadj'), -2, 2, 0);
  if (p.has('count')) s.count = NUM(p.get('count'), 0, 600, 60);
  if (p.has('dim')) s.dim = NUM(p.get('dim'), 0, 60, 10);
  if (p.has('phones')) s.phones = BOOL(p.get('phones'));
  if (p.has('beep')) s.beep = BOOL(p.get('beep'));
  return s;
}

/** Fill in anything missing from stored settings (older versions, hand edits). */
export function normalise(s) {
  const out = clone(DEFAULTS);
  if (!s || typeof s !== 'object') return out;
  for (const k of Object.keys(out)) if (s[k] !== undefined && k !== 'iq') out[k] = s[k];
  for (const k of PRAYERS) if (s.iq && s.iq[k] && s.iq[k].m) out.iq[k] = { ...out.iq[k], ...s.iq[k] };
  if (!Array.isArray(out.jumuah)) out.jumuah = [];
  return out;
}

/** Announcements text -> slides [{ title, body, image }]. Paragraphs split by empty lines. */
export function parseAnnouncements(text) {
  return String(text || '').split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    const img = lines.find((l) => /^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(l));
    const rest = lines.filter((l) => l !== img);
    return { title: rest[0] || '', body: rest.slice(1).join('\n'), image: img || '' };
  }).filter(Boolean);
}
