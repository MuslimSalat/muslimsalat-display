// MuslimSalat Display: the screen itself.
import { stateAt, splitDuration, DEFAULTS, clone, normalise, fromParams, parseAnnouncements, parseTime, zonedNow } from './core.js';
import { Timetable, signature } from './data.js';
import * as I from './i18n.js';
import { openSetup, isSetupOpen, closeSetup, setupBack } from './setup.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SETTINGS_KEY = 'msd.settings';

// ---- Clock. ?now=2026-12-11T13:50:00&speed=60 fakes it, for testing a prayer change, an iqamah or a day change. ----
const qs = new URLSearchParams(location.search);
const fakeStart = qs.get('now') ? Date.parse(qs.get('now')) : NaN;
const speed = Number(qs.get('speed')) || 1;
const realStart = Date.now();
const now = () => (Number.isFinite(fakeStart) ? fakeStart + (Date.now() - realStart) * speed : Date.now());
window.msdClock = { now, fake: Number.isFinite(fakeStart), speed };

// ---- Settings: kept on the device; a link (#place=...&key=...) sets up a screen in one go. ----
let settings = loadSettings();
function loadSettings() {
  try { return normalise(JSON.parse(localStorage.getItem(SETTINGS_KEY))); } catch { return clone(DEFAULTS); }
}
function storeSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }

function applyLink() {
  const raw = new URLSearchParams(location.search);
  for (const k of ['now', 'speed', 'setup', 'shots']) raw.delete(k);
  const hash = location.hash.replace(/^#/, '');
  const all = new URLSearchParams(hash);
  for (const [k, v] of raw) if (!all.has(k)) all.set(k, v);
  const str = all.toString();
  const s = fromParams(str);
  if (!s) return;
  // The same link opened again (a kiosk's start page) must not undo changes made on the screen since.
  if (localStorage.getItem('msd.lastLink') !== str) {
    settings = s; storeSettings(s); localStorage.setItem('msd.lastLink', str);
  }
  // Take the key out of the address bar.
  const keep = new URLSearchParams();
  for (const k of ['now', 'speed', 'setup', 'shots']) if (qs.has(k)) keep.set(k, qs.get(k));
  history.replaceState(null, '', location.pathname + (keep.toString() ? `?${keep}` : ''));
}

// ---- State ----
const table = new Timetable();
let lastRefreshError = null;
let loaded = false;
let loadedAt = Date.now();
let slides = [];
let slideIdx = 0;
let slideAt = 0;
let fullShow = null;   // { idx, until } while announcements are shown full screen
let lastFullAt = now();
let lastTick = now();
let lastHtml = {};

const configured = () => !!(settings.demo || (settings.place && settings.key));

async function start() {
  applyLink();
  await applySettings();
  fit();
  addEventListener('resize', fit);
  tick();
  // Tick on each second's edge.
  const loop = () => { tick(); setTimeout(loop, 1000 - (Date.now() % 1000) + 5); };
  setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
  keepAwake();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hostname !== 'appassets.androidplatform.net') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (qs.has('setup')) showSetup();
  else if (!configured()) setTimeout(() => { if (!configured() && !isSetupOpen()) showSetup(); }, 1500);
}

async function applySettings() {
  const code = settings.lang || await I.systemLanguage();
  await I.setLanguage(code, settings);
  document.body.className = `theme-${settings.theme}`;
  slides = parseAnnouncements(settings.ann);
  slideIdx = 0; slideAt = 0; fullShow = null; lastHtml = {};
  $('thPrayer').textContent = I.t('d.prayer');
  $('thAdhan').textContent = I.t('d.adhan');
  $('thIqamah').textContent = I.t('d.iqamah');
  table.demo = false;
  if (settings.demo) {
    await table.loadDemo(settings.demo, now());
    loaded = true;
  } else {
    table.load(settings);
    loaded = !!table.meta;
    if (configured()) refresh();
  }
  fit();
}

async function refresh() {
  if (!configured() || settings.demo) return;
  try {
    await table.refresh(settings, now());
    lastRefreshError = null;
  } catch (e) {
    lastRefreshError = e.kind || 'network';
  }
  loaded = true;
  tick();
}

