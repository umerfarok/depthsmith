#!/usr/bin/env node
// depthsmith headless screenshots and audit, for agents without a browser tool.
// Needs Node 22+ (built-in WebSocket) and Chrome, Edge or Chromium. Installs nothing.
//
// Usage: node shoot.mjs <url> [--widths 1440,375] [--height 900] [--at 0,0.5,#chapter:0.5 | sections | joins] [--out dir]
//                       [--wait 2500] [--settle 700] [--audit] [--content] [--reduced-motion] [--sample x,y,w,h] [--sheet]
//                       [--clip selector] [--styles selector]... [--no-3d] [--software]
//                       [--wheel px] [--clean] [--eval code] [--legible] [--walk] [--no-words]
//   --at              stops, comma separated. A number is a fraction of the page's scrollable height. #id:p is
//                     progress p through a pinned chapter: the section's top at the viewport top for 0, its
//                     bottom at the viewport bottom for 1 (the engine's default chapter). A section shorter than the
//                     screen goes from its bottom at the viewport bottom to its top at the viewport top. ^#id:p is the share p
//                     of the whole way from the top of the page to the end of that part. The word
//                     sections stops once at every part of the page, and three times in a long one. The word joins stops five
//                     times on the way from each part into the next, and writes them a row each to joins-w<width>-1.jpg and on:
//                     what comes through, and what is only cut off. Without --at, an
//                     address with ?p= (engine.js) is shot where the page itself scrolled to
//   --out             default .depthsmith/shots/<page>, one folder per page, so shooting a.html, b.html and
//                     c.html never overwrites each other
//   --widths          widths with commas, or whole screens: 1280x720,820x1180,375x667
//   --height          the height of every width that names none; without it 900 on desktop widths and 812 below 768
//   --settle          ms to wait after each scroll, once the scroll position has landed and 20 frames have
//                     drawn (default 700); raise it for pages that ease their progress toward the scroll
//   --audit           also runs scripts/audit.js in the page at each width. It prints the problems found, CLS and
//                     LCP, and writes the full report to audit-w<width>.json in --out. A problem there fails the run (exit 3),
//                     like the page's own. Each width loads with the
//                     cache off, so LCP is comparable across widths.
//   --content         scrolls the whole page once (so lazy sections render), runs scripts/content.js and writes
//                     content-w<width>.json to --out: the page's inventory for content-diff.mjs
//   --reduced-motion  emulates prefers-reduced-motion: reduce (file names end in -rm)
//   --wheel px        for a page that scrolls by its own script (many award sites): turns the mouse wheel instead, px in all
//                     for a stop of 1. 12000 suits most. Stops are page fractions only
//   --clean           hides cookie banners, newsletter pop-ups, dialogs and the shade behind them on somebody else's page
//                     before each shot. It only hides them: nothing is clicked, so nothing is agreed to
//   --eval code       runs an expression in the page at each width, before the shots, and prints what it returns: a
//                     control to test, a state to read. A promise is waited for. An object of { "hero.webp": <data URL> }
//                     is written to --out as files: the page's own stills (references/three.md)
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
//   --legible         measures the contrast of every line of words at every stop against what is really behind it: a scene, a
//                     photograph, a gradient. contrast.mjs knows the palette's pairs; this knows the page. A line under
//                     WCAG AA (4.5, or 3 when large) is a problem. Words a script is fading in or out are left out. Words inside
//                     a product frame (a class that starts with ui-, references/craft.md) wear the product's own colours: they
//                     are listed for the owner, and are no problem of this page
//   --walk            goes down the whole page a fifth of a screen at a time and writes walk-w<width>.jpg: its rhythm on one
//                     picture, 40 frames at most. A stretch of half a screen or more with nothing on it, or of a screen and
//                     a half where nothing changes, is a problem. So are two screens and more that show no picture, only words and
//                     lines. It prints a line for every part of the page: how much of its screens is picture, on which side, and
//                     the most words on one of them. Product frames (ui-) count as pictures. It says how much of the page the
//                     thread is on (references/concept.md): whatever holds it wears data-thread, and two and a half screens
//                     without it are a problem. With no --at, nothing else is shot
//   --no-words        hides every word and the header, so the picture has to say what trade this is (references/trade.md). File
//                     names end in -nowords. Words drawn into the scene stay
//   --software        draws on the processor instead of the GPU: slower, and the same on every machine
//   CHROME_PATH picks a browser.
// Console errors, uncaught exceptions, failed requests and, on a local page, console warnings (a shader's faults arrive as
// one) are printed at the end; any of them exits with 3. So does a run
// of three stops or more that all show the same picture: the page was still on its loader, so raise --wait.
// A local page that moves its own scroll while it is at rest is a problem: something above the reader changed its height.
// Web fonts are waited for (up to 10 s); one that never loads is a problem too, since the shots show its fallback. So is a stage of
// blocks/stage.js on the screen: up to 20 s for its warm-up, and a problem when it never ends.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aboutThePage, launch, sleep } from './chrome.mjs';
import { receipt, runFolder } from './folder.mjs';
import { compose } from './sheet.mjs';

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const url = args.find((a) => /^(https?|file):/.test(a));
if (!url) { console.error('Usage: node shoot.mjs <url> [--widths 1440,375] [--height px] [--at 0,0.5,#chapter:0.5 | sections | joins] [--out dir] [--wait ms] [--settle ms] [--audit] [--content] [--reduced-motion] [--sample x,y,w,h] [--sheet] [--clip selector] [--styles selector]... [--no-3d] [--legible] [--walk] [--no-words] [--clean] [--wheel px] [--eval code]'); process.exit(1); }
const widths = flag('widths', '1440,375').split(',').map((size) => {
  const [w, h] = size.split('x').map(Number);
  if (!(w > 0) || (size.includes('x') && !(h > 0))) { console.error(`--widths ${flag('widths')}: widths with commas, such as 1440,375, or whole screens, such as 1280x720,820x1180.`); process.exit(1); }
  return { w, h, name: `w${size}` };
});
// A stop is a page fraction ("0.5") or progress through a chapter ("#how:0.5").
const placed = !flag('at') && !args.includes('--walk') && new URL(url).searchParams.has('p');
const joins = flag('at') === 'joins', sections = joins || flag('at') === 'sections'; // both find their stops in the page
const stops = placed ? [{ label: 'placed', p: null }] : sections ? [] : (flag('at') ?? (args.includes('--walk') ? '' : '0')).split(',').filter(Boolean).map((token) => {
  const chapter = token.match(/^(\^?)#([\w-]+):([\d.]+)$/);
  if (chapter) return { label: `${chapter[2]}-${String(Math.round(chapter[3] * 100)).padStart(3, '0')}`, id: chapter[2], p: Number(chapter[3]), fromTop: Boolean(chapter[1]) };
  const p = Number(token);
  if (Number.isNaN(p)) throw new Error(`--at: "${token}" is neither a number nor #id:progress`);
  return { label: `p${String(Math.round(p * 100)).padStart(3, '0')}`, p };
});
if (args.includes('--no-words') && args.includes('--legible')) { console.error('--legible measures words; leave --no-words out.'); process.exit(1); }
const pageName = new URL(url).pathname.replace(/\.html?$/, '').split('/').filter(Boolean).slice(-2).join('-') || 'index';
const out = flag('out') ? resolve(flag('out')) : runFolder('shots', pageName);
const sampleBox = flag('sample') ? flag('sample').split(',').map(Number) : null;
if (sampleBox && (sampleBox.length !== 4 || sampleBox.some(Number.isNaN))) throw new Error('--sample needs x,y,w,h');
const wait = Number(flag('wait', 2500));
const settle = Number(flag('settle', 700));
const audit = args.includes('--audit');
const content = args.includes('--content');
const reducedMotion = args.includes('--reduced-motion');
const no3d = args.includes('--no-3d');
const software = args.includes('--software');
const noWords = args.includes('--no-words');
const variant = `${reducedMotion ? '-rm' : ''}${no3d ? '-no3d' : ''}${noWords ? '-nowords' : ''}`;
const sheet = args.includes('--sheet');
const wheel = Number(flag('wheel', 0));
const clean = args.includes('--clean');
const evalCode = flag('eval');
const legible = args.includes('--legible');
const walk = args.includes('--walk');
if (wheel && (sections || stops.some((s) => s.id))) { console.error('--wheel turns the wheel by page fractions; give --at numbers, not #id stops.'); process.exit(1); }
const clipSelector = flag('clip');
const styleSelectors = args.flatMap((a, i) => (a === '--styles' ? [args[i + 1]] : []));
if (clipSelector && flag('sample')) { console.error('--sample measures the viewport; leave --clip out when sampling.'); process.exit(1); }
const fixedHeight = flag('height') ? Number(flag('height')) : null;
for (const size of widths) size.h ??= fixedHeight ?? (size.w < 768 ? 812 : 900);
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
const sampleBoxes = sampleBox ? Object.fromEntries(widths.map(({ w, h, name }) => [name, pixelBox(sampleBox, w, h)])) : null;

const { send, on, open, evaluate, close } = await launch({ software, no3d });

// Everything the page complains about, tagged with the width it happened at.
const problems = [];
let currentWidth = null, stopped = Infinity;
const audited = {};
// On somebody else's page, their trackers' errors are not the page's: they are counted, and do not fail the run.
const host = new URL(url).hostname.replace(/^www\./, '');
const localPage = /^(localhost|127\.0\.0\.1|\[::1\]|)$|\.localhost$/.test(host);
let thirdParty = 0;
const foreign = (from) => {
  if (localPage || !/^https?:/.test(from ?? '')) return false;
  const h = new URL(from).hostname.replace(/^www\./, '');
  if (h === host || h.endsWith(`.${host}`)) return false;
  thirdParty++;
  return true;
};
// The first line says what it is; of a shader, the lines that say why come far below it.
const report = (kind, text) => {
  const [first, ...rest] = String(text).split('\n');
  problems.push([`[${currentWidth}] ${kind}: ${first.slice(0, 300)}`, ...rest.filter((l) => /^(ERROR|WARNING): \d+:/.test(l.trim())).slice(0, 4).map((l) => `    ${l.trim().slice(0, 300)}`)].join('\n'));
};
on('Runtime.consoleAPICalled', ({ type, args: a, stackTrace }) => {
  // On your own page a warning counts too: three.js reports a shader's faults as warnings.
  if ((type === 'error' || type === 'assert' || (localPage && type === 'warning')) && !foreign(stackTrace?.callFrames[0]?.url)) report(type === 'warning' ? 'console.warn' : 'console.error', a.map((x) => x.value ?? x.description ?? '').join(' '));
});
on('Runtime.exceptionThrown', ({ exceptionDetails: d }) => foreign(d.url ?? d.stackTrace?.callFrames[0]?.url) || report('exception', d.exception?.description || d.text));
// A missing favicon is the audit's business, not every quick test page's.
// Sixty frames of a film that is not there are one fault, not sixty lines.
const alike = new Map();
on('Log.entryAdded', ({ entry }) => {
  if (entry.level !== 'error' || /\/favicon\.ico$/.test(entry.url ?? '') || foreign(entry.url)) return;
  const kind = `${currentWidth} ${entry.text} ${entry.url?.replace(/[^/]*$/, '')}`, first = entry.url && alike.get(kind);
  if (first) { first.more++; return; }
  alike.set(kind, { at: problems.length, more: 0 });
  report(entry.source, `${entry.text}${entry.url ? ' ' + entry.url : ''}`);
});
// The page decodes the screenshot itself, so no image library is needed. From bytes, never through an <img>: a page's
// content policy may forbid data: images.
const decoded = (png) => `createImageBitmap(new Blob([Uint8Array.from(atob('${png}'), (c) => c.charCodeAt(0))], { type: 'image/png' }))`;
// Draw the box onto a canvas and take the median of each channel.
const medianOf = (png, [x, y, bw, bh]) => `(async () => {
  const img = await ${decoded(png)};
  const c = document.createElement('canvas');
  c.width = ${bw}; c.height = ${bh};
  const g = c.getContext('2d');
  g.drawImage(img, ${x}, ${y}, ${bw}, ${bh}, 0, 0, ${bw}, ${bh});
  const d = g.getImageData(0, 0, ${bw}, ${bh}).data;
  const ch = [[], [], []];
  for (let i = 0; i < d.length; i += 4) { ch[0].push(d[i]); ch[1].push(d[i + 1]); ch[2].push(d[i + 2]); }
  return '#' + ch.map((v) => v.sort((a, b) => a - b)[v.length >> 1].toString(16).padStart(2, '0')).join('');
})()`;

// --at sections: every part of the page once, where a link to it lands, and one longer than a screen and a half at its start, middle
// and end. The parts are the sections, wherever they lie, and whatever else stands in <main>.
const partStops = `(() => {
  const all = [...document.querySelectorAll('section, main > *, footer')].filter((e) => e.offsetHeight > 40 && e.checkVisibility());
  const whole = all.filter((e) => all.filter((o) => o !== e && e.contains(o)).length < 2);
  window.__parts = whole.filter((e) => !whole.some((o) => o !== e && o.contains(e)));
  return window.__parts.flatMap((e, part) => {
    const name = e.id || e.tagName.toLowerCase() + '-' + (part + 1);
    return e.offsetHeight < innerHeight ? [{ label: name, part, p: 1, lands: true }] : e.offsetHeight < innerHeight * 1.5 ? [{ label: name, part, p: 0, lands: true }]
      : [5, 50, 95].map((p) => ({ label: name + '-' + String(p).padStart(3, '0'), part, p: p / 100 }));
  });
})()`;

// --at joins: from each part into the next, in five steps: the next one's top edge low on the screen, and at last at its top.
const joinStops = `(() => { // none on a page of one part
  ${partStops};
  const name = (e, i) => e.id || e.tagName.toLowerCase() + '-' + (i + 1);
  return window.__parts.slice(1).flatMap((e, i) => [0.85, 0.62, 0.4, 0.2, 0.02].map((low, n) => ({ part: i + 1, low, label: 'join' + String(i + 1).padStart(2, '0') + '-' + (n + 1),
    says: 'join ' + (i + 1) + ', step ' + (n + 1) + ': ' + name(window.__parts[i], i) + ' to ' + name(e, i + 1) })));
})()`;

// The contact sheet is drawn by the browser too: each shot is scaled down to a JPEG as it is taken, and the
// sheet is composed on a blank page at the end.
const shrink = (png, scale) => `(async () => {
  const img = await ${decoded(png)};
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * ${scale}); c.height = Math.round(img.height * ${scale});
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
})()`;
const sheetCells = [];
const judged = new Set(), productWords = new Set(); // --legible: what was reported, and the product's own low contrasts

// --legible: the contrast of every line of words against what is really behind it, a scene included. The page is shot
// twice more, with its words painted loud and with them clear: where the two differ, the words can be seen, and the clear
// one shows what they stand on. A letter is read against what touches it, so only the pixels beside the letters count, and
// each line is judged by its worst stretch, about as wide as it is tall. A scroll script fades words through the style
// attribute: words part of the way through such a fade are left out. Two more things a reader would trip over: words that
// were on the screen and could not be seen at any stop, or ran off its side at every one, and words of one text lying across another's. Words that are
// aria-hidden and fainter than 1.5 are a texture, and are left out.
const wordsOn = `(() => {
  const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
  const seen = new Map();
  const opacity = (e) => { if (!e) return 1; if (!seen.has(e)) seen.set(e, getComputedStyle(e).opacity * opacity(e.parentElement)); return seen.get(e); };
  const fading = (e) => !!e && ((e.style?.opacity !== '' && e.style.opacity > 0 && e.style.opacity < 1) || fading(e.parentElement));
  // A line counts only where nothing opaque is over it. A bar that stays on the screen counts as opaque if it paints anything,
  // a fade included: the words under it are on their way out.
  const paints = (e, part) => { const s = getComputedStyle(e, part); return (!part || s.content !== 'none') && (s.backgroundImage !== 'none' || rgba(s.backgroundColor)[3] > 127 || s.backdropFilter !== 'none'); };
  const bar = (e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position) && e.offsetHeight < innerHeight / 4 && [null, '::before', '::after'].some((part) => paints(e, part));
  const bars = (e) => !!e && (bar(e) || (getComputedStyle(e).position === 'fixed' && e.offsetHeight < innerHeight / 4) || bars(e.parentElement));
  const covered = (e, x, y) => {
    for (const over of document.elementsFromPoint(x, y)) {
      if (over.contains(e) || e.contains(over)) return false;
      if (bar(over)) return true;
      if (rgba(getComputedStyle(over).backgroundColor)[3] > 127) return true;
    }
    return false;
  };
  // What an ancestor cuts off is not there to be read (a closed answer, a line below its mask). A cut of another shape than a
  // box cannot be told from here, so nothing is said of words under one.
  const cuts = new Map([[null, { box: [0, 0, innerWidth, innerHeight], sure: true }]]);
  const cut = (e) => {
    if (e === document.body || e === document.documentElement) return cuts.get(null);
    if (!cuts.has(e)) {
      const s = getComputedStyle(e), { box: [l, t, r, b], sure } = cut(e.parentElement), own = e.getBoundingClientRect();
      const x = s.overflowX !== 'visible', y = s.overflowY !== 'visible';
      cuts.set(e, { sure: sure && s.clipPath === 'none' && s.clip === 'auto' && s.maskImage === 'none',
        box: [x ? Math.max(l, own.left) : l, y ? Math.max(t, own.top) : t, x ? Math.min(r, own.right) : r, y ? Math.min(b, own.bottom) : b] });
    }
    return cuts.get(e);
  };
  // Letters and words set in elements of their own are still one text, and may lean on each other: a tilted headline, a split one.
  const textOf = (e) => {
    const block = e.closest('h1, h2, h3, h4, h5, h6, p');
    if (block) return block;
    while (e.parentElement && (getComputedStyle(e).display.startsWith('inline') || e.textContent.trim().length < 3)) e = e.parentElement;
    return e;
  };
  const owners = [], texts = [], lines = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement;
    if (!n.data.trim() || e.closest('script, style, noscript, template, :disabled, [aria-disabled="true"]')) continue;
    const s = getComputedStyle(e), size = parseFloat(s.fontSize);
    // checkVisibility() alone says yes to a word of a drawing whose group is switched off.
    if (s.visibility !== 'visible' || !e.checkVisibility() || !e.getClientRects().length || !opacity(e) || fading(e)) continue;
    const [r, gr, b, a] = rgba(e instanceof SVGElement ? s.fill : s.webkitTextFillColor);
    if (!a) continue;
    if (!owners.includes(e)) owners.push(e);
    const block = textOf(e);
    if (!texts.includes(block)) texts.push(block);
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const box of range.getClientRects()) {
      const { box: [left, top, right, bottom], sure } = cut(e);
      const x = Math.max(left, box.left), w = Math.min(right, box.right) - x;
      let y = Math.max(top, box.top), end = Math.min(bottom, box.bottom);
      const whole = sure && w > box.width - 1 && end - y > box.height - 1;
      while (y < end && covered(e, x + w / 2, y + 1)) y += 2;
      while (end > y && covered(e, x + w / 2, end - 1)) end -= 2;
      const h = end - y;
      // A line the edge or the menu has cut to less than its better half is on its way in or out: nobody reads it there.
      if (w > 4 && h > box.height * 0.6) lines.push({ of: owners.indexOf(e), block: texts.indexOf(block), hidden: !!e.closest('[aria-hidden="true"]'), whole: whole && h > box.height - 1, off: box.left < -2 || box.right > innerWidth + 2, still: !bars(e), product: !!e.closest('[class^="ui-"], [class*=" ui-"]'), text: n.data.trim().replace(/\\s+/g, ' ').slice(0, 40), x, y, w, h, ink: [r, gr, b], alpha: a / 255 * opacity(e), needs: size >= 24 || (size >= 18.66 && s.fontWeight >= 700) ? 3 : 4.5 });
    }
  }
  return lines;
})()`;
const paintWords = (fill) => `(() => {
  const s = document.getElementById('depthsmith-words') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'depthsmith-words' }));
  s.textContent = '*, *::before, *::after { -webkit-text-fill-color: ${fill} !important; text-decoration-color: ${fill} !important; transition: none !important } svg text, svg tspan { fill: ${fill} !important }';
  return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))));
})()`;
const judgeWords = (loud, clear, lines) => `(async () => {
  const pixels = async (img) => { const g = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g; };
  const [loud, clear] = [await pixels(await ${decoded(loud)}), await pixels(await ${decoded(clear)})];
  const light = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const luminance = (r, g, b) => 0.2126 * light(r) + 0.7152 * light(g) + 0.0722 * light(b);
  const lines = ${JSON.stringify(lines)}, low = [], seen = [], unseen = [], crossed = [], fits = [], cut = [];
  for (const l of lines) {
    // A page a little wider than the screen has a taller window than the picture shows.
    l.w = Math.min(l.w, loud.canvas.width - l.x);
    l.h = Math.min(l.h, loud.canvas.height - l.y);
    if (l.w < 4 || l.h < 4) continue;
    const step = Math.max(24, l.h);
    // Words of another element crossing this line (a heading passing under the header) are not this line's letters.
    const others = lines.filter((o) => o.of !== l.of && o.x < l.x + l.w && o.x + o.w > l.x && o.y < l.y + l.h && o.y + o.h > l.y);
    let worst = Infinity, letters = 0;
    for (let x = l.x; x < l.x + l.w - 4; x += step) {
      const box = [Math.round(x), Math.round(l.y), Math.max(1, Math.round(Math.min(step, l.x + l.w - x))), Math.max(1, Math.round(l.h))];
      const on = loud.getImageData(...box).data, off = clear.getImageData(...box).data, ratios = [];
      const wide = box[2], letter = Array.from({ length: off.length / 4 }, (_, k) => [0, 1, 2].reduce((d, c) => d + Math.abs(on[k * 4 + c] - off[k * 4 + c]), 0) > 60);
      letters += letter.filter(Boolean).length;
      const beside = (k) => [1, 2, 3].some((d) => (k % wide >= d && letter[k - d]) || (k % wide + d < wide && letter[k + d]) || letter[k - d * wide] || letter[k + d * wide]);
      for (let i = 0; i < off.length; i += 4) {
        if (letter[i / 4] || !beside(i / 4)) continue;
        const px = box[0] + (i / 4) % wide, py = box[1] + Math.floor(i / 4 / wide);
        if (others.some((o) => px >= o.x - 3 && px < o.x + o.w + 3 && py >= o.y - 3 && py < o.y + o.h + 3)) continue;
        const under = luminance(off[i], off[i + 1], off[i + 2]);
        const word = luminance(...l.ink.map((v, c) => v * l.alpha + off[i + c] * (1 - l.alpha)));
        ratios.push((Math.max(under, word) + 0.05) / (Math.min(under, word) + 0.05));
      }
      if (ratios.length < 12) continue; // no letter here, or something covers it
      worst = Math.min(worst, ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.15)]);
    }
    l.texture = l.hidden && (worst < 1.5 || worst === Infinity); // kept from a screen reader and barely there: a pattern made of words
    if (worst < l.needs && !l.texture) low.push({ product: l.product, text: '"' + l.text + '" ' + worst.toFixed(1) + ' (needs ' + l.needs + ')' });
    l.letters = letters;
    if (letters > 12 && !l.hidden) (l.off ? cut : fits).push(l.text);
    if (letters > 12) seen.push(l.text); else if (l.whole && /\\p{L}{3}/u.test(l.text)) unseen.push(l.text);
  }
  // The box of a line is taller than its letters, so only the middle of it counts.
  const core = (l) => ({ x: l.x, r: l.x + l.w, y: l.y + l.h * 0.28, b: l.y + l.h * 0.78 });
  lines.forEach((a, i) => lines.slice(i + 1).forEach((b) => {
    if (a.block === b.block || a.text === b.text || !a.still || !b.still || !(a.letters > 12) || !(b.letters > 12) || a.texture || b.texture) return;
    const [p, q] = [core(a), core(b)];
    if (Math.min(p.r, q.r) - Math.max(p.x, q.x) > 6 && Math.min(p.b, q.b) - Math.max(p.y, q.y) > 3) crossed.push('"' + a.text + '" and "' + b.text + '" lie across each other');
  }));
  return { low, seen, unseen, crossed, fits, cut };
})()`;
// A shot as 32 by 20 grey levels, to tell whether two stops show the same picture.
const thumb = (png) => `(async () => {
  const img = await ${decoded(png)};
  const c = document.createElement('canvas');
  c.width = 32; c.height = 20;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 32, 20);
  const d = g.getImageData(0, 0, 32, 20).data;
  return Array.from({ length: 640 }, (_, i) => Math.round((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3));
})()`;
// Counted in parts of the picture: a few words on a plain page change little in all, and a loader's own wheel turns in a part or two.
const same = (a, b) => a.filter((v, i) => Math.abs(v - b[i]) >= 6).length < 5;

// --walk: the page in steps of a fifth of a screen. A frame is empty when no two neighbouring parts of it differ (a plain
// ground, a gradient, a vignette), below the 80px a header takes; it stands still when no part of it changed.
const strips = [];
const nothingOn = (t) => t.every((v, i) => i < 64 || ((i % 32 === 31 || Math.abs(v - t[i + 1]) < 6) && (i + 32 >= t.length || Math.abs(v - t[i + 32]) < 6)));
const unchanged = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 6);
// What a screen shows once its words are gone: the parts of it, a fortieth of its width each, that have something in them, and
// how far they lie to the left or the right. A line or the edge of a card is a part or two; a photograph, a scene, a drawing fills many.
const pictureOn = (png, header) => `(async () => {
  const img = await ${decoded(png)};
  const c = document.createElement('canvas');
  const w = c.width = 320, h = c.height = Math.round(320 * img.height / img.width), step = 8;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, frames = [...document.querySelectorAll('[class^="ui-"], [class*=" ui-"]')].map((e) => e.getBoundingClientRect());
  let all = 0, full = 0, left = 0;
  for (let y = Math.ceil(${header} * h / innerHeight / step) * step; y + step <= h; y += step) for (let x = 0; x + step <= w; x += step) {
    const v = [];
    for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) { const k = ((y + j) * w + x + i) * 4; v.push(d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11); }
    // Something in every quarter of the part: a line crosses it, a picture fills it.
    const quarters = [0, 1, 2, 3].map((q) => { const part = v.filter((_, n) => (n % step < step / 2 ? 0 : 1) + (n < v.length / 2 ? 0 : 2) === q); return Math.max(...part) - Math.min(...part); });
    const px = (x + step / 2) / w * innerWidth, py = (y + step / 2) / h * innerHeight;
    all++;
    if (quarters.filter((q) => q > 2.5).length > 2 || frames.some((r) => px > r.left && px < r.right && py > r.top && py < r.bottom)) { full++; if (x + step / 2 < w / 2) left++; }
  }
  return { share: full / all, left: full ? left / full : 0.5 };
})()`;
// The words somebody could read on this screen, those in a product frame left out.
const wordsHere = `(() => {
  let n = 0;
  const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange(), known = new Map();
  const shows = (e) => { if (!e) return 1; if (!known.has(e)) known.set(e, getComputedStyle(e).opacity * shows(e.parentElement)); return known.get(e); };
  for (let t; (t = all.nextNode());) {
    const e = t.parentElement;
    if (!t.data.trim() || e.closest('script, style, noscript, header, [class^="ui-"], [class*=" ui-"]') || !e.checkVisibility({ visibilityProperty: true }) || shows(e) < 0.3) continue;
    range.selectNodeContents(t);
    const r = range.getBoundingClientRect();
    if (e.offsetWidth === 1 && e.offsetHeight === 1) continue; // for a screen reader alone
    if (r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0) n += t.data.trim().split(/\\s+/).length;
  }
  return n;
})()`;
// Is whatever carries the thread on this screen? null when nothing on the page wears data-thread.
const threadHere = `(() => {
  const all = [...document.querySelectorAll('[data-thread]')];
  return all.length ? all.some((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > 40 && Math.min(r.right, innerWidth) - Math.max(r.left, 0) > 20; }) : null;
})()`;
const thread = {};
const walkDown = async (w, h, size) => {
  await evaluate(typeReady);
  await evaluate(partStops);
  const screens = await evaluate('document.documentElement.scrollHeight / innerHeight') - 1;
  const steps = Math.max(1, Math.ceil(screens * 5)), every = Math.ceil(steps / 39), cells = [], frames = [];
  for (let i = 0; i <= steps; i++) {
    const y = await evaluate(`(async () => { scrollTo({ top: ${i / steps} * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); return scrollY; })()`);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: 0, y, width: w, height: h, scale: (w < 768 ? 110 : 226) / w } });
    const at = `p${(i / steps).toFixed(3)}`;
    frames.push({ at, t: await evaluate(thumb(data)), thread: await evaluate(threadHere), section: await evaluate(`(() => { const n = window.__parts.findIndex((e) => { const b = e.getBoundingClientRect(); return b.top <= innerHeight / 2 && b.bottom > innerHeight / 2; }), e = window.__parts[n]; return e ? e.id ? '#' + e.id : e.tagName.toLowerCase() + ' ' + (n + 1) : ''; })()`) });
    if (i % every === 0 || i === steps) cells.push({ w, name: at, src: `data:image/jpeg;base64,${data}` });
    // Twice a screen is often enough to see where the pictures are.
    if (i % 2 === 0 || i === steps) {
      const frame = frames.at(-1);
      frame.words = await evaluate(wordsHere);
      await evaluate(paintWords('transparent'));
      const bare = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y, width: w, height: h, scale: 320 / w } });
      await evaluate(`document.getElementById('depthsmith-words').remove()`);
      Object.assign(frame, await evaluate(pictureOn(bare.data, 80)));
    } else Object.assign(frames.at(-1), { share: frames.at(-2).share, left: frames.at(-2).left, words: 0 });
  }
  const parts = [...Map.groupBy(frames, (f) => f.section)].filter(([name]) => name);
  if (parts.length) console.log(`the parts of the page at ${size}: how much of the screen is picture, where it lies, the most words on one screen`);
  for (const [name, own] of parts) {
    const share = own.reduce((sum, f) => sum + f.share, 0) / own.length, left = own.reduce((sum, f) => sum + f.left, 0) / own.length;
    const words = Math.max(...own.map((f) => f.words));
    console.log(`  ${name.padEnd(18)} ${String(Math.round(share * 100)).padStart(3)}% ${share < 0.1 ? 'none ' : share > 0.6 ? 'all  ' : left > 0.62 ? 'left ' : left < 0.38 ? 'right' : 'both '} ${String(words).padStart(3)} words${words > 120 && !name.startsWith('footer') ? ': is that still one thing?' : ''}`);
  }
  const stretches = (test, least, what) => {
    for (let from = 0; from < frames.length;) {
      let to = from;
      while (to < frames.length && test(frames[to], frames[from])) to++;
      const long = (to - from - 1) * screens / steps, within = [...new Set(frames.slice(from, to).map((f) => f.section))].filter(Boolean).join(', ');
      if (long >= least) report('pace', `${what} for ${long.toFixed(1)} screens, from ${frames[from].at} to ${frames[to - 1].at}${within ? ` in ${within}` : ''}`);
      from = Math.max(to, from + 1);
    }
  };
  stretches((f) => nothingOn(f.t), 0.5, 'nothing is on the screen');
  stretches((f, first) => !nothingOn(first.t) && unchanged(f.t, first.t), 1.5, 'scrolling changes nothing');
  stretches((f) => f.share < 0.1, 1.2, 'words and lines, and no picture,');
  if (frames.some((f) => f.thread !== null)) {
    const on = Math.round(100 * frames.filter((f) => f.thread).length / frames.length);
    console.log(`the thread at ${size}: on ${on}% of the way down`);
    thread[size] = on;
    stretches((f) => f.thread !== true, 2.5, 'the thread is gone');
  } else if (localPage) console.log(`the thread at ${size}: nothing on the page wears data-thread, so nobody can say where it goes`);
  strips.push({ size, cells });
};

