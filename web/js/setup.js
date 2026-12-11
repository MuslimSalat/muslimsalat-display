// The setup screen. Works with a TV remote (arrows move, OK selects, Back closes), a keyboard or a mouse.
import { PRAYERS, clone, toParams, parseTime, normalise } from './core.js';
import { lookUp, checkKey, fetchMethods } from './data.js';
import * as I from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ctx = null;
let draft = null;
let open = false;
let lastFocus = null;

export const isSetupOpen = () => open;

export function closeSetup() {
  const el = document.getElementById('setup');
  el.hidden = true; el.innerHTML = '';
  open = false; ctx = null;
  document.removeEventListener('keydown', onKey, true);
}

/** Back on the remote: leave a field's dropdown first, else close. */
export function setupBack() { closeSetup(); }

export function openSetup(c) {
  ctx = c;
  draft = clone(c.settings);
  open = true;
  const el = document.getElementById('setup');
  el.hidden = false;
  document.addEventListener('keydown', onKey, true);
  if (c.settings.pin) renderPin(el);
  else render(el);
}

function renderPin(el) {
  el.innerHTML = `<div class="sp pinbox"><h3>${esc(I.t('s.pinAsk'))}</h3>
    <input type="password" inputmode="numeric" maxlength="8" id="pin" autocomplete="off">
    <p class="msg bad" id="pinMsg"></p>
    <div class="row" style="justify-content:center"><button class="primary" id="pinOk">OK</button><button id="pinClose">${esc(I.t('s.close'))}</button></div></div>`;
  const go = () => {
    if (el.querySelector('#pin').value === ctx.settings.pin) render(el);
    else el.querySelector('#pinMsg').textContent = I.t('s.pinWrong');
  };
  el.querySelector('#pinOk').onclick = go;
  el.querySelector('#pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  el.querySelector('#pinClose').onclick = closeSetup;
  el.querySelector('#pin').focus();
}

const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`;
const onOff = (id, cur) => `<select id="${id}">${opt('1', I.t('s.on'), cur ? '1' : '0')}${opt('0', I.t('s.off'), cur ? '1' : '0')}</select>`;
const minutesOptions = (cur, max = 90, step = 1, from = 0) => {
  let h = '';
  for (let n = from; n <= max; n += step) h += opt(n, I.t('s.minutesN', I.digits(n)), cur);
  return h;
};

async function render(el) {
  const s = draft;
  const langs = await I.languageList();
  const iqRows = PRAYERS.map((k) => {
    const r = s.iq[k];
    return `<span class="pn">${esc(I.prayerName(k))}</span>
      <select id="iqm_${k}" aria-label="${esc(I.prayerName(k))}">${opt('after', I.t('s.iqAfter'), r.m)}${opt('fixed', I.t('s.iqFixed'), r.m)}${opt('none', I.t('s.iqNone'), r.m)}</select>
      <select id="iqn_${k}" aria-label="${esc(I.t('s.iqAfter'))}">${minutesOptions(r.n)}</select>
      <input type="text" id="iqt_${k}" inputmode="numeric" placeholder="13:30" value="${esc(r.t)}" aria-label="${esc(I.t('s.iqFixed'))}">`;
  }).join('');

  el.innerHTML = `<div class="sp" role="dialog" aria-label="${esc(I.t('s.title'))}">
  <div class="sp-head"><img src="assets/icon-192.png" alt=""><div style="flex:1"><h2>${esc(I.t('s.title'))}</h2><div class="help">${esc(I.t('s.remoteHelp'))}</div></div>
    <button class="primary" id="saveTop">${esc(I.t('s.save'))}</button><button id="closeTop">${esc(I.t('s.close'))}</button></div>
  <div class="sp-body">
  <section><h3>${esc(I.t('s.secMosque'))}</h3>
    <label class="f" for="f_name">${esc(I.t('s.mosqueName'))}</label>
    <div class="row"><input type="text" id="f_name" value="${esc(s.name)}" maxlength="80"></div>
    <label class="f" for="f_place">${esc(I.t('s.place'))}</label>
    <div class="row"><input type="text" id="f_place" value="${esc(s.place)}" placeholder="London" maxlength="120"><button id="find">${esc(I.t('s.find'))}</button>${navigator.geolocation ? `<button id="locate">${esc(I.t('s.useLocation'))}</button>` : ''}</div>
    <p class="msg" id="placeMsg"></p>
    <label class="f" for="f_method">${esc(I.t('s.method'))}</label>
    <div class="row"><select id="f_method">${opt('', I.t('s.methodAuto'), s.method)}${s.method ? opt(s.method, s.method, s.method) : ''}</select></div>
    <p class="note">${esc(I.t('s.methodNote'))}</p>
    <label class="f" for="f_asr">${esc(I.t('s.asr'))}</label>
    <div class="row"><select id="f_asr">${opt('', I.t('s.asrAuto'), s.asr)}${opt('shafi', I.t('s.asrStandard'), s.asr)}${opt('hanafi', I.t('s.asrHanafi'), s.asr)}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secKey'))}</h3>
    <label class="f" for="f_key">${esc(I.t('s.key'))}</label>
    <div class="row"><input type="text" id="f_key" value="${esc(s.key)}" autocomplete="off" spellcheck="false" maxlength="100"><button id="check">${esc(I.t('s.check'))}</button></div>
    <p class="note">${esc(I.t('s.keyHelp'))}</p>
    <p class="msg" id="keyMsg"></p>
    <label class="f" for="f_demo">${esc(I.t('s.demo'))}</label>
    <div class="row"><select id="f_demo">${opt('', I.t('s.off'), s.demo)}${opt('1', I.t('s.on'), s.demo)}${opt('ramadan', `${I.t('s.on')} · ${I.t('hijri.9')}`, s.demo)}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secIqamah'))}</h3>
    <div class="iqgrid">${iqRows}</div>
    <p class="note">${esc(I.t('s.iqFixedNote'))}</p>
    <label class="f" for="f_round">${esc(I.t('s.iqRound'))}</label>
    <div class="row"><select id="f_round">${opt(0, I.t('s.iqRoundNone'), s.round)}${[5, 10, 15].map((n) => opt(n, I.t('s.minutesN', I.digits(n)), s.round)).join('')}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secJumuah'))}</h3>
    <label class="f" for="f_j0">${esc(I.t('s.jumuahTimes'))}</label>
    <div class="row">${[0, 1, 2].map((i) => `<input type="text" id="f_j${i}" inputmode="numeric" placeholder="${['13:15', '14:00', ''][i]}" value="${esc(s.jumuah[i] || '')}" style="flex:0 1 8em" aria-label="${esc(I.t('d.jumuahN', i + 1))}">`).join('')}</div>
    <p class="note">${esc(I.t('s.jumuahNote'))}</p>
  </section>
  <section><h3>${esc(I.t('s.secLanguage'))}</h3>
    <label class="f" for="f_lang">${esc(I.t('s.language'))}</label>
    <div class="row"><select id="f_lang">${opt('', 'Auto', s.lang)}${langs.map((l) => opt(l.code, l.name === l.english ? l.name : `${l.name} — ${l.english}`, s.lang)).join('')}</select></div>
    <label class="f" for="f_arabic">${esc(I.t('s.arabicNames'))}</label>
    <div class="row">${onOff('f_arabic', s.arabic)}</div>
    <label class="f" for="f_digits">${esc(I.t('s.digits'))}</label>
    <div class="row"><select id="f_digits">${opt('', 'Auto', s.digits)}${opt('w', I.t('s.digitsWestern'), s.digits)}${opt('n', I.t('s.digitsNative'), s.digits)}</select></div>
    <label class="f" for="f_clock">${esc(I.t('s.clock'))}</label>
    <div class="row"><select id="f_clock">${opt('', 'Auto', s.clock)}${opt('12', I.t('s.clock12'), s.clock)}${opt('12ampm', I.t('s.clock12ampm'), s.clock)}${opt('24', I.t('s.clock24'), s.clock)}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secDesign'))}</h3>
    <label class="f" for="f_theme">${esc(I.t('s.design'))}</label>
    <div class="row"><select id="f_theme">${opt('astrolabe', I.t('s.dAstrolabe'), s.theme)}${opt('light', I.t('s.dLight'), s.theme)}${opt('dark', I.t('s.dDark'), s.theme)}</select></div>
    <label class="f" for="f_orient">${esc(I.t('s.orientation'))}</label>
    <div class="row"><select id="f_orient">${opt('auto', I.t('s.oAuto'), s.orient)}${opt('right', I.t('s.oRight'), s.orient)}${opt('left', I.t('s.oLeft'), s.orient)}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secAnnouncements'))}</h3>
    <textarea id="f_ann" aria-label="${esc(I.t('s.secAnnouncements'))}" placeholder="Eid prayer&#10;Saturday 8:00 am in the main hall">${esc(s.ann)}</textarea>
    <p class="note">${esc(I.t('s.annNote'))}</p>
    <label class="f" for="f_slide">${esc(I.t('s.slideSeconds'))}</label>
    <div class="row"><select id="f_slide">${[6, 8, 12, 20, 30, 60].map((n) => opt(n, I.digits(n), s.slide)).join('')}</select></div>
    <label class="f" for="f_full">${esc(I.t('s.fullEvery'))}</label>
    <div class="row"><select id="f_full">${opt(0, I.t('s.never'), s.full)}${[5, 10, 15, 30, 60].map((n) => opt(n, I.t('s.minutesN', I.digits(n)), s.full)).join('')}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secRamadan'))}</h3>
    <label class="f" for="f_ram">${esc(I.t('s.ramadan'))}</label>
    <div class="row"><select id="f_ram">${opt('auto', I.t('s.ramAuto'), s.ram)}${opt('on', I.t('s.ramOn'), s.ram)}${opt('off', I.t('s.ramOff'), s.ram)}</select></div>
    <label class="f" for="f_hadj">${esc(I.t('s.hijriAdj'))}</label>
    <div class="row"><select id="f_hadj">${[-2, -1, 0, 1, 2].map((n) => opt(n, n === 0 ? '0' : I.t('s.daysN', (n > 0 ? '+' : '−') + I.digits(Math.abs(n))), s.hadj)).join('')}</select></div>
  </section>
  <section><h3>${esc(I.t('s.secScreen'))}</h3>
    <label class="f" for="f_count">${esc(I.t('s.fullCountdown'))}</label>
    <div class="row"><select id="f_count">${opt(0, I.t('s.off'), s.count)}${[1, 2, 3, 5].map((n) => opt(n * 60, I.t('s.minutesN', I.digits(n)), s.count)).join('')}</select></div>
    <label class="f" for="f_phones">${esc(I.t('s.phones'))}</label>
    <div class="row">${onOff('f_phones', s.phones)}</div>
    <label class="f" for="f_dim">${esc(I.t('s.dim'))}</label>
    <div class="row"><select id="f_dim">${opt(0, I.t('s.off'), s.dim)}${[5, 8, 10, 15, 20, 30].map((n) => opt(n, I.t('s.minutesN', I.digits(n)), s.dim)).join('')}</select></div>
    <label class="f" for="f_beep">${esc(I.t('s.beep'))}</label>
    <div class="row">${onOff('f_beep', s.beep)}</div>
    <label class="f" for="f_pin">${esc(I.t('s.pin'))}</label>
    <div class="row"><input type="text" id="f_pin" inputmode="numeric" maxlength="8" value="${esc(s.pin)}" style="flex:0 1 8em" autocomplete="off"></div>
  </section>
  <section><h3>${esc(I.t('s.secLink'))}</h3>
    <div class="row"><input type="text" class="link" id="f_link" readonly><button id="copy">${esc(I.t('s.copy'))}</button></div>
    <p class="note">${esc(I.t('s.linkNote'))}</p>
  </section>
  <section><h3>${esc(I.t('s.secData'))}</h3>
    <p id="dataMsg"></p>
    <div class="row"><button id="refresh">${esc(I.t('s.refresh'))}</button><button id="reset">${esc(I.t('s.reset'))}</button></div>
    <p class="note">${esc(I.t('s.about'))} <span dir="ltr">github.com/MuslimSalat/muslimsalat-display</span></p>
  </section>
  </div></div>`;

  const $ = (id) => el.querySelector(`#${id}`);
  const update = () => { collect(el); $('f_link').value = linkFor(draft); syncIq(el); };
  el.querySelectorAll('input,select,textarea').forEach((x) => x.addEventListener('change', update));
  el.querySelectorAll('input[type=text],textarea').forEach((x) => x.addEventListener('input', update));
  update();
  dataStatus(el);

  $('saveTop').onclick = save;
  $('closeTop').onclick = closeSetup;
  $('find').onclick = () => find(el);
  $('f_place').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); find(el); } });
  if ($('locate')) $('locate').onclick = () => locate(el);
  $('check').onclick = async () => {
    const key = $('f_key').value.trim();
    if (!key) return;
    msg($('keyMsg'), I.t('s.searching'), '');
    const r = await checkKey(key);
    msg($('keyMsg'), I.t({ ok: 's.keyOk', unknown: 's.keyUnknown', refused: 's.keyRefused' }[r] || 's.keyCheckFail'), r === 'ok' ? 'ok' : 'bad');
  };
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('f_link').value); } catch { $('f_link').select(); document.execCommand && document.execCommand('copy'); }
    $('copy').textContent = I.t('s.copied');
  };
  $('refresh').onclick = async () => { $('dataMsg').textContent = I.t('s.searching'); await ctx.refreshNow(); dataStatus(el); };
  let resetArmed = false;
  $('reset').onclick = () => {
    if (!resetArmed) { resetArmed = true; $('reset').textContent = I.t('s.resetAgain'); return; }
    localStorage.clear();
    location.replace(location.pathname);
  };
  // The list of methods comes from the API; fill it in when it arrives.
  fetchMethods().then((list) => {
    const sel = $('f_method');
    if (!sel || !list.length) return;
    sel.innerHTML = opt('', I.t('s.methodAuto'), draft.method) + list.map((m) => opt(m.id, m.name, draft.method)).join('');
  });
  lastFocus = null;
  (draft.place ? $('saveTop') : $('f_place')).focus();
}

