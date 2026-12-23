// The scroll, the films and the classes the style sheet answers to. Everything hangs on the engine's signal, so leaving the page
// takes it all down. The words and the controls work without it.
import { createEngine, range, ease } from './engine.js';
import { createSequence } from './sequence.js';

const upright = () => matchMedia('(max-width: 767px), (max-aspect-ratio: 1/1)').matches;
const frame = (i) => String(i).padStart(3, '0');
const put = (el, name, on) => { if (el && el.classList.contains(name) !== on) el.classList.toggle(name, on); };

// The opening's film by the scroll: it walks back, rests on the whole week, walks in, rests at the bare peg, and the apron goes up.
const film = (p) => 0.5 * ease.inOutSine(range(p, 0.1, 0.32)) + 0.3 * ease.inOutSine(range(p, 0.46, 0.64)) + 0.2 * range(p, 0.76, 0.92);
const BEATS = [[-1, 0.13], [0.27, 0.48], [0.6, 0.78], [0.87, 2]];

export function mount(root) {
  const engine = createEngine(), { signal } = engine, $ = (s) => root.querySelector(s);
  const still = engine.reduced || navigator.connection?.saveData === true;
  const play = (into, options) => { const seq = createSequence(into, options); signal.addEventListener('abort', seq.dispose); return seq.show; };
  const less = upright() ? '-small' : '', set = upright() ? 'tall' : 'wide', at = upright() ? [0.5, 0.3] : [0.5, 0.5];

  // ---------- the opening
  const opening = $('#opening'), beats = [...opening.querySelectorAll('.beat')], tag = $('.tag'), leads = $('.lead-line'), top = $('.top');
  const story = engine.chapter(opening, { smooth: 0.1 });
  const walk = still ? null : play($('.film'), { count: 60, at, src: (i) => `rail/${set}/${frame(i)}.webp`,
    sharp: Object.fromEntries([0, 0.5, 0.8, 1].map((p) => [p, `rail/${set}/sharp-${p.toFixed(2)}.webp`])) });

  // The menu of a phone closes when a link in it is followed.
  const menu = $('.links');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; }, { signal });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.open = false; }, { signal });

  // ---------- the rota fills from Monday, then the open shift goes to Nell
  const build = $('#features'), week = engine.chapter(build, { start: 0.75, over: 0.95 });
  put(build, 'play', !still);

  // ---------- the chat runs away upward, as far as it is long, and the card is left
  const swapping = $('#swaps'), chat = $('.chat'), swaps = engine.chapter(swapping);
  let far = 0;
  const reach = new ResizeObserver(() => { far = chat.offsetHeight + 40; });
  reach.observe(chat); signal.addEventListener('abort', () => reach.disconnect());

  // On a phone the rail is wider than the screen, and starts where the week is thickest.
  const line = $('.line'), sat = line.querySelectorAll('.plate')[5];
  line.scrollLeft = sat.offsetLeft - line.clientWidth / 2;

  // ---------- the light on the wall is the hour on the slider
  const opens = $('#opens'), hour = () => (opens.value - 6) / 6;
  const light = play($('.rest-film'), { count: 13, first: 13, at: upright() ? [0.86, 0.5] : [0.5, 0.5], src: (i) => `rail/rest${less}/${frame(i)}.webp` });
  light(hour());
  opens.addEventListener('input', () => light(hour()), { signal });

  // ---------- the rows cross into the file; the lamps of the passage go out
  const payroll = $('#payroll'), paid = engine.chapter(payroll, { start: 0.45, end: 0.4 });
  const end = engine.chapter($('#start'), { start: 0.6, end: 1, smooth: 0.1 });
  const dim = still ? null : play($('.close-film'), { count: 24, at: upright() ? [0.4, 0.5] : [0.5, 0.5], src: (i) => `rail/night${less}/${frame(i)}.webp` });

  engine.onFrame(({ reduced }) => {
    if (reduced) return;
    const p = story(), w = week(), s = swaps();
    walk?.(film(p));
    beats.forEach((b, i) => put(b, 'on', p > BEATS[i][0] && p < BEATS[i][1]));
    put(leads, 'on', p > 0.31 && p < 0.47);
    put(tag, 'on', p > 0.63 && p < 0.79);
    put(top, 'calm', p < 0.13);
    for (let d = 0; d < 7; d++) put(build, `on${d}`, w > 0.12 + d * 0.08);
    put(build, 'given', w > 0.86);
    const run = `translateY(${(-far * range(s, 0.04, 0.62)).toFixed(1)}px)`;
    if (chat.style.transform !== run) chat.style.transform = run;
    put(swapping, 'busy', s < 0.6);
    put(payroll, 'wait', paid() < 0.12);
    dim?.(end());
  });
  return engine.dispose;
}
