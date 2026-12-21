// What the page does. Everything on the canvas is posed from `state`; everything in `state` comes from the scroll or a control.
import { createEngine, clamp, lerp, range, ease, damp } from '../../templates/blocks/engine.js';
import { createTheme } from '../../templates/blocks/theme.js';
import { LOADS, kg, QUEUE, clock, DAY, PRICE } from './data.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const engine = createEngine(), theme = createTheme();
const EM = 60;                                             // the ticket is laid out at 60 px to the metre, then scaled
const state = { load: 'stone', bridges: 2, kiosk: false, off: 0, still: engine.reduced, dt: 0, moving: false };
const els = { opening: $('opening'), worldPin: $('world-pin'), lanes: $('lanes'), roadBefore: $('road-before'), roadAfter: $('road-after'), driver: $('driver'), bay: $('d-bay'), nightPin: $('night-pin'), track: $('n-track'), yard: $('yard'), plate: $('plate') };
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const phone = () => innerWidth < 768;
const smooth = 0.14;

// ---------- 1. the opening and the sum ----------
const boards = $('boards'), sheets = $('sheets'), print = $('print'), words = $('hero-words'), heroReading = $('hero-reading');
const bayOf = (id) => { let e = $(id), x = e.offsetWidth / 2, y = e.offsetHeight / 2; while (e !== sheets) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x / EM, z: y / EM }; };
let plan1 = null;
function measureWorld() {
  const w = root.clientWidth, h = els.worldPin.clientHeight, head = 60, small = phone(), tall = !small && h > w;      // tall: a tablet held upright
  const bays = ['bay-gross', 'bay-tare', 'bay-net'].map(bayOf);
  const sheet = { w: sheets.offsetWidth / EM, h: sheets.offsetHeight / EM };
  const end = words.offsetTop + words.offsetHeight, gut = parseFloat(getComputedStyle(words).paddingLeft);
  // The opening: the nose of the lorry stops short of the reading, the deck lies just under the words.
  const room = h - end - (small ? 24 + 82 + 130 + 14 : tall ? 34 + 24 + heroReading.offsetHeight + 40 : 116);
  const ppm = small ? clamp(room / 3.6, 46, 62) : clamp(room / 3.6, 46, tall ? w / 9.4 : w / 13.7);
  const mid = end + (small ? 24 : 34) + 1.8 * ppm;
  const nose = small ? w - 20 : tall ? w - gut - 34 : w - heroReading.offsetWidth - gut - 40;
  const hero = { ppm, x: bays[0].x + 7.2 - (nose - w / 2) / ppm, z: bays[0].z - (mid - h / 2) / ppm };
  const under = mid + 1.8 * ppm;
  boards.style.top = small ? `${under + 8}px` : tall ? `${under + 30}px` : '';
  Object.assign($('hero-flat').style, { left: `${nose - 7.2 * ppm}px`, top: `${mid}px`, width: `${15.4 * ppm}px` });
  heroReading.style.top = small ? `${under + 88}px` : tall ? `${under + 24}px` : `${mid - heroReading.offsetHeight / 2}px`;
  // On a small screen the opening can be taller than the screen: then the lorry scrolls with it, before the camera rises
  const over = small ? Math.max(0, under + 88 + heroReading.offsetHeight + 12 - h) : 0, travel = $('weigh').offsetHeight - h;
  // The sum: all three rows between the header and the foot of the screen
  const last = $('row-net'), foot = (last.offsetTop + last.offsetHeight) / EM;
  const sp = small ? w / sheet.w : Math.min(w / 31.8, (h - head - 24) / (foot + 0.3)), sum = { ppm: sp, x: sheet.w / 2, z: small ? Math.max(0.2, 0) + (h / 2 - head) / sp : (h / 2 - head) / sp + 0.4 };
  // The whole set of three, on the yard
  const narrow = !small && w < 1100;                         // the words about the copies stand under the set, not beside it
  const tp = narrow ? Math.min((w - gut * 2) / (sheet.w + 3.4), (h - head - 200) / (sheet.h + 4.6)) : small ? Math.min((w - 34) / sheet.w, (h - 186 - 66) / (sheet.h - 3.1)) : Math.min((h - head - 40) / (sheet.h + 4.6), (w - gut * 2 - 330) / (sheet.w + 3.4));
  const whole = small ? { ppm: tp, x: sheet.w / 2, z: sheet.h + 1.9 - (h - 186 - h / 2) / tp } : narrow ? { ppm: tp, x: sheet.w / 2, z: sheet.h / 2 + (h / 2 - head - (h - head - 170) / 2) / tp } : { ppm: tp, x: sheet.w + 1.7 - (w - gut - w / 2) / tp, z: sheet.h / 2 - 30 / tp };
  const cell = { x: 0, w: rowNet.offsetWidth / EM };
  for (let e = rowNet; e !== sheets; e = e.offsetParent) cell.x += e.offsetLeft / EM;
  plan1 = { cell, w, h, bays, hero, sum, whole, small, over, travel, lead: over / travel };
}
// Between two views the camera rises at one pace: places move in step with metres a pixel, so the paper never swims.
const between = (a, b, t) => {
  const ppm = Math.exp(lerp(Math.log(a.ppm), Math.log(b.ppm), t)), k = a.ppm === b.ppm ? t : (1 / ppm - 1 / a.ppm) / (1 / b.ppm - 1 / a.ppm);
  return { ppm, x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) };
};
const copyWhite = $('copy-white'), copyPink = $('copy-pink'), copies = $('copies'), signature = $('signature'), rowTare = $('row-tare').querySelector('.cell'), rowNet = $('row-net').querySelector('.cell');
function worldAt(p, raw = p) {
  const { bays, sum, whole, small, over, travel, lead } = plan1;
  const hero = { ...plan1.hero, z: plan1.hero.z + Math.min(raw * travel, over) / plan1.hero.ppm };
  const back = ease.inOutCubic(range(p, 0.01 + lead, 0.2)), out = ease.inOutCubic(range(p, 0.68, 0.84));
  const view = out > 0 ? between(sum, whole, out) : between(hero, sum, back);
  const away = small ? 24 : 34, leave = ease.inOutSine(range(p, 0.5, 0.65));
  return { view, bays, away, small, p, out, sink: range(p, 0.05, 0.16), empty: ease.outCubic(range(p, 0.25, 0.37)), net: ease.outCubic(range(p, 0.37, 0.48)), leave };
}
function paintWorld(W) {
  const { w, h } = plan1, { view, p, out, leave, away, small } = W, s = view.ppm / EM;
  sheets.style.transform = `translate(${w / 2 - view.x * view.ppm}px, ${h / 2 - view.z * view.ppm}px) scale(${s})`;
  print.style.opacity = range(p, 0.09, 0.17);
  const gone = root.classList.contains('calm') ? 1 : 1 - range(p, 0.008 + plan1.lead, 0.03 + plan1.lead);                     // the controls of the opening leave before the ticket comes
  boards.style.opacity = heroReading.style.opacity = gone; boards.style.visibility = heroReading.style.visibility = gone ? 'visible' : 'hidden';
  rowTare.style.opacity = range(p, 0.33, 0.38);
  // The tail of the leaving lorry uncovers the net weight
  const tail = plan1.bays[2].x - 7.2 + leave * away, cell = plan1.cell;
  rowNet.style.clipPath = small ? '' : `inset(-10% ${clamp(1 - (tail - cell.x) / cell.w) * 100}% -20% -5%)`;
  rowNet.style.opacity = small ? range(p, 0.6, 0.66) : leave > 0 ? 1 : 0;
  const under = range(p, 0.67, 0.75), fan = ease.inOutCubic(range(p, 0.8, 0.93));
  els.worldPin.style.setProperty('--under', under ? `color-mix(in oklab, var(--ground) ${under * 100}%, var(--paper))` : 'var(--paper)');
  const [fx, fy] = small ? [0, 1.9] : [1.7, 2.3];
  copyWhite.style.transform = `translate(${-fx * fan}em, ${-fy * fan}em)`; copyPink.style.transform = `translate(${fx * fan}em, ${fy * fan}em)`;
  copyWhite.style.visibility = copyPink.style.visibility = fan ? 'visible' : 'hidden';
  signature.style.strokeDashoffset = 1 - range(p, 0.82, 0.92);
  copies.style.opacity = range(p, 0.82, 0.9);
  els.worldPin.dataset.bar = under > 0.5 ? 'dark' : 'canary';
}

