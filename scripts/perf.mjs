#!/usr/bin/env node
// depthsmith performance check: what the page costs a visitor, measured on a throttled phone profile and on a desktop.
// Needs Node 22+ and Chrome, Edge or Chromium. Installs nothing. About 50 seconds a profile.
//
// Usage: node perf.mjs <url> [--profiles phone,desktop] [--out .depthsmith/perf] [--no-controls] [--away 'a[href="/pricing"]'] [--when-quiet 20]
//
//   phone    375 by 812 at 2x, the processor slowed 4 times, a slow 4G line (1.6 Mbit/s, 150 ms)
//   desktop  1440 by 900 at 1x, full speed, a 10 Mbit/s line
//
// Each profile is a first visit to this page in a browser that has seen other pages. The cache is empty, and every shader is
// changed by one random constant, or the graphics driver would hand back what it compiled the last time and hide what a new
// visitor waits for. The page is scrolled through once before that, unmeasured: a blank browser profile has never painted a
// gradient or a fade, and would count its own first ones as the page's.
//   load      first and largest paint, time the main thread was blocked (every task's part over 50 ms), layout shift,
//             bytes by kind, the largest files, and when the scene first shows on the page
//   scroll    the page scrolled top to bottom twice at a brisk pace: frame times of the second pass, the worst frame of the
//             first (a stall there is a shader or a texture that stage.warm() missed), draw calls and triangles in a frame
//   controls  every button, tab, switch, slider and summary is clicked, and the slowest answer reported. On a local host
//             only, since a click on somebody's live site does something. Links and form submits are never clicked
//   rest      after ten seconds without input, whether the scene still redraws: a phone in a pocket pays for that
//   shaders   how many the scene compiles, any compiled twice, and any the first scroll still had to compile
//   memory    WebGL textures and buffers still growing on a third pass, taken when the second one grew: a section that loads
//             late grows once, a leak every time
//   away      with --away and the selector of a link to another page of the same app: leaves by it and comes back three times, once
//             while the scene is still loading. A loop or a scene that grows with every visit was never disposed of. For a page
//             ported into an app that changes pages without loading them (React, Next.js, Vue, Svelte)
// The processor is slowed, the graphics chip is not: hold draw calls, triangles and canvas pixels to the budget as well as
// the frame times. The budgets below are explained in references/verify.md. A busy computer makes every time too long and no
// count wrong, so the script measures how busy it is and says so. --when-quiet 20 waits up to twenty minutes for a quiet moment, and
// measures nothing when there is none: for a computer on which something else is being built.
//
// Prints one line per measure, problems first, and writes perf.json. Exits 3 if a budget is missed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { aboutThePage, launch, sleep } from './chrome.mjs';
import { receipt, runFolder } from './folder.mjs';

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const url = args.find((a) => /^https?:/.test(a));
if (!url) { console.error('Usage: node perf.mjs <url> [--profiles phone,desktop] [--out dir] [--no-controls] [--away selector] [--when-quiet minutes]'); process.exit(1); }
const patience = args.includes('--when-quiet') ? Number(flag('when-quiet')) : 0;
if (!(patience >= 0)) { console.error('--when-quiet is a number of minutes.'); process.exit(1); }
const out = flag('out') ? resolve(flag('out')) : runFolder('perf');
const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(new URL(url).hostname);
const away = flag('away', '');
const clicks = local && !args.includes('--no-controls');

const PROFILES = {
  phone: { width: 375, height: 812, dpr: 2, mobile: true, cpu: 4, latency: 150, mbit: 1.6,
    budget: { lcp: 2500, scene: 6000, blocked: 300, kb: 1500, p95: 20, p99: 34, stall: 150, answer: 200 } },
  desktop: { width: 1440, height: 900, dpr: 1, mobile: false, cpu: 1, latency: 40, mbit: 10,
    budget: { lcp: 2000, scene: 3000, blocked: 150, kb: 3000, p95: 18, p99: 20, stall: 80, answer: 200 } },
};
const SCENE = { shift: 0.01, draws: 100, triangles: 100000 };
const names = flag('profiles', 'phone,desktop').split(',');
for (const n of names) if (!PROFILES[n]) { console.error(`--profiles: "${n}" is not one of ${Object.keys(PROFILES).join(', ')}`); process.exit(1); }