// ---- Fitting the canvas to the TV (and turning it for a TV on its side) ----
function fit() {
  const stage = $('stage');
  const vw = innerWidth; const vh = innerHeight;
  // A TV turned clockwise (right) needs the picture turned back anticlockwise, and the other way round.
  const rot = settings.orient === 'right' ? -90 : settings.orient === 'left' ? 90 : 0;
  const ew = rot ? vh : vw; const eh = rot ? vw : vh;
  const portrait = eh > ew;
  const W = portrait ? 1080 : 1920; const H = portrait ? 1920 : 1080;
  stage.classList.toggle('portrait', portrait);
  stage.classList.toggle('landscape', !portrait);
  stage.classList.toggle('plain', settings.theme !== 'astrolabe');
  const s = Math.min(ew / W, eh / H);
  let tx; let ty;
  if (rot === 90) { tx = (vw - H * s) / 2 + H * s; ty = (vh - W * s) / 2; }
  else if (rot === -90) { tx = (vw - H * s) / 2; ty = (vh - W * s) / 2 + W * s; }
  else { tx = (vw - W * s) / 2; ty = (vh - H * s) / 2; }
  stage.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${s})`;
  lastHtml = {};
}

function setHtml(id, html) {
  if (lastHtml[id] === html) return;
  lastHtml[id] = html;
  $(id).innerHTML = html;
}
function setText(id, text) {
  if (lastHtml[id] === text) return;
  lastHtml[id] = text;
  $(id).textContent = text;
}

// ---- Rendering, once a second ----
function tick() {
  const t = now();
  try { render(t); } catch (e) { console.error(e); }
  maybeBeep(t);
  lastTick = t;
  // Refresh the timetable when due (every 6 hours, and before the saved days run out).
  if (configured() && !settings.demo && table.due(t)) refresh();
  // A screen that runs for weeks: reload once a day at a quiet moment to start fresh.
  if (Date.now() - loadedAt > 20 * 3600000 && !isSetupOpen() && quietFor(t, 20)) location.reload();
}

let lastState = null;
function quietFor(t, minutes) {
  const st = lastState;
  if (!st || st.missing) return true;
  return st.phase === 'normal' && (!st.target || st.target.at - t > minutes * 60000);
}

function message(title, text, hint) {
  const stage = $('stage');
  stage.classList.add('nodata');
  let m = stage.querySelector('.message');
  if (!m) { m = document.createElement('div'); m.className = 'message'; stage.appendChild(m); }
  const html = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${hint ? `<p class="hint">${esc(hint)}</p>` : ''}`;
  if (m.innerHTML !== html) m.innerHTML = html;
  $('overlay').hidden = true;
}
function clearMessage() {
  const stage = $('stage');
  stage.classList.remove('nodata');
  const m = stage.querySelector('.message');
  if (m) m.remove();
}

