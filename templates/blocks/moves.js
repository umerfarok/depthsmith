// depthsmith moves: the two scroll moves whose measuring goes wrong when it is written by hand. Each is one entry in
// references/motion.md ("Scroll moves"); neither has a look of its own.
import { clamp, ease, lerp, range, reducedMotion } from './engine.js';

// A horizontal track inside a pinned chapter. It holds at every station, so each can be read, and moves between them.
//   <section class="chapter" style="height: 400vh"><div class="pin"> <ol class="rail"><li>...</li></ol> </div></section>
//   const track = createTrack(document.querySelector('.rail'), { hold: 0.5 });
//   engine.onFrame(() => { const s = track.update(chapter()); camera.position.x = s * 4; });
// hold: the share of each step spent standing still. update() returns the position in stations (1.5 is halfway from
// the second to the third), so the scene moves with the words. Under reduced motion do not call update(): the page's CSS
// lays the rail out as a vertical list.
export function createTrack(rail, { hold = 0.5, easing = ease.inOutCubic } = {}) {
  const stations = [...rail.children];
  if (stations.length < 2) throw new Error('createTrack: a track needs two stations or more');
  let stops = [];
  const measure = () => {
    const room = rail.parentElement.clientWidth;
    const inset = stations[0].offsetLeft;
    const end = Math.max(0, stations.at(-1).offsetLeft + stations.at(-1).offsetWidth + inset - room);
    stops = stations.map((s) => Math.min(end, s.offsetLeft - inset));
  };
  // The web font arriving reflows the words without resizing the pin, so every station is watched.
  const observer = new ResizeObserver(measure);
  for (const el of [rail.parentElement, ...stations]) observer.observe(el);
  measure();
  return {
    count: stations.length,
    update(p) {
      const x = clamp(p) * (stations.length - 1);
      const i = Math.min(stations.length - 2, Math.floor(x));
      const t = easing(range(x - i, hold / 2, 1 - hold / 2));
      rail.style.transform = `translate3d(${-lerp(stops[i], stops[i + 1], t)}px, 0, 0)`;
      return i + t;
    },
    dispose() { observer.disconnect(); },
  };
}

// Cards that stick under the header and stack: the next slides over the last, which recedes by how much is covered.
//   const stack = createStack([...document.querySelectorAll('.plan')], { top: 96, step: 14 });
//   engine.onFrame(() => stack.update());
// Each card gets --covered, 0 to 1, for the page to dim or blur it by. The cards share one parent, in order; that
// parent must not clip its overflow, or sticky does nothing. Under reduced motion they stay an ordinary list.
export function createStack(cards, { top = 96, step = 14, recede = 0.05 } = {}) {
  if (reducedMotion()) return { update() {} };
  cards.forEach((card, i) => {
    card.style.position = 'sticky';
    card.style.top = `${top + i * step}px`;
    card.style.transformOrigin = '50% 0';
  });
  const last = cards.map(() => -1);
  return {
    update() {
      const rects = cards.map((c) => c.getBoundingClientRect());
      cards.forEach((card, i) => {
        // How far the cards above it in the pile have come over it: one unit for each that has fully arrived.
        let covered = 0;
        for (let k = i + 1; k < cards.length; k++) {
          const from = rects[i].top + card.offsetHeight, to = top + k * step;
          covered += clamp((from - rects[k].top) / Math.max(1, from - to));
        }
        if (Math.abs(covered - last[i]) < 1e-3) return;
        last[i] = covered;
        card.style.setProperty('--covered', Math.min(1, covered).toFixed(3));
        card.style.transform = covered ? `scale(${1 - recede * covered})` : '';
      });
    },
  };
}