// ---------- the load switch ----------
const fill = (load) => { for (const el of document.querySelectorAll('[data-f]')) { const v = LOADS[load][el.dataset.f]; set(el, typeof v === 'number' ? kg(v) : v); } };
// One lorry leaves the deck and the next one drives on. t runs from 0 to 1; the first lorry is gone at 0.42.
const swap = (state.swap = { t: 1, from: 'stone' }), heroN = heroReading.querySelector('.n'), heroBadge = heroReading.querySelector('.badge');
boards.addEventListener('change', (e) => {
  Object.assign(swap, { from: swap.t > 0.42 ? state.load : swap.from, t: state.still ? 1 : 0 });
  state.load = e.target.value;
  fill(state.load); measureWorld(); engine.wake();
});
function paintSwap(dt) {
  if (swap.t < 1) { swap.t = Math.min(1, swap.t + dt / 2.1); state.moving = true; }
  const { t } = swap, g = LOADS[state.load].gross, off = 1 - range(t, 0.05, 0.3), on = range(t, 0.52, 0.86);
  const n = t < 0.42 ? LOADS[swap.from].gross * off : g * ease.outCubic(on) + Math.sin(t * 90) * 240 * range(t, 0.7, 0.8) * (1 - range(t, 0.86, 0.96));
  set(heroN, kg(Math.max(0, t === 1 ? g : Math.round(n / 20) * 20)));
  heroBadge.classList.toggle('off', t < 0.97);
}

