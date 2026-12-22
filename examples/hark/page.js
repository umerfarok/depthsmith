// The page: its controls first (they work with no scene at all), then the table and the street behind it.
import { canRender3D, clamp, createEngine, damp, range } from '../../templates/blocks/engine.js';
import { createTheme } from '../../templates/blocks/theme.js';
import { EXAMPLE, FINE, LETTERS, ORDER, PITCHES, TESTED, THINGS, heard, threshold, xOf } from './data.js';
import { play } from './sounds.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
if (!root.classList.contains('flat') && !canRender3D()) root.classList.add('flat');
const live = !root.classList.contains('flat');
const engine = createEngine();
const pounds = (n) => `£${n.toLocaleString('en-GB')}`;
const press = (buttons, on) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(on(b))));

// ---------- the header: a ground of its own once words pass under it, its button once the opening's has gone ----------
const site = $('#site'), opening = $('#hero-words');
engine.onFrame(() => {
  site.classList.toggle('over', opening.getBoundingClientRect().top < site.offsetHeight);
  site.classList.toggle('solid', scrollY > innerHeight * 0.62);
});

// ---------- what you say at the table, sound by sound ----------
// Which of the chart's soft sounds a spelling makes. The longest spelling is tried first.
const SPELT = [['tch', 'ch'], ['sch', 'k'], ['ch', 'ch'], ['sh', 'sh'], ['th', 'th'], ['ph', 'f'], ['ck', 'k'], ['gh', null], ['kn', null], ['qu', 'k'], ['f', 'f'], ['s', 's'], ['k', 'k'], ['p', 'p'], ['x', 's']];
const lost = new Set(LETTERS.filter((l) => !heard(EXAMPLE, l.hz, l.db)).map((l) => l.id));
function sounds(text) {
  const out = [], low = text.toLowerCase();
  for (let i = 0; i < text.length;) {
    const hit = SPELT.find(([s]) => low.startsWith(s, i));
    if (hit) { out.push([text.slice(i, i + hit[0].length), hit[1]]); i += hit[0].length; continue; }
    if (low[i] === 'c') out.push([text[i], /[eiy]/.test(low[i + 1] ?? '') ? 's' : 'k']);
    else out.push([text[i], null]);
    i++;
  }
  return out;
}
let aided = false;
function say() {
  const said = $('#said'), text = $('#line').value.trim() || $('#line').defaultValue;
  let gone = 0, word = null;
  said.replaceChildren();
  for (const [letters, sound] of sounds(text)) {
    if (/^\s$/.test(letters)) { said.append(' '); word = null; continue; }
    if (!word) { word = document.createElement('span'); word.className = 'word'; said.append(word); }
    const s = document.createElement('span'); s.textContent = letters;
    if (lost.has(sound)) { gone++; s.className = aided ? 'back' : 'lost'; s.style.setProperty('--t', `${(gone % 2 ? 1 : -1) * (2 + (gone * 7) % 5)}deg`); }
    word.append(s);
  }
  $('#said-says').textContent = !gone ? 'None of the soft sounds are in that one. Try “fish and chips for tea?”'
    : aided ? `With aids: ${gone === 1 ? 'the lost sound is' : `all ${gone} lost sounds are`} loud enough to hear again. Getting used to them takes a few weeks.`
      : `Without aids: ${gone === 1 ? 'one sound' : `${gone} sounds`} gone. The rest arrives, so it seems she just wasn’t listening.`;
}
$('#line').addEventListener('input', say);
$$('[data-aids]').forEach((b) => b.addEventListener('click', () => { aided = b.dataset.aids === '1'; press($$('[data-aids]'), (x) => x === b); say(); }));
say();

