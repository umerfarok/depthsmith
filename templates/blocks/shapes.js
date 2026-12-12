// depthsmith shapes: SVG extrusion, rounded boxes, tubes. See references/three.md.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Centre a geometry and scale it so its largest side equals `size`.
export function normalize(geometry, size = 2) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const centre = box.getCenter(new THREE.Vector3());
  const dims = box.getSize(new THREE.Vector3());
  geometry.translate(-centre.x, -centre.y, -centre.z);
  const s = size / Math.max(dims.x, dims.y, dims.z);
  geometry.scale(s, s, s);
  return geometry;
}

// Extrude SVG path data (one or more `d` strings, or a whole <svg> string) into one geometry.
// The bevel stays inside the outline: keep bevelSize below half the narrowest stroke of the drawing,
// or counters close and the mark swells.
export function extrudeSvg(svg, { depth = 40, bevel = 6, segments = 6, size = 2, curveSegments = 24 } = {}) {
  const markup = svg.trim().startsWith('<svg')
    ? svg
    : `<svg xmlns="http://www.w3.org/2000/svg">${[].concat(svg).map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  const data = new SVGLoader().parse(markup);
  const parts = [];
  for (const path of data.paths) {
    for (const shape of SVGLoader.createShapes(path)) {
      parts.push(new THREE.ExtrudeGeometry(shape, {
        depth,
        curveSegments,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel * 0.8,
        bevelOffset: -bevel * 0.8,
        bevelSegments: segments,
      }));
    }
  }
  if (!parts.length) throw new Error('extrudeSvg: no shapes found in the SVG');
  const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
  geometry.scale(1, -1, 1); // SVG y points down
  geometry.computeVertexNormals();
  return normalize(geometry, size);
}

export function roundedBox({ width = 1.6, height = 1, depth = 0.5, radius = 0.18, segments = 6 } = {}) {
  return new RoundedBoxGeometry(width, height, depth, segments, radius);
}

// A tube along points: ribbons, cables, threads.
export function tube(points, { radius = 0.04, tubularSegments = 200, radialSegments = 12, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed);
  return { geometry: new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed), curve };
}

// A turned profile: bottles, cups, buttons, dials. `profile` is [[radius, y], ...].
// fit: true centres it and scales it to `size`; false keeps the profile's own units, for parts that must
// line up with other true-scale geometry.
export function lathe(profile, { segments = 96, size = 2, fit = true } = {}) {
  const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(pts, segments);
  return fit ? normalize(geometry, size) : geometry;
}
