// depthsmith browser: starts a headless Chrome, Edge or Chromium and speaks its DevTools protocol over the WebSocket built
// into Node 22, so shoot.mjs and perf.mjs need nothing installed. CHROME_PATH picks a browser.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// An error about the page (an address nobody answers, a page that stopped drawing) ends the script with its sentence. A fault
// in the script itself keeps its stack.
export const aboutThePage = (message) => Object.assign(new Error(message), { page: true });
process.on('uncaughtException', (error) => { console.error(error.page ? error.message : error); process.exit(1); });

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

// The pictures and the figures are already made: a folder that a virus scanner still holds is a line, not a failed run.
const discard = (folder) => {
  try { rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
  catch (error) { console.error(`Left behind: ${folder} (${error.code})`); }
};

// software: draw on the processor instead of the GPU. no3d: start without WebGL.
// Returns { send(method, params), on(event, fn), once(event), open(url), evaluate(expression), close() } for one blank page.
export async function launch({ software = false, no3d = false } = {}) {
  const needs = (message) => { console.error(message); process.exit(1); };
  if (typeof WebSocket === 'undefined') needs('This script needs Node 22 or newer (built-in WebSocket).');
  const asked = process.env.CHROME_PATH;
  if (asked && !existsSync(asked)) needs(`CHROME_PATH is ${asked}, and there is nothing there.`);
  const browserPath = candidates.find((p) => existsSync(p));
  if (!browserPath) needs('No Chrome, Edge or Chromium found. Set CHROME_PATH.');

  // A run that was stopped halfway leaves its profile behind. One of a day ago belongs to nobody. Only names this script gives:
  // a copy of the skill in the same folder is somebody's work. Another run may take one away between the list and the look.
  for (const name of readdirSync(tmpdir())) {
    if (!/^depthsmith-profile-\w{6}$/.test(name)) continue;
    const left = join(tmpdir(), name), made = statSync(left, { throwIfNoEntry: false })?.mtimeMs;
    if (made && Date.now() - made > 864e5) discard(left);
  }
  const profile = mkdtempSync(join(tmpdir(), 'depthsmith-profile-'));
  const portFile = join(profile, 'DevToolsActivePort');
  const chrome = spawn(browserPath, [
    '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    // Nothing of its own over the network: a new profile fetches tens of megabytes of parts beside the page it measures. Some
    // sites do not answer a headless browser over QUIC.
    '--disable-component-update', '--disable-background-networking', '--disable-quic',
    // Its own page-judging models are 40 MB a run, and Windows does not let go of them when the browser has ended.
    '--disable-features=OptimizationGuideModelDownloading,OptimizationHints,OptimizationHintsFetching,OptimizationTargetPrediction', '--disable-client-side-phishing-detection', '--disable-default-apps',
    // The machine's own GPU draws the scene; Chrome turns to its software renderer by itself where there is none.
    '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(software ? ['--use-angle=swiftshader'] : []),
    ...(no3d ? ['--disable-3d-apis'] : []),
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise((done) => chrome.once('exit', done));
  let complaint = '';
  chrome.stderr.on('data', (chunk) => { complaint = (complaint + chunk).slice(-1500); });
  // If the script dies early, do not leave a headless Chrome behind.
  process.on('exit', () => { if (chrome.exitCode === null) chrome.kill(); });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => process.exit(130));

  // Chrome takes a free port itself and writes it into the profile, so runs side by side never meet on one.
  const debugPort = async () => {
    // A computer that is busy with something else takes many times as long as an idle one.
    for (let i = 0; i < 600; i++) {
      const written = existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n')[0] : '';
      if (written) return written;
      // Chrome refuses some machines (root in a container, without its sandbox) and says why.
      if (chrome.exitCode) { discard(profile); needs(`${browserPath} ended with code ${chrome.exitCode} instead of starting.\n${complaint.trim()}`); }
      await sleep(100);
    }
    throw new Error('Chrome has not started after a minute: this computer is out of memory, or too busy. Close something, and run this again.');
  };
  const port = await debugPort();
  const pageSocket = async () => {
    for (let i = 0; i < 150; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        const page = list.find((t) => t.type === 'page');
        if (page) return page.webSocketDebuggerUrl;
      } catch { /* not up yet */ }
      await sleep(200);
    }
    throw new Error('Chrome did not open a page');
  };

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
  // A page that stops drawing (a scene too heavy for this machine) would hold the run open for ever, so every call has a
  // limit.
  const LIMIT = 45000;
  const lost = (method) => aboutThePage(`${method} got no answer: the browser has closed`);
  ws.onclose = () => { for (const { method, fail } of pending.values()) fail(lost(method)); };
  const send = (method, params = {}) => new Promise((ok, fail) => {
    if (ws.readyState !== WebSocket.OPEN) { fail(lost(method)); return; }
    const i = ++id;
    const timer = setTimeout(() => { pending.delete(i); fail(aboutThePage(`${method} got no answer in ${LIMIT / 1000} s: the page has stopped drawing`)); }, LIMIT);
    timer.unref();
    const done = (fn) => (value) => { clearTimeout(timer); fn(value); };
    pending.set(i, { method, ok: done(ok), fail: done(fail) });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const on = (method, fn) => { if (!listeners.has(method)) listeners.set(method, new Set()); listeners.get(method).add(fn); return () => listeners.get(method).delete(fn); };
  const once = (method) => new Promise((ok) => { const off = on(method, (params) => { off(); ok(params); }); });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  // Some shops and trackers never finish loading, so the load event has a limit. False when it did not come in time.
  const open = async (url, limit = 20000) => {
    const loaded = once('Page.loadEventFired');
    const { errorText } = await send('Page.navigate', { url });
    if (errorText) throw aboutThePage(`${url} did not open: ${errorText}${/REFUSED/.test(errorText) ? '. Is its server running (serve.mjs)?' : ''}`);
    let timer;
    const late = new Promise((done) => { timer = setTimeout(done, limit, false); });
    const inTime = await Promise.race([loaded.then(() => true), late]);
    clearTimeout(timer);
    // An error page has a picture too, and would pass for the site.
    const status = await evaluate("performance.getEntriesByType('navigation')[0]?.responseStatus ?? 0");
    if (status >= 400) throw aboutThePage(`${url} answered ${status}: there is no such page to look at`);
    return inTime;
  };
  // Chrome holds its profile until every child process has gone. Browser.close shuts them all down before the browser
  // exits, where killing the browser process leaves them to notice on their own; the retries cover the moment Windows
  // takes to release the files.
  const close = async () => {
    const running = ws.readyState === WebSocket.OPEN; // one that crashed is ending by itself
    ws.onclose = null;
    ws.close();
    if (running) {
      const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      const browser = new WebSocket(webSocketDebuggerUrl);
      await new Promise((ok, fail) => { browser.onopen = ok; browser.onerror = fail; });
      browser.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    }
    const late = setTimeout(() => chrome.kill(), 5000);
    await exited;
    clearTimeout(late);
    discard(profile);
  };
  return { send, on, once, open, evaluate, close };
}
