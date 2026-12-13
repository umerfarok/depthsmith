#!/usr/bin/env node
// depthsmith headless screenshots and audit, for agents without a browser tool.
// Needs Node 22+ (built-in WebSocket) and Chrome, Edge or Chromium. Installs nothing.
//
// Usage: node shoot.mjs <url> [--widths 1440,375] [--height 900] [--at 0,0.5,#chapter:0.5] [--out dir]
//                       [--wait 2500] [--audit] [--reduced-motion] [--sample x,y,w,h]
//   --at              stops, comma separated. A number is a fraction of the page's scrollable height. #id:p is
//                     progress p through a pinned chapter: the section's top at the viewport top for 0, its
//                     bottom at the viewport bottom for 1 (the engine's default chapter).
//   --out             default .depthsmith/shots/<page>, one folder per page, so shooting a.html, b.html and
//                     c.html never overwrites each other
//   --height          viewport height; default 900 on desktop widths and 812 below 768
//   --audit           also runs scripts/audit.js in the page at each width and prints its JSON report. Each
//                     width loads with the cache off, so LCP is comparable across widths.
//   --reduced-motion  emulates prefers-reduced-motion: reduce (file names end in -rm)
//   --sample x,y,w,h  prints the median colour of that box (CSS pixels) in every screenshot, for measuring a
//                     rendered object against its letters and ground (references/palette.md)
//   CHROME_PATH picks a browser.
// Console errors, uncaught exceptions and failed requests are printed at the end; any of them exits with 3.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const url = args.find((a) => /^(https?|file):/.test(a));
if (!url) { console.error('Usage: node shoot.mjs <url> [--widths 1440,375] [--height px] [--at 0,0.5,#chapter:0.5] [--out dir] [--wait ms] [--audit] [--reduced-motion] [--sample x,y,w,h]'); process.exit(1); }
if (typeof WebSocket === 'undefined') { console.error('shoot.mjs needs Node 22 or newer (built-in WebSocket).'); process.exit(1); }
const widths = flag('widths', '1440,375').split(',').map(Number);
// A stop is a page fraction ("0.5") or progress through a chapter ("#how:0.5").
const stops = flag('at', '0').split(',').map((token) => {
  const chapter = token.match(/^#([\w-]+):([\d.]+)$/);
  if (chapter) return { label: `${chapter[1]}-${String(Math.round(chapter[2] * 100)).padStart(3, '0')}`, id: chapter[1], p: Number(chapter[2]) };
  const p = Number(token);
  if (Number.isNaN(p)) throw new Error(`--at: "${token}" is neither a number nor #id:progress`);
  return { label: `p${String(Math.round(p * 100)).padStart(3, '0')}`, p };
});
const pageName = new URL(url).pathname.replace(/\.html?$/, '').split('/').filter(Boolean).slice(-2).join('-') || 'index';
const out = resolve(flag('out', join('.depthsmith/shots', pageName)));
const sampleBox = flag('sample') ? flag('sample').split(',').map(Number) : null;
if (sampleBox && (sampleBox.length !== 4 || sampleBox.some(Number.isNaN))) throw new Error('--sample needs x,y,w,h in CSS pixels');
const wait = Number(flag('wait', 2500));
const audit = args.includes('--audit');
const reducedMotion = args.includes('--reduced-motion');
const fixedHeight = flag('height') ? Number(flag('height')) : null;

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge', '/snap/bin/chromium',
].filter(Boolean);
const browserPath = candidates.find((p) => existsSync(p));
if (!browserPath) { console.error('No Chrome, Edge or Chromium found. Set CHROME_PATH.'); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'depthsmith-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(browserPath, [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const chromeExited = new Promise((done) => chrome.once('exit', done));
// If the script dies early, do not leave a headless Chrome behind.
process.on('exit', () => { if (chrome.exitCode === null) chrome.kill(); });
// Chrome holds its profile until every child process has gone, so wait for it before removing the profile;
// the retries cover the moment Windows takes to release the files.
const shutdown = async () => {
  chrome.kill();
  await chromeExited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};

async function pageSocket() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start its debugging endpoint');
}

