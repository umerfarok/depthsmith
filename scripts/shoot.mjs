#!/usr/bin/env node
// depthsmith headless screenshots and audit, for agents without a browser tool.
// Needs Node 22+ (built-in WebSocket) and Chrome, Edge or Chromium. Installs nothing.
//
// Usage: node shoot.mjs <url> [--widths 1440,375] [--height 900] [--at 0,0.5,#chapter:0.5] [--out dir]
//                       [--wait 2500] [--settle 700] [--audit] [--content] [--reduced-motion] [--sample x,y,w,h] [--sheet]
//                       [--clip selector] [--styles selector]... [--no-3d] [--software]
//   --at              stops, comma separated. A number is a fraction of the page's scrollable height. #id:p is
//                     progress p through a pinned chapter: the section's top at the viewport top for 0, its
//                     bottom at the viewport bottom for 1 (the engine's default chapter).
//   --out             default .depthsmith/shots/<page>, one folder per page, so shooting a.html, b.html and
//                     c.html never overwrites each other
//   --height          viewport height; default 900 on desktop widths and 812 below 768
//   --settle          ms to wait after each scroll, once the scroll position has landed and 20 frames have
//                     drawn (default 700); raise it for pages that ease their progress toward the scroll
//   --audit           also runs scripts/audit.js in the page at each width. It prints the problems found, CLS and
//                     LCP, and writes the full report to audit-w<width>.json in --out. Each width loads with the
//                     cache off, so LCP is comparable across widths.
//   --content         scrolls the whole page once (so lazy sections render), runs scripts/content.js and writes
//                     content-w<width>.json to --out: the page's inventory for content-diff.mjs
//   --reduced-motion  emulates prefers-reduced-motion: reduce (file names end in -rm)
//   --no-3d           starts the browser without WebGL, as a locked-down machine or an old phone has it (file names
//                     end in -no3d): every word must still show, the stills hold the object's places, nothing throws
//   --sample x,y,w,h  prints the median colour of that box in every screenshot, for measuring a rendered object
//                     against its letters and ground (references/palette.md). Values of 1 or less are fractions
//                     of the viewport, so one box follows the object across widths; more than 1 are CSS pixels.
//                     A box outside the viewport is an error, never a silent #000000.
//   --sheet           also writes sheet.jpg (sheet-rm.jpg, sheet-no3d.jpg) to --out: every shot of this run,
//                     scaled down and labelled on one image, a row per width. Look at the sheet first and open a
//                     full shot only to inspect a problem: one sheet costs a reader about what one screenshot
//                     does, and a run takes dozens.
//   --clip selector   shoots only the part of the first matching element that is on screen at each stop (file names
//                     end in -clip): a product frame or a kit part at full resolution, for a fraction of a full shot.
//                     A selector that matches nothing is an error; a stop where the element is off screen is skipped.
//   --styles selector prints the computed styles of the elements a selector matches, grouped where they are the same:
//                     colour, background, border, radius, font, padding, height and shadow, colours in hex. Repeat
//                     it for several selectors. Run it on the product's live screen and on the kit, and compare
//                     (references/verify.md, "Product parity").
//   --software        draws on the processor instead of the GPU: slower, and the same on every machine
//   CHROME_PATH picks a browser.
// Console errors, uncaught exceptions and failed requests are printed at the end; any of them exits with 3. So does a run
// of three stops or more that all show the same picture: the page was still on its loader, so raise --wait.
// Web fonts are waited for (up to 10 s); one that never loads is a problem too, since the shots show its fallback.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const url = args.find((a) => /^(https?|file):/.test(a));
if (!url) { console.error('Usage: node shoot.mjs <url> [--widths 1440,375] [--height px] [--at 0,0.5,#chapter:0.5] [--out dir] [--wait ms] [--settle ms] [--audit] [--content] [--reduced-motion] [--sample x,y,w,h] [--sheet] [--clip selector] [--styles selector]... [--no-3d]'); process.exit(1); }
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
if (sampleBox && (sampleBox.length !== 4 || sampleBox.some(Number.isNaN))) throw new Error('--sample needs x,y,w,h');
const wait = Number(flag('wait', 2500));
const settle = Number(flag('settle', 700));
const audit = args.includes('--audit');
const content = args.includes('--content');
const reducedMotion = args.includes('--reduced-motion');
const no3d = args.includes('--no-3d');
const software = args.includes('--software');
const variant = `${reducedMotion ? '-rm' : ''}${no3d ? '-no3d' : ''}`;
const sheet = args.includes('--sheet');
const clipSelector = flag('clip');
const styleSelectors = args.flatMap((a, i) => (a === '--styles' ? [args[i + 1]] : []));
if (clipSelector && flag('sample')) { console.error('--sample measures the viewport; leave --clip out when sampling.'); process.exit(1); }
const fixedHeight = flag('height') ? Number(flag('height')) : null;
const heightFor = (w) => fixedHeight ?? (w < 768 ? 812 : 900);
// A box in viewport fractions becomes CSS pixels for each width. Every viewport is known now, so a box that
// leaves one is an error before any browser starts, never a silent #000000 later.
const pixelBox = (box, w, h) => {
  const fractions = box.every((v) => v <= 1);
  const [x, y, bw, bh] = fractions ? [box[0] * w, box[1] * h, box[2] * w, box[3] * h].map(Math.round) : box;
  if (bw < 1 || bh < 1 || x < 0 || y < 0 || x + bw > w || y + bh > h) {
    console.error(`--sample ${box.join(',')} is outside the ${w}x${h} viewport; use fractions (0 to 1) to follow the object across widths.`);
    process.exit(1);
  }
  return [x, y, bw, bh];
};
const sampleBoxes = sampleBox ? Object.fromEntries(widths.map((w) => [w, pixelBox(sampleBox, w, heightFor(w))])) : null;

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
const portFile = join(profile, 'DevToolsActivePort');
const chrome = spawn(browserPath, [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  // The machine's own GPU draws the scene; Chrome turns to its software renderer by itself where there is none.
  '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(software ? ['--use-angle=swiftshader'] : []),
  ...(no3d ? ['--disable-3d-apis'] : []),
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const chromeExited = new Promise((done) => chrome.once('exit', done));
// If the script dies early, do not leave a headless Chrome behind.
process.on('exit', () => { if (chrome.exitCode === null) chrome.kill(); });
// Chrome holds its profile until every child process has gone. Browser.close shuts them all down before the
// browser exits, where killing the browser process leaves them to notice on their own; the retries cover the
// moment Windows takes to release the files.
const shutdown = async () => {
  const port = await debugPort();
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const browser = new WebSocket(webSocketDebuggerUrl);
  await new Promise((ok, fail) => { browser.onopen = ok; browser.onerror = fail; });
  browser.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
  await Promise.race([chromeExited, sleep(5000)]);
  if (chrome.exitCode === null) chrome.kill();
  await chromeExited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};

// Chrome takes a free port itself and writes it into the profile, so runs side by side never meet on one.
async function debugPort() {
  for (let i = 0; i < 100; i++) {
    const written = existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n')[0] : '';
    if (written) return written;
    await sleep(100);
  }
  throw new Error('Chrome did not start its debugging endpoint');
}

async function pageSocket() {
  const port = await debugPort();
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
// A page that stops drawing (a scene too heavy for this machine) would hold the run open for ever, so every call has a limit.
const LIMIT = 45000;
const send = (method, params = {}) => new Promise((ok, fail) => {
  const i = ++id;
  const timer = setTimeout(() => { pending.delete(i); fail(new Error(`${method} got no answer in ${LIMIT / 1000} s: the page has stopped drawing`)); }, LIMIT);
  timer.unref();
  const done = (fn) => (value) => { clearTimeout(timer); fn(value); };
  pending.set(i, { ok: done(ok), fail: done(fail) });
  ws.send(JSON.stringify({ id: i, method, params }));
});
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

// The contact sheet is drawn by the browser too: each shot is scaled down to a JPEG as it is taken, and the
// sheet is composed on a blank page at the end.
const shrink = (png, scale) => `(async () => {
  const img = new Image();
  img.src = 'data:image/png;base64,${png}';
  await img.decode();
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * ${scale}); c.height = Math.round(img.height * ${scale});
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
})()`;
const compose = (cells, title) => `(async () => {
  const cells = ${JSON.stringify(cells)};
  const imgs = await Promise.all(cells.map(async (c) => { const i = new Image(); i.src = c.src; await i.decode(); return i; }));
  const limit = 1920, pad = 10, label = 18;
  let x = pad, y = pad + 26, rowH = 0, right = 0, lastW = null;
  const at = imgs.map((im, k) => {
    if ((lastW !== null && cells[k].w !== lastW) || x + im.width + pad > limit) { x = pad; y += rowH + label + pad; rowH = 0; }
    const p = [x, y];
    x += im.width + pad; right = Math.max(right, x); rowH = Math.max(rowH, im.height); lastW = cells[k].w;
    return p;
  });
  const canvas = document.createElement('canvas');
  canvas.width = right; canvas.height = y + rowH + label + pad;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#111'; g.font = '600 15px system-ui, sans-serif'; g.fillText(${JSON.stringify(title)}, pad, 20);
  g.font = '12px system-ui, sans-serif';
  imgs.forEach((im, k) => {
    const [px, py] = at[k];
    g.fillStyle = '#555'; g.fillText(cells[k].name, px, py + 13);
    g.drawImage(im, px, py + label);
    g.strokeStyle = '#ccc'; g.strokeRect(px - 0.5, py + label - 0.5, im.width + 1, im.height + 1);
  });
  return canvas.toDataURL('image/jpeg', 0.85);
})()`;
const sheetCells = [];
// A shot as 32 by 20 grey levels, to tell whether two stops show the same picture.
const thumb = (png) => `(async () => {
  const img = new Image();
  img.src = 'data:image/png;base64,${png}';
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 32; c.height = 20;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 32, 20);
  const d = g.getImageData(0, 0, 32, 20).data;
  return Array.from({ length: 640 }, (_, i) => Math.round((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3));
})()`;
const same = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length < 1.5;

// The visible part of the first matching element that is on screen, in page coordinates for the screenshot clip.
const clipBox = (selector) => `(() => {
  const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
  if (!els.length) throw new Error(${JSON.stringify(`--clip: no element matches ${selector}`)});
  const r = els.map((el) => el.getBoundingClientRect())
    .find((b) => b.width && b.height && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth);
  if (!r) return null;
  const x = Math.max(0, r.left), y = Math.max(0, r.top);
  return { x: x + visualViewport.pageLeft, y: y + visualViewport.pageTop,
    width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y, scale: 1 };
})()`;
// Computed styles of each selector's elements, grouped where identical. Colours go through a 1px canvas, so any
// colour syntax the browser keeps in computed style (rgb, oklch, color-mix) comes back as hex.
const stylesOf = (selectors) => `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const hex = (c) => {
    if (!c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)') return 'none';
    g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    const h = '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    return d[3] < 255 ? h + '/' + (d[3] / 255).toFixed(2) : h;
  };
  const out = [];
  for (const sel of ${JSON.stringify(selectors)}) {
    const els = [...document.querySelectorAll(sel)].slice(0, 60);
    if (!els.length) { out.push(sel + ': no match'); continue; }
    const groups = new Map();
    for (const el of els) {
      const s = getComputedStyle(el);
      const pad = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft];
      const padText = pad.every((v) => v === pad[0]) ? pad[0] : pad[0] === pad[2] && pad[1] === pad[3] ? pad[0] + ' ' + pad[1] : pad.join(' ');
      const border = s.borderTopStyle !== 'none' && s.borderTopWidth !== '0px' ? s.borderTopWidth + ' ' + hex(s.borderTopColor) : 'none';
      const key = [
        'color ' + hex(s.color), 'bg ' + hex(s.backgroundColor), 'border ' + border, 'radius ' + s.borderTopLeftRadius,
        s.fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + s.fontSize + '/' + s.lineHeight + ' ' + s.fontWeight
          + (s.letterSpacing !== 'normal' ? ' tracking ' + s.letterSpacing : '') + (s.textTransform !== 'none' ? ' ' + s.textTransform : ''),
        'pad ' + padText, 'h ' + Math.round(el.getBoundingClientRect().height),
        s.boxShadow !== 'none' ? 'shadow ' + s.boxShadow.replace(/(rgba?|hsla?|oklch|oklab|lab|lch|color)\\([^)]*\\)/g, hex).slice(0, 90) : '',
      ].filter(Boolean).join(' | ');
      groups.set(key, (groups.get(key) || 0) + 1);
    }
    out.push(sel + ' (' + els.length + (els.length === 60 ? ' or more' : '') + ')');
    for (const [k, n] of [...groups].sort((a, b) => b[1] - a[1]).slice(0, 4)) out.push('  ' + n + 'x  ' + k);
    if (groups.size > 4) out.push('  (' + (groups.size - 4) + ' more variants)');
  }
  return out.join('\\n');
})()`;

const here = dirname(fileURLToPath(import.meta.url));
const auditSource = audit ? readFileSync(join(here, 'audit.js'), 'utf8') : '';
const contentSource = content ? readFileSync(join(here, 'content.js'), 'utf8') : '';
// Land the scroll, let the page draw 20 frames, then wait the settle time.
const settleScroll = (target) => `(async () => {
  const want = Math.round(Math.min(${target}, document.documentElement.scrollHeight - innerHeight));
  scrollTo({ top: want, behavior: 'instant' });
  for (let i = 0; i < 50 && Math.abs(scrollY - want) > 1; i++) await new Promise((r) => setTimeout(r, 20));
  for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
  return scrollY;
})()`;
// A shot taken before the web font arrives shows a fallback face, and gets judged as the design. Returns what never came.
const typeReady = `(async () => {
  const late = () => [
    ...[...document.querySelectorAll('link[rel~="stylesheet"]:not([disabled])')].filter((l) => !l.sheet).map((l) => l.href),
    ...[...document.fonts].filter((f) => f.status === 'loading').map((f) => f.family + ' ' + f.weight),
  ];
  for (let i = 0; i < 100 && late().length; i++) await new Promise((r) => setTimeout(r, 100));
  return [...new Set([...late(), ...[...document.fonts].filter((f) => f.status === 'error').map((f) => f.family + ' ' + f.weight)])];
})()`;
mkdirSync(out, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
if (audit) { await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); }
if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

try {
  for (const w of widths) {
    currentWidth = w;
    const h = heightFor(w);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url });
    await loaded;
    await sleep(wait);
    // Audit the fresh load, before any scrolling: LCP and layout shift describe what a visitor gets on arrival.
    if (audit) {
      const report = await evaluate(auditSource);
      const file = join(out, `audit-w${w}.json`);
      writeFileSync(file, JSON.stringify(report, null, 2));
      const lcp = report.lcp && typeof report.lcp === 'object' ? `${report.lcp.ms}ms on ${report.lcp.element}` : report.lcp;
      console.log(`audit w${w}: ${report.problems.length} problem(s), CLS ${report.cls}, LCP ${lcp}. Full report: ${file}`);
      for (const p of report.problems) console.log(`  - ${p}`);
    }
    if (content) {
      // Walk the page a viewport at a time so sections that render on scroll are in the DOM, then come back.
      await evaluate(`(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 150));
        }
        scrollTo({ top: 0, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 300));
      })()`);
      const file = join(out, `content-w${w}.json`);
      writeFileSync(file, JSON.stringify(await evaluate(contentSource), null, 2));
      console.log(file);
    }
    if (styleSelectors.length) console.log(`styles w${w}:\n${await evaluate(stylesOf(styleSelectors))}`);
    const seen = [];
    const lateType = new Set();
    for (const stop of stops) {
      const top = stop.id
        ? `(() => { const el = document.getElementById(${JSON.stringify(stop.id)});
             if (!el) throw new Error('--at: no element with id "${stop.id}"');
             return el.getBoundingClientRect().top + scrollY + ${stop.p} * (el.offsetHeight - innerHeight); })()`
        : `${stop.p} * (document.documentElement.scrollHeight - innerHeight)`;
      await evaluate(settleScroll(top));
      for (const name of await evaluate(typeReady)) lateType.add(name);
      await sleep(settle);
      const clip = clipSelector ? await evaluate(clipBox(clipSelector)) : null;
      if (clipSelector && !clip) { console.log(`--clip ${clipSelector} is off screen at w${w} ${stop.label}; skipped`); continue; }
      const { data } = await send('Page.captureScreenshot', clip ? { format: 'png', clip } : { format: 'png' });
      const file = join(out, `w${w}-${stop.label}${clip ? '-clip' : ''}${variant}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
      if (stops.length > 2) seen.push(await evaluate(thumb(data)));
      if (sampleBoxes) console.log(`  median of ${sampleBoxes[w].join(',')}: ${await evaluate(medianOf(data, sampleBoxes[w]))}`);
      const scale = clip ? Math.min(1, 640 / clip.width) : w < 768 ? 0.5 : 1 / 3;
      if (sheet) sheetCells.push({ w, name: `w${w} ${stop.label}`, src: await evaluate(shrink(data, scale)) });
    }
    if (lateType.size) report('type', `never loaded, so the shots show a fallback face: ${[...lateType].join(', ')}`);
    // A page that never left its loader, or scrolls inside an element, gives the same picture at every stop.
    if (seen.length > 2 && seen.every((s) => same(s, seen[0]))) {
      report('stuck', `all ${seen.length} shots show the same picture. The page is still loading (raise --wait), or it does not scroll the document`);
    }
  }
  if (sheet) {
    const blank = once('Page.loadEventFired');
    await send('Page.navigate', { url: 'about:blank' });
    await blank;
    const title = `${url}${reducedMotion ? ' (reduced motion)' : ''}${no3d ? ' (no WebGL)' : ''}`;
    const jpeg = await evaluate(compose(sheetCells, title));
    const file = join(out, `sheet${variant}.jpg`);
    writeFileSync(file, Buffer.from(jpeg.split(',')[1], 'base64'));
    console.log(file);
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