function syncIq(el) {
  for (const k of PRAYERS) {
    const m = el.querySelector(`#iqm_${k}`).value;
    el.querySelector(`#iqn_${k}`).disabled = m === 'none';
    el.querySelector(`#iqt_${k}`).disabled = m !== 'fixed';
  }
}

function collect(el) {
  const v = (id) => { const x = el.querySelector(`#${id}`); return x ? x.value : ''; };
  const d = draft;
  d.name = v('f_name').trim();
  d.place = v('f_place').trim();
  d.key = v('f_key').trim();
  d.demo = v('f_demo');
  d.method = v('f_method');
  d.asr = v('f_asr');
  for (const k of PRAYERS) {
    const t = v(`iqt_${k}`).trim().replace('.', ':');
    const tm = parseTime(t);
    d.iq[k] = { m: v(`iqm_${k}`), n: Number(v(`iqn_${k}`)) || 0, t: tm == null ? '' : `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}` };
    if (d.iq[k].m === 'fixed' && !d.iq[k].t) d.iq[k].m = 'after';
  }
  d.round = Number(v('f_round')) || 0;
  d.jumuah = [0, 1, 2].map((i) => v(`f_j${i}`).trim().replace('.', ':')).filter((x) => parseTime(x) != null)
    .map((x) => { const m = parseTime(x); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
  d.lang = v('f_lang');
  d.arabic = v('f_arabic') === '1';
  d.digits = v('f_digits');
  d.clock = v('f_clock');
  d.theme = v('f_theme');
  d.orient = v('f_orient');
  d.ann = v('f_ann').replace(/\r/g, '').trim();
  d.slide = Number(v('f_slide')) || 12;
  d.full = Number(v('f_full')) || 0;
  d.ram = v('f_ram');
  d.hadj = Number(v('f_hadj')) || 0;
  d.count = Number(v('f_count')) || 0;
  d.phones = v('f_phones') === '1';
  d.dim = Number(v('f_dim')) || 0;
  d.beep = v('f_beep') === '1';
  d.pin = v('f_pin').replace(/\D/g, '').slice(0, 8);
}

export const PUBLIC_URL = 'https://muslimsalat.github.io/muslimsalat-display/';
function linkFor(s) {
  // Inside the Android TV app the page has a private address; a link to share must point at the hosted page.
  const base = location.hostname === 'appassets.androidplatform.net' ? PUBLIC_URL : location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  return `${base}#${toParams(s)}`;
}

function msg(node, text, kind) { node.textContent = text; node.className = `msg ${kind || ''}`; }

async function find(el) {
  collect(el);
  const node = el.querySelector('#placeMsg');
  if (!draft.place) return;
  msg(node, I.t('s.searching'));
  try {
    const d = await lookUp(draft);
    const where = [d.city, d.state, d.country].filter(Boolean).join(', ');
    msg(node, I.t('s.found', where, d.prayer_method_name || ''), 'ok');
  } catch (e) {
    msg(node, I.t(e.kind === 'place' ? 's.notFound' : e.kind === 'key' ? 's.keyRefused' : 's.netError'), 'bad');
  }
}

function locate(el) {
  const node = el.querySelector('#placeMsg');
  msg(node, I.t('s.searching'));
  navigator.geolocation.getCurrentPosition((p) => {
    el.querySelector('#f_place').value = `${p.coords.latitude.toFixed(4)},${p.coords.longitude.toFixed(4)}`;
    find(el);
  }, () => msg(node, I.t('s.notFound'), 'bad'), { timeout: 15000 });
}

function dataStatus(el) {
  const node = el.querySelector('#dataMsg');
  if (!node || !ctx) return;
  const last = ctx.table.lastDate;
  node.textContent = last && !ctx.settings.demo ? I.t('s.savedUpTo', I.digits(last)) : I.t('s.noData');
}

async function save() {
  const el = document.getElementById('setup');
  collect(el);
  const next = normalise(draft);
  const c = ctx;
  closeSetup();
  await c.save(next);
}

// ---- D-pad: up/down walk the fields in order; left/right change a dropdown; Back closes ----
function focusables(root) {
  return [...root.querySelectorAll('button, input, select, textarea')].filter((x) => !x.disabled && x.offsetParent !== null);
}

function onKey(e) {
  if (!open) return;
  const el = document.getElementById('setup');
  const a = document.activeElement;
  const k = e.key;
  if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack') { e.preventDefault(); closeSetup(); return; }
  if (!el.contains(a)) {
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(k)) { e.preventDefault(); const f = focusables(el); (f[0] || el).focus(); }
    return;
  }
  const list = focusables(el);
  const i = list.indexOf(a);
  const move = (d) => { const n = list[Math.max(0, Math.min(list.length - 1, i + d))]; if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); } };
  if (k === 'ArrowDown' || k === 'ArrowUp') {
    if (a.tagName === 'TEXTAREA') {
      const atEnd = a.selectionStart === a.value.length;
      const atStart = a.selectionEnd === 0;
      if ((k === 'ArrowDown' && !atEnd) || (k === 'ArrowUp' && !atStart)) return;
    }
    e.preventDefault();
    // Rows of controls side by side: jump to the next row rather than the next control.
    const top = a.getBoundingClientRect().top;
    let j = i;
    const step = k === 'ArrowDown' ? 1 : -1;
    do { j += step; } while (list[j] && Math.abs(list[j].getBoundingClientRect().top - top) < 8);
    if (list[j]) { list[j].focus(); list[j].scrollIntoView({ block: 'nearest' }); }
    return;
  }
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
    const fwd = (k === 'ArrowRight') !== I.isRtl();
    if (a.tagName === 'SELECT') {
      e.preventDefault();
      const n = a.selectedIndex + (fwd ? 1 : -1);
      if (n >= 0 && n < a.options.length) { a.selectedIndex = n; a.dispatchEvent(new Event('change')); }
      return;
    }
    if (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') {
      const atEnd = a.selectionStart === a.value.length;
      const atStart = a.selectionEnd === 0;
      if ((fwd && !atEnd) || (!fwd && !atStart)) return;
    }
    e.preventDefault();
    move(fwd ? 1 : -1);
  }
}
