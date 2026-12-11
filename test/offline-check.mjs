// Offline check in a real Chrome: load the screen once online, then take the web server and the network away,
// reload, and make sure the prayer times are still shown (service worker + saved month).
// Run: node test/offline-check.mjs [place] [key]   (needs Google Chrome; uses its own throwaway profile)
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const place = process.argv[2] || 'Manchester';
const key = process.argv[3] || 'ms_display_offline_check_000000';
const web = new URL('../web/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
  try { const body = await readFile(join(web, path)); res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(8799, '127.0.0.1', r));
// Started through a detached shell: Chrome on macOS does not open its debugging port when it is a direct child here.
const profile = execSync('mktemp -d').toString().trim();
execSync(`("${CHROME}" --headless=new --remote-debugging-port=9333 --user-data-dir=${profile} --no-first-run --window-size=1920,1080 about:blank > /dev/null 2>&1 &)`);
const stopChrome = () => execSync(`pkill -f "user-data-dir=${profile}" || true`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws; let id = 0; const waiting = new Map();
const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; waiting.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.result.value;

let ok = false;
try {
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    try { target = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ }
    if (!target) await sleep(500);
  }
  if (!target) throw new Error('Chrome did not start');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } });
  const errors = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((x) => x.value || x.description).join(' '));
  });
  await send('Page.enable'); await send('Network.enable'); await send('Runtime.enable');

  const url = `http://127.0.0.1:8799/#place=${encodeURIComponent(place)}&key=${encodeURIComponent(key)}`;
  await send('Page.navigate', { url });
  await sleep(6000);
  const online = await evalJs(`({ sw: !!navigator.serviceWorker.controller, rows: document.querySelectorAll('#rows tr').length, source: document.getElementById('source').textContent, saved: !!localStorage.getItem('msd.cache.v1') })`);
  console.log('online :', JSON.stringify(online));
  // Wait until the service worker has cached everything and controls the page.
  await evalJs(`Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 30000))])`);
  for (let i = 0; i < 5; i++) {
    if (await evalJs('!!navigator.serviceWorker.controller')) break;
    await send('Page.reload'); await sleep(3000);
  }

  server.close(); server.closeAllConnections();
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Page.reload', { ignoreCache: true });
  await sleep(6000);
  const offline = await evalJs(`({ sw: !!navigator.serviceWorker.controller, rows: document.querySelectorAll('#rows tr').length, first: document.querySelector('#rows tr td.ptime') && document.querySelector('#rows tr td.ptime').textContent, hero: document.getElementById('heroLabel').textContent + ' ' + document.getElementById('heroCount').textContent, message: (document.querySelector('.message') || {}).textContent || '', app: !!window.msdApp, url: location.href })`);
  if (errors.length) console.log('errors :', errors.slice(0, 5).join(' | '));
  console.log('offline:', JSON.stringify(offline));
  ok = !!offline && offline.rows === 6 && !offline.message;
} finally {
  stopChrome(); server.close(); ws && ws.close();
  await sleep(800); await rm(profile, { recursive: true, force: true });
}
console.log(ok ? 'PASS: the screen keeps running offline' : 'FAIL');
process.exit(ok ? 0 : 1);