// ---------- 2. the queue ----------
const qNote = document.querySelector('.q-foot p'), qRange = $('q-range'), span = QUEUE.lorries * QUEUE.after;
let qPicked = null;
function paintQueue(p) {
  const t = state.still ? qPicked ?? span : range(p, 0.06, 0.86) * span;
  state.queue = { t, dwell: [QUEUE.before, QUEUE.after] };
  set($('q-clock'), clock(t));
  set($('q-before'), String(QUEUE.lorries - Math.floor(t / QUEUE.before + 1e-6)));
  set($('q-after'), String(QUEUE.lorries - Math.floor(t / QUEUE.after + 1e-6)));
  const said = range(t, span - QUEUE.after * 0.6, span);
  $('quote').style.top = `${els.roadAfter.offsetTop + els.roadAfter.offsetHeight / 2}px`;
  qNote.style.opacity = phone() ? 1 - said : 1;               // on a phone the quote takes the note's place
  $('quote').style.opacity = said; $('quote').style.visibility = said ? 'visible' : 'hidden';
  if (document.activeElement !== qRange || !qRange.held) qRange.value = Math.round(t);
}
qRange.addEventListener('pointerdown', () => { qRange.held = true; }); addEventListener('pointerup', () => { qRange.held = false; });
qRange.addEventListener('input', () => {
  qPicked = Number(qRange.value);
  if (state.still) return engine.wake();
  const top = $('queue').getBoundingClientRect().top + scrollY, travel = $('queue').offsetHeight - innerHeight;
  scrollTo({ top: top + travel * lerp(0.06, 0.86, qPicked / span), behavior: 'instant' });
});