const ws = new WebSocket(await pageSocket());
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
let id = 0;
const pending = new Map();
const listeners = new Map();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { const { ok, fail } = pending.get(msg.id); pending.delete(msg.id); msg.error ? fail(new Error(msg.error.message)) : ok(msg.result); }
  else if (msg.method) for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
};
const send = (method, params = {}) => new Promise((ok, fail) => { const i = ++id; pending.set(i, { ok, fail }); ws.send(JSON.stringify({ id: i, method, params })); });
const on = (method, fn) => { if (!listeners.has(method)) listeners.set(method, new Set()); listeners.get(method).add(fn); return () => listeners.get(method).delete(fn); };
const once = (method) => new Promise((ok) => { const off = on(method, (params) => { off(); ok(params); }); });

// Everything the page complains about, tagged with the width it happened at.
const problems = [];
let currentWidth = null;
const report = (kind, text) => problems.push(`[w${currentWidth}] ${kind}: ${String(text).split('\n')[0].slice(0, 300)}`);
on('Runtime.consoleAPICalled', ({ type, args: a }) => {
  if (type === 'error' || type === 'assert') report('console.error', a.map((x) => x.value ?? x.description ?? '').join(' '));
});
on('Runtime.exceptionThrown', ({ exceptionDetails: d }) => report('exception', d.exception?.description || d.text));
on('Log.entryAdded', ({ entry }) => { if (entry.level === 'error') report(entry.source, `${entry.text}${entry.url ? ' ' + entry.url : ''}`); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

// The page decodes the screenshot itself, so no image library is needed: draw the box onto a canvas and take
// the median of each channel.
const medianOf = (png, [x, y, bw, bh]) => `(async () => {
  const img = new Image();
  img.src = 'data:image/png;base64,${png}';
  await img.decode();
  const c = document.createElement('canvas');
  c.width = ${bw}; c.height = ${bh};
  const g = c.getContext('2d');
  g.drawImage(img, ${x}, ${y}, ${bw}, ${bh}, 0, 0, ${bw}, ${bh});
  const d = g.getImageData(0, 0, ${bw}, ${bh}).data;
  const ch = [[], [], []];
  for (let i = 0; i < d.length; i += 4) { ch[0].push(d[i]); ch[1].push(d[i + 1]); ch[2].push(d[i + 2]); }
  return '#' + ch.map((v) => v.sort((a, b) => a - b)[v.length >> 1].toString(16).padStart(2, '0')).join('');
})()`;

const here = dirname(fileURLToPath(import.meta.url));
const auditSource = audit ? readFileSync(join(here, 'audit.js'), 'utf8') : '';
mkdirSync(out, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
if (audit) { await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); }
if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

try {
  for (const w of widths) {
    currentWidth = w;
    const h = fixedHeight ?? (w < 768 ? 812 : 900);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url });
    await loaded;
    await sleep(wait);
    // Audit the fresh load, before any scrolling: LCP and layout shift describe what a visitor gets on arrival.
    if (audit) console.log(JSON.stringify({ width: w, audit: await evaluate(auditSource) }, null, 2));
    for (const stop of stops) {
      const top = stop.id
        ? `(() => { const el = document.getElementById(${JSON.stringify(stop.id)});
             if (!el) throw new Error('--at: no element with id "${stop.id}"');
             return el.getBoundingClientRect().top + scrollY + ${stop.p} * (el.offsetHeight - innerHeight); })()`
        : `${stop.p} * (document.documentElement.scrollHeight - innerHeight)`;
      await evaluate(`scrollTo({ top: ${top}, behavior: 'instant' }); true`);
      await sleep(700);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const file = join(out, `w${w}-${stop.label}${reducedMotion ? '-rm' : ''}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
      if (sampleBox) console.log(`  median of ${sampleBox.join(',')}: ${await evaluate(medianOf(data, sampleBox))}`);
    }
  }
} finally {
  ws.close();
  await shutdown();
}
if (problems.length) {
  console.error(`\n${problems.length} page problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 3;
} else {
  console.log('\nNo console errors, exceptions or failed requests.');
}