function render(t) {
  const meta = table.meta || {};
  setText('mosque', settings.name || meta.city || 'MuslimSalat');
  const src = meta.prayer_method_name ? I.t('d.times', meta.prayer_method_name) : '';
  setText('source', src);
  renderStatus();

  if (!configured()) {
    $('top').style.visibility = 'visible';
    return message(I.t('d.notSetUp'), '', I.t('d.setupHint'));
  }
  const tz = table.tz;
  if (!tz || !table.days || !Object.keys(table.days).length) {
    if (lastRefreshError === 'key') return message(I.t('d.keyError'), '', I.t('d.setupHint'));
    if (lastRefreshError === 'place') return message(I.t('d.placeError'), '', I.t('d.setupHint'));
    if (lastRefreshError) return message(I.t('d.offline'), I.t('d.expired'), I.t('d.setupHint'));
    return message(I.t('d.loading'), '', '');
  }
  const st = stateAt(t, table.days, tz, settings);
  lastState = st;
  if (st.missing) {
    if (!loaded) return message(I.t('d.loading'), '', '');
    if (lastRefreshError === 'key') return message(I.t('d.keyError'), '', I.t('d.setupHint'));
    if (lastRefreshError === 'place') return message(I.t('d.placeError'), '', I.t('d.setupHint'));
    return message(I.t('d.expired'), '', I.t('d.setupHint'));
  }
  clearMessage();

  setText('greg', I.fmtDate(st.today, st.weekday));
  setText('hijri', I.fmtHijri(st.hijri));

  // Clock
  setText('hm', I.is24() ? I.fmtTime(st.nowMin) : I.fmtTime(st.nowMin));
  setText('sec', I.digits(`:${String(st.nowSec).padStart(2, '0')}`));
  setText('ampm', I.ampmWord(st.nowMin));
  renderDial(st);

  // Prayer table
  const ar = settings.arabic && !I.isRtl(); // languages in Arabic script already show it
  const rows = st.rows.map((r) => {
    const cls = [r.key === 'sunrise' ? 'sunrise' : '', r.past ? 'past' : '', r.current ? 'current' : '', r.next ? 'next' : ''].filter(Boolean).join(' ');
    const name = I.prayerName(r.key);
    const arName = ar ? `<span class="par" lang="ar">${esc(I.arabicName(r.key))}</span>` : '';
    const iq = r.iqamahs.length > 1
      ? `<td class="ptime multi">${r.iqamahs.map((m) => `<span>${esc(I.fmtTime(m))}</span>`).join('')}</td>`
      : `<td class="ptime">${r.iqamahs.length ? esc(I.fmtTime(r.iqamahs[0])) : ''}</td>`;
    return `<tr class="${cls}"><td><span class="pname">${esc(name)}</span>${arName}</td><td class="ptime">${esc(I.fmtTime(r.adhan))}</td>${iq}</tr>`;
  }).join('');
  setHtml('rows', rows);

  // Hero: the next thing to happen
  const tg = st.target;
  const hero = $('hero');
  if (tg) {
    const name = I.prayerName(tg.row.key);
    const label = tg.kind === 'iqamah' ? (tg.row.jumuah ? I.t('d.jumuahIn') : I.t('d.iqamahIn', name)) : I.t('d.adhanIn', name);
    setText('heroLabel', label);
    setText('heroCount', I.fmtCount(splitDuration(tg.at - t)));
    const atMin = zonedNow(tg.at, tz).min;
    let at = I.fmtTime(atMin, { ampm: true });
    if (tg.kind === 'adhan' && tg.row.iqamahs.length) at += `  ·  ${I.t('d.iqamah')} ${I.fmtTime(tg.row.iqamahs[0], { ampm: true })}`;
    if (tg.tomorrow) at = `${I.t('d.tomorrow')}  ·  ${at}`;
    setText('heroAt', at);
    hero.classList.toggle('iqamah', tg.kind === 'iqamah');
    hero.style.visibility = 'visible';
  } else hero.style.visibility = 'hidden';

  renderRamadan(st);
  renderFoot(st, t);
  renderOverlay(st, t);
}

function renderDial(st) {
  if (settings.theme !== 'astrolabe') return;
  const frac = (st.nowMin * 60 + st.nowSec) / 86400;
  const deg = frac * 360 + 180; // midnight at the bottom, noon at the top, as the sun goes
  $('rete').style.transform = `rotate(${deg.toFixed(2)}deg)`;
  const R = 446;
  const pt = (min, r = R) => { const a = ((min / 1440) * 360 + 180) * Math.PI / 180; return [500 + r * Math.sin(a), 500 - r * Math.cos(a)]; };
  const sunrise = st.rows.find((r) => r.key === 'sunrise');
  const maghrib = st.rows.find((r) => r.key === 'maghrib');
  let arc = '';
  if (sunrise && maghrib && sunrise.adhan != null && maghrib.adhan != null) {
    const [x1, y1] = pt(sunrise.adhan); const [x2, y2] = pt(maghrib.adhan);
    const large = (maghrib.adhan - sunrise.adhan) > 720 ? 1 : 0;
    arc = `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#E8B83A" stroke-opacity=".55" stroke-width="16" stroke-linecap="round"/>`;
  }
  let ticks = '';
  for (let h = 0; h < 24; h++) {
    const [a1, b1] = pt(h * 60, R + 16); const [a2, b2] = pt(h * 60, R + (h % 6 === 0 ? 30 : 24));
    ticks += `<line x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a2.toFixed(1)}" y2="${b2.toFixed(1)}" stroke="#E8B83A" stroke-opacity="${h % 6 === 0 ? 1 : 0.6}" stroke-width="${h % 6 === 0 ? 5 : 3}"/>`;
  }
  const marks = st.rows.filter((r) => r.key !== 'sunrise' && r.adhan != null).map((r) => {
    const [x, y] = pt(r.adhan);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.current ? 15 : 10}" fill="${r.current ? '#FFE9A8' : '#10172E'}" stroke="#E8B83A" stroke-width="5"/>`;
  }).join('');
  const base = `<circle cx="500" cy="500" r="${R}" fill="none" stroke="#2A3354" stroke-width="16"/>${arc}${ticks}${marks}`;
  const [sx, sy] = pt(st.nowMin + st.nowSec / 60);
  const sun = `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="20" fill="#FFF4CF" stroke="#E8B83A" stroke-width="6"/>`;
  setHtml('ring', base + sun);
}

