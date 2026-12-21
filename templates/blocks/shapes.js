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

const toMarkup = (svg) => (Array.isArray(svg) || !svg.trim().startsWith('<')
  ? `<svg xmlns="http://www.w3.org/2000/svg">${[].concat(svg).map((d) => `<path d="${d}"/>`).join('')}</svg>`
  : svg);

const lineOf = (a, b) => {
  const along = b.clone().sub(a).normalize();
  const inward = new THREE.Vector2(-along.y, along.x);
  return { along, inward, at: inward.dot(a), start: a };
};

// Where two edges meet once both have moved in by d.
function meet(e, f, d) {
  const turn = e.inward.cross(f.inward);
  if (Math.abs(turn) > 1e-3) {
    const [p, q] = [e.at + d, f.at + d];
    return new THREE.Vector2(p * f.inward.y - q * e.inward.y, q * e.inward.x - p * f.inward.x).divideScalar(turn);
  }
  return e.inward.dot(f.inward) > 0 ? f.start.clone().addScaledVector(f.inward, d) : null;
}

const tooWide = () => new Error('extrudeSvg: the bevel is wider than half of a part of this mark. Lower bevel.');

// The inner end of the bevel: for every point of the ring, where it is once the outline has moved in by d. Next to a
// sharp corner an edge shrinks to nothing before it has moved that far; it is dropped at that moment, its neighbours
// meet instead, and its points share their corner. The solid lies to the left of every edge.
function inset(ring, d) {
  const edges = ring.map((a, i) => ({ ...lineOf(a, ring[(i + 1) % ring.length]), i }));
  while (edges.length > 2) {
    const corners = (by) => edges.map((e, k) => meet(edges.at(k - 1), e, by));
    const [from, to] = [corners(0), corners(d)];
    if (to.includes(null)) throw tooWide();
    let first = -1;
    let soonest = Infinity;
    edges.forEach((e, k) => {
      const next = (k + 1) % edges.length;
      const before = from[next].clone().sub(from[k]).dot(e.along);
      const after = to[next].clone().sub(to[k]).dot(e.along);
      if (after <= 0 && before / (before - after) < soonest) { soonest = before / (before - after); first = k; }
    });
    if (first < 0) return ring.map((_, i) => to[Math.max(0, edges.findIndex((e) => e.i >= i))]);
    edges.splice(first, 1);
  }
  throw tooWide();
}

