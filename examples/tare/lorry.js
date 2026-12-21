// The lorry, its load and the weighbridge deck, in metres. x is the way the lorry drives, y is up, z is its right-hand side.
// Everything is merged by material, so a lorry is one draw call a material, and a queue of them is one InstancedMesh each.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- colours: roles of the page, and mixes of two of them for matter that has no role ----------
export function createPaints(theme) {
  const mixed = (a, b, t, options = {}) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.7, ...options });
    theme.onChange(() => m.color.set(theme.get(a)).lerp(new THREE.Color(theme.get(b)), t));
    return m;
  };
  const paints = {
    body: mixed('light', 'object', 0.17, { roughness: 0.42, metalness: 0 }),
    trim: mixed('light', 'object', 0.55, { roughness: 0.5, metalness: 0.35 }),
    tray: mixed('object', 'light', 0.18, { roughness: 0.55, metalness: 0.25 }),
    dark: mixed('ground', 'object', 0.16, { roughness: 0.75 }),
    glass: mixed('ground', 'object', 0.05, { roughness: 0.12, metalness: 0.2 }),
    lamp: mixed('paper', 'light', 0.1, { roughness: 0.3 }),
    stop: mixed('stop', 'ground', 0.1, { roughness: 0.4 }),
    rail: mixed('paper', 'light', 0, { roughness: 0.45 }),
  };
  // A quarry lorry is never clean: dust lies on what faces up, thickest behind the cab and at the tail, and rain draws it
  // out along the body. Worked out from the place on the lorry, so a crowd of copies carries it too.
  const dusty = (m, amount) => {
    const dust = { value: new THREE.Color() };
    theme.onChange(() => dust.value.set(theme.get('concrete')).lerp(new THREE.Color(theme.get('object')), 0.35));
    m.onBeforeCompile = (s) => {
      s.uniforms.dust = dust;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 dust; varying vec3 vSpot;
        float spot(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9871.7); }
        float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(spot(i), spot(i + vec2(1, 0)), f.x), mix(spot(i + vec2(0, 1)), spot(i + 1.0), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float lies = 0.5 * cloud(vSpot.xz * vec2(1.6, 7.0)) + 0.32 * cloud(vSpot.xz * vec2(5.0, 19.0)) + 0.18 * cloud(vSpot.xz * 46.0);
        lies = smoothstep(0.34, 0.86, lies + 0.16 * smoothstep(6.6, 5.0, vSpot.x) * step(4.9, vSpot.x) + 0.2 * smoothstep(-3.0, -7.0, vSpot.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, dust, lies * ${amount.toFixed(2)});`);
    };
    m.customProgramCacheKey = () => `dusty${amount}`;
  };
  dusty(paints.body, 0.62); dusty(paints.trim, 0.5); dusty(paints.tray, 0.75);
  return Object.assign(paints, { mixed });
}

// ---------- shape helpers ----------
const flat = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
};
const box = (x0, x1, y0, y1, z0, z1) => flat(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
const rodX = (x0, x1, y, z, r, sides = 8) => flat(new THREE.CylinderGeometry(r, r, x1 - x0, sides).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z));
const rodZ = (z0, z1, x, y, r, sides = 8) => flat(new THREE.CylinderGeometry(r, r, z1 - z0, sides).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2));
const rodY = (y0, y1, x, z, r, sides = 12) => flat(new THREE.CylinderGeometry(r, r, y1 - y0, sides).translate(x, (y0 + y1) / 2, z));
const pipe = (points, r, n = 24, sides = 6) => flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), n, r, sides));

// A rounded rectangle seen from above, as points; front and rear corners have their own radius.
let STEPS = 6;
function plan(xRear, xFront, half, rRear, rFront, steps = STEPS) {
  const pts = [];
  const corner = (cx, cz, r, from) => { for (let i = 0; i <= steps; i++) { const a = from + (i / steps) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
  corner(xFront - rFront, half - rFront, rFront, 0);
  corner(xRear + rRear, half - rRear, rRear, Math.PI / 2);
  corner(xRear + rRear, -half + rRear, rRear, Math.PI);
  corner(xFront - rFront, -half + rFront, rFront, Math.PI * 1.5);
  return pts;
}
// Rings of the same number of points joined into a skin, with a lid. y is a number or a function of x.
function loft(rings, { lid = true, crease = 0.55 } = {}) {
  const at = ([x, z], y) => [x, typeof y === 'function' ? y(x) : y, z];
  const v = [], push = (...p) => p.forEach((q) => v.push(...q));
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k], b = rings[k + 1], n = a.points.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const p = at(a.points[i], a.y), q = at(a.points[j], a.y), r = at(b.points[j], b.y), s = at(b.points[i], b.y);
      push(p, r, q, p, s, r);
    }
  }
  if (lid) {
    const top = rings.at(-1), n = top.points.length;
    const cx = top.points.reduce((s, p) => s + p[0], 0) / n;
    for (let i = 0; i < n; i++) push(at([cx, 0], top.y), at(top.points[(i + 1) % n], top.y), at(top.points[i], top.y));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return flat(toCreasedNormals(g, crease));
}

// ---------- the six-axle tipper ----------
export const LORRY = { length: 14.4, width: 2.55, tail: -7.2, nose: 7.2, tray: { x0: -7.0, x1: 3.72, half: 1.16, floor: 1.35, rail: 2.62 } };
// Axle positions from the nose back, and which of them belong to the tractor.
export const AXLES = [5.75, 3.05, 1.7, -2.9, -4.2, -5.5];

// lean: the same outline for a crowd, without the parts nobody sees at twenty pixels to the metre.
export function lorryGeometry({ lean = false } = {}) {
  const p = { body: [], trim: [], tray: [], dark: [], glass: [], lamp: [], stop: [] };
  STEPS = lean ? 2 : 6;
  const T = LORRY.tray;

  // Tractor chassis, in the gap behind the cab
  p.dark.push(box(0.6, 6.9, 0.75, 1.02, -0.46, -0.3), box(0.6, 6.9, 0.75, 1.02, 0.3, 0.46));
  p.trim.push(box(3.84, 4.92, 1.03, 1.07, -0.62, 0.62));                                   // catwalk
  if (!lean) for (let i = 0; i < 7; i++) p.dark.push(box(3.9 + i * 0.145, 3.93 + i * 0.145, 1.07, 1.085, -0.58, 0.58));
  p.trim.push(rodX(3.0, 4.75, 0.78, 1.02, 0.31, lean ? 6 : 16), rodX(3.0, 4.6, 0.78, -1.02, 0.31, lean ? 6 : 16)); // fuel tanks
  p.dark.push(box(3.3, 3.36, 0.6, 1.11, 0.72, 1.3), box(4.2, 4.26, 0.6, 1.11, 0.72, 1.3));
  // The coiled air and electric lines between tractor and trailer
  if (!lean) for (const [z, kind, turns] of [[-0.34, 'stop', 9], [-0.12, 'dark', 9], [0.14, 'lamp', 9]]) {
    const pts = [];
    for (let i = 0; i <= turns * 6; i++) { const t = i / (turns * 6), a = i * (Math.PI / 3); pts.push([4.86 - t * 0.98, 1.72 - Math.sin(t * Math.PI) * 0.34 + Math.sin(a) * 0.055, z + Math.cos(a) * 0.055]); }
    p[kind].push(pipe(pts, 0.017, turns * 10, 4));
  }

  // Cab: flat-fronted, the screen leaning back, a deflector on the roof
  const foot = plan(4.95, 7.2, 1.25, 0.1, 0.36);
  p.body.push(loft([
    { points: plan(4.95, 7.12, 1.22, 0.1, 0.32), y: 0.52 }, { points: foot, y: 0.66 }, { points: foot, y: 1.72 },
    { points: plan(4.95, 6.92, 1.23, 0.1, 0.34), y: 2.62 }, { points: plan(4.95, 6.78, 1.19, 0.12, 0.34), y: 2.86 },
    { points: plan(5.02, 6.6, 1.08, 0.14, 0.32), y: 2.95 },
  ]));
  p.dark.push(loft([{ points: plan(4.98, 7.23, 1.16, 0.1, 0.34), y: 0.36 }, { points: plan(4.98, 7.23, 1.16, 0.1, 0.34), y: 0.54 }], { lid: false }));
  // Windscreen: a dark band wrapped round the leaning front
  const screen = (x, half, r) => plan(4.95, x, half, 0.1, r).filter(([px]) => px > x - 0.34);
  const lower = screen(7.215, 1.235, 0.36), upper = screen(6.965, 1.215, 0.34);
  {
    const order = (list) => [...list].sort((a, b) => a[1] - b[1]);
    const a = order(lower), b = order(upper), v = [];
    for (let i = 0; i < a.length - 1; i++) {
      const P = [a[i][0], 1.72, a[i][1]], Q = [a[i + 1][0], 1.72, a[i + 1][1]], R = [b[i + 1][0], 2.56, b[i + 1][1]], S = [b[i][0], 2.56, b[i][1]];
      v.push(...P, ...R, ...Q, ...P, ...S, ...R);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    p.glass.push(flat(g));
  }
  p.glass.push(box(5.75, 6.72, 1.75, 2.45, 1.2, 1.262), box(5.75, 6.72, 1.75, 2.45, -1.262, -1.2));   // door glass
  // Sun visor across the front, tinted
  p.glass.push(loft([{ points: plan(6.72, 7.16, 1.12, 0.05, 0.2), y: (x) => 2.66 - (x - 6.7) * 0.22 }, { points: plan(6.72, 7.16, 1.12, 0.05, 0.2), y: (x) => 2.71 - (x - 6.7) * 0.22 }]));
  for (const z of [-0.7, 0, 0.7]) p.dark.push(box(6.6, 6.98, 2.72, 2.75, z - 0.02, z + 0.02));
  // Roof deflector, rising to the height of the tray, open at the back
  p.body.push(loft([
    { points: plan(4.98, 6.42, 1.06, 0.06, 0.42), y: 2.9 },
    { points: plan(4.98, 6.16, 1.0, 0.06, 0.4), y: (x) => 3.02 + (6.2 - x) * 0.36 },
    { points: plan(5.02, 6.04, 0.92, 0.06, 0.36), y: (x) => 3.06 + (6.2 - x) * 0.36 },
  ], { crease: 0.7 }));
  p.dark.push(box(4.94, 5.0, 2.95, 3.4, -0.94, 0.94));
  for (const z of [-0.66, -0.33, 0, 0.33, 0.66]) p.body.push(box(-0.5, 0.42, 0, 0.035, z - 0.03, z + 0.03).rotateZ(-0.346).translate(5.52, 3.31, 0)); // pressed ribs, up the deflector
  p.dark.push(box(5.0, 6.36, 2.9, 2.965, 1.075, 1.1), box(5.0, 6.36, 2.9, 2.965, -1.1, -1.075));   // the gap where the deflector is bolted down
  // Side fairings behind the cab
  p.body.push(box(4.36, 4.97, 1.1, 2.75, 1.13, 1.2), box(4.36, 4.97, 1.1, 2.75, -1.2, -1.13));
  // Roof: hatch, horns, two beacons, marker lamps, aerial
  p.dark.push(box(6.2, 6.5, 2.95, 2.985, -0.24, 0.24));
  if (!lean) p.trim.push(rodX(6.42, 6.86, 3.0, 0.62, 0.032), rodX(6.5, 6.86, 3.0, 0.74, 0.028));
  p.trim.push(rodZ(-0.98, 0.98, 6.28, 3.02, 0.022));
  for (const z of [-0.9, 0.9]) { if (!lean) p.dark.push(rodY(2.95, 3.04, 6.28, z, 0.1)); p.lamp.push(rodY(3.04, 3.17, 6.28, z, 0.085, lean ? 5 : 16)); }
  for (const z of [-0.98, -0.5, 0, 0.5, 0.98]) p.lamp.push(box(6.74, 6.8, 2.86, 2.9, z - 0.05, z + 0.05));
  // Mirrors on their arms, a kerb mirror on the near side
  for (const s of [-1, 1]) {
    p.dark.push(box(6.86, 6.92, 2.3, 2.36, s > 0 ? 1.2 : -1.52, s > 0 ? 1.52 : -1.2), loft([{ points: plan(6.8, 7.0, 0.13, 0.05, 0.08), y: 1.55 }, { points: plan(6.8, 7.0, 0.13, 0.05, 0.08), y: 2.4 }]).translate(0, 0, s * 1.5));
    p.dark.push(box(6.2, 6.62, 0.45, 0.95, s * 1.27 - 0.03, s * 1.27 + 0.03));                 // steps
    p.lamp.push(box(7.12, 7.24, 0.72, 0.92, s * 0.86 - 0.2, s * 0.86 + 0.2));                  // headlamps
  }
  p.dark.push(box(7.16, 7.22, 0.7, 1.55, -0.6, 0.6));                                           // grille
  if (!lean) for (let i = 0; i < 5; i++) p.trim.push(box(7.215, 7.235, 0.82 + i * 0.15, 0.85 + i * 0.15, -0.58, 0.58));

  // Trailer: chassis, tipping body, ribs, rail, ram housing, tailgate
  p.dark.push(box(-6.9, 2.6, 0.95, 1.2, -0.5, -0.36), box(-6.9, 2.6, 0.95, 1.2, 0.36, 0.5));
  const o = 1.235, t = 0.06;                                                                     // outer half width, wall
  p.body.push(box(T.x0 - t, T.x1 + t, 1.24, T.rail, o - t, o), box(T.x0 - t, T.x1 + t, 1.24, T.rail, -o, -o + t));
  p.body.push(box(T.x1, T.x1 + 0.08, 1.24, 2.96, -o, o));                                        // headboard
  p.body.push(box(T.x0 - 0.1, T.x0, 1.2, T.rail + 0.06, -o, o));                                 // tailgate
  p.tray.push(box(T.x0, T.x1, 1.24, T.floor, -o + t, o - t));                                    // floor
  p.body.push(box(T.x0 - 0.06, T.x1 + 0.04, T.rail, T.rail + 0.05, o - 0.09, o + 0.03), box(T.x0 - 0.06, T.x1 + 0.04, T.rail, T.rail + 0.05, -o - 0.03, -o + 0.09)); // top rails
  for (let i = 0; i <= 13; i += lean ? 13 : 1) { const x = T.x0 + 0.1 + i * ((T.x1 - T.x0 - 0.2) / 13); for (const s of [-1, 1]) p.body.push(box(x - 0.035, x + 0.035, 1.26, T.rail - 0.02, s > 0 ? o : -o - 0.055, s > 0 ? o + 0.055 : -o)); }
  p.body.push(box(3.5, T.x1, T.floor, 2.98, -0.27, 0.27));                                       // ram housing, inside the front
  p.trim.push(rodY(2.98, 3.03, 3.62, 0, 0.15, 20));
  // The sheet, rolled along the left rail on its crank arms
  p.dark.push(rodX(T.x0 + 0.1, T.x1 - 0.05, T.rail + 0.13, -o + 0.02, 0.085, 10));
  for (const x of [T.x0 - 0.13, T.x1 + 0.12]) p.trim.push(box(x - 0.02, x + 0.02, T.rail + 0.02, T.rail + 0.07, -o, 0.1), rodY(T.rail, T.rail + 0.1, x, 0.1, 0.05));
  // Ladder and platform at the front corner, bumper and lamps at the back
  p.trim.push(box(3.82, 4.02, 2.2, 2.24, 0.5, 1.15));
  p.dark.push(box(-7.2, -7.1, 0.6, 0.78, -1.2, 1.2));
  for (const s of [-1, 1]) p.stop.push(box(-7.23, -7.16, 0.62, 0.76, s * 0.95 - 0.2, s * 0.95 + 0.2));
  for (const z of [-0.9, 0, 0.9]) p.trim.push(rodY(T.rail - 0.1, T.rail + 0.12, T.x0 - 0.12, z, 0.045));

  // Wheels: singles in front, doubles on the drive, wide singles on the trailer. From above they are mostly shadow
  AXLES.forEach((x, i) => {
    const r = 0.5, sides = 14, wide = i === 2 ? 0.56 : 0.34;
    if (!lean) for (const s of [-1, 1]) p.dark.push(rodZ(s > 0 ? 1.24 - wide : -1.24, s > 0 ? 1.24 : -1.24 + wide, x, r, r, sides));
    if (!lean) for (const s of [-1, 1]) p.trim.push(rodZ(s > 0 ? 1.2 : -1.25, s > 0 ? 1.25 : -1.2, x, r, 0.24, 14));
  });
  for (const x of [1.7, 3.05]) for (const s of [-1, 1]) p.dark.push(box(x - 0.6, x + 0.6, 1.06, 1.1, s > 0 ? 0.62 : -1.24, s > 0 ? 1.24 : -0.62)); // mudguards
  STEPS = 6;
  return Object.fromEntries(Object.entries(p).map(([k, list]) => [k, mergeGeometries(list)]));
}

let shared = null;
export function buildLorry(paints) {
  shared ??= lorryGeometry();
  const group = new THREE.Group();
  for (const [k, g] of Object.entries(shared)) {
    const m = new THREE.Mesh(g, paints[k]);
    m.castShadow = ['body', 'tray', 'dark'].includes(k); m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

// ---------- what it carries ----------
// Seeded, so the same stones fall in the same place on every load.
const random = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise2 = (() => {
  const g = Array.from({ length: 256 }, random(7));
  const s = (t) => t * t * (3 - 2 * t);
  const at = (x, y) => g[((x & 15) * 16 + (y & 15)) & 255];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = s(x - xi), fy = s(y - yi); return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(xi, yi), at(xi + 1, yi), fx), THREE.MathUtils.lerp(at(xi, yi + 1), at(xi + 1, yi + 1), fx), fy); };
})();

// Broken stone as a tile: every piece is a facet with a tilt and a tone of its own, so one sun picks each out.
const SIZE = innerWidth < 768 ? 256 : 512;                   // a phone shows a metre of load at 48 px, a desktop at 95
function pieces({ cells, tilt, tone, gap, stretch = 1, size = SIZE, seed = 3 }) {
  const rnd = random(seed), n = cells;
  const px = new Float32Array(n * n), py = new Float32Array(n * n), nx = new Float32Array(n * n), ny = new Float32Array(n * n), tt = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { px[i] = rnd(); py[i] = rnd(); const a = rnd() * 6.283, r = Math.sqrt(rnd()) * tilt; nx[i] = Math.cos(a) * r; ny[i] = Math.sin(a) * r; tt[i] = 1 - tone * rnd(); }
  const colour = new Uint8ClampedArray(size * size * 4), normal = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x / size) * n, v = (y / size) * n, cx = Math.floor(u), cy = Math.floor(v);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = (cx + i + n) % n, gy = (cy + j + n) % n, k = gy * n + gx;
      const dx = cx + i + px[k] - u, dy = (cy + j + py[k] - v) * stretch, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
    }
    const edge = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / gap);
    const o = (y * size + x) * 4, c = 255 * tt[id] * (0.32 + 0.68 * edge);
    colour[o] = colour[o + 1] = colour[o + 2] = c; colour[o + 3] = 255;
    normal[o] = 127.5 + nx[id] * 127.5; normal[o + 1] = 127.5 + ny[id] * 127.5; normal[o + 2] = 127.5 + Math.sqrt(Math.max(0.05, 1 - nx[id] ** 2 - ny[id] ** 2)) * 127.5; normal[o + 3] = 255;
  }
  const tex = (data, srgb) => {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
    c.getContext('2d').putImageData(new ImageData(data, size, size), 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(colour, true), normalMap: tex(normal, false) };
}

// How each load lies. Heights are metres above the tray floor and follow the weight: stone sits low in two heaps, one for
// each tip of the loading shovel; barley, half as dense, is near the rail and struck level; concrete lies in slabs.
const heap = (x, z, at, long, high) => high * Math.exp(-(((x - at) / long) ** 2)) * (1 - 0.42 * (z / 1.16) ** 2);
export const LOADS = {
  stone: { tile: 1.5, height: (x, z) => 0.3 + heap(x, z, -4.4, 1.55, 1.0) + heap(x, z, 0.25, 1.65, 1.06) + (noise2(x * 2.1 + 40, z * 2.1 + 9) - 0.5) * 0.16 + (noise2(x * 5.3 + 4, z * 5.3 + 9) - 0.5) * 0.06, role: ['object', 'light', 0.12], texture: { cells: 42, tilt: 0.7, tone: 0.55, gap: 0.22 } },
  concrete: { tile: 2.4, height: (x, z) => 0.5 + heap(x, z, -4.0, 2.3, 0.55) + heap(x, z, 1.0, 1.6, 0.42) + (noise2(x * 2.6 + 4, z * 2.6 + 30) - 0.5) * 0.4, role: ['concrete', 'light', 0], texture: { cells: 34, tilt: 0.62, tone: 0.5, gap: 0.3 } },
  barley: { tile: 1.1, height: (x, z) => 1.02 + heap(x, z, -1.6, 4.6, 0.12) + (noise2(x * 1.1 + 12, z * 1.4 + 3) - 0.5) * 0.09 + Math.sin(x * 1.9 + z) * 0.018, role: ['barley', 'light', 0.32], texture: { cells: 46, tilt: 0.42, tone: 0.34, gap: 0.42, stretch: 0.55 } },
};

const chunkGeometry = (() => {
  const made = {};
  return (fine) => {
    if (made[fine]) return made[fine];
    const rnd = random(11), src = fine ? new THREE.IcosahedronGeometry(1, 0) : new THREE.OctahedronGeometry(1, 0), p = src.attributes.position, seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(2)).join();
      if (!seen.has(key)) seen.set(key, 0.72 + rnd() * 0.5);
      const s = seen.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
    }
    src.computeVertexNormals();
    return (made[fine] = src);
  };
})();

// A load, in the tray or lying on the ground on its own. scale: 0 empty to 1 full, a uniform-free squash of its height.
//   loose: the lorry is gone, so the edges run out into a slope and some pieces have rolled away.
export function buildLoad(kind, paints, { loose = false } = {}) {
  const L = LOADS[kind], T = LORRY.tray, group = new THREE.Group(), rnd = random(kind.length * 31);
  const pad = loose ? 0.62 : 0.02, x0 = T.x0 - pad, x1 = T.x1 - (loose ? 0.02 : 0.02) + pad, half = T.half + pad;
  const nx = loose ? 128 : 84, nz = loose ? 34 : 18;
  const g = new THREE.PlaneGeometry(x1 - x0, half * 2, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  const inside = (x, z) => {                                  // metres in from the tray's wall, rounded at the corners
    const dx = Math.min(x - T.x0, T.x1 - x), dz = T.half - Math.abs(z);
    return dx < 0.35 && dz < 0.35 ? 0.35 - Math.hypot(0.35 - dx, 0.35 - dz) : Math.min(dx, dz);
  };
  const height = (x, z) => {
    const h = L.height(THREE.MathUtils.clamp(x, T.x0, T.x1), THREE.MathUtils.clamp(z, -T.half, T.half));
    if (!loose) return h;
    const slope = THREE.MathUtils.smoothstep(inside(x, z) + (noise2(x * 0.83 + 3, z * 1.1 + 50) - 0.5) * 0.36 + (noise2(x * 4.7 + 1.3, z * 5.3 + 7) - 0.5) * 0.16, -0.42, 0.42);
    return h * slope - 0.03;
  };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); uv.setXY(i, x / L.tile, z / L.tile); }
  g.computeVertexNormals();
  const tex = (L.made ??= pieces(L.texture));
  const material = L.material ??= paints.mixed(L.role[0], L.role[1], L.role[2], { ...tex, roughness: 0.92, normalScale: new THREE.Vector2(1, 1) });
  const top = new THREE.Mesh(g, material);
  top.castShadow = loose; top.receiveShadow = true;
  group.add(top);

  // Pieces big enough to see one by one
  const count = { stone: loose ? 600 : 420, concrete: loose ? 640 : 520, barley: 0 }[kind];
  if (count) {
    const chunks = new THREE.InstancedMesh(chunkGeometry(kind === 'concrete'), L.chunk ??= paints.mixed(L.role[0], L.role[1], L.role[2], { roughness: 0.95, flatShading: true }), count);
    const d = new THREE.Object3D(), tone = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const away = loose && i < count * 0.3;
      let x, z;
      do {
        x = THREE.MathUtils.lerp(T.x0 - (away ? 0.7 : -0.1), T.x1 + (away ? 0.7 : -0.1), rnd());
        z = (rnd() * 2 - 1) * (T.half + (away ? 0.6 : -0.08));
      } while (away && inside(x, z) > 0.02);
      const big = kind === 'concrete' ? 0.045 + rnd() ** 4 * 0.27 : 0.03 + rnd() ** 3 * 0.045;
      const s = away ? big * 0.72 : big;
      d.position.set(x, Math.max(0, height(x, z)) + s * 0.25, z);
      d.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      d.scale.set(s * (1 + rnd() * 0.6), s * (kind === 'concrete' ? 0.5 + rnd() * 0.4 : 0.8), s);
      d.updateMatrix(); chunks.setMatrixAt(i, d.matrix);
      chunks.setColorAt(i, tone.setScalar(0.72 + rnd() * 0.42));
    }
    chunks.castShadow = kind === 'concrete'; chunks.receiveShadow = true;
    group.add(chunks);
  }
  group.userData.kind = kind;
  if (!loose) group.position.y = T.floor;
  return group;
}

// A heap for a crowd: the stone's outline on a coarse grid, in the tray. Each copy takes its own colour.
export function heapGeometry() {
  const T = LORRY.tray, g = new THREE.PlaneGeometry(T.x1 - T.x0, T.half * 2, 22, 6).rotateX(-Math.PI / 2).translate((T.x0 + T.x1) / 2, T.floor, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, T.floor + LOADS.stone.height(x, z) + 0.12); uv.setXY(i, x / 2.6, z / 2.6); }
  g.computeVertexNormals();
  return g;
}
export const stoneTexture = () => (LOADS.stone.made ??= pieces(LOADS.stone.texture));

// What falls off on the way: chips on the deck, most of them along the sides of the lorry
export function buildSpill(paints) {
  const rnd = random(77), n = 150, L = LOADS.stone;
  const m = new THREE.InstancedMesh(chunkGeometry(false), L.chunk ??= paints.mixed(L.role[0], L.role[1], L.role[2], { roughness: 0.95, flatShading: true }), n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const s = 0.012 + rnd() ** 3 * 0.034, side = rnd() < 0.5 ? -1 : 1;
    d.position.set((rnd() * 2 - 1) * 8.8, DECK.height + s * 0.4, side * (1.2 + rnd() ** 0.7 * 0.42)); d.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); d.scale.set(s * (1 + rnd() * 0.6), s * 0.8, s);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  }
  m.castShadow = false; m.receiveShadow = true;
  return m;
}

// ---------- the bridge ----------
export const DECK = { length: 18, width: 3.6, height: 0.3 };
const deckMade = new WeakMap();
export function buildDeck(paints, { ramps = true } = {}) {
  const made = deckMade.get(paints) ?? {};
  deckMade.set(paints, made);
  if (made[ramps]) return made[ramps].clone();
  const group = new THREE.Group(), { length, width, height } = DECK, a = length / 2, w = width / 2;
  // Tread plate: raised bars laid in pairs, each pair turned from the next, and two paths worn bright by tyres
  const s = 256, c = Object.assign(document.createElement('canvas'), { width: s, height: s }), x2 = c.getContext('2d');
  x2.fillStyle = '#8a8a8a'; x2.fillRect(0, 0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    x2.save(); x2.translate((i + 0.5) * 64, (j + 0.5) * 64); x2.rotate((i + j) % 2 ? Math.PI / 4 : -Math.PI / 4);
    x2.fillStyle = '#f2f2f2'; x2.beginPath(); x2.ellipse(0, 0, 25, 5.5, 0, 0, 7); x2.fill(); x2.restore();
  }
  const bars = new THREE.CanvasTexture(c); bars.wrapS = bars.wrapT = THREE.RepeatWrapping; bars.anisotropy = 8;
  const worn = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }), w2 = worn.getContext('2d'), rnd = random(5);
  w2.fillStyle = '#9a9a9a'; w2.fillRect(0, 0, 512, 128);
  for (const y of [28, 100]) { const g2 = w2.createLinearGradient(0, y - 17, 0, y + 17); g2.addColorStop(0, '#fff0'); g2.addColorStop(0.5, '#ffffffd0'); g2.addColorStop(1, '#fff0'); w2.fillStyle = g2; w2.fillRect(0, y - 17, 512, 34); }
  for (let i = 0; i < 260; i++) { w2.fillStyle = `rgba(${rnd() < 0.5 ? '20,20,30' : '255,255,255'},${rnd() * 0.12})`; w2.fillRect(rnd() * 512, rnd() * 128, 6 + rnd() * 70, 0.6 + rnd() * 2.2); }
  const map = new THREE.CanvasTexture(worn); map.colorSpace = THREE.SRGBColorSpace;
  const plateMaterial = (made.plate ??= paints.mixed('ground', 'object', 0.52, { roughness: 0.62, metalness: 0.35, map, bumpMap: bars, bumpScale: 1.4 }));
  const plateGeometry = new THREE.PlaneGeometry(length, width).rotateX(-Math.PI / 2).translate(0, height, 0);
  const plate = new THREE.Mesh(plateGeometry, plateMaterial);
  // The bump repeats, the wear does not: the bump gets its own transform
  bars.repeat.set(length / 0.5, width / 0.5);
  plate.receiveShadow = true;
  const dark = [], rail = [];
  dark.push(box(-a, a, 0, height - 0.004, -w, w));
  for (const x of [-3, 3]) dark.push(box(x - 0.02, x + 0.02, height, height + 0.004, -w, w));
  for (const m of [-8.6, -3.4, -2.6, 2.6, 3.4, 8.6]) for (const s2 of [-1, 1]) dark.push(box(m - 0.16, m + 0.16, height, height + 0.012, s2 * 1.44 - 0.07, s2 * 1.44 + 0.07));
  if (ramps) for (const e of [-1, 1]) {                                                         // slotted ramps
    const r = new THREE.BoxGeometry(2.2, 0.05, width).rotateZ(-e * Math.atan2(height, 2.2)).translate(e * (a + 1.1), height / 2, 0);
    dark.push(flat(r));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { /* slots are shallow bars, read as shadow lines */ dark.push(flat(new THREE.BoxGeometry(0.07, 0.03, 0.72).rotateZ(-e * Math.atan2(height, 2.2)).translate(e * (a + 0.28 + i * 0.42), height * (1 - (0.28 + i * 0.42) / 2.2) + 0.04, (j - 1) * 1.02))); }
  }
  // Guide rails in short lengths, their ends turned down
  for (let i = 0; i < 6; i++) for (const s2 of [-1, 1]) {
    const m = -7.5 + i * 3, z = s2 * (w - 0.1);
    rail.push(pipe([[m - 1.3, height, z], [m - 1.24, height + 0.3, z], [m - 1.05, height + 0.38, z], [m + 1.05, height + 0.38, z], [m + 1.24, height + 0.3, z], [m + 1.3, height, z]], 0.055, 14, 6));
  }
  const frame = new THREE.Mesh(mergeGeometries(dark), (made.frame ??= paints.mixed('ground', 'object', 0.22, { roughness: 0.6, metalness: 0.3 })));
  const rails = new THREE.Mesh(mergeGeometries(rail), paints.rail);
  for (const m of [frame, rails]) { m.castShadow = true; m.receiveShadow = true; }
  group.add(frame, plate, rails);
  made[ramps] = group;
  return group.clone();
}