function renderRamadan(st) {
  const box = $('ramadan');
  const r = st.ramadan;
  if (!r || (!r.suhoor && !r.iftar)) { box.hidden = true; return; }
  box.hidden = false;
  setText('ramTitle', r.day ? I.t('cal.ramheading', I.digits(r.day)) : I.t('hijri.9'));
  const s = r.suhoor;
  setText('suhoorLbl', I.t('d.suhoorEnds'));
  setText('suhoorVal', s ? I.fmtTime(s.min) : '—');
  let sub = '';
  if (s && s.imsak != null && s.imsak !== s.min) sub = `${I.t('d.imsak')} ${I.fmtTime(s.imsak)}`;
  if (s && s.tomorrow) sub = sub ? `${I.t('d.tomorrow')} · ${sub}` : I.t('d.tomorrow');
  setText('suhoorSub', sub);
  const f = r.iftar;
  setText('iftarLbl', I.t('prayer.iftar'));
  setText('iftarVal', f ? I.fmtTime(f.min) : '—');
  setText('iftarSub', f && f.tomorrow ? I.t('d.tomorrow') : '');
}

function slideHtml(sl) {
  const img = sl.image ? `<img src="${esc(sl.image)}" alt="" referrerpolicy="no-referrer">` : '';
  const text = sl.title || sl.body ? `<div>${sl.title ? `<h2>${esc(sl.title)}</h2>` : ''}${sl.body ? `<p>${esc(sl.body)}</p>` : ''}</div>` : '';
  return { img, text, cls: sl.image && !text ? 'only-image' : '' };
}

function renderFoot(st, t) {
  const foot = $('foot');
  // Jumu'ah times on the other days of the week
  const jum = (settings.jumuah || []).map(parseTime).filter((x) => x != null).sort((a, b) => a - b);
  const note = $('jumuahNote');
  if (jum.length && !st.friday) {
    note.hidden = false;
    setHtml('jumuahNote', `<div class="lbl">${esc(I.t('prayer.jumuah'))}</div><div class="val">${jum.map((m) => `<span>${esc(I.fmtTime(m))}</span>`).join('')}</div>`);
  } else note.hidden = true;
  foot.classList.toggle('empty', !slides.length);
  foot.style.visibility = (!slides.length && note.hidden && $('ramadan').hidden) ? 'hidden' : 'visible';
  if (!slides.length) { setHtml('slides', ''); return; }
  const secs = Math.max(4, Number(settings.slide) || 12) * 1000;
  if (!slideAt) slideAt = t;
  if (t - slideAt >= secs) { slideIdx = (slideIdx + 1) % slides.length; slideAt = t; }
  // Build all slides once; switch the 'on' class to cross-fade.
  const key = `${slides.length}|${settings.ann}`;
  if (lastHtml.slidesKey !== key) {
    lastHtml.slidesKey = key;
    $('slides').innerHTML = slides.map((sl) => { const h = slideHtml(sl); return `<div class="slide ${h.cls}">${h.img}${h.text}</div>`; }).join('');
  }
  [...$('slides').children].forEach((el, i) => el.classList.toggle('on', i === slideIdx));
}

function renderOverlay(st, t) {
  const ov = $('overlay');
  const tg = st.target;
  const phase = st.phase;
  const row = (tg && (tg.inPrayer || tg.row)) || null;
  const name = row ? I.prayerName(row.key) : '';
  let mode = '';
  if (phase === 'countdown' && tg) {
    mode = 'countdown';
    setText('ovKicker', tg.row.jumuah ? I.t('d.jumuahIn') : I.t('d.iqamahIn', name));
    setText('ovTitle', '');
    setText('ovCount', I.fmtCount(splitDuration(tg.at - t)));
  } else if (phase === 'iqamah' || phase === 'prayer') {
    mode = phase;
    setText('ovKicker', name);
    setText('ovTitle', phase === 'prayer' ? I.t('d.inPrayer') : (row && row.jumuah ? I.t('d.khutbah') : I.t('d.iqamah')));
    setText('ovCount', '');
    $('ovPhones').hidden = !settings.phones;
    setText('ovPhonesText', I.t('d.phonesOff'));
    setText('ovRows', I.t('d.rows'));
    $('ovRowsAr').hidden = I.lang().code === 'ar';
  } else if (fullSlide(st, t)) {
    mode = 'slide';
  }
  if (mode !== 'iqamah' && mode !== 'prayer') $('ovPhones').hidden = true;
  if (mode !== 'slide') setHtml('ovSlide', '');
  ov.hidden = !mode;
  ov.className = mode;
}

