// Burr: the page. Motion is a function of the scroll; the controls own what the visitor touches.
import { createEngine, range, ease, clamp } from '../../templates/blocks/engine.js';
import { createTheme } from '../../templates/blocks/theme.js';
import { quote, message, PHONE, PRICE } from './data.js';

const $ = (id) => document.getElementById(id);
// Asked once, after the first paint: opening a graphics context takes a phone a quarter of a second.
const gl = typeof WebGL2RenderingContext !== 'undefined' && document.createElement('canvas').getContext('webgl2');
if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); else document.documentElement.classList.add('flat');
const flat = document.documentElement.classList.contains('flat');
const engine = createEngine();
const chapter = (id, o) => engine.chapter($(id), { smooth: 0.1, ...o });
const at = { hero: chapter('top', { reducedAt: 0 }), night: chapter('night'), test: chapter('test'), back: chapter('back') };
let scene = null;

// ---------- the header takes the colour of the ground it is over ----------
const header = document.querySelector('.site');
const grounds = [...document.querySelectorAll('[data-ground]')];
let tops = [];
const measure = () => { tops = grounds.map((el) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY, el]; }); };
new ResizeObserver(measure).observe(document.body);
measure();
function masthead(heroP) {
  const y = scrollY + 38, on = tops.find(([a, b]) => y >= a && y < b);
  if (!on) return;
  const el = on[2];
  const ground = el.id === 'top' && !flat && heroP > 0.72 ? 'ground' : el.dataset.ground;
  if (header.dataset.over !== ground) header.dataset.over = ground;
  header.classList.toggle('solid', flat ? scrollY > 40 : !el.classList.contains('zone'));
}

// ---------- the night: each beat holds while its scene does ----------
const beats = [['beat-box', -1, 0.31], ['beat-stones', 0.4, 0.79], ['beat-strop', 0.85, 2]].map(([id, a, b]) => ({ el: $(id), a, b }));
const grits = [...document.querySelectorAll('.grit span')], rows = [...document.querySelectorAll('.grits li')];
function night(p, heroP) {
  for (const { el, a, b } of beats) {
    let o = Math.min(range(p, a - 0.03, a), 1 - range(p, b, b + 0.03));
    if (el.id === 'beat-box') o = Math.min(o, range(heroP, 0.86, 1));
    el.style.opacity = o; el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
  }
  const station = range(p, 0.36, 1) * 4;
  grits.forEach((el, i) => {
    const o = Math.min(i ? range(station, i - 0.16, i) : 1, i < 2 ? 1 - range(station, i + 0.72, i + 0.86) : 1);
    el.style.opacity = o; el.style.transform = `translateY(${(1 - o) * (station < i ? 12 : -12)}%)`;
  });
  rows.forEach((el, i) => el.classList.toggle('on', station >= i - 0.1 && station < i + 0.84));
}

// ---------- signature 1: the newspaper test ----------
const draw = $('draw'), verdict = $('verdict'), edges = [...document.querySelectorAll('input[name="edge"]')], picture = document.querySelector('.test .still');
const trial = { cut: 0.55, sharp: true, mine: false };
let glide = false;
const room = $('test');
function say() {
  const { cut, sharp } = trial;
  const text = sharp
    ? (cut < 0.14 ? '15 degrees a side. Draw the knife down.' : cut < 0.9 ? 'It goes through. No push.' : 'Through. This is the cut we send you a photo of.')
    : (cut < 0.3 ? '25 degrees a side. Draw the knife down.' : 'It folds the paper instead of cutting it. Back to the stones.');
  if (verdict.textContent !== text) verdict.textContent = text;
  draw.value = cut * 100;
  draw.style.setProperty('--v', cut * 100);
  draw.setAttribute('aria-valuetext', `${Math.round(cut * 100)} percent down`);
}
draw.addEventListener('input', () => { trial.mine = true; glide = false; trial.cut = Number(draw.value) / 100; say(); });
for (const r of edges) r.addEventListener('change', () => { trial.mine = true; trial.sharp = r.value === '15'; trial.cut = flat ? 0.9 : 0; glide = !flat; say(); if (flat) picture.src = `stills/${trial.sharp ? 'test' : 'blunt'}.webp`; });
function test(p, dt) {
  if (trial.mine) { const r = room.getBoundingClientRect(); trial.mine = r.bottom > 0 && r.top < innerHeight; }   // out of sight, the scroll has it again
  if (trial.mine) {
    if (glide) { trial.cut = clamp(trial.cut + dt / 1.5); glide = trial.cut < 0.94; say(); }   // a new edge draws itself once
    return;
  }
  trial.sharp = p >= 0.47;
  trial.cut = trial.sharp ? ease.inOutSine(range(p, 0.5, 0.86)) * 0.97 : ease.inOutSine(range(p, 0.02, 0.28)) * (1 - ease.inOutSine(range(p, 0.37, 0.47)));
  edges.forEach((r) => { r.checked = (r.value === '15') === trial.sharp; });
  say();
}

