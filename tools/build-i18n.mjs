// Builds web/i18n/<code>.json for the 39 languages of the MuslimSalat WordPress plugin.
// Sources: tools/plugin-words.json (copied from muslimsalat-wordpress/.../assets/data/words.json: prayer names, months,
// Hijri months, weekdays, am/pm) and tools/strings/<code>.json (this display's own words, English in en.json).
// A missing string falls back to English. Run: node tools/build-i18n.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const plugin = read('tools/plugin-words.json');
const en = read('tools/strings/en.json');
mkdirSync(new URL('web/i18n/', root), { recursive: true });

const PLUGIN_KEYS = /^(prayer\.|wd\.|month\.|mon\.|hijri\.|time\.|date\.|cal\.ramheading$|ram\.suhoorcol$)/;
const arabic = Object.fromEntries(Object.entries(plugin.ar.words).filter(([k]) => k.startsWith('prayer.')));
const index = [];
let missing = 0;

for (const [code, lang] of Object.entries(plugin)) {
  const own = existsSync(new URL(`tools/strings/${code}.json`, root)) ? read(`tools/strings/${code}.json`) : {};
  const words = {};
  for (const [k, v] of Object.entries(plugin.en.words)) if (PLUGIN_KEYS.test(k)) words[k] = lang.words[k] || v;
  for (const [k, v] of Object.entries(en)) {
    if (own[k]) words[k] = own[k];
    else { words[k] = v; if (code !== 'en') missing++; }
  }
  const out = { code, name: lang.name, english: lang.english, rtl: !!lang.rtl, digits: lang.digits || '', h24: !!lang.h24, words, arabic };
  writeFileSync(new URL(`web/i18n/${code}.json`, root), JSON.stringify(out));
  index.push({ code, name: lang.name, english: lang.english, rtl: !!lang.rtl });
}
writeFileSync(new URL('web/i18n/index.json', root), JSON.stringify(index));
console.log(`${index.length} languages written; ${missing} strings fell back to English.`);