/** Announcements full screen every N minutes, never close to an adhan or iqamah. */
function fullSlide(st, t) {
  const every = Number(settings.full) || 0;
  if (!every || !slides.length) { fullShow = null; return false; }
  const secs = Math.max(4, Number(settings.slide) || 12) * 1000;
  if (!fullShow) {
    if (t - lastFullAt < every * 60000) return false;
    if (st.target && st.target.at - t < 5 * 60000) return false;
    fullShow = { idx: 0, at: t };
  }
  if (t - fullShow.at >= secs) { fullShow.idx++; fullShow.at = t; }
  if (fullShow.idx >= slides.length) { fullShow = null; lastFullAt = t; return false; }
  const sl = slides[fullShow.idx];
  const h = slideHtml(sl);
  setHtml('ovSlide', `${h.img}${h.text}`);
  $('ovSlide').classList.toggle('has-img', !!sl.image);
  return true;
}

function renderStatus() {
  if (qs.has('shots')) return setHtml('status', ''); // clean store screenshots
  const bits = [];
  if (table.demo || settings.demo) bits.push(`<span class="warn">${esc(I.t('d.demo'))}</span>`);
  if (lastRefreshError === 'network' && table.meta) bits.push(`<span>${esc(I.t('d.offline'))}</span>`);
  if (window.msdClock.fake) bits.push(`<span class="warn">test clock ×${speed}</span>`);
  if (Date.now() - loadedAt < 20000 && configured()) bits.push(`<span>${esc(I.t('d.setupHint'))}</span>`);
  setHtml('status', bits.join(''));
}

// ---- Beep at adhan and iqamah (optional; the mosque's own adhan is the real call) ----
let audioCtx = null;
function maybeBeep(t) {
  if (!settings.beep || !lastState || lastState.missing || t - lastTick > 5000) return;
  const crossed = lastState.rows.some((r) => [r.adhanAt, ...(r.iqamahAt || [])].some((x) => x != null && x > lastTick && x <= t) && r.key !== 'sunrise');
  if (!crossed) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35].forEach((d) => {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      const s0 = audioCtx.currentTime + d;
      g.gain.setValueAtTime(0.0001, s0); g.gain.exponentialRampToValueAtTime(0.4, s0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s0 + 0.3);
      o.start(s0); o.stop(s0 + 0.32);
    });
  } catch { /* no audio on this device */ }
}

// ---- Keep the TV awake ----
async function keepAwake() {
  try {
    if ('wakeLock' in navigator) {
      await navigator.wakeLock.request('screen');
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); });
    }
  } catch { /* not allowed here; the Android TV app keeps the screen on itself */ }
}

// ---- Setup: OK / Enter / Menu on the remote, or the gear for a mouse ----
function showSetup() {
  openSetup({
    settings,
    table,
    async save(next) {
      const changedData = signature(next) !== signature(settings) || next.key !== settings.key || next.demo !== settings.demo;
      settings = normalise(next);
      storeSettings(settings);
      if (changedData && !settings.demo) { table.load(settings); lastRefreshError = null; loaded = !!table.meta; }
      await applySettings();
      tick();
    },
    async refreshNow() { table.lastTry = 0; await refresh(); },
    now,
  });
}
window.msdOpenSetup = () => { if (!isSetupOpen()) showSetup(); };
// The Android TV app calls this on Back; true means the page used it.
window.msdBack = () => { if (isSetupOpen()) { setupBack(); return true; } return false; };

addEventListener('keydown', (e) => {
  if (isSetupOpen()) return;
  const k = e.key;
  if (k === 'Enter' || k === ' ' || k === 'ContextMenu' || k === 'Menu' || k === 'Select' || k === 's' || k === 'S' || k === 'm' || e.keyCode === 82 /* Fire TV menu */) {
    e.preventDefault();
    showSetup();
  }
});
let mouseTimer = null;
addEventListener('mousemove', () => {
  document.body.classList.add('mouse'); $('gear').hidden = isSetupOpen();
  clearTimeout(mouseTimer);
  mouseTimer = setTimeout(() => { document.body.classList.remove('mouse'); $('gear').hidden = true; }, 4000);
});
$('gear').addEventListener('click', () => { $('gear').hidden = true; showSetup(); });

export function onSetupClosed() { lastHtml = {}; }
window.msdApp = { get settings() { return settings; }, table, render: () => tick(), closeSetup };

start();