// ---------- the printed result ----------
// A square of the form is one octave across and 20 dB down, as on the table.
const SQ = 100, cx = (hz) => xOf(hz) * SQ, cy = (db) => ((db + 10) / 20) * SQ, el = (name, attrs, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text !== undefined) n.textContent = text;
  return n;
};
const AVERAGED = [250, 500, 1000, 2000, 4000];
const average = (ear) => Math.round(AVERAGED.reduce((sum, hz) => sum + ear[hz], 0) / AVERAGED.length);
const NOTES = {
  aids: (r, l) => ['Low notes are close to normal in both ears. That is why it seems like other people mumble.', 'High notes have dropped away, and that is where f, s, th, k and sh are.', `On average that is a mild loss: ${r} dB in the right ear, ${l} dB in the left.`, 'Aids would help. You can get them free through your GP, or from us. There is no need to decide today.'],
  none: (r, l) => [`Both ears are in the normal range: ${r} dB on average in the right, ${l} dB in the left.`, 'The very highest notes are a little down. Speech is not affected.', 'You do not need an aid, and we have nothing to sell you. The test is £45.', 'Keep this. If anything changes, the next chart can be laid beside it.'],
};
function drawChart(svg, side, ear) {
  svg.replaceChildren(); svg.classList.add(side);
  svg.setAttribute('aria-label', `${side === 'right' ? 'Right' : 'Left'} ear. ${TESTED.map((hz) => `${hz.toLocaleString('en-GB')} hertz, ${ear[hz]} decibels`).join('; ')}.`);
  const pts = TESTED.map((hz) => [cx(hz), cy(ear[hz])]), line = pts.map((p) => p.join(' ')).join(' L ');
  svg.append(el('path', { class: 'hears', d: `M ${pts[0][0]} 650 L ${line} L ${pts.at(-1)[0]} 650 Z` }));
  for (const hz of PITCHES) { svg.append(el('line', { class: 'g', x1: cx(hz), x2: cx(hz), y1: 0, y2: 650 }), el('text', { x: cx(hz), y: -16, 'text-anchor': 'middle' }, hz.toLocaleString('en-GB'))); }
  for (let db = 0; db <= 120; db += 20) svg.append(el('line', { class: 'g', x1: 0, x2: 600, y1: cy(db), y2: cy(db) }), el('text', { x: -12, y: cy(db) + 11, 'text-anchor': 'end' }, db));
  svg.append(el('text', { x: -86, y: -16 }, 'Hz'), el('text', { x: -12, y: 111, 'text-anchor': 'end' }, 'dB'));
  svg.append(el('text', { x: 214, y: 632 }, 'Heard'), el('text', { x: 414, y: 36 }, 'Not heard'));
  svg.append(el('path', { class: 'line', d: `M ${line}` }));
  for (const [x, y] of pts) svg.append(side === 'right' ? el('circle', { class: 'mark', cx: x, cy: y, r: 14 }) : el('path', { class: 'mark', d: `M ${x - 13} ${y - 13} L ${x + 13} ${y + 13} M ${x + 13} ${y - 13} L ${x - 13} ${y + 13}` }));
}
function showResult(who) {
  const person = who === 'none' ? FINE : EXAMPLE;
  drawChart($('#chart-right'), 'right', person.right); drawChart($('#chart-left'), 'left', person.left);
  $('#notes').replaceChildren(...NOTES[who](average(person.right), average(person.left)).map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  $('#form-by').textContent = who === 'none' ? 'Tom Adeyemi' : 'Maeve Rutherford';
}
$$('[data-who]').forEach((b) => b.addEventListener('click', () => { press($$('[data-who]'), (x) => x === b); showResult(b.dataset.who); }));
showResult('aids');

// ---------- the record is initialled, visit by visit ----------
const stamps = $$('.stamp'), record = engine.chapter($('.book'), { start: 0.62, end: 0.86, reducedAt: 1 });
engine.onFrame(() => stamps.forEach((s, i) => {
  const t = range(record() * (stamps.length + 1), i, i + 0.7);
  s.style.setProperty('--o', t); s.style.setProperty('--s', 1.7 - 0.7 * t);
}));

// ---------- the wait, on a true scale ----------
const scale = engine.chapter($('#scale'), { start: 0.92, end: 0.72 });
const [free, ours] = $$('#scale i');
engine.onFrame(() => { const t = scale(); ours.style.setProperty('--w', range(t, 0, 0.12)); free.style.setProperty('--w', range(t, 0.06, 1)); });

// ---------- the order form ----------
const ears = $$('[data-ear]');
function price() {
  const on = ears.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.ear);
  for (const dd of $$('[data-pair]')) dd.textContent = pounds(on.length === 2 ? +dd.dataset.pair : on.length ? Math.round(+dd.dataset.pair * 0.6) : 0);
  $('#ears-say').textContent = on.length === 2 ? 'An aid for each ear. These are prices for the pair, for four years.'
    : on.length ? `An aid for the ${on[0]} ear only. One costs 60% of the price of a pair.`
      : 'Neither ear: no aid, and nothing to buy. That’s about 3 in 10 of the people we test. They pay £45 for the test.';
}
ears.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); price(); }));
price();