// The visible part of the first matching element that is on screen, in page coordinates for the screenshot clip.
const clipBox = (selector) => `(() => {
  const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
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
// Words that a style sheet brings in one after the other are read once they have come. What never ends, or follows the scroll, is not waited for.
const entrancesDone = `Promise.race([new Promise((r) => setTimeout(r, 3000)), Promise.all(document.getAnimations()
  .filter((a) => a.playState === 'running' && a.timeline === document.timeline && Number.isFinite(a.effect?.getComputedTiming().endTime))
  .map((a) => a.finished.catch(() => {})))]).then(() => {})`;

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
// The same for the 3D: a stage in the picture that is still compiling shows its poster, or nothing. Returns how many never came.
const stageReady = `(async () => {
  const late = () => [...document.querySelectorAll('canvas[data-stage="warming"]')].filter((c) => {
    const b = c.getBoundingClientRect();
    return b.width && b.height && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
  }).length;
  for (let i = 0; i < 200 && late(); i++) await new Promise((r) => setTimeout(r, 100));
  return late();
})()`;
const popups = `(() => {
  const name = (e) => [e.id, e.className?.baseVal ?? e.className, e.getAttribute('aria-label'), e.getAttribute('title')].join(' ');
  const vendor = /onetrust|cookiebot|usercentrics|didomi|truste|cookieyes|cky-|termly|klaviyo|iubenda|osano|privy-/i;
  const popup = /cookie|consent|gdpr|newsletter|pop-?up|modal|subscribe|privacy/i;
  // One in a shadow tree has a name that says nothing. It asks about cookies, and has something to press.
  const asks = (e) => e.shadowRoot && /cookie/i.test(e.shadowRoot.textContent) && e.shadowRoot.querySelector('button, a, [role="button"]');
  let hidden = 0;
  for (const e of document.querySelectorAll('body *')) {
    const n = name(e);
    const floats = () => /fixed|sticky/.test(getComputedStyle(e).position);
    if (!(vendor.test(n) || asks(e) || (e.matches('dialog[open], [role="dialog"], [aria-modal="true"]')) || (popup.test(n) && floats())) || e.querySelector('main, h1')) continue;
    e.style.setProperty('display', 'none', 'important');
    hidden++;
  }
  // The shade a dialog leaves behind: fixed, as large as the screen, see-through, one flat colour, and nothing left in it.
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if (s.position !== 'fixed' || s.display === 'none' || s.backgroundImage !== 'none' || e.offsetWidth < innerWidth || e.offsetHeight < innerHeight * 0.95) continue;
    const alpha = Number(s.backgroundColor.match(/^rgba\\(.*,\\s*([\\d.]+)\\)$/)?.[1] ?? 1) * s.opacity;
    if (!((alpha > 0 && alpha < 0.95) || s.backdropFilter !== 'none') || e.innerText.trim() || e.matches('canvas, img, video, iframe') || [...e.querySelectorAll('canvas, img, video, svg, iframe')].some((m) => m.getClientRects().length)) continue;
    e.style.setProperty('display', 'none', 'important');
    hidden++;
  }
  if (hidden) for (const e of [document.documentElement, document.body]) e.style.setProperty('overflow', 'visible', 'important');
  return hidden;
})()`;
let turned = 0;
const turnWheel = async (to, w, h) => {
  while (Math.abs(to - turned) > 1) {
    const deltaY = Math.max(-120, Math.min(120, to - turned));
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: w / 2, y: h / 2, deltaX: 0, deltaY });
    turned += deltaY;
    await sleep(16);
  }
};
mkdirSync(out, { recursive: true });
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
if (audit) { await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); }
if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

try {
  for (const { w, h, name: size } of widths) {
    currentWidth = size;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
    if (!await open(url)) console.log('The page never finished loading (20 s): shot as it stood then.');
    await sleep(wait);
    // Audit the fresh load, before any scrolling: LCP and layout shift describe what a visitor gets on arrival.
    if (audit) {
      const report = await evaluate(auditSource);
      const file = join(out, `audit-${size}.json`);
      writeFileSync(file, JSON.stringify(report, null, 2));
      const lcp = report.lcp && typeof report.lcp === 'object' ? `${report.lcp.ms}ms on ${report.lcp.element}` : report.lcp;
      console.log(`audit ${size}: ${report.problems.length} problem(s), CLS ${report.cls}, LCP ${lcp}. Full report: ${file}`);
      for (const p of report.problems) console.log(`  - ${p}`);
      audited[size] = report.problems.length;
    }
    if (content) {
      // Walk the page a viewport at a time so sections that render on scroll are in the DOM, then come back.
      await evaluate(`(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 150));
        }
        scrollTo({ top: 0, behavior: 'instant' });
        // A number that counts up is read when it has arrived: the words have to stay the same for half a second.
        for (let last = null, same = 0, tries = 0; same < 2 && tries < 20; tries++) {
          const now = document.body.innerText;
          same = now === last ? same + 1 : 0;
          last = now;
          await new Promise((r) => setTimeout(r, 250));
        }
      })()`);
      const file = join(out, `content-${size}.json`);
      writeFileSync(file, JSON.stringify(await evaluate(contentSource), null, 2));
      console.log(file);
    }
    if (styleSelectors.length) console.log(`styles ${size}:\n${await evaluate(stylesOf(styleSelectors))}`);
    if (evalCode) {
      const value = await evaluate(evalCode);
      const files = value && typeof value === 'object' ? Object.entries(value).filter(([, v]) => /^data:[\w/+.-]+;base64,/.test(v)) : [];
      for (const [name, data] of files) {
        const file = join(out, basename(name));
        writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
        console.log(file);
      }
      if (!files.length) console.log(`eval ${size}: ${JSON.stringify(value)}`);
    }
    turned = 0;
    if (clean) await evaluate(popups); // an open one often locks the scroll
    if (!wheel && stops.some((s) => s.p > 0) && await evaluate('document.documentElement.scrollHeight - innerHeight < 2')) {
      report('stuck', 'the document does not scroll: the page is still loading (raise --wait), scrolls by its own script (--wheel 12000), or is a robot check (leave it, and take another site)');
    }
    if (noWords) await evaluate(`(document.head.append(Object.assign(document.createElement('style'), { textContent: '*, *::before, *::after { -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important } svg text { fill: transparent !important } header, [role=banner] { visibility: hidden !important }' })),
      document.querySelectorAll('body *').forEach((e) => { if (getComputedStyle(e).backgroundClip === 'text') e.style.setProperty('background-image', 'none', 'important'); }), true)`);
    if (walk) await walkDown(w, h, size);
    const seen = [];
    const lateType = new Set();
    let stagesCome = true;
    // --legible: the words that were seen, and where the others should have been; those that were whole, and where the others were cut
    const legibleWords = new Set(), hidden = new Map(), wholeWords = new Set(), cutWords = new Map();
    const here = sections ? await evaluate(joins ? joinStops : partStops) : stops;
    if (sections && !joins && !here.length) throw aboutThePage('--at sections: the page has no <section>, no <footer> and nothing in <main>');
    if (joins && !here.length) console.log('--at joins: the page has only one part, and no passage from one to another');
    stopped = Math.min(stopped, here.length);
    for (const stop of here) {
      const top = stop.id || sections
        ? `(() => { const el = ${sections ? `window.__parts[${stop.part}]` : `document.getElementById(${JSON.stringify(stop.id)})`};
             if (!el) throw new Error('--at: no element with id "${stop.id}"');
             if (${stop.low !== undefined}) return el.getBoundingClientRect().top + scrollY - ${stop.low ?? 0} * innerHeight;
             if (${stop.fromTop ?? false}) return ${stop.p} * Math.max(0, el.getBoundingClientRect().bottom + scrollY - innerHeight);
             const room = el.offsetHeight - innerHeight;
             const kept = ${sections} ? (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) : 0;
             return el.getBoundingClientRect().top + scrollY + (room < 0 ? 1 - ${stop.p} : ${stop.p}) * room - (${stop.lands ?? false} ? kept : 0); })()`
        : `${stop.p} * (document.documentElement.scrollHeight - innerHeight)`;
      let landed = null;
      if (wheel) await turnWheel(stop.p * wheel, w, h);
      else if (stop.p !== null) landed = await evaluate(settleScroll(top));
      if (clean) await evaluate(popups);
      for (const name of await evaluate(typeReady)) lateType.add(name);
      if (stagesCome && await evaluate(stageReady)) {
        stagesCome = false; // said once, and not waited for at every stop
        report('stage', `${stop.label}: the 3D on the screen has not started after 20 s: its model did not arrive, or warm() was never called or failed`);
      }
      await sleep(settle);
      await evaluate(entrancesDone);
      const moved = localPage && landed !== null ? await evaluate('scrollY') - landed : 0;
      if (Math.abs(moved) > 2) report('scroll', `${stop.label}: the page moved its own scroll by ${Math.round(moved)}px while nobody touched it`);
      if (clipSelector && !(await evaluate(`Boolean(document.querySelector(${JSON.stringify(clipSelector)}))`))) throw aboutThePage(`--clip: nothing on the page matches ${clipSelector}`);
      const clip = clipSelector ? await evaluate(clipBox(clipSelector)) : null;
      if (clipSelector && !clip) { console.log(`--clip ${clipSelector} is off screen at ${size} ${stop.label}; skipped`); continue; }
      const { data } = await send('Page.captureScreenshot', clip ? { format: 'png', clip } : { format: 'png' });
      if (legible) {
        const lines = await evaluate(wordsOn);
        const shots = [];
        for (const fill of ['#f0f', 'transparent']) {
          await evaluate(paintWords(fill));
          shots.push((await send('Page.captureScreenshot', { format: 'png' })).data);
        }
        await evaluate(`document.getElementById('depthsmith-words').remove()`);
        const read = await evaluate(judgeWords(...shots, lines));
        read.seen.forEach((text) => legibleWords.add(text));
        read.unseen.forEach((text) => hidden.set(text, hidden.get(text) ?? stop.label));
        read.fits.forEach((text) => wholeWords.add(text));
        read.cut.forEach((text) => cutWords.set(text, cutWords.get(text) ?? stop.label));
        for (const text of read.crossed) report('words', `${stop.label}: ${text}`);
        for (const { product, text } of read.low) {
          if (product) productWords.add(text);
          else if (!judged.has(`${size} ${stop.label} ${text}`)) { judged.add(`${size} ${stop.label} ${text}`); report('contrast', `${stop.label}: ${text}`); }
        }
      }
      const file = join(out, `${size}-${stop.label}${clip ? '-clip' : ''}${variant}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
      if (here.length > 2) seen.push(await evaluate(thumb(data)));
      if (sampleBoxes) console.log(`  median of ${sampleBoxes[size].join(',')}: ${await evaluate(medianOf(data, sampleBoxes[size]))}`);
      const scale = clip ? Math.min(1, 640 / clip.width) : joins ? 372 / w : w < 768 ? 0.5 : 1 / 3; // five to a row for a join
      if (sheet || joins) sheetCells.push({ w, size, name: stop.says ?? `${size} ${stop.label}`, src: await evaluate(shrink(data, scale)) });
    }
    for (const [text, at] of hidden) if (!legibleWords.has(text)) report('words', `${at}: "${text}" is on the screen and cannot be seen: something lies over it`);
    for (const [text, at] of cutWords) if (!wholeWords.has(text)) report('words', `${at}: "${text}" runs off the side of the screen, at this and every other stop`);
    if (lateType.size) report('type', `never loaded, so the shots show a fallback face: ${[...lateType].join(', ')}`);
    // A page that never left its loader, or scrolls by its own script, gives the same picture at every stop.
    if (seen.length > 2 && seen.every((s) => same(s, seen[0]))) {
      report('stuck', `all ${seen.length} shots show the same picture. The page is still loading (raise --wait), scrolls by its own script (--wheel 12000), or is a robot check (leave it, and take another site)`);
    }
  }
  if (sheet || walk || joins) await open('about:blank');
  for (const strip of strips) {
    const file = join(out, `walk-${strip.size}${variant}.jpg`);
    writeFileSync(file, Buffer.from((await evaluate(compose(strip.cells, url))).split(',')[1], 'base64'));
    console.log(file);
  }
  if (joins) for (const { name: size } of widths) {
    const own = sheetCells.filter((c) => c.size === size);
    for (let from = 0; from < own.length; from += 25) {
      const file = join(out, `joins-${size}-${from / 25 + 1}${variant}.jpg`);
      writeFileSync(file, Buffer.from((await evaluate(compose(own.slice(from, from + 25), `${url}: each row goes from one part of the page into the next`))).split(',')[1], 'base64'));
      console.log(file);
    }
  } else if (sheet) {
    const title = `${url}${reducedMotion ? ' (reduced motion)' : ''}${no3d ? ' (no WebGL)' : ''}`;
    const jpeg = await evaluate(compose(sheetCells, title));
    const file = join(out, `sheet${variant}.jpg`);
    writeFileSync(file, Buffer.from(jpeg.split(',')[1], 'base64'));
    console.log(file);
  }
} finally {
  await close();
}
for (const { at, more } of alike.values()) if (more) problems[at] += `, and ${more} more from the same folder`;
if (problems.length) {
  console.error(`\n${problems.length} page problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 3;
} else if (Object.values(audited).some(Boolean)) {
  console.error(`\nThe audit found ${Object.values(audited).reduce((a, b) => a + b)} problem(s), listed above.`);
  process.exitCode = 3;
} else {
  console.log(`\nNo console errors, exceptions or failed requests${legible ? ', and every line of words is legible' : ''}.`);
}
if (productWords.size) console.log(`In the product's own frames, as the product itself has it: ${[...productWords].join('; ')}`);
if (thirdParty) console.log(`${thirdParty} error(s) from other companies' scripts on this page, not counted.`);
// By screen: a run of two that fails on the phone alone says so. How many stops it made says what "every line is legible" is worth.
if (localPage) {
  const found = Object.fromEntries(widths.map(({ name }) => [name, problems.filter((p) => p.startsWith(`[${name}]`)).length + (audited[name] ?? 0)]));
  receipt('shoot', !process.exitCode, { url, problems: found, sections: sections && !joins, stops: stopped, legible, audit, content, walk, reducedMotion, no3d, noWords, ...(walk && { thread }) });
}
