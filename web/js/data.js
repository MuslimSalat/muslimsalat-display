// Timetable data: the MuslimSalat v5 API (apps/SPEC.md section 2), kept on the device so the screen runs offline.
import { normDate, addDays, dayNumber, zonedNow, parseHijri } from './core.js';

export const API = 'https://muslimsalat.com';
const CACHE_KEY = 'msd.cache.v1';
const HOUR = 3600000;

/** What the data depends on. Changing any of these throws the saved times away. The key is not part of it. */
export function signature(s) {
  return JSON.stringify([String(s.place || '').trim().toLowerCase(), s.method || '', s.asr || '']);
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || null; } catch { return null; }
}
function writeCache(c) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* storage full: keep running from memory */ }
}
export function clearCache() { localStorage.removeItem(CACHE_KEY); }

/** The month's URL. No method and no asr unless the mosque chose them: then the server uses the local mosque's timetable. */
export function monthUrl(s, firstOfMonth) {
  const place = encodeURIComponent(String(s.place).trim()).replace(/%2C/g, ',');
  const q = new URLSearchParams();
  if (firstOfMonth) q.set('date', firstOfMonth);
  q.set('ramadan', '1');
  if (s.method) q.set('method', s.method);
  if (s.asr) q.set('asr', s.asr);
  return `${API}/${place}/monthly.json?${q}`;
}

export class ApiError extends Error {
  constructor(kind, msg) { super(msg || kind); this.kind = kind; }
}

async function getJson(url, key, timeoutMs = 20000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: key ? { 'X-API-Key': key } : {}, signal: ctl.signal, cache: 'no-store' });
    if (res.status === 401 || res.status === 403) throw new ApiError('key');
    if (!res.ok) throw new ApiError('server', `HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('network', e && e.message);
  } finally {
    clearTimeout(timer);
  }
}

/** One month (or, with no date, today to the month's end) for a place. */
export async function fetchMonth(s, firstOfMonth) {
  const d = await getJson(monthUrl(s, firstOfMonth), s.key);
  if (!d || d.status_valid === 0 || d.status_valid === '0' || !Array.isArray(d.items)) throw new ApiError('place', d && d.status_error && d.status_error.invalid_query);
  return d;
}

/** Find a place for setup: its name and whose times the server will use. */
export async function lookUp(s) {
  const q = new URLSearchParams({ ramadan: '1' });
  if (s.method) q.set('method', s.method);
  if (s.asr) q.set('asr', s.asr);
  const place = encodeURIComponent(String(s.place).trim()).replace(/%2C/g, ',');
  const d = await getJson(`${API}/${place}/daily.json?${q}`, s.key);
  if (!d || d.status_valid === 0 || d.status_valid === '0') throw new ApiError('place');
  return d;
}

/** GET /v1/key/check: 'ok', 'unknown', 'refused' or 'failed'. The key goes in the query, so the browser needs no preflight. */
export async function checkKey(key) {
  try {
    const res = await fetch(`${API}/v1/key/check?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    if (res.status === 200) return 'ok';
    if (res.status === 401 || res.status === 400) return 'unknown';
    if (res.status === 403) return 'refused';
    return 'failed';
  } catch { return 'failed'; }
}

export async function fetchMethods() {
  try {
    const cached = JSON.parse(localStorage.getItem('msd.methods') || 'null');
    if (cached && Date.now() - cached.at < 7 * 24 * HOUR) return cached.list;
    const res = await fetch(`${API}/api/methods.json`);
    const list = (await res.json()).map((m) => ({ id: m.id, name: m.name }));
    localStorage.setItem('msd.methods', JSON.stringify({ at: Date.now(), list }));
    return list;
  } catch {
    const cached = JSON.parse(localStorage.getItem('msd.methods') || 'null');
    return cached ? cached.list : [];
  }
}