// ---------- 3. the driver ----------
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ' ': '' };
const LINES = { a: 'M9 4H51', b: 'M56 9V45', c: 'M56 55V91', d: 'M9 96H51', e: 'M4 55V91', f: 'M4 9V45', g: 'M9 50H51' };
$('digits').innerHTML = `<svg aria-hidden="true" viewBox="-6 -6 392 112">${[0, 1, 2, 3, 4].map((i) => `<g transform="translate(${i * 80} 0) skewX(-5)">${Object.entries(LINES).map(([k, d]) => `<path data-s="${k}" d="${d}"/>`).join('')}</g>`).join('')}</svg>`;
const groups = [...$('digits').querySelectorAll('g')];
let shownDigits = '';
function digits(n) {
  const s = String(Math.max(0, n)).padStart(5, ' ');
  if (s === shownDigits) return; shownDigits = s;
  groups.forEach((g, i) => { for (const path of g.children) path.classList.toggle('lit', SEG[s[i]].includes(path.dataset.s)); });
}
const dRange = $('d-range'), verdict = $('verdict'), tip = $('tip'), display = $('display');
const drive = { gross: Number(dRange.value), shown: Number(dRange.value), axles: 6, touched: -1e9, took: '' };
// What the steering axle and the drive axles carry: empty, and of every kilogram loaded. The trailer has the rest.
const SHARE = { 6: [[5420, 0.05447], [5060, 0.36173]], 5: [[5400, 0.0719], [4600, 0.275]] };
const limitOf = () => (drive.axles === 6 ? 44000 : 40000);
function say(kind, title, text, slip = '') { if (drive.took === kind + title + text) return; drive.took = kind + title + text; display.dataset.lamp = kind; verdict.className = slip ? 'verdict slip' : 'verdict'; verdict.innerHTML = `<b>${title}</b> <span>${text}</span>${slip}`; }
const seen = engine.chapter($('driver'), { start: 1, end: 0, reducedAt: 0.5 });
function paintDriver(still, now, dt) {
  const p = seen.raw(), over = drive.gross - limitOf();
  drive.shown = state.still ? drive.gross : damp(drive.shown, drive.gross, 0.16, dt);
  if (Math.abs(drive.shown - drive.gross) < 10) drive.shown = drive.gross; else state.moving = true;
  const held = state.still ? 9 : Math.min(still, now - drive.touched);
  const swing = held > 0.9 ? 0 : (Math.sin(p * 190) * 420 + Math.sin(p * 83) * 260) * (1 - held / 0.9);
  const g = drive.shown, rounded = Math.round((g + swing) / 20) * 20;
  digits(rounded);
  const [a, b] = SHARE[drive.axles].map(([empty, share]) => Math.round((empty + (rounded - 14980) * share) / 20) * 20);
  set($('ax-1'), kg(a)); set($('ax-2'), kg(b)); set($('ax-3'), kg(rounded - a - b));
  state.driver = { gross: g };
  if (held < 3) { say('red', 'Hold still.', `Three seconds without a move, then the weight is taken.`); return; }
  if (over > 0) say('red', `${kg(over)} kg over.`, `The lorry stays on the deck. Limit ${kg(limitOf())} kg on ${drive.axles} axles, ${kg(drive.gross)} kg on the bridge.`);
  else say('green', 'Weighed. Drive off.', `Inside ${kg(limitOf())} kg on ${drive.axles} axles.`, `<span class="sum"><span>Gross <b>${kg(drive.gross)}</b></span> <span>Tare <b>14,980</b></span> <span>Net <b>${kg(drive.gross - 14980)} kg</b></span></span>`);
}
function loaded() {
  const over = drive.gross - limitOf();
  dRange.value = drive.gross; drive.touched = performance.now() / 1000;
  tip.disabled = over <= 0; tip.innerHTML = over > 0 ? `Tip off ${kg(over)} kg` : 'Inside the limit';
  dRange.setAttribute('aria-valuetext', `${kg(drive.gross)} kilograms gross`);
  engine.wake();
}
dRange.addEventListener('input', () => { drive.gross = Number(dRange.value); loaded(); });
tip.addEventListener('click', () => { drive.gross = limitOf(); loaded(); });
$('driver').addEventListener('change', (e) => { if (e.target.name !== 'axles') return; drive.axles = Number(e.target.value); set($('ax-2-name'), drive.axles === 6 ? 'kg on two drive axles' : 'kg on one drive axle'); loaded(); });

