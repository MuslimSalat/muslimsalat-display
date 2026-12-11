// Words and formats for the 39 languages (web/i18n/<code>.json, built by tools/build-i18n.mjs).
let L = null;          // the loaded language file
let digitMap = null;   // native digits, or null for 0-9
let clockMode = '12';  // '12' | '12ampm' | '24'
let languages = null;

export async function languageList() {
  if (!languages) languages = await (await fetch('i18n/index.json')).json();
  return languages;
}

/** The device's language if we have it, else English. */
export async function systemLanguage() {
  const list = await languageList();
  const codes = new Set(list.map((l) => l.code));
  for (const tag of navigator.languages || [navigator.language || 'en']) {
    const t = String(tag).toLowerCase();
    if (codes.has(t)) return t;
    const base = t.split('-')[0];
    if (base === 'tl') return 'fil';
    if (base === 'ku') return 'ckb';
    if (base === 'pa' && /arab|pk/.test(t)) return 'pnb';
    if (codes.has(base)) return base;
  }
  return 'en';
}

export async function setLanguage(code, settings) {
  try { L = await (await fetch(`i18n/${code}.json`)).json(); } catch { L = await (await fetch('i18n/en.json')).json(); }
  const useNative = settings.digits === 'n' || (settings.digits === '' && !!L.digits);
  digitMap = useNative && L.digits ? [...L.digits] : null;
  clockMode = settings.clock || (L.h24 ? '24' : '12');
  document.documentElement.lang = L.code;
  document.documentElement.dir = L.rtl ? 'rtl' : 'ltr';
  return L;
}

export const lang = () => L;
export const isRtl = () => !!(L && L.rtl);

/** Translate with {0} {1} placeholders. Numbers passed in are already formatted by the caller. */
export function t(key, ...args) {
  const s = (L && L.words[key]) || key;
  return s.replace(/\{(\d)\}/g, (_, i) => (args[i] != null ? args[i] : ''));
}

/** Arabic name of a prayer (always Arabic, for the second line on the screen). */
export const arabicName = (key) => (L && L.arabic[`prayer.${key}`]) || '';

export function digits(s) {
  s = String(s);
  return digitMap ? s.replace(/[0-9]/g, (d) => digitMap[+d]) : s;
}

/** Minutes after midnight -> "6:11", "6:11 am" or "18:11" in the screen's clock style. */
export function fmtTime(min, { ampm } = {}) {
  if (min == null) return '';
  min = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60);
  const m = String(min % 60).padStart(2, '0');
  if (clockMode === '24') return digits(`${String(h).padStart(2, '0')}:${m}`);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const core = digits(`${h12}:${m}`);
  if (clockMode === '12ampm' || ampm) return t(h < 12 ? 'time.am' : 'time.pm', core);
  return core;
}

/** am / pm word alone for the big clock (empty in 24-hour mode). */
export function ampmWord(min) {
  if (clockMode === '24') return '';
  return t(min < 720 ? 'time.am' : 'time.pm', '').trim();
}

export const is24 = () => clockMode === '24';

/** Countdown: "1:05:09" or "12:31". */
export function fmtCount([h, m, s]) {
  const p = (x) => String(x).padStart(2, '0');
  return digits(h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`);
}

/** "Fri, 11 December 2026" from the plugin's words. */
export function fmtDate(date, weekday) {
  const [y, mo, d] = date.split('-').map(Number);
  const dm = t('date.daymonth', digits(d), t(`month.${mo}`));
  const comma = L && L.rtl ? '، ' : ', ';
  return `${t(`wd.${weekday}`)}${comma}${dm} ${digits(y)}`;
}

export function fmtHijri(h) {
  if (!h) return '';
  return t('date.hijri', digits(h.d), t(`hijri.${h.m}`), digits(h.y));
}

/** Name of a prayer row. */
export function prayerName(key) {
  return t(`prayer.${key === 'jumuah' ? 'jumuah' : key}`);
}