// Runs in the page before its own scripts: watches the browser's own timings, and counts what WebGL is asked to do.
const watch = () => {
  const d = window.__perf = { fcp: 0, lcp: 0, lcpOf: '', shift: 0, tasks: [], answers: [], draws: 0, triangles: 0, contexts: 0, shaders: 0, again: 0, textures: 0, buffers: 0, gpu: '', sceneAt: 0, asked: 0, live: [] };
  const ask = window.requestAnimationFrame;
  window.requestAnimationFrame = (fn) => { d.asked++; return ask.call(window, fn); };
  const see = (type, fn, extra) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra });
  see('paint', (e) => { if (e.name === 'first-contentful-paint') d.fcp = e.startTime; });
  see('largest-contentful-paint', (e) => { d.lcp = e.startTime; d.lcpOf = e.element ? `${e.element.tagName.toLowerCase()} "${(e.element.innerText || e.element.currentSrc || '').trim().slice(0, 40)}"` : ''; });
  see('layout-shift', (e) => { if (!e.hadRecentInput) d.shift += e.value; });
  see('longtask', (e) => d.tasks.push([e.startTime, e.duration]));
  see('event', (e) => { if (e.interactionId) d.answers.push(e.duration); }, { durationThreshold: 16 });
  const gl = WebGL2RenderingContext.prototype;
  const { shaderSource, attachShader, linkProgram, deleteProgram } = gl;
  const texts = new WeakMap(), halves = new WeakMap(), made = new WeakMap();
  gl.shaderSource = function (shader, text) {
    texts.set(shader, text);
    const never = `depthsmithNew > ${(1e9 + Math.random() * 1e9).toFixed(0)}.0`;
    return shaderSource.call(this, shader, text.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (main) => `uniform highp float depthsmithNew;\n${main} if (${never}) return;`));
  };
  gl.attachShader = function (program, shader) {
    halves.set(program, (halves.get(program) ?? '') + texts.get(shader));
    return attachShader.call(this, program, shader);
  };
  gl.linkProgram = function (program) {
    if (!made.has(this)) made.set(this, new Map());
    const alive = made.get(this), text = halves.get(program);
    d.shaders++;
    // Compiled twice is one that was there, was let go, and is asked for again. Two of a kind side by side serve different lamps.
    if (alive.get(text) === 0) d.again++;
    alive.set(text, (alive.get(text) ?? 0) + 1);
    return linkProgram.call(this, program);
  };
  gl.deleteProgram = function (program) {
    const alive = made.get(this), text = halves.get(program);
    if (alive?.has(text)) alive.set(text, alive.get(text) - 1);
    return deleteProgram.call(this, program);
  };
  // The scene shows with the first draw into the canvas itself: not one into a texture, and not stage.warm()'s single pixel.
  const seen = (c) => {
    if (c.getParameter(c.FRAMEBUFFER_BINDING) || (c.isEnabled(c.SCISSOR_TEST) && c.getParameter(c.SCISSOR_BOX)[2] < 2)) return;
    d.sceneAt = performance.now();
  };
  const count = (name, vertices, times) => {
    const original = gl[name];
    gl[name] = function (...a) { d.draws++; if (!d.sceneAt) seen(this); if (a[0] === 4) d.triangles += (vertices(a) / 3) * times(a); return original.apply(this, a); };
  };
  count('drawArrays', (a) => a[2], () => 1);
  count('drawElements', (a) => a[1], () => 1);
  count('drawArraysInstanced', (a) => a[2], (a) => a[3]);
  count('drawElementsInstanced', (a) => a[1], (a) => a[4]);
  for (const [make, drop, key] of [['createTexture', 'deleteTexture', 'textures'], ['createBuffer', 'deleteBuffer', 'buffers']]) {
    const [m, k] = [gl[make], gl[drop]];
    gl[make] = function () { d[key]++; return m.call(this); };
    gl[drop] = function (x) { if (x) d[key]--; return k.call(this, x); };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const known = this.__seen;
    const c = get.call(this, type, ...rest);
    if (c && /^webgl/.test(type) && !known) {
      this.__seen = true;
      d.contexts++;
      d.live.push(c);
      const info = c.getExtension('WEBGL_debug_renderer_info');
      if (info) d.gpu = c.getParameter(info.UNMASKED_RENDERER_WEBGL);
    }
    return c;
  };
};

