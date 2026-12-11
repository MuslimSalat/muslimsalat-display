// Writes web/sw.js with the list of every file the screen needs offline and a version from their contents.
// Run after any change in web/: node tools/build-sw.mjs
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const web = new URL('../web/', import.meta.url).pathname;
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(web, p)); } };
walk(web);
const list = files.filter((f) => f !== 'sw.js' && f !== 'js/package.json' && !f.startsWith('.') && !f.endsWith('.txt') && f !== 'CNAME').sort();
const hash = createHash('sha256');
for (const f of list) hash.update(f).update(readFileSync(join(web, f)));
const version = hash.digest('hex').slice(0, 12);
const src = readFileSync(new URL('sw.template.js', import.meta.url), 'utf8')
  .replace('__VERSION__', version)
  .replace('__FILES__', JSON.stringify(['./', ...list], null, 0));
writeFileSync(join(web, 'sw.js'), src);
console.log(`sw.js: ${list.length} files, version ${version}`);
