// depthsmith image sequence: frames rendered offline, drawn to a canvas by scroll progress. The way the best
// hardware pages turn a photoreal product, where a live scene cannot reach its glass, metal or food
// (references/three.md, "A film"). scripts/model.mjs --film makes them.
// - Frame 0 loads at once, the rest when the film comes within two screens of the visitor: a film at the foot of the page costs
//   nothing to somebody who never gets there. They load first and last, then by halves (the middle, the quarters, ...), so a fast scroll early shows a
//   coarse turn rather than a frozen one, and the page draws the nearest frame that has arrived.
// - Frame 0 is the poster: draw it in the HTML too (an <img> under the canvas) so it is the largest paint.
// - Under reduced motion or Save-Data, show the rest frame as an image and do not create the sequence.
// - The browser keeps the decoded frames and may drop them under memory pressure, so size the frames for the
//   slot: about 1600px wide on a desktop, 800px on a phone, WebP or AVIF, 40 to 90 frames.

// - A film is a little soft, and nobody sees it while it moves. Where it comes to rest they look: give those places a sharp picture
//   (model.mjs --sharp), and it is laid over the film as soon as the scroll stands still there.

// createSequence(container, { count, src, sharp, fit, maxDpr, parallel })
//   count: how many frames; src(i): the URL of frame i (pick the phone set by width inside it).
//   sharp: { 0: 'film/sharp-0.00.webp', 1: 'film/sharp-1.00.webp' }, by the progress they stand at.
//   fit: 'cover' (fills the container, cropping) or 'contain' (shows the whole frame).
//   show(p): shows the frame for progress p (0..1). It draws only when the frame on screen changes.
//   ready: resolves once frame 0, the poster, has arrived.
//   loaded: how many frames have arrived.
export function createSequence(container, { count, src, sharp = {}, fit = 'cover', maxDpr = 2, parallel = 6 } = {}) {
  if (!container) throw new Error('createSequence: container not found');
  if (!(count > 1)) throw new Error('createSequence: count must be 2 or more');
  if (typeof src !== 'function') throw new Error('createSequence: src(i) must return the URL of frame i');

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const frames = new Array(count).fill(null);
  let want = 0;
  let shown = -1;
  let loaded = 0;
  let disposed = false;

  // Load order: first, last, then every frame halfway between two that are queued.
  const order = [];
  const queued = new Uint8Array(count);
  const queue = (i) => { if (!queued[i]) { queued[i] = 1; order.push(i); } };
  queue(0);
  queue(count - 1);
  for (let parts = 2; order.length < count; parts *= 2) {
    for (let k = 1; k < parts; k += 2) queue(Math.round((k * (count - 1)) / parts));
  }

  const nearest = () => {
    for (let d = 0; d < count; d++) {
      if (want - d >= 0 && frames[want - d]) return want - d;
      if (want + d < count && frames[want + d]) return want + d;
    }
    return -1;
  };

  // Draws a picture over a canvas the way CSS would fit it.
  const put = (to, img) => {
    const { width: cw, height: ch } = to.canvas;
    const scale = (fit === 'contain' ? Math.min : Math.max)(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    to.clearRect(0, 0, cw, ch);
    to.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  };

  // The sharp pictures, by the frame they stand on. One lies over the film while it rests there, and is gone at the first move.
  const rests = new Map(Object.entries(sharp).map(([p, url]) => [Math.round(p * (count - 1)), { url, img: null }]));
  const over = canvas.cloneNode();
  over.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0';
  if (rests.size) {
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(over);
  }
  let resting = 0;
  const rest = () => {
    clearTimeout(resting);
    over.style.transition = 'none';
    over.style.opacity = 0;
    const picture = rests.get(want)?.img;
    if (!picture) return;
    resting = setTimeout(() => {
      put(over.getContext('2d'), picture);
      over.style.transition = 'opacity 0.25s';
      over.style.opacity = 1;
    }, 120);
  };

  const paint = (force = false) => {
    const i = nearest();
    if (i < 0 || (i === shown && !force)) return;
    shown = i;
    const img = frames[i];
    put(ctx, img);
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio, maxDpr);
    canvas.width = Math.max(1, Math.round(container.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(container.clientHeight * dpr));
    Object.assign(over, { width: canvas.width, height: canvas.height });
    paint(true);
    rest();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // A frame that fails to load is a broken path: it rejects loudly rather than leaving a gap in the turn.
  const fetchPicture = async (url) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  };
  const fetchFrame = (i) => fetchPicture(src(i));

  let next = 0;
  let first;
  const ready = new Promise((resolve) => { first = resolve; });
  const worker = async () => {
    while (next < order.length && !disposed) {
      const i = order[next++];
      const img = await fetchFrame(i);
      if (disposed) return;
      frames[i] = img;
      loaded++;
      paint();
    }
  };
  fetchFrame(order[next++]).then((img) => {
    if (disposed) return;
    frames[0] = img;
    loaded++;
    paint();
    first();
  });
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    for (let k = 0; k < parallel; k++) worker();
    for (const [i, picture] of rests) fetchPicture(picture.url).then((img) => { picture.img = img; if (!disposed && i === want) rest(); });
  }, { rootMargin: '200% 0px' });
  near.observe(container);

  return {
    canvas,
    ready,
    get loaded() { return loaded; },
    show(p) {
      const next = Math.round(Math.min(1, Math.max(0, p)) * (count - 1));
      if (next === want) return;
      want = next;
      paint();
      rest();
    },
    dispose() {
      disposed = true;
      ro.disconnect();
      near.disconnect();
      clearTimeout(resting);
      canvas.remove();
      over.remove();
    },
  };
}