const META_KEYS = ['city', 'state', 'country', 'country_code', 'latitude', 'longitude', 'qibla_direction', 'timezone_name', 'prayer_method_id', 'prayer_method_name'];

/**
 * Keeps the timetable for a screen: loads from the device, refreshes from the API when due, never forgets
 * good times because a refresh failed.
 */
export class Timetable {
  constructor() {
    this.meta = null; this.days = {}; this.sig = null; this.lastOk = 0; this.lastTry = 0; this.error = null; this.demo = false;
  }

  load(settings) {
    const sig = signature(settings);
    const c = readCache();
    if (c && c.sig === sig) { this.meta = c.meta; this.days = c.days || {}; this.lastOk = c.lastOk || 0; }
    else { this.meta = null; this.days = {}; this.lastOk = 0; }
    this.sig = sig; this.error = null; this.lastTry = 0;
  }

  save() { writeCache({ sig: this.sig, meta: this.meta, days: this.days, lastOk: this.lastOk }); }

  get tz() { return (this.meta && this.meta.timezone_name) || null; }

  /** Last date we hold times for. */
  get lastDate() { const k = Object.keys(this.days).sort(); return k[k.length - 1] || null; }

  merge(d) {
    const meta = {};
    for (const k of META_KEYS) if (d[k] != null) meta[k] = d[k];
    this.meta = { ...(this.meta || {}), ...meta };
    for (const it of d.items) { const k = normDate(it.date_for); if (k) this.days[k] = it; }
  }

  prune(today) {
    for (const k of Object.keys(this.days)) if (k < addDays(today, -3)) delete this.days[k];
  }

  /** True when a refresh is due: nothing yet, every 6 hours, or less than 10 days ahead. */
  due(nowMs) {
    if (nowMs - this.lastTry < (this.error ? 5 * 60000 : 30 * 60000)) return false;
    if (!this.meta || !this.lastOk) return true;
    if (nowMs - this.lastOk > 6 * HOUR) return true;
    const today = zonedNow(nowMs, this.tz).date;
    return !this.lastDate || dayNumber(this.lastDate) - dayNumber(today) < 10;
  }

  /** This month and, from the 15th, next month. Throws ApiError on failure (the saved times stay). */
  async refresh(settings, nowMs) {
    this.lastTry = nowMs;
    try {
      const today = this.tz ? zonedNow(nowMs, this.tz).date : new Date(nowMs).toISOString().slice(0, 10);
      const first = `${today.slice(0, 8)}01`;
      this.merge(await fetchMonth(settings, first));
      const today2 = zonedNow(nowMs, this.tz).date; // the zone is known now
      if (+today2.slice(8) >= 15 || today2.slice(0, 7) !== today.slice(0, 7)) {
        const next = addDays(`${today2.slice(0, 8)}01`, 32).slice(0, 8) + '01';
        this.merge(await fetchMonth(settings, next));
      }
      this.prune(today2);
      this.lastOk = nowMs; this.error = null;
      this.save();
    } catch (e) {
      this.error = e.kind || 'network';
      throw e;
    }
  }

  /** Demo: bundled London months laid over the real dates, so the demo always has today. */
  async loadDemo(kind, nowMs) {
    const file = kind === 'ramadan' ? 'data/demo-ramadan.json' : 'data/demo-london.json';
    const d = await (await fetch(file)).json();
    let items = d.items;
    if (kind === 'ramadan') items = items.filter((x) => { const h = parseHijri(x.hijri_date); return h && h.m === 9; });
    this.demo = true; this.error = null;
    this.meta = {};
    for (const k of META_KEYS) if (d[k] != null) this.meta[k] = d[k];
    const today = zonedNow(nowMs, this.meta.timezone_name).date;
    this.days = {};
    for (let i = -3; i < 60; i++) {
      const date = addDays(today, i);
      const src = items[((dayNumber(date) % items.length) + items.length) % items.length];
      this.days[date] = { ...src, date_for: date };
    }
    this.lastOk = nowMs;
  }
}