// One pass down the page at 1800 px a second, or faster where the page is longer than twelve seconds of that.
const scrollPass = `(async () => {
  const d = window.__perf, max = document.documentElement.scrollHeight - innerHeight;
  const speed = Math.max(1.8, max / 12000), times = [], draws = [], triangles = [], places = [];
  const parts = [...document.querySelectorAll('section, header, footer, main > *')].filter((e) => e.offsetHeight > 0)
    .map((e) => ({ name: e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''), top: e.getBoundingClientRect().top + scrollY, height: e.offsetHeight }));
  // The part of the page in the middle of the screen, and how far through it the frame was.
  const place = (at) => {
    const middle = at + innerHeight / 2, part = parts.filter((e) => e.top <= middle && e.top + e.height > middle).sort((a, b) => a.height - b.height)[0];
    return part ? part.name + ':' + Math.max(0, Math.min(1, (at - part.top) / Math.max(1, part.height - innerHeight))).toFixed(2) : Math.round(at / max * 100) + '% down the page';
  };
  scrollTo({ top: 0, behavior: 'instant' });
  await new Promise((r) => setTimeout(r, 400));
  let start = 0, last = 0;
  d.draws = d.triangles = 0;
  await new Promise((done) => {
    const frame = (t) => {
      start ||= t;
      if (last) { times.push(t - last); draws.push(d.draws); triangles.push(d.triangles); }
      d.draws = d.triangles = 0;
      last = t;
      const y = (t - start) * speed;
      scrollTo({ top: y, behavior: 'instant' });
      places.push(y);
      if (y < max) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
  const sorted = [...times].sort((a, b) => a - b);
  const q = (p) => sorted.length ? +sorted[Math.floor(p * (sorted.length - 1))].toFixed(1) : 0;
  const worst = times.indexOf(sorted.at(-1));
  const heaviest = (list) => place(places[Math.max(0, list.indexOf(Math.max(...list)) - 1)] ?? 0);
  return { frames: times.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), worst: q(1), worstAt: place(places[worst] ?? 0), heaviestAt: heaviest(draws), densestAt: heaviest(triangles),
    contexts: d.contexts, shaders: d.shaders, again: d.again, pixels: [...document.querySelectorAll('canvas')].reduce((sum, c) => sum + c.width * c.height, 0), draws: Math.max(0, ...draws), triangles: Math.round(Math.max(0, ...triangles)), textures: d.textures, buffers: d.buffers };
})()`;

// The unmeasured visit: once down the page, a twelfth of a screen a frame.
const quickPass = `(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 12) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(requestAnimationFrame); }
})()`;

// As somebody reads: half a second a screen, until the scene is there.
const slowPass = `(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight && !window.__perf.sceneAt; y += innerHeight * 0.7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 500)); if (window.__perf.contexts) for (let i = 0; i < 24 && !window.__perf.sceneAt; i++) await new Promise((r) => setTimeout(r, 250)); }
})()`;

const controls = `(() => {
  const all = [...document.querySelectorAll('button, summary, [role="tab"], [role="switch"], [role="radio"], input[type="range"], input[type="radio"], input[type="checkbox"]')];
  window.__controls = all.filter((e) => e.getClientRects().length && !(e.type === 'submit' && e.form) && !e.disabled).slice(0, 14);
  return window.__controls.map((e) => (e.getAttribute('aria-label') || e.innerText || e.labels?.[0]?.innerText || e.type || e.tagName).trim().slice(0, 30));
})()`;

