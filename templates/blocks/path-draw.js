// depthsmith drawn path: an SVG line that follows real layout anchors and draws itself by progress.
// A mechanism, not a signature: use it inside one section, where the product's own output is a line (a chart,
// a route on a map). A line that follows the scroll down the whole page is not used (references/concept.md).
// - Build the points from DOM anchors after layout (anchor() below); the block rebuilds them on resize and
//   once the fonts are ready, so the line follows the real layout at every width.
// - It draws with stroke-dasharray L and stroke-dashoffset L * (1 - p), where L is getTotalLength().
// - Keep it at least 40px from text. It is aria-hidden; under reduced motion, draw(1).

// Smooth path through points [[x, y], ...] (Catmull-Rom converted to cubic Beziers).
export function smoothPath(points, tension = 0.5) {
  if (points.length < 2) return '';
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const t = tension / 3;
    const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  }
  return d;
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
  let head = null;
  if (dot) {
    head = document.createElementNS(NS, 'circle');
    head.setAttribute('r', width * 2.2);
    head.style.fill = stroke;
    svg.appendChild(head);
  }
  host.appendChild(svg);

  let length = 0;
  let progress = 0;
  const rebuild = () => {
    const d = smoothPath(buildPoints(host), tension);
    for (const p of paths) p.setAttribute('d', d);
    length = paths[0].getTotalLength() || 1;
    for (const p of paths) p.style.strokeDasharray = `${length} ${length}`;
    draw(progress);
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
  const ro = new ResizeObserver(rebuild);
  ro.observe(host);
  rebuild();
  document.fonts?.ready.then(rebuild);

  return { draw, rebuild, svg, dispose() { ro.disconnect(); svg.remove(); } };
}
