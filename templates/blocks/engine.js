// depthsmith scroll engine: every motion is a pure function of scroll position.
// See references/motion.md.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const range = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;

export const ease = {
  linear: (t) => t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// createEngine() owns the one animation loop of the page.
//   engine.chapter(el, { start, end }) returns a getter for that section's progress, 0..1.
//     start: the viewport line (0 = top, 1 = bottom) the section's top is on when p = 0.
//     end:   the viewport line the section's bottom is on when p = 1.
//     A pinned chapter (tall section with a sticky stage) uses the defaults { start: 0, end: 1 }.
//     A section passing through the viewport uses { start: 1, end: 0 }.
//     reducedAt: the progress shown under prefers-reduced-motion. 1 (the chapter's final state) by default;
//     use 0 for an exit chapter, such as a hero's progress out of view, so its resting state shows.
//   engine.page() returns the page progress, 0..1.
//   engine.onFrame(fn) calls fn({ page, time, dt, reduced }) once per frame.
//   ?p=0.42 in the URL scrolls to 42% of the page after load (for screenshots and tests).
export function createEngine() {
  const chapters = [];
  const frames = [];
  let vh = innerHeight;
  let max = 1;
  let page = 0;
  let last = performance.now();
  let reduced = reducedMotion();

  const measure = () => {
    vh = innerHeight;
    max = Math.max(1, document.documentElement.scrollHeight - vh);
    for (const c of chapters) {
      const r = c.el.getBoundingClientRect();
      c.top = r.top + scrollY;
      c.height = r.height;
    }
  };

  const update = () => {
    const y = scrollY;
    page = clamp(y / max);
    for (const c of chapters) {
      const from = c.top - c.start * vh;
      const to = c.top + c.height - c.end * vh;
      c.p = reduced ? c.reducedAt : clamp((y - from) / Math.max(1, to - from));
    }
  };

  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    update();
    for (const fn of frames) fn({ page, time: now / 1000, dt, reduced });
    requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(() => { measure(); update(); });
  ro.observe(document.documentElement);
  addEventListener('resize', measure);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { reduced = e.matches; });

  const jump = () => {
    const q = new URLSearchParams(location.search).get('p');
    if (q === null) return;
    measure();
    scrollTo({ top: clamp(parseFloat(q)) * max, behavior: 'instant' });
  };
  if (document.readyState === 'complete') requestAnimationFrame(jump);
  else addEventListener('load', () => requestAnimationFrame(jump));
  document.fonts?.ready.then(() => { measure(); update(); });

  requestAnimationFrame(tick);

  return {
    chapter(el, { start = 0, end = 1, reducedAt = 1 } = {}) {
      if (!el) throw new Error('engine.chapter: element not found');
      const c = { el, start, end, reducedAt, top: 0, height: 1, p: 0 };
      chapters.push(c);
      measure();
      update();
      return () => c.p;
    },
    page: () => page,
    onFrame(fn) { frames.push(fn); return () => frames.splice(frames.indexOf(fn), 1); },
    measure,
    get reduced() { return reduced; },
  };
}
