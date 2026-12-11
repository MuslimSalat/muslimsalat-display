// Renders the README and store screenshots from the demo data with a fixed clock, in headless Chrome.
// Needs Google Chrome and the local server (python3 tools/serve.py 8765). Run: node tools/screenshots.mjs
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const B = 'http://127.0.0.1:8765/';
const ANN = 'ann=Eid%20al-Fitr%20prayer%0ASaturday%208%3A00%20am%20in%20the%20main%20hall%0A%0AQuran%20class%20for%20children%0AEvery%20Sunday%20after%20Dhuhr';
const NOOR = 'name=Masjid%20an-Noor';
const SHOTS = [
  ['astrolabe-1080p', 1920, 1080, `${B}?shots=1&now=2026-12-10T13:40:00#demo=1&${NOOR}&jumuah=12:45,13:30&${ANN}`],
  ['light-1080p', 1920, 1080, `${B}?shots=1&now=2026-12-10T16:05:00#demo=1&${NOOR}&theme=light&jumuah=12:45,13:30&${ANN}`],
  ['dark-1080p', 1920, 1080, `${B}?shots=1&now=2026-12-10T19:00:00#demo=1&${NOOR}&theme=dark&jumuah=13:15`],
  ['ramadan-arabic', 1920, 1080, `${B}?shots=1&now=2026-12-10T12:00:00#demo=ramadan&lang=ar&name=%D9%85%D8%B3%D8%AC%D8%AF%20%D8%A7%D9%84%D9%86%D9%88%D8%B1&jumuah=13:15`],
  ['portrait-ramadan', 1080, 1920, `${B}?shots=1&now=2026-12-10T05:30:00#demo=ramadan&${NOOR}&jumuah=13:15&ann=Taraweeh%0A20%20rakahs%20after%20Isha%20every%20night`],
  ['countdown', 1920, 1080, `${B}?shots=1&now=2026-12-10T13:58:15#demo=1&${NOOR}`],
  ['iqamah', 1920, 1080, `${B}?shots=1&now=2026-12-10T13:59:20#demo=1&${NOOR}`],
  ['setup', 1280, 800, `${B}?shots=1&now=2026-12-10T13:40:00&setup=1#demo=1&${NOOR}&jumuah=12:45,13:30`],
  ['astrolabe-4k', 3840, 2160, `${B}?shots=1&now=2026-12-10T13:40:00#demo=1&${NOOR}&jumuah=12:45,13:30&${ANN}`],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = execSync('mktemp -d').toString().trim();
execSync(`("${CHROME}" --headless=new --remote-debugging-port=9334 --user-data-dir=${profile} --no-first-run --hide-scrollbars about:blank > /dev/null 2>&1 &)`);
try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    try { target = (await (await fetch('http://127.0.0.1:9334/json/list')).json()).find((t) => t.type === 'page'); } catch { /* starting */ }
    if (!target) await sleep(500);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const waiting = new Map();
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d.result); waiting.delete(d.id); } });
  const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; waiting.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Page.enable');
  for (const [name, w, h, url] of SHOTS) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'about:blank' });
    await send('Runtime.evaluate', { expression: '0' });
    await send('Page.navigate', { url });
    // Wait until the screen has drawn its times (or its setup), not a fixed pause.
    for (let i = 0; i < 40; i++) { const r = await send("Runtime.evaluate", { expression: "document.querySelectorAll(\"#rows tr\").length || document.getElementById(\"setup\").hidden === false ? 1 : 0", returnByValue: true }); if (r.result && r.result.value) break; await sleep(250); }
    await sleep(1200);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${OUT}${name}.png`, Buffer.from(shot.data, 'base64'));
    console.log(`${name}.png ${w}x${h}`);
  }
  ws.close();
} finally {
  execSync(`pkill -f "user-data-dir=${profile}" || true`);
  await sleep(800);
  rmSync(profile, { recursive: true, force: true });
}