// ---------- 4. the night ----------
const night = $('night'), nSteps = [...$('n-steps').children], kiosk = $('kiosk'), kioskN = kiosk.querySelector('.n'), kioskBadge = kiosk.querySelector('.badge'), sms = $('sms'), beam = $('beam'), nTitle = $('night-title');
function paintNight(p) {
  const small = phone(), pin = els.nightPin, w = pin.clientWidth, h = pin.clientHeight;
  const ppm = small ? 58 : clamp(w / 22, 52, 90), arrive = ease.outCubic(range(p, 0.02, 0.36));
  const long = small ? els.track.clientHeight : w, stop = small ? 96 : w * 0.29;      // where the nose comes to rest, in px along its way
  const nosePx = small ? lerp(long + 260, stop, arrive) : lerp(-0.12 * w, stop, arrive);
  const on = range(p, 0.2, 0.36);
  state.night = small
    ? { ppm, upright: true, x: 0, z: (nosePx - long / 2) / ppm + 7.2, deckAt: (stop - long / 2) / ppm + 7.2 + 1.3, on }
    : { ppm, upright: false, x: (nosePx - w / 2) / ppm - 7.2, z: 0, deckAt: (stop - w / 2) / ppm - 7.2 - 1.3, on };
  const weight = Math.round((43200 * ease.outCubic(range(p, 0.24, 0.44))) / 20) * 20, settled = p > 0.47;
  set(kioskN, kg(weight)); kioskBadge.classList.toggle('off', !settled);
  [0.36, 0.44, 0.56, 0.72].forEach((at, i) => nSteps[i].classList.toggle('on', p >= at));
  kiosk.style.opacity = 1;
  const text = ease.outCubic(range(p, 0.7, 0.78));
  sms.style.opacity = text; sms.style.transform = `translateY(${(1 - text) * 30}px)`;
  // The headlamps: a pool on the ground, and the letters it reaches
  const t = pin.getBoundingClientRect(), k = els.track.getBoundingClientRect(), y = k.top - t.top;
  if (small) {
    const x0 = w / 2, y0 = y + nosePx;
    beam.style.cssText = `--lamp-at:${0.86 * ppm}px;width:${h}px;height:${w * 1.5}px;transform:translate(${x0}px,${y0 - w * 0.75}px) rotate(-90deg);transform-origin:0 50%`;
    lit(x0, y0, 420, 620);
  } else {
    beam.style.cssText = `--lamp-at:${0.86 * ppm}px;width:${w * 0.8}px;height:${h * 1.1}px;transform:translate(${nosePx - 4}px,${y - h * 0.55}px)`;
    lit(nosePx, y, w * 0.62, h * 0.62);
  }
}
function lit(x, y, rx, ry) {
  nTitle.style.setProperty('--lx', `${x - nTitle.offsetLeft}px`); nTitle.style.setProperty('--ly', `${y - nTitle.offsetTop}px`);
  nTitle.style.setProperty('--rx', `${rx}px`); nTitle.style.setProperty('--ry', `${ry}px`);
}