// ---------- the text thread keeps up with the words beside it ----------
const stops = [...document.querySelectorAll('.stop')], msgs = [...document.querySelectorAll('.msgs [data-at]')];
const wide = matchMedia('(min-width: 768px)');
let shown = -1;
function thread() {
  const line = innerHeight * 0.62;
  const now = flat || !wide.matches ? 2 : Math.max(0, stops.findLastIndex((s) => s.getBoundingClientRect().top < line));
  if (now === shown) return;
  msgs.forEach((m) => { const mine = Number(m.dataset.at); m.classList.toggle('off', mine > now); m.classList.toggle('new', shown >= 0 && mine > shown && mine <= now); });
  shown = now;
}

// ---------- signature 2: knives on the rack ----------
const order = { knives: 3, bread: 0, chips: 0 }, limit = { knives: PRICE.most, bread: 3 };
const slots = [...Array(limit.knives + limit.bread)].map((_, i) => {
  const bread = i >= limit.knives, slot = document.createElement('span'), img = new Image();
  slot.className = `slot${bread ? ' bread' : ''}`;
  Object.assign(img, { loading: 'lazy', alt: '', width: 750, height: 130, src: `stills/${bread ? 'bread' : 'knife'}-small.webp` });
  const place = img.cloneNode(); place.className = 'place';                // the outline a tool board keeps for what is missing
  slot.append(place, img); $('slots').append(slot); return slot;
});
const counts = [...document.querySelectorAll('.count')], select = $('knives');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function till() {
  const blades = order.knives + order.bread;
  order.chips = Math.min(order.chips, blades);
  const most = { ...limit, chips: blades }, q = quote(order);
  slots.forEach((s, i) => s.classList.toggle('off', i < limit.knives ? i >= order.knives : i - limit.knives >= order.bread));
  for (const c of counts) {
    const k = c.dataset.key, [less, more] = c.querySelectorAll('button');
    c.querySelector('output').textContent = order[k];
    less.disabled = order[k] === 0; more.disabled = order[k] >= most[k];
  }
  $('sum').textContent = $('due').textContent = `£${q.total}`;
  $('parts').textContent = q.parts.length ? `${q.parts.join(', ')}.${q.saved ? ` £${q.saved} less than one by one.` : ''}` : 'Nothing on the rack yet.';
  select.replaceChildren(...Array.from({ length: limit.knives + 1 }, (_, n) => new Option(n, n)));
  select.value = order.knives;
  const extra = [order.bread && `${plural(order.bread, 'bread knife', 'bread knives')} at £${PRICE.bread}`, order.chips && `${plural(order.chips, 'chip', 'chips')} to repair at £${PRICE.chip}`].filter(Boolean);
  $('extras').textContent = extra.length ? `And ${extra.join(', ')}.` : '';
}
for (const c of counts) c.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { order[c.dataset.key] += i ? 1 : -1; till(); }));
select.addEventListener('change', () => { order.knives = Number(select.value); till(); });
till();