// One filled shape as a solid with a rounded bevel. The outline is kept to the point: the bevel is built inwards from it,
// ring by ring. Normals come from the profile, so flat faces stay flat under a glossy finish, curves are smooth, and a
// corner sharper than `crease` radians stays sharp. Group 0 is the two faces, group 1 the bevel and the sides.
function solid(shape, { depth, bevel, segments, curveSegments, crease }) {
  const { shape: outer, holes } = shape.extractPoints(curveSegments);
  const eps = new THREE.Box2().setFromPoints(outer).getSize(new THREE.Vector2()).length() * 1e-4;
  // SVG y points down. Outer rings run anticlockwise and holes clockwise, so the solid is always on the left.
  const rings = [outer, ...holes].map((list, k) => {
    const ring = list.map((p) => new THREE.Vector2(p.x, -p.y)).filter((p, i, all) => p.distanceTo(all[(i + 1) % all.length]) > eps);
    return THREE.ShapeUtils.isClockWise(ring) === (k > 0) ? ring : ring.reverse();
  });
  const inner = bevel > 0 ? rings.map((ring) => inset(ring, bevel)) : rings;

  const half = depth / 2 + bevel;
  const front = Array.from({ length: bevel > 0 ? segments + 1 : 1 }, (_, k) => {
    const a = bevel > 0 ? (k / segments) * (Math.PI / 2) : Math.PI / 2;
    return { inwards: 1 - Math.sin(a), z: half - bevel * (1 - Math.cos(a)), up: Math.cos(a), out: Math.sin(a) };
  });
  const profile = [...front, ...front.map((r) => ({ ...r, z: -r.z, up: -r.up })).reverse()];

  const box = new THREE.Box2().setFromPoints(rings[0]);
  const wide = box.getSize(new THREE.Vector2());
  const position = [];
  const normal = [];
  const uv = [];
  const push = (p, n, u, v) => { position.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); uv.push(u, v); };

  // The faces
  const contours = inner.map((ring) => ring.filter((p, i) => p !== ring.at(i - 1)));
  const points = contours.flat();
  const area = contours.reduce((sum, ring) => sum + THREE.ShapeUtils.area(ring), 0);
  let covered = 0;
  for (const triangle of THREE.ShapeUtils.triangulateShape(contours[0], contours.slice(1))) {
    const [a, b, c] = triangle.map((i) => points[i]);
    const twice = b.clone().sub(a).cross(c.clone().sub(a));
    covered += Math.abs(twice) / 2;
    const facing = twice > 0 ? [a, b, c] : [a, c, b];
    for (const side of [1, -1]) {
      for (const p of side > 0 ? facing : [...facing].reverse()) {
        push({ x: p.x, y: p.y, z: half * side }, { x: 0, y: 0, z: side }, (p.x - box.min.x) / wide.x, (p.y - box.min.y) / wide.y);
      }
    }
  }
  // Where a stroke is thinner than two bevels the inset outline folds over itself, and no triangles cover its area.
  if (Math.abs(covered - area) > area * 1e-3) throw bevel > 0 ? tooWide() : new Error('extrudeSvg: a path of this mark crosses itself. Unite its shapes first.');
  const faces = position.length / 3;

  // The bevel and the sides
  rings.forEach((ring, r) => {
    const n = ring.length;
    const outward = ring.map((a, i) => lineOf(a, ring[(i + 1) % n]).inward.negate());
    const shared = ring.map((_, i) => {
      const [e, f] = [outward.at(i - 1), outward[i]];
      return e.dot(f) > Math.cos(crease) ? e.clone().add(f).normalize() : null;
    });
    const lengths = ring.map((a, i) => a.distanceTo(ring[(i + 1) % n]));
    const total = lengths.reduce((x, y) => x + y, 0);
    let run = 0;
    ring.forEach((_, i) => {
      const j = (i + 1) % n;
      const at = (k, end) => {
        const { inwards, z, up, out } = profile[k];
        const v = end ? j : i;
        const p = ring[v].clone().lerp(inner[r][v], inwards);
        const o = shared[v] ?? outward[i];
        return [new THREE.Vector3(p.x, p.y, z), { x: o.x * out, y: o.y * out, z: up }, (run + (end ? lengths[i] : 0)) / total, (z + half) / (2 * half)];
      };
      for (let k = 0; k < profile.length - 1; k++) {
        const [a, b, c, d] = [at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1)];
        for (const t of [[a, b, c], [a, c, d]]) {
          if (t[0][0].equals(t[1][0]) || t[1][0].equals(t[2][0]) || t[0][0].equals(t[2][0])) continue;
          for (const vertex of t) push(...vertex);
        }
      }
      run += lengths[i];
    });
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.addGroup(0, faces, 0);
  geometry.addGroup(faces, position.length / 3 - faces, 1);
  return geometry;
}

const release = parseInt(THREE.REVISION);