// ---------- 5. the office ----------
const strokes = $('strokes'), dayRange = $('day-range'), rows = $('rows'), voidButton = $('void');
const START = 330, END = 1400;                             // half past five to twenty past eleven at night
// A stroke stands at its time, and never on top of the one before it: every ticket can be counted
const places = [];
DAY.forEach((t, i) => { places[i] = Math.max((t.min - START) / (END - START), i ? places[i - 1] + 0.0046 : 0); });
strokes.innerHTML = DAY.map((t, i) => `<i class="${t.kind}${t.status === 'Void' ? ' void' : ''}" style="left:${places[i] * 100}%;height:${(t.net / 30000) * 100}%"></i>`).join('');
const BADGE = { Signed: 'ok', 'Awaiting signature': 'warn', Void: 'stop' };
let picked = 10;
function pick(i) {
  picked = clamp(i, 0, DAY.length - 1);
  [...strokes.children].forEach((s, k) => s.classList.toggle('now', k === picked));
  const top = clamp(picked + 2, 4, DAY.length - 1), t = DAY[picked];
  rows.innerHTML = [0, 1, 2, 3, 4].map((k) => DAY[top - k]).map((r) => `<tr${r === t ? ' class="now"' : ''}><td>${r.no}</td><td>${r.time}</td><td class="wide">${r.reg}</td><td class="wide">${r.customer}</td><td class="wide">${r.product}</td><td class="num">${kg(r.net)}</td><td><span class="badge ${BADGE[r.status]}">${r.status}</span></td></tr>`).join('');
  set($('p-no'), t.no);
  set($('p-what'), `${t.time}, ${kg(t.net)} kg net. ` + (t.status === 'Void' ? `Void. Reason: ${t.reason}` : t.offline ? 'Weighed while the line was down, synced after.' : t.kiosk ? 'Weighed at the kiosk, ticket sent by text.' : `${t.status}, emailed to ${t.customer}.`));
  voidButton.disabled = t.status === 'Void'; set(voidButton, t.status === 'Void' ? 'Number kept' : 'Void this ticket');
  dayRange.value = places[picked] * 1000; dayRange.setAttribute('aria-valuetext', `${t.no}, ${t.time}, ${t.status}`);
}
const nearest = (at) => places.reduce((best, p, i) => (Math.abs(p - at) < Math.abs(places[best] - at) ? i : best), 0);
dayRange.addEventListener('input', () => pick(nearest(dayRange.value / 1000)));
dayRange.addEventListener('keydown', (e) => {                // a key goes to the next ticket, however long the yard was quiet
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -DAY.length, End: DAY.length }[e.key];
  if (step) { e.preventDefault(); pick(picked + step); }
});
const pickAt = (e) => { const r = strokes.getBoundingClientRect(); pick(nearest((e.clientX - r.left) / r.width)); };
strokes.addEventListener('pointerdown', pickAt); strokes.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pickAt(e); });
// The same strokes count what each paper covers: one load, a day of them, a quarter of days, a year of weeks
for (const svg of document.querySelectorAll('[data-tickets]')) {
  const days = (n) => Array.from({ length: n }, (_, d) => 0.62 + 0.38 * Math.abs(Math.sin(d * 2.4) * Math.cos(d * 0.7)));
  const bars = {
    load: [[0, 8, DAY[10].net / 30000]],
    night: DAY.map((t, i) => [places[i] * 996, 3.2, t.net / 30000]),
    quarter: days(65).map((h, d) => [d * 14 + Math.floor(d / 5) * 7, 9, h]),
    all: days(260).map((h, d) => [d * 3.65 + Math.floor(d / 65) * 16, 2, h]),
  }[svg.dataset.tickets];
  svg.setAttribute('viewBox', '0 0 1000 64'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = `<path d="${bars.map(([x, w, h]) => `M${x.toFixed(1)} 64V${(64 - h * 64).toFixed(1)}h${w}V64z`).join('')}"/>`;
}
const dayP = engine.chapter($('day'), { start: 0.86, end: 0.72, smooth });
let printed = -1;
function paintDay(p) {
  const n = Math.round(range(p, 0, 0.9) * DAY.length);
  if (n === printed) return; printed = n;
  [...strokes.children].forEach((s, i) => s.classList.toggle('ahead', i >= n));
}
voidButton.addEventListener('click', () => { const t = DAY[picked]; t.status = 'Void'; t.reason = 'you pressed the button. The number is kept and the next ticket is still the next number.'; strokes.children[picked].classList.add('void'); pick(picked); });

// ---------- 6. prices ----------
const euro = (n) => `€${n.toLocaleString('en-IE')}`;
let further = 1;
function bill() {
  state.bridges = 1 + further; state.kiosk = $('kiosk-on').checked;
  set($('more-n'), String(further)); set($('more-eur'), euro(further * PRICE.further)); set($('kiosk-eur'), euro(state.kiosk ? PRICE.kiosk : 0));
  set($('total'), euro(PRICE.first + further * PRICE.further + (state.kiosk ? PRICE.kiosk : 0)));
  set($('kiosk-on').nextElementSibling, state.kiosk ? 'On' : 'Off');
  $('less').disabled = further === 0; $('more').disabled = further === 4;
  engine.wake();
}
$('less').addEventListener('click', () => { further--; bill(); }); $('more').addEventListener('click', () => { further++; bill(); }); $('kiosk-on').addEventListener('change', bill);

// ---------- 8. the counterfoil ----------
$('stub').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget, empty = [...f.querySelectorAll('input[required]')].filter((i) => !i.value.trim());
  for (const i of f.querySelectorAll('input[required]')) i.setAttribute('aria-invalid', String(empty.includes(i)));
  if (empty.length) { set($('stub-say'), `Still blank: ${empty.map((i) => i.labels[0].textContent.toLowerCase()).join(', ')}.`); empty[0].focus(); return; }
  f.classList.add('torn'); set($('stub-say'), 'Torn off. This page is a design example, so nothing was sent.');
});

