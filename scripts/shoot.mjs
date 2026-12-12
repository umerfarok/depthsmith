#!/usr/bin/env node
// depthsmith headless screenshots and audit, for agents without a browser tool.
// Needs Node 22+ (built-in WebSocket) and Chrome, Edge or Chromium. Installs nothing.
//
// Usage: node shoot.mjs <url> [--widths 1440,375] [--height 900] [--at 0,0.5,1] [--out .depthsmith/shots]
//                       [--wait 2500] [--audit] [--reduced-motion]
//   --at              page scroll positions as fractions of the scrollable height
//   --height          viewport height; default 900 on desktop widths and 812 below 768
//   --audit           also runs scripts/audit.js in the page at each width and prints its JSON report
//   --reduced-motion  emulates prefers-reduced-motion: reduce (file names end in -rm)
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
if (!url) { console.error('Usage: node shoot.mjs <url> [--widths 1440,375] [--height px] [--at 0,0.5,1] [--out dir] [--wait ms] [--audit] [--reduced-motion]'); process.exit(1); }
if (typeof WebSocket === 'undefined') { console.error('shoot.mjs needs Node 22 or newer (built-in WebSocket).'); process.exit(1); }
const widths = flag('widths', '1440,375').split(',').map(Number);
const stops = flag('at', '0').split(',').map(Number);
const out = resolve(flag('out', '.depthsmith/shots'));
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

const here = dirname(fileURLToPath(import.meta.url));
const auditSource = audit ? readFileSync(join(here, 'audit.js'), 'utf8') : '';
mkdirSync(out, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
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
    for (const p of stops) {
      await evaluate(`scrollTo({ top: ${p} * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }); true`);
      await sleep(700);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const file = join(out, `w${w}-p${String(Math.round(p * 100)).padStart(3, '0')}${reducedMotion ? '-rm' : ''}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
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
