// depthsmith wire: the outline of any geometry as lines with a real width, drawn by progress. A blueprint before the thing
// is built, the skeleton under a finished object, a closing shot of the mark. materials.edges() is the 1px version.
//
//   const wire = createWire(extrudeSvg(LOGO, { bevel: 0 }), { color: theme.get('object'), width: 1.6 });
//   stage.scene.add(wire.lines);
//   engine.onFrame(() => wire.draw(chapter()));             // 0 nothing, 1 whole
//
// order: the direction it is drawn in: 'up', 'down', 'across' (left to right) or 'around' (the clock hand's way).
// Give it the geometry without its bevel: a rounded edge has no corner to draw, so its outline goes missing.
// threshold: the angle in degrees between two faces that makes an edge. A higher one keeps only real corners.
// Lines take whole colours and are not lit. Width is in CSS pixels; a phone wants about 1.2.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const ORDER = {
  up: (x, y) => y,
  down: (x, y) => -y,
  across: (x) => x,
  around: (x, y) => (Math.atan2(x, y) + Math.PI * 2) % (Math.PI * 2),
};

export function createWire(geometry, { color = '#ffffff', width = 1.5, threshold = 25, order = 'up', opacity = 1 } = {}) {
  if (!ORDER[order]) throw new Error(`createWire: order is one of ${Object.keys(ORDER).join(', ')}`);
  const edges = new THREE.EdgesGeometry(geometry, threshold);
  const p = edges.attributes.position.array;
  edges.dispose();
  if (!p.length) throw new Error('createWire: no edges at this threshold');
  const segments = [];
  for (let i = 0; i < p.length; i += 6) segments.push({ i, at: ORDER[order]((p[i] + p[i + 3]) / 2, (p[i + 1] + p[i + 4]) / 2) });
  segments.sort((a, b) => a.at - b.at);
  const sorted = new Float32Array(p.length);
  segments.forEach(({ i }, k) => sorted.set(p.subarray(i, i + 6), k * 6));
  const material = new LineMaterial({ color, linewidth: width, transparent: opacity < 1, opacity });
  const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(sorted), material);
  const count = segments.length;
  return {
    lines,
    material,
    draw(progress) {
      const n = Math.round(Math.min(1, Math.max(0, progress)) * count);
      lines.visible = n > 0;
      lines.geometry.instanceCount = n;
    },
  };
}
