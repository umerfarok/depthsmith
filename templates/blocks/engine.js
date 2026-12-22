// depthsmith scroll engine: every motion is a pure function of scroll position.
// See references/motion.md.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const range = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
// damp(current, target, seconds, dt) eases current toward target with a time constant in seconds, the same at any
// frame rate. For what the canvas draws (a camera, an object), never for HTML that scrolls with the page.
export const damp = (current, target, seconds, dt) => (seconds > 0 ? lerp(current, target, 1 - Math.exp(-dt / seconds)) : target);

export const ease = {
  linear: (t) => t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};

// Long work in short tasks, so a page that is still building its scene answers a tap. Await it between the parts: it gives
// the browser a turn when the last one was `ms` or more ago, and costs nothing when it was not.
//   const breathe = slices();
//   const boat = buildBoat(theme); await breathe();
//   const quay = buildQuay(theme); await breathe();
export function slices(ms = 10) {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < ms) return;
    await new Promise((done) => setTimeout(done));
    since = performance.now();
  };
}

// False on a machine without WebGL 2 (a locked-down browser, an old phone, a disabled GPU). Ask it once the words are painted,
// before three.js is fetched: such a page shows its stills and every word, and its controls still work (references/port.md).
// Opening a graphics context holds the page for 100 ms or more, so the one made to find out is the one the stage draws with.
const CONTEXT = { alpha: true, antialias: true, powerPreference: 'high-performance' };
let context = null;
export const canRender3D = () => !!(context ??= document.createElement('canvas').getContext('webgl2', CONTEXT));
// For stage.js: what its renderer starts from. A phone may have taken the context away while three.js was fetched (the visitor
// looked at another app): then the renderer opens one of its own.
export const takeContext = () => {
  const made = context;
  context = null;
  return made && !made.isContextLost() ? { ...CONTEXT, context: made, canvas: made.canvas } : CONTEXT;
};

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// createEngine() owns the one animation loop of the page.
//   engine.chapter(el, { start, end }) returns a getter for that section's progress, 0..1.
//     start: the viewport line (0 = top, 1 = bottom) the section's top is on when p = 0.
//     end:   the viewport line the section's bottom is on when p = 1.
//     A pinned chapter (tall section with a sticky stage) uses the defaults { start: 0, end: 1 }.
//     A section passing through the viewport uses { start: 1, end: 0 }.
//     over: in place of end, a length in screens, whatever the section's height. { start: 1, over: 1 } is the entry of a tall
//     pinned section: from its top at the bottom of the screen to its top at the top.
//     reducedAt: the progress shown under prefers-reduced-motion. 1 (the chapter's final state) by default;
//     use 0 for an exit chapter, such as a hero's progress out of view, so its resting state shows.
//     smooth: seconds of easing toward the scroll (0, the default, follows it exactly). Smoothed progress snaps on
//     a jump (a link, a reload, ?p=, Home or End) and on resize, and is exact under reduced motion, so at rest it
//     equals the plain progress. The getter's .raw() is the plain progress, for HTML that moves with the page.
//   engine.page() returns the page progress, 0..1.
//   engine.onFrame(fn) calls fn({ page, time, dt, reduced, still }) once per frame. still is the seconds since the
//     page last scrolled: idle motion settles once it passes five (references/phones-a11y.md).
//   rest: the loop stops after this many seconds without a scroll, a pointer, a key or a resize, once every chapter has
//     settled, and starts again at the next one: a page nobody touches costs no battery. Keep it above five, when idle
//     motion settles. Anything else that changes the scene (a model that arrives late, a new palette) calls engine.wake().
//   dispose(): stops the loop and takes every listener away. A page inside an app calls it when it leaves the screen, or each
//     visit leaves one more loop running. signal is aborted by it: give it to the page's own listeners,
//     button.addEventListener('click', fn, { signal: engine.signal }), and they go too.
//   ?p=0.42 in the URL scrolls to 42% of the page after load (for screenshots and tests).
export function createEngine({ rest = 8 } = {}) {
  const chapters = [];
  const frames = new Set();
  let vh = innerHeight;
  let max = 1;
  let page = 0;
  let last = performance.now();
  let lastY = scrollY;
  let stillY = lastY;
  let movedAt = performance.now();
  let reduced = reducedMotion();
  let running = true;
  let stirred = performance.now();
  let queued = 0;
  const life = new AbortController();
  const { signal } = life;

  const wake = () => {
    stirred = performance.now();
    if (running || signal.aborted) return;
    running = true;
    last = stirred;
    queued = requestAnimationFrame(tick);
  };

  const measure = () => {
    vh = innerHeight;
    max = Math.max(1, document.documentElement.scrollHeight - vh);
    for (const c of chapters) {
      const r = c.el.getBoundingClientRect();
      c.top = r.top + scrollY;
      c.height = r.height;
    }
  };

  // dt is the frame time in seconds. Without one (a resize, a new chapter) smoothed chapters snap to the scroll.
  const update = (dt = 0) => {
    const y = scrollY;
    // More than a screen in one frame is a jump, never a scroll: smoothed chapters land on it instead of playing
    // the story in between.
    const jump = Math.abs(y - lastY) > vh;
    lastY = y;
    page = clamp(y / max);
    for (const c of chapters) {
      const from = c.top - c.start * vh;
      const to = c.over ? from + c.over * vh : c.top + c.height - c.end * vh;
      c.p = reduced ? c.reducedAt : clamp((y - from) / Math.max(1, to - from));
      c.shown = c.smooth > 0 && dt > 0 && !jump && !reduced ? damp(c.shown, c.p, c.smooth, dt) : c.p;
      if (Math.abs(c.shown - c.p) < 1e-4) c.shown = c.p;
    }
  };

  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    update(dt);
    if (lastY !== stillY) { stillY = lastY; movedAt = now; }
    const still = (now - movedAt) / 1000;
    for (const fn of frames) fn({ page, time: now / 1000, dt, reduced, still });
    running = (now - stirred) / 1000 < rest || chapters.some((c) => c.shown !== c.p);
    if (running && !signal.aborted) queued = requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(() => { measure(); update(); wake(); });
  ro.observe(document.documentElement);
  addEventListener('resize', measure, { signal });
  for (const type of ['scroll', 'resize', 'pointermove', 'pointerdown', 'keydown', 'input', 'focusin', 'pageshow']) {
    addEventListener(type, wake, { passive: true, capture: true, signal });
  }
  document.addEventListener('visibilitychange', wake, { signal });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { reduced = e.matches; wake(); }, { signal });

  const jump = () => {
    const q = new URLSearchParams(location.search).get('p');
    if (q === null) return;
    measure();
    scrollTo({ top: clamp(parseFloat(q)) * max, behavior: 'instant' });
  };
  if (document.readyState === 'complete') requestAnimationFrame(jump);
  else addEventListener('load', () => requestAnimationFrame(jump), { signal });
  document.fonts?.ready.then(() => { measure(); update(); wake(); });

  queued = requestAnimationFrame(tick);

  return {
    chapter(el, { start = 0, end = 1, over = 0, reducedAt = 1, smooth = 0 } = {}) {
      if (!el) throw new Error('engine.chapter: element not found');
      const c = { el, start, end, over, reducedAt, smooth, top: 0, height: 1, p: 0, shown: 0 };
      chapters.push(c);
      measure();
      update();
      wake();
      const progress = () => c.shown;
      progress.raw = () => c.p;
      return progress;
    },
    page: () => page,
    onFrame(fn) { frames.add(fn); wake(); return () => frames.delete(fn); },
    measure,
    wake,
    signal,
    get reduced() { return reduced; },
    dispose() { life.abort(); ro.disconnect(); cancelAnimationFrame(queued); },
  };
}