// Out by the link and back again. Resting loops wake at a scroll, so one is sent before the frames are counted.
const trip = (wait) => `(async () => {
  const d = window.__perf, pause = (ms) => new Promise((r) => setTimeout(r, ms)), link = document.querySelector(${JSON.stringify(away)});
  if (!link) throw new Error('--away: no link matches ' + ${JSON.stringify(away)});
  const from = location.href;
  link.click();
  for (let i = 0; i < 100 && location.href === from; i++) await pause(50);
  if (location.href === from) throw new Error('--away: the link does not lead to another page');
  await pause(1500);
  dispatchEvent(new Event('scroll'));
  d.asked = 0;
  await pause(1000);
  const left = { frames: d.asked, scenes: d.live.filter((c) => !c.isContextLost()).length };
  history.back();
  await pause(${wait});
  return left;
})()`;

// How busy the computer is with other work, 0 to 1, over a second in which this script has no browser open.
const otherWork = async () => {
  const total = () => cpus().map((c) => c.times).reduce(([idle, all], t) => [idle + t.idle, all + t.user + t.nice + t.sys + t.idle + t.irq], [0, 0]);
  const [idle, all] = total();
  await sleep(1000);
  const [idleNow, allNow] = total();
  return 1 - (idleNow - idle) / (allNow - all);
};
const QUIET = 0.3;
let before = await otherWork();
if (patience && before > QUIET) {
  console.log(`The computer is ${Math.round(before * 100)}% busy with other work: waiting up to ${patience} minutes for a quiet moment.`);
  // Quiet for five seconds on end, since a build has pauses.
  for (let calm = 0, end = Date.now() + patience * 6e4; calm < 5;) {
    if (Date.now() > end) { console.error(`No quiet moment in ${patience} minutes. Nothing was measured.`); process.exit(1); }
    before = await otherWork();
    calm = before > QUIET ? 0 : calm + 1;
  }
}
const browser = await launch();
const { send, on, evaluate } = browser;
const results = {};
let failed = 0;
try {
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${watch})()` });
  let files = new Map();
  on('Network.responseReceived', ({ requestId, type, response }) => files.set(requestId, { type, url: response.url, bytes: 0 }));
  on('Network.loadingFinished', ({ requestId, encodedDataLength }) => { if (files.has(requestId)) files.get(requestId).bytes = encodedDataLength; });

  // A scene builds after its modules arrive. Scrolling before it shows would measure the build.
  const sceneShown = async () => { for (let i = 0; i < 16 && await evaluate('window.__perf.contexts > 0 && !window.__perf.sceneAt'); i++) await sleep(500); };
  for (const name of names) {
    const p = PROFILES[name];
    await send('Emulation.setDeviceMetricsOverride', { width: p.width, height: p.height, deviceScaleFactor: p.dpr, mobile: p.mobile });
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await browser.open(url, 30000);
    await sleep(1500);
    await sceneShown();
    await evaluate(quickPass);
    await send('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'all' }); // an intro shown once shows again
    files = new Map();
    await send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
    await send('Network.emulateNetworkConditions', { offline: false, latency: p.latency, downloadThroughput: (p.mbit * 1e6) / 8, uploadThroughput: (p.mbit * 1e6) / 16 });
    await browser.open(url, 60000);
    // Loaded when nothing has arrived for a second and a half: the scene's modules come after the load event.
    for (let last = -1, quiet = 0; quiet < 3;) {
      await sleep(500);
      const now = [...files.values()].reduce((sum, f) => sum + f.bytes, 0);
      quiet = now === last ? quiet + 1 : 0;
      last = now;
    }
    await sceneShown();
    const load = await evaluate(`(() => { const d = window.__perf; return { fcp: d.fcp, lcp: d.lcp, lcpOf: d.lcpOf, shift: d.shift, gpu: d.gpu, shaders: d.shaders, sceneAt: d.sceneAt,
      blocked: d.tasks.reduce((sum, [, ms]) => sum + Math.max(0, ms - 50), 0), longest: Math.max(0, ...d.tasks.map((t) => t[1])),
    }; })()`);
    const kinds = {};
    for (const f of files.values()) kinds[f.type] = (kinds[f.type] ?? 0) + f.bytes;
    const kb = (n) => Math.round(n / 1024);
    const total = kb(Object.values(kinds).reduce((a, b) => a + b, 0));
    const largest = [...files.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 5).map((f) => `${kb(f.bytes)} KB ${f.url.split('?')[0].split('/').slice(-2).join('/')}`);

    const first = await evaluate(scrollPass);
    // A scene further down that loads as its section comes near is still on its way after a fast scroll: go down slowly, and wait.
    if (!await evaluate('window.__perf.sceneAt')) {
      await evaluate(slowPass);
      await sceneShown();
    }
    const second = await evaluate(scrollPass);
    const grew = second.textures > first.textures || second.buffers > first.buffers;
    const third = grew ? await evaluate(scrollPass) : second;

    let answers = null;
    if (clicks) {
      answers = [];
      const labels = await evaluate(controls);
      for (let i = 0; i < labels.length; i++) {
        const at = await evaluate(`(async () => { const e = window.__controls[${i}]; if (!e.isConnected) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 120)); const b = e.getBoundingClientRect(); return b.width ? [b.x + b.width * 0.7, b.y + b.height / 2] : null; })()`);
        if (!at) continue;
        // Whoever presses a button has seen it. After a jump the browser may still be painting the place, and would count that as part
        // of the answer; a picture is given out once it is on the screen.
        await send('Page.captureScreenshot', { format: 'jpeg', quality: 10 });
        await evaluate('window.__perf.answers.length = 0');
        for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 });
        await sleep(350);
        answers.push({ label: labels[i], ms: await evaluate('Math.max(0, ...window.__perf.answers)') });
      }
      answers.sort((a, b) => b.ms - a.ms);
    }

    await evaluate("scrollTo({ top: 0, behavior: 'instant' })");
    await sleep(10000);
    const resting = await evaluate(`(async () => { const d = window.__perf; d.draws = 0; await new Promise((r) => setTimeout(r, 1500)); return Math.round(d.draws / 1.5); })()`);

    // A scene that failed to build draws nothing, and nothing is well within every budget.
    const missing = third.contexts > 0 && !await evaluate('window.__perf.sceneAt');

    let trips = null;
    if (away) {
      const thrown = [], off = on('Runtime.exceptionThrown', ({ exceptionDetails: x }) => thrown.push((x.exception?.description ?? x.text).split('\n')[0]));
      await send('Runtime.enable');
      const visits = [];
      for (const wait of [2500, 150, 1500]) visits.push(await evaluate(trip(wait)).catch((error) => {
        if (!/navigated/.test(error.message)) throw error;
        throw aboutThePage('--away: this link loads a new page, so nothing can be left behind. It is for apps that change pages without loading them');
      }));
      off();
      trips = { first: visits[0], third: visits[2], thrown: [...new Set(thrown)] };
    }

    const b = p.budget;
    const software = /swiftshader|llvmpipe|software/i.test(load.gpu);
    const problems = [
      missing && 'the page opened a graphics context and never drew on the screen: its scene failed or was never asked for. shoot.mjs prints what the console says',
      load.lcp > b.lcp && `largest paint ${Math.round(load.lcp)} ms (${b.lcp} at most) on ${load.lcpOf}`,
      load.sceneAt > b.scene && `the scene shows after ${Math.round(load.sceneAt)} ms (${b.scene} at most)`,
      load.blocked > b.blocked && `the main thread is blocked for ${Math.round(load.blocked)} ms while loading (${b.blocked} at most); the longest task is ${Math.round(load.longest)} ms`,
      load.shift >= SCENE.shift && `layout shift ${load.shift.toFixed(3)} (0 is the target)`,
      total > b.kb && `${total} KB to load (${b.kb} at most): ${largest.slice(0, 3).join(', ')}`,
      !software && second.p95 > b.p95 && `scrolling: one frame in 20 takes ${second.p95} ms or more (${b.p95} at most)`,
      !software && second.p99 > b.p99 && `scrolling: one frame in 100 takes ${second.p99} ms or more (${b.p99} at most); the longest, ${second.worst} ms, is at ${second.worstAt}`,
      !software && first.worst > b.stall && `the first scroll stalls for ${first.worst} ms at ${first.worstAt}: ${first.shaders > load.shaders ? `${first.shaders - load.shaders} shader(s) were still compiled on the way down` : 'no shader is behind it, so a texture is uploaded there or the browser paints something large for the first time'}`,
      third.again > 0 && `${third.again} of ${third.shaders} shaders compiled twice: the last material that used one was thrown away and made again`,
      second.draws > SCENE.draws && `${second.draws} draw calls in one frame (${SCENE.draws} at most), at ${second.heaviestAt}: merge or instance`,
      second.triangles > SCENE.triangles && `${second.triangles} triangles in one frame (${SCENE.triangles} at most), at ${second.densestAt}, shadow passes included`,
      third.textures > second.textures && `${third.textures - second.textures} WebGL texture(s) more on every pass down the page: something is made again and never disposed`,
      third.buffers > second.buffers && `${third.buffers - second.buffers} WebGL buffer(s) more on every pass down the page: something is made again and never disposed`,
      answers?.[0]?.ms > b.answer && `"${answers[0].label}" answers in ${answers[0].ms} ms (${b.answer} at most)`,
      trips && trips.third.frames > trips.first.frames * 1.5 + 10 && `every visit leaves a loop running: ${trips.first.frames} frames a second on the other page after one, ${trips.third.frames} after three (engine.dispose())`,
      trips && trips.third.scenes > trips.first.scenes && `every visit leaves a scene in memory: ${trips.first.scenes} after one, ${trips.third.scenes} after three (stage.dispose())`,
      ...(trips?.thrown ?? []).map((x) => `leaving and coming back throws: ${x}`),
      resting > 0 && `the scene still makes ${resting} draw calls a second when nobody has touched the page for ten seconds`,
    ].filter(Boolean);
    failed += problems.length;
    results[name] = { problems, load: { ...load, kb: total, kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, kb(v)])), largest }, firstScroll: first, scroll: second, answers, resting, trips };

    console.log(`\n${name}: ${problems.length ? `${problems.length} problem(s)` : 'within budget'}${software ? ' (software rendering: frame times say nothing here)' : ''}`);
    for (const x of problems) console.log(`  - ${x}`);
    console.log(`  load      first paint ${Math.round(load.fcp)} ms, largest ${Math.round(load.lcp)} ms, blocked ${Math.round(load.blocked)} ms, shift ${load.shift.toFixed(3)}, ${total} KB (${Object.entries(kinds).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k.toLowerCase()} ${kb(v)}`).join(', ')})`);
    console.log(`  scroll    p50 ${second.p50}, p95 ${second.p95}, p99 ${second.p99}, worst ${second.worst} ms; first pass worst ${first.worst} ms`);
    console.log(`  scene     ${third.contexts} context(s), ${second.draws} draw calls, ${second.triangles} triangles, ${third.shaders} shaders, ${(third.pixels / 1e6).toFixed(1)} M canvas pixels${load.sceneAt ? `, on the page after ${Math.round(load.sceneAt)} ms` : ''}`);
    if (answers) console.log(`  controls  ${answers.length ? `${answers.length} clicked, slowest ${answers[0].ms} ms ("${answers[0].label}")` : 'none found'}`);
    console.log(`  rest      ${resting} draw calls a second after ten seconds still`);
    if (trips) console.log(`  away      ${trips.third.frames} frames a second and ${trips.third.scenes} scene(s) left on the other page after three visits`);
  }
} finally {
  await browser.close();
}
mkdirSync(out, { recursive: true });
const busy = Math.round(Math.max(before, await otherWork()) * 100);
if (busy > QUIET * 100) console.log(`\nThe computer was ${busy}% busy with other work. The times above are longer than a visitor's; bytes, shift, draw calls, triangles, shaders and leaks hold. Measure again with --when-quiet 20.`);
writeFileSync(join(out, 'perf.json'), JSON.stringify({ url, busy, ...results }, null, 2));
console.log(`\n${join(out, 'perf.json')}`);
receipt('perf', !failed, { url, busy, problems: Object.fromEntries(names.map((n) => [n, results[n].problems.length])) });
process.exitCode = failed ? 3 : 0;