// ---------- signature 3: the slip is cut out of the page ----------
const slip = $('slip'), form = $('form'), done = $('done'), blade = slip.querySelector('.blade'), [ghost, cutline] = slip.querySelectorAll('.dash path');
const outline = () => { const d = `M0 0H${slip.clientWidth}V${slip.clientHeight}H0Z`; ghost.setAttribute('d', d); cutline.setAttribute('d', d); };
new ResizeObserver(outline).observe(slip);
outline();
function runBlade() {                                                   // once round the dashes, handle first, the way the first cut was made
  if (flat) return Promise.resolve();
  const length = cutline.getTotalLength(), start = performance.now(), time = 1500;
  cutline.style.visibility = 'visible'; cutline.style.strokeDasharray = length;
  return new Promise((finish) => {
    const step = (now) => {
      const a = ease.inOutSine(clamp((now - start) / time)) * length, on = (d) => cutline.getPointAtLength(clamp(d, 0, length));
      const p = on(a), q = on(a + 1), o = on(a - 1);
      cutline.style.strokeDashoffset = length - a;
      blade.style.transform = `translate(${p.x}px, ${p.y - blade.clientHeight / 2}px) rotate(${Math.atan2(q.y - o.y, q.x - o.x)}rad)`;
      if (now - start < time) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  });
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('name'), address = $('address');
  const wrong = !name.value.trim() ? [name, 'Add your name, so Ines knows whose knives they are.']
    : !address.value.trim() ? [address, 'Add the address of the doorstep.']
    : !/\bLS\d{1,2}\b/i.test(address.value) ? [address, 'Add an LS postcode to the address. We only collect in LS.']
    : !(order.knives + order.bread) ? [select, 'Add at least one knife.'] : null;
  for (const el of [name, address, select]) el.removeAttribute('aria-invalid');
  $('err').textContent = wrong ? wrong[1] : '';
  if (wrong) { wrong[0].setAttribute('aria-invalid', 'true'); wrong[0].focus(); return; }
  const text = message({ ...order, name: name.value.trim(), address: address.value.trim(), night: form.elements.night.value });
  await runBlade();
  $('said').textContent = text; $('send').href = `sms:${PHONE.sms}?body=${encodeURIComponent(text)}`;
  done.style.minHeight = `${slip.clientHeight}px`;
  form.hidden = true; done.hidden = false; slip.classList.add('cut'); done.focus({ preventScroll: true });
});
$('again').addEventListener('click', () => {
  done.hidden = true; form.hidden = false; slip.classList.remove('cut');
  blade.style.transform = ''; cutline.style.visibility = 'hidden'; $('name').focus();
});

// ---------- the scene: after the words, never before them ----------
const theme = createTheme(), front = $('front');
// The scene never waits for the web font. Until it comes, the canvas and the page show the same fallback; then the words
// printed on paper, steel and stone are printed again, in the moment the page's own words change.
let lateType = false;
document.fonts.addEventListener('loadingdone', () => { lateType = true; reprint(); });
function reprint() {
  if (!scene || !lateType) return;
  lateType = false;
  theme.retype(); scene.layout(); engine.wake();
}
async function start() {
  const { createScene } = await import('./scene.js');
  const made = await createScene({ container: $('stage'), theme, words: front, lane: $('lane'), sections: flat ? [$('top')] : [...document.querySelectorAll('.zone')] });
  await made.warm();
  scene = made;
  new ResizeObserver(() => { scene.layout(); engine.wake(); }).observe(document.body);
  document.documentElement.classList.add('live');
  reprint();
}
engine.onFrame(({ time, dt, still }) => {
  const heroP = at.hero(), nightP = at.night();
  masthead(heroP); thread();
  if (flat) { scene?.render({ hero: 0, night: 0, cut: 0, sharp: true, back: 1, time: 0, still: 9 }); return; }
  night(nightP, heroP); test(at.test(), dt);
  if (!scene) return;
  front.style.opacity = heroP > 0.001 ? 0 : 1; front.style.pointerEvents = heroP > 0.06 ? 'none' : '';
  scene.render({ hero: heroP, night: nightP, cut: trial.cut, sharp: trial.sharp, back: at.back(), time, still });
});
if (gl) requestAnimationFrame(() => setTimeout(start, 0));
