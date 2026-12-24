// depthsmith image sequence: frames rendered offline, drawn to a canvas by scroll progress. The way the best
// hardware pages turn a photoreal product, where a live scene cannot reach its glass, metal or food
// (references/three.md, "A film"). scripts/model.mjs --film makes them.
// - Frame 0 loads at once, a first few when the film comes within two screens of the visitor, and the rest once it moves. A film
//   at the foot of the page costs nothing to somebody who never gets there, and one in the first screen nothing to somebody who
//   only reads the headline. They load first and last, then by halves (the middle, the quarters, ...), so a fast scroll early
//   shows a coarse turn rather than a frozen one, and the page draws the nearest frame that has arrived.
// - Frame 0 is the poster: draw it in the HTML too (an <img> under the canvas) so it is the largest paint.
// - Under reduced motion or Save-Data, show the rest frame as an image and do not create the sequence.
// - The browser keeps the decoded frames and may drop them under memory pressure, so size the frames for the
//   slot: about 1600px wide on a desktop, 800px on a phone, WebP or AVIF, 40 to 90 frames.
// - A film is a little soft, and nobody sees it while it moves. Where it comes to rest they look: give those places a sharp picture
//   (model.mjs --sharp), and it is laid over the film as soon as the scroll stands still there.
//
// createSequence(container, { count, src, sharp, fit, at, first, maxDpr, parallel })
//   count: how many frames; src(i): the URL of frame i (pick the phone set by width inside it).
//   sharp: { 0: 'film/sharp-0.00.webp', 1: 'film/sharp-1.00.webp' }, by the progress they stand at.
//   fit: 'cover' (fills the container, cropping) or 'contain' (shows the whole frame).
//   at: [0.5, 0.5], the point of the picture that stays in view when it is cropped, and of the container where it stands, as in
//     object-position: [0, 0] keeps the top left.
//   first: how many frames come before the film moves.
//   painter: createPrinter() of print.js, when the page prints on the filmed thing. It draws the frames instead of this file.
//   show(p): shows the frame for progress p (0..1). It draws only when the frame on screen changes.
//   ready: resolves once frame 0, the poster, has arrived, and rejects when it cannot be had.
//   loaded: how many frames have arrived.
export function createSequence(container, { count, src, sharp = {}, fit = 'cover', at = [0.5, 0.5], first = 9, maxDpr = 2, parallel = 6, painter } = {}) {
  if (!container) throw new Error('createSequence: container not found');
  if (!(count > 1)) throw new Error('createSequence: count must be 2 or more');
  if (typeof src !== 'function') throw new Error('createSequence: src(i) must return the URL of frame i');
  for (const p of Object.keys(sharp)) if (!(p >= 0 && p <= 1)) throw new Error(`createSequence: sharp takes places from 0 to 1, not "${p}"`);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(canvas);
  const ctx = painter ? null : canvas.getContext('2d');
  painter?.begin(canvas, () => settle(true));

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

  // Draws a picture the way CSS would fit it. i: the frame it is, or stands on.
  const put = (img, i, alpha = 1) => {
    if (painter) return painter.draw(img, i, { fit, at });
    const { width: cw, height: ch } = canvas;
    const scale = (fit === 'contain' ? Math.min : Math.max)(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    if (alpha === 1) ctx.clearRect(0, 0, cw, ch);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (cw - w) * at[0], (ch - h) * at[1], w, h);
    ctx.globalAlpha = 1;
  };

  let over = null; // the sharp picture that lies on the film now
  const paint = (again = false) => {
    const i = nearest();
    if (i < 0 || (i === shown && !again)) return;
    shown = i;
    if (!over) put(frames[i], i);
  };

  // The sharp pictures, by the frame they stand on. One fades in while the film rests there, and is gone at the first move. It is
  // drawn on the same canvas: a second one on top would cover the page's own words and links.
  const rests = new Map(Object.entries(sharp).map(([p, url]) => [Math.round(p * (count - 1)), { url, img: null }]));
  let resting = 0;
  let fading = 0;
  const settle = (again = false) => {
    clearTimeout(resting);
    cancelAnimationFrame(fading);
    again ||= Boolean(over);
    over = null;
    paint(again);
    const picture = rests.get(want)?.img;
    if (!picture) return;
    resting = setTimeout(() => {
      over = picture;
      let from;
      const fade = (now) => {
        from ??= now;
        const alpha = Math.min(1, (now - from) / 250);
        if (alpha < 1 && shown >= 0 && painter) painter.draw(frames[shown], shown, { fit, at, over: picture, alpha });
        else {
          if (alpha < 1 && shown >= 0) put(frames[shown], shown);
          put(picture, want, alpha);
        }
        if (alpha < 1) fading = requestAnimationFrame(fade);
      };
      fading = requestAnimationFrame(fade);
    }, 120);
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio, maxDpr);
    canvas.width = Math.max(1, Math.round(container.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(container.clientHeight * dpr));
    settle(true);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const fetchPicture = async (url) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode().catch((cause) => { throw new Error(`createSequence: ${url} did not load`, { cause }); });
    return img;
  };
  const fetchFrame = async (i) => {
    const img = await fetchPicture(src(i));
    if (disposed) return;
    frames[i] = img;
    loaded++;
    paint();
  };

  // A frame that fails is a broken path. It is said aloud, by its address, and the others still come: one lost frame shows as its
  // neighbour, and must not stop the film.
  let next = 1, busy = 0, reached = false, moved = false;
  const load = () => {
    if (!reached) return;
    const until = moved ? count : Math.min(count, first);
    while (busy < parallel && next < until && !disposed) {
      busy++;
      fetchFrame(order[next++]).catch(reportError).finally(() => { busy--; load(); });
    }
    for (const [i, picture] of rests) {
      if (picture.asked || !(moved || i === want)) continue;
      picture.asked = true;
      fetchPicture(picture.url).then((img) => { picture.img = img; if (!disposed && i === want) settle(); });
    }
  };
  const ready = fetchFrame(0);
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    reached = true;
    load();
  }, { rootMargin: '200% 0px' });
  near.observe(container);

  return {
    canvas,
    ready,
    get loaded() { return loaded; },
    show(p) {
      if (disposed) return;
      const next = Math.round(Math.min(1, Math.max(0, p)) * (count - 1));
      if (next === want) return;
      want = next;
      settle();
      if (!moved) { moved = true; load(); }
    },
    dispose() {
      disposed = true;
      ro.disconnect();
      near.disconnect();
      clearTimeout(resting);
      cancelAnimationFrame(fading);
      painter?.dispose();
      canvas.remove();
    },
  };
}
