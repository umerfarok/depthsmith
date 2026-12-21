// depthsmith drawn path: an SVG line that follows real layout anchors and draws itself by progress.
// Inside one section it is the product's own line: a chart, a route on a map. Down the page it is a device that
// earns its place (references/concept.md, signature interactions) and is built as references/motion.md says
// ("A line down the page").
// - Build the points from DOM anchors after layout (anchor() below); the block rebuilds them on resize and
//   once the fonts are ready, so the line follows the real layout at every width.
// - draw(p) draws a share of the length. follow(p) draws down to a share of the host's height, so the tip stays
//   on the reading line however far the line swings sideways.
// - Keep it at least 40px from text. It is aria-hidden; under reduced motion, draw(1).

// The cubic segments of a smooth path through points [[x, y], ...] (Catmull-Rom converted to Beziers).
function segments(points, tension) {
  const t = tension / 3;
  return points.slice(0, -1).map((p1, i) => {
    const p0 = points[i - 1] || p1;
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    return ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  });
}

// Smooth path data through points [[x, y], ...].
export function smoothPath(points, tension = 0.5) {
  if (points.length < 2) return '';
  return `M ${points[0][0]} ${points[0][1]}${segments(points, tension).join('')}`;
}

// The point of an element in the coordinates of `host` (the element the SVG covers).
// ax, ay pick the spot on the element: 0 = left/top, 0.5 = centre, 1 = right/bottom.
export function anchor(el, host, ax = 0.5, ay = 0.5, dx = 0, dy = 0) {
  const r = el.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  return [r.left - h.left + r.width * ax + dx, r.top - h.top + r.height * ay + dy];
}

// createDrawnPath(host, buildPoints, options)
//   host: a positioned element; an SVG is laid over it (pointer-events none, aria-hidden).
//   buildPoints(host): returns the points to pass through, from current layout. Called on resize.
//   draw(p): draws the line from 0 (nothing) to 1 (whole).
//   follow(p): draws down to the share p of the host's height: the tip is where the line first reaches that
//     height, so it never runs ahead on a sideways swing. Feed it a chapter on the host whose start and end are
//     the reading line: engine.chapter(host, { start: 0.6, end: 0.6 }).
//   stations: the share of the length at each point buildPoints returned (0 for the first, 1 for the last);
//     a station is reached once progress passes it.
//   progress: the share drawn now.
export function createDrawnPath(host, buildPoints, {
  stroke = 'currentColor',
  width = 2,
  glow = false,
  tension = 0.5,
  dot = false,
} = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:1';
  const make = (w, o, blur) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    p.style.stroke = stroke;
    p.style.strokeWidth = w;
    p.style.opacity = o;
    if (blur) p.style.filter = `blur(${blur}px)`;
    svg.appendChild(p);
    return p;
  };
  const paths = glow ? [make(width * 5, 0.25, 6), make(width, 1, 0)] : [make(width, 1, 0)];
  // Measures one segment at a time, so each station's share is exact however the line loops.
  const scratch = document.createElementNS(NS, 'path');
  scratch.style.visibility = 'hidden';
  svg.appendChild(scratch);
  let head = null;
  if (dot) {
    head = document.createElementNS(NS, 'circle');
    head.setAttribute('r', width * 2.2);
    head.style.fill = stroke;
    svg.appendChild(head);
  }
  host.appendChild(svg);

  const STEP = 4; // px of length between the samples that map a height to a length
  let length = 1;
  let height = 1;
  let progress = 0;
  let stations = [];
  let reach = new Float32Array(0); // the lowest point reached by each sample, so the mapping only moves forward

  const shareAt = (y) => {
    const n = reach.length;
    if (n < 2 || y <= reach[0]) return 0;
    if (y >= reach[n - 1]) return 1;
    let lo = 0;
    let hi = n - 1; // reach[lo] < y <= reach[hi]
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (reach[mid] < y) lo = mid; else hi = mid;
    }
    return Math.min(1, ((lo + (y - reach[lo]) / (reach[hi] - reach[lo])) * STEP) / length);
  };

  const draw = (p) => {
    progress = p;
    const offset = length * (1 - p);
    for (const path of paths) path.style.strokeDashoffset = offset;
    if (head) {
      const pt = paths[0].getPointAtLength(length * p);
      head.setAttribute('cx', pt.x);
      head.setAttribute('cy', pt.y);
      head.style.opacity = p > 0.001 ? 1 : 0;
    }
  };

  const rebuild = () => {
    const points = buildPoints(host);
    const d = smoothPath(points, tension);
    for (const p of paths) p.setAttribute('d', d);
    height = Math.max(1, host.clientHeight);
    if (points.length < 2) {
      length = 1;
      stations = [];
      reach = new Float32Array(0);
      draw(progress);
      return;
    }
    length = paths[0].getTotalLength() || 1;
    for (const p of paths) p.style.strokeDasharray = `${length} ${length}`;

    const parts = segments(points, tension).map((seg, i) => {
      scratch.setAttribute('d', `M ${points[i][0]} ${points[i][1]}${seg}`);
      return scratch.getTotalLength();
    });
    const total = parts.reduce((a, b) => a + b, 0) || 1;
    let sum = 0;
    stations = [0, ...parts.map((l) => (sum += l) / total)];

    const n = Math.ceil(length / STEP) + 1;
    reach = new Float32Array(n);
    let low = -Infinity;
    for (let i = 0; i < n; i++) {
      low = Math.max(low, paths[0].getPointAtLength(Math.min(length, i * STEP)).y);
      reach[i] = low;
    }
    draw(progress);
  };

  const ro = new ResizeObserver(rebuild);
  ro.observe(host);
  rebuild();
  let gone = false; // the visitor may leave before the web font arrives
  document.fonts?.ready.then(() => { if (!gone) rebuild(); });

  return {
    draw,
    follow: (p) => draw(shareAt(p * height)),
    get stations() { return stations; },
    get progress() { return progress; },
    rebuild,
    svg,
    dispose() { gone = true; ro.disconnect(); svg.remove(); },
  };
}