// The drawing as separate solids, one per filled path, each with the fill colour the SVG gives it: a mark in several
// colours keeps them, and its parts can move on their own. They share one centre and one scale, so they stay in
// register. svg is a whole <svg> string, one `d` string or an array of them.
// The bevel stays inside the outline and is refused when it is wider than half the narrowest stroke. depth and bevel are in
// the SVG's units; the solid is depth plus two bevels thick.
export function extrudeParts(svg, { depth = 40, bevel = 6, segments = 6, size = 2, curveSegments = 24, crease = 0.6 } = {}) {
  const parts = [];
  for (const path of new SVGLoader().parse(toMarkup(svg)).paths) {
    const { fill, fillOpacity } = path.userData.style;
    if (fill === 'none' || fillOpacity === 0) continue;
    // Which outlines are holes: the loader works it out, and from three.js 0.185 the path does.
    for (const shape of release < 185 ? SVGLoader.createShapes(path) : path.toShapes()) {
      if (shape.holes.length && release > 174 && release < 181) throw new Error(`extrudeSvg: three.js 0.${release} fills the holes of a mark. Use 0.170, or 0.181 and newer`);
      const geometry = solid(shape, { depth, bevel, segments, curveSegments, crease });
      parts.push({ geometry, color: `#${path.color.getHexString()}` });
    }
  }
  if (!parts.length) throw new Error('extrudeSvg: no filled shapes in the SVG (outline its strokes first)');
  const box = new THREE.Box3();
  for (const { geometry } of parts) { geometry.computeBoundingBox(); box.union(geometry.boundingBox); }
  const centre = box.getCenter(new THREE.Vector3());
  const dims = box.getSize(new THREE.Vector3());
  const s = size / Math.max(dims.x, dims.y, dims.z);
  for (const { geometry } of parts) geometry.translate(-centre.x, -centre.y, -centre.z).scale(s, s, s);
  return parts;
}

// The whole drawing as one geometry. Its groups split the flat faces (0) from the bevel and sides (1), so a mark can
// wear two finishes: new THREE.Mesh(extrudeSvg(svg), [face, rim]). With one material, it covers both.
export function extrudeSvg(svg, options) {
  const parts = extrudeParts(svg, options).map((p) => p.geometry);
  if (parts.length === 1) return parts[0];
  const geometry = mergeGeometries(parts);
  let start = 0;
  for (const part of parts) {
    for (const g of part.groups) geometry.addGroup(start + g.start, g.count, g.materialIndex);
    start += part.attributes.position.count;
  }
  return geometry;
}

// segments: 3 (600 triangles) is smooth at a small radius. A hero with a wide one takes 6 to 8, a small prop or one of many 1.
export function roundedBox({ width = 1.6, height = 1, depth = 0.5, radius = 0.18, segments = 3 } = {}) {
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

// One draw call for each material in place of one for each part. A set built from forty boxes in four materials costs forty
// calls, and forty more for every light that casts a shadow; merged, it costs four. The parts stop being separate objects,
// so give `keep` whatever moves on its own (a lid, a wheel): it stays, and can be merged inside itself first.
export function mergeStatic(group, { keep = [] } = {}) {
  group.updateMatrixWorld(true);
  const toGroup = group.matrixWorld.clone().invert();
  const kinds = new Map();
  const visit = (o) => {
    if (keep.includes(o) || (!o.visible && o !== group)) return; // what is hidden has its own moment, with all that hangs from it
    o.children.forEach(visit);
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.children.length) return;
    const at = toGroup.clone().multiply(o.matrixWorld);
    if (at.determinant() < 0) return; // mirrored: its faces would turn inside out
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join();
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key).push([o, at]);
  };
  visit(group);
  for (const parts of kinds.values()) {
    if (parts.length < 2) continue;
    const shared = Object.keys(parts[0][0].geometry.attributes).filter((name) => parts.every(([o]) => o.geometry.attributes[name]));
    const geometry = mergeGeometries(parts.map(([o, at]) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!shared.includes(name)) g.deleteAttribute(name);
      g.clearGroups();
      return g.applyMatrix4(at);
    }));
    const [first] = parts[0];
    const mesh = new THREE.Mesh(geometry, first.material);
    Object.assign(mesh, { castShadow: first.castShadow, receiveShadow: first.receiveShadow, renderOrder: first.renderOrder });
    for (const o of new Set(parts.map(([part]) => part))) { o.removeFromParent(); o.geometry.dispose(); }
    group.add(mesh);
  }
  return group;
}