// ---------- the visit card ----------
const form = $('#visit'), DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} or ${list.at(-1)}`);
function fillCard() {
  const d = new FormData(form);
  $('#c-who').textContent = d.get('who') ?? ''; $('#c-where').textContent = d.get('where') ?? '';
  const days = d.getAll('day');
  $('#c-day').textContent = days.length === 6 ? 'day that suits you both' : words(days.map((x) => DAYS[x]));
}
form.addEventListener('input', () => { fillCard(); $('#wrong').hidden = true; });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form), tel = String(d.get('tel')).replace(/\D/g, '');
  const missing = [[!d.get('who'), 'who the test is for', '[name=who]'], [!d.get('where'), 'where the table is', '[name=where]'], [!d.getAll('day').length, 'at least one good day', '[name=day]'], [!String(d.get('name')).trim(), 'your name', '#f-name'], [tel.length < 10, 'a phone number we can ring', '#f-tel']].filter(([no]) => no);
  $('#wrong').hidden = !missing.length;
  if (missing.length) { $('#wrong').textContent = `We still need ${missing.map((m) => m[1]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`; $(missing[0][2]).focus(); return; }
  $('#card').classList.add('done');
  $('#c-foot').innerHTML = 'Nothing has been sent: online booking is not connected on this example page. Please ring <a href="tel:+441914980142">0191 498 0142</a> and read us this card.';
});
fillCard();

// ---------- hear it, then hear it as she would ----------
const BUTTONS = [['timer', 'Egg timer'], ['cup', 'Spoon'], ['bird', 'Sparrow'], ['s', 'Letter s'], ['kettle', 'Kettle']];
const all = [...THINGS, ...LETTERS], listening = { id: null, hers: false, from: 0, length: 1 };
for (const [id, name] of BUTTONS) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name }), it = all.find((t) => t.id === id), hears = heard(EXAMPLE, it.hz, it.db);
  b.addEventListener('click', async () => {
    $$('.listen button').forEach((x) => delete x.dataset.on); b.dataset.on = '1';
    const say = $('#listen-says'), mine = {}; listening.mine = mine;
    const turn = async (hers, text) => { say.textContent = text; Object.assign(listening, { id, hers, from: performance.now(), length: 1500 }); engine.wake(); await play(id, hers ? (hears ? threshold(EXAMPLE.right, it.hz) - 10 : Infinity) : 0); return listening.mine === mine; };
    if (!await turn(false, `${name}: as it is.`)) return;
    if (!await turn(true, `${name}: as she would hear it.`)) return;
    listening.id = null; delete b.dataset.on; engine.wake();
    say.textContent = hears ? `${name}: a little softer, but she hears it. Only an impression, not a test.` : `${name}: that silence was it, playing. Only an impression, not a test.`;
  });
  $('.listen').append(b);
}

// ---------- the table and the street ----------
const beats = $$('.beat'), world = $('#world'), TURNS = [1.95, 3.2, 4.42];
if (live) await scenes();
async function scenes() {
  const [{ createStage }, { createLabels }, { createTable, morning }, { createStreet }] = await Promise.all([import('../../templates/blocks/stage.js'), import('../../templates/blocks/labels.js'), import('./table.js'), import('./street.js')]);
  const theme = createTheme(), holder = $('#stage');
  const stage = createStage(holder, { shadows: true, keyLight: 0, environment: morning(theme), maxDpr: innerWidth < 768 ? 1.5 : 2 });
  const table = await createTable(stage, theme), labels = createLabels(stage), state = { rise: 0, test: 0, hush: 0, aids: 0, play: null };

  // The note sheet is as long as what is written on it.
  const sheet = $('#sheet'), pad = () => parseFloat(getComputedStyle(sheet).paddingTop) + parseFloat(getComputedStyle(sheet).paddingBottom);
  let beat = 0, floors = [1, 1, 1, 1];   // floors: where the chart's band ends on a phone, over each note
  const fit = () => { sheet.style.height = `${beats[beat].offsetHeight + pad()}px`; };
  // Where the words leave room: measured, never guessed.
  const measure = () => {
    const h = innerHeight, w = stage.size.width;
    table.view.left = (sheet.offsetLeft + sheet.offsetWidth + 34) / w;
    const under = ($('#hero-words').offsetTop + $('#hero-words').offsetHeight + 6) / h;
    table.view.seat = [Math.min(under, 0.62), 1]; floors = beats.map((b) => 1 - (b.offsetHeight + pad() + 14) / h); table.view.above = [66 / h, floors[beat]]; fit();
  };
  // Screens scrolled since the top: the opening is the first, and the story turns at TURNS.
  const along = engine.chapter(world, { smooth: 0.09, reducedAt: 0 }), screens = () => along() * (world.offsetHeight / innerHeight - 1);
  let at = 0;
  Object.assign(stage.layers[0], { section: world, pose: () => table.pose(state) });

  const names = $('#names');
  for (const [id, text, dx, dz] of [['kettle', 'The kettle', 0, 1.2], ['remote', 'The telly', 0.1, 1.1], ['banana', 'Voices', 0.05, -0.62], ['cup', 'A spoon on a cup', 0, 0.8], ['timer', 'The egg timer', 0, -0.72], ['bird', 'The sparrow', 1.2, -0.1]]) {
    const n = document.createElement('span'); n.append(Object.assign(document.createElement('b'), { textContent: text })); n.className = id; names.append(n);
    const it = table.items.get(id), point = it.home.clone(); point.x += dx; point.z += dz; labels.add(n, point);
  }
  let logged = -1;
  engine.onFrame(({ still, dt }) => {
    at = screens();
    state.rise = range(at, 0.08, 1.3); state.test = range(at, 2.0, 3.12); state.hush = range(at, 3.28, 3.95); state.aids = range(at, 4.5, 5.25);
    const played = listening.id ? (performance.now() - listening.from) / listening.length : 2;
    state.play = played < 1 ? { id: listening.id, hers: listening.hers, t: played } : null;
    if (state.play && still > 5) engine.wake();
    const now = TURNS.filter((t) => at >= t).length;
    if (now !== beat || !beats[now].classList.contains('on')) { beat = now; beats.forEach((b, i) => b.classList.toggle('on', i === beat)); fit(); }
    const band = table.view.above;
    if (Math.abs(band[1] - floors[beat]) > 4e-4) { band[1] = damp(band[1], floors[beat], 0.16, dt); engine.wake(); } else band[1] = floors[beat];
    names.style.opacity = Math.min(range(at, 1.18, 1.4), 1 - range(at, 1.85, 1.98));
    // The audiologist's log follows the tones.
    const n = clamp(Math.floor((state.test / 0.82) * 12), 0, 11);
    if (n !== logged) {
      logged = n; const ear = n < 6 ? 'right' : 'left', hz = ORDER[n % 6];
      $('#log-mark').setAttribute('class', ear[0]); $('#log-mark use').setAttribute('href', n < 6 ? '#ring' : '#cross');
      $('#log-where').textContent = `${ear === 'right' ? 'Right' : 'Left'} ear`; $('#log-what').textContent = `${hz.toLocaleString('en-GB')} Hz, at ${EXAMPLE[ear][hz]} dB`;
    }
    stage.render();
    if (at > 1.1 && at < 2.1) labels.update();
  });
  addEventListener('resize', measure); document.fonts.ready.then(measure); measure();
  document.fonts.addEventListener('loadingdone', () => { theme.retype(); engine.wake(); });
  // A key press that reaches a control in the story brings its part of the story with it.
  $('.listen').addEventListener('focusin', () => { if (!beats[2].classList.contains('on')) scrollTo({ top: world.offsetTop + innerHeight * 4.1, behavior: 'instant' }); });

  const who = $('#who'), street = createStreet(stage, theme, table.kit), arrive = engine.chapter(who, { start: 0.7, end: 1.5, smooth: 0.12 });
  const ground = () => { street.room.ground = Math.min(0.42, ($('.people').offsetHeight + 8) / stage.size.height); };
  new ResizeObserver(ground).observe($('.people')); ground();
  stage.layer({ scene: street.scene, camera: street.camera, section: who, pose: () => street.pose(arrive()) });
  // Both scenes are made ready once, behind a poster that is the same picture as the first frame.
  await stage.warm(); engine.wake();
  requestAnimationFrame(() => holder.classList.add('ready'));
}