// ---------- the header takes the paper under it ----------
const site = $('site'), sections = [...document.querySelectorAll('main > section, .deck')];
function bar() {
  const at = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 45 && r.bottom > 45; }) ?? sections[0];
  const ground = at.id === 'weigh' ? (root.classList.contains('calm') && els.opening.getBoundingClientRect().bottom > 45 ? 'canary' : els.worldPin.dataset.bar) : at.dataset.ground;
  if (site.dataset.ground !== ground) site.dataset.ground = ground;
}

// ---------- one frame ----------
const world = engine.chapter($('weigh'), { smooth }), queue = engine.chapter($('queue'), { smooth }), nightP = engine.chapter(night, phone() ? { start: 0.75, end: 0.75, smooth } : { smooth }), end = engine.chapter($('deck'), { start: 0.95, end: 1, smooth });
let stage = null;
function layout() {
  root.classList.toggle('calm', engine.reduced || root.classList.contains('nogl'));
  state.still = root.classList.contains('calm');
  measureWorld();
  els.opening.classList.add('laid');
  const r = els.bay.getBoundingClientRect();
  els.driver.style.setProperty('--lorry', `${14.4 * Math.min(r.width / 4.6, r.height / 18.4)}px`);
}
function frame({ still, time, dt }) {
  const calm = root.classList.contains('calm');
  state.dt = dt; state.moving = false; state.still = calm;
  state.world = calm ? worldAt(1) : worldAt(world(), world.raw()); state.hero = calm ? worldAt(0) : null;
  paintWorld(state.world); paintSwap(dt);
  paintQueue(queue()); paintDriver(still, performance.now() / 1000, dt); paintNight(calm ? 1 : nightP());
  state.off = calm ? 1 : ease.inOutSine(range(end(), 0.35, 1));
  set($('zero'), kg(Math.round((14980 * (1 - range(state.off, 0.08, 0.5))) / 20) * 20));
  paintDay(calm ? 1 : dayP());
  bar();
  stage?.render();
  if (state.moving) engine.wake();
}
fill(state.load); pick(picked); loaded(); drive.touched = -1e9; layout(); bill();
new ResizeObserver(() => { layout(); engine.wake(); }).observe(document.body);
document.fonts.addEventListener('loadingdone', () => { layout(); engine.wake(); });
engine.onFrame(frame);

const { canRender3D } = await import('../../templates/blocks/stage.js');
if (canRender3D()) {
  const { createScene } = await import('./scene.js');
  stage = await createScene({ el: $('stage'), theme, state, els });
  document.fonts.addEventListener('loadingdone', () => { theme.retype(); engine.wake(); });
  if (!state.still && scrollY < 40) Object.assign(swap, { t: 0.42 });        // the first lorry drives on to its outline
  stage.render(); $('stage').classList.add('on'); root.classList.add('ready'); engine.wake();
} else {
  root.classList.add('nogl'); layout(); engine.wake();
}
