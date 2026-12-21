// Hark's table: every thing on it, drawn in code. 1 unit = one square of the hearing chart = 20 dB = one octave = 14 cm.
// Each builder returns { group, quiet }: the group stands on y = 0, and `quiet` is a uniform from 0 (heard) to 1 (not
// heard). As it rises the glaze's colour goes and only the shape and its shadow stay on the cloth.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roundedBox } from '../../templates/blocks/shapes.js';
import { touched } from '../../templates/blocks/materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NONE = { value: 0 };

// ---------- materials that can go quiet ----------
export function createKit(theme) {
  const col = (role) => new THREE.Color(theme.get(role));
  const mix = (a, b, t) => col(a).lerp(col(b), t);
  const hush = { value: col('linen').lerp(col('paper'), 0.35) };
  const quieten = (m, quiet) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uQuiet = quiet; s.uniforms.uHush = hush;
      s.fragmentShader = `uniform float uQuiet; uniform vec3 uHush;\n${s.fragmentShader}`
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uHush, uQuiet);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - uQuiet;\n roughnessFactor = mix(roughnessFactor, 0.7, uQuiet);')
        // At a thing's outline the normal is carried past the edge and faces away: the glaze goes black there. It is held to the eye.
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 eye = normalize(vViewPosition); normal = normalize(normal + eye * max(0.0, 0.12 - dot(normal, eye))); nonPerturbedNormal = normal;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 1.0 - uQuiet;');
    };
    m.customProgramCacheKey = () => 'quiet';
    return m;
  };
  // matte: board, plastic, skin. glaze: china, enamel. steel: spoon, band, handle.
  // `touch` is how each has been handled: enamel poured by hand, steel polished by use, paint worn a little.
  // A lit screen has no such hand on it: touch: null.
  // Things that never go quiet share a material wherever colour and finish are the same, so the set merges into few draws.
  const shelf = new Map();
  const make = (Kind, base, hand) => (color, quiet = NONE, { touch = hand, ...o } = {}) => {
    const settings = { ...base, ...o, color }, build = () => { const m = quieten(new Kind(settings), quiet); return touch ? touched(m, touch) : m; }, plain = quiet === NONE && !Object.values(o).some((v) => v?.isTexture);
    const key = plain && `${Kind.name} ${new THREE.Color(color).getHexString()} ${JSON.stringify([o, touch])}`;
    if (!plain) return build();
    if (!shelf.has(key)) shelf.set(key, build());
    return shelf.get(key);
  };
  const matte = make(THREE.MeshStandardMaterial, { roughness: 0.62 }, { size: 0.16, drift: 0.035, wear: 0.05 });
  const glaze = make(THREE.MeshPhysicalMaterial, { roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 }, { size: 0.24, drift: 0.035, wear: 0.12, waver: 0.006 });
  const steel = (quiet = NONE, o = {}) => matte(col('steel'), quiet, { metalness: 1, roughness: 0.22, touch: { size: 0.1, drift: 0.03, wear: 0.1 }, ...o });
  return { theme, col, mix, matte, glaze, steel };
}

// ---------- geometry helpers ----------
export const add = (group, geometry, material, at, turn) => {
  const m = new THREE.Mesh(geometry, material);
  if (at) m.position.set(...at);
  if (turn) m.rotation.set(...turn);
  m.castShadow = true; m.receiveShadow = true;
  group.add(m);
  return m;
};
const turned = (profile, segments = 56) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), segments);
// A profile rounded through its points, so a pot has curves and not facets.
const flow = (points, n = 48) => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(Math.ceil(n * 0.55)).map((p) => [Math.max(p.x, 0.0001), p.y]);
const curveOf = (points) => new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
const wire = (points, radius, n = 48, sides = 8) => new THREE.TubeGeometry(curveOf(points), n, radius, sides);

// A tube whose section changes along its way: a spout, a banana. shape(t, a) is the radius at t along it, at angle a.
function sweep(curve, shape, { along = 72, around = 28 } = {}) {
  const pos = [], uv = [], idx = [];
  const frames = curve.computeFrenetFrames(along, false);
  for (let i = 0; i <= along; i++) {
    const t = i / along, c = curve.getPointAt(t), n = frames.normals[i], b = frames.binormals[i];
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2, r = shape(t, a);
      const p = c.clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
      pos.push(p.x, p.y, p.z); uv.push(t, j / around);
    }
  }
  const w = around + 1;
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) {
    const a = i * w + j, b = a + w;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function canvasTexture(w, h, draw, { repeat = false, anisotropy = 8, colour = true } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.redraw = (fn = draw) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h); fn(g, w, h); t.needsUpdate = true; };
  return t;
}
export const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// ---------- the cloth: plain weave, one square of the chart to a repeat ----------
export function cloth(kit, { width = 19, near = 9.2, far = -1.7, left = -6.5, ground = 'linen', stripe = 'thread' } = {}) {
  const { theme } = kit;
  const N = 1024, threads = 64, px = N / threads, rnd = seeded(11);
  const base = new THREE.Color(theme.get(ground)), dye = new THREE.Color(theme.get(stripe));
  // The wide stripe is a whole octave or 20 dB, the thin one half of that.
  const dyed = (k) => { const d = Math.min(k, threads - 1 - k); return d < 3 ? 1 : (k === 31 || k === 32) ? 0.62 : 0; };
  const shade = Array.from({ length: threads * 2 }, () => rnd() * 0.05), css = Array.from({ length: threads }, (_, k) => `#${base.clone().lerp(dye, dyed(k)).getHexString()}`);
  // One crossing over and one under, twice each way: the smallest piece that repeats. how(h) is the pixel for a thread that high.
  const crossing = (cell, how) => canvasTexture(cell * 2, cell * 2, (g, w) => {
    const img = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const over = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0, fx = (x % cell) / cell - 0.5, fy = (y % cell) / cell - 0.5;
      const across = over ? fx : fy, along = over ? fy : fx;
      img.data.set(how(Math.sqrt(Math.max(0, 1 - 3.4 * across * across)) * (0.72 + 0.28 * Math.cos(along * Math.PI))), (y * w + x) * 4);
    }
    g.putImageData(img, 0, 0);
  }, { repeat: true, anisotropy: 16, colour: false });
  const lit = crossing(px, (h) => [0, 0, 0, 255 * (0.14 - 0.14 * h)]);
  const map = canvasTexture(N, N, (g) => {
    for (let r = 0; r < threads; r++) for (let c = 0; c < threads; c++) {
      const over = (r + c) % 2 === 0, k = over ? c : r;
      g.fillStyle = css[k]; g.fillRect(c * px, r * px, px, px);
      g.fillStyle = `rgba(0,0,0,${shade[over ? k : threads + k]})`; g.fillRect(c * px, r * px, px, px);
    }
    g.fillStyle = g.createPattern(lit.image, 'repeat'); g.fillRect(0, 0, N, N);
  }, { repeat: true, anisotropy: 16 });
  const bump = crossing(32, (h) => [h * 255, h * 255, h * 255, 255]); bump.repeat.set(threads / 2, threads / 2);
  // The cloth lies on the table and falls over the far edge; a slow swell keeps it from being a board.
  const depth = near - far, drop = 2.2;
  const geometry = new THREE.PlaneGeometry(width, depth + drop, 64, 96);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  const swell = (x, z) => 0.012 * Math.sin(x * 1.7 + z * 0.6) + 0.01 * Math.sin(z * 2.3 - x * 0.9) - 0.022;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + left + width / 2;
    const s = p.getZ(i) + (depth + drop) / 2 - drop;         // distance in from the far edge, negative past it
    let z = far + s, y = swell(x, far + Math.max(s, 0));
    if (s < 0) {
      const q = -s, r = 0.16;
      y -= q < r ? r - Math.sqrt(r * r - q * q) : r + (q - r);
      z = far - Math.min(q, r) - 0.05 * Math.sin(x * 4) * Math.min(1, q);
    }
    p.setXYZ(i, x, y, z);
    uv.setXY(i, x, -(far + s));
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: 0.93 }));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- things that make a sound ----------
// A cup on its saucer, with two green bands, tea in it, and the spoon that rings.
export function cup(kit) {
  const quiet = { value: 0 }, group = new THREE.Group();
  const china = kit.glaze(kit.col('china'), quiet), band = kit.glaze(kit.mix('object', 'ground', 0.42), quiet);
  add(group, turned(flow([[0, 0.03], [0.2, 0.03], [0.22, 0], [0.27, 0.01], [0.42, 0.06], [0.56, 0.12], [0.575, 0.135], [0.55, 0.14], [0.4, 0.085], [0.26, 0.05], [0, 0.05]], 60)), china);
  add(group, turned([[0.522, 0.1315], [0.49, 0.1205]]), band);
  const outer = [[0.13, 0.05], [0.15, 0.08], [0.23, 0.16], [0.29, 0.28], [0.32, 0.42], [0.335, 0.55]];
  const side = new THREE.SplineCurve(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  const wall = side.getPoints(18).map((q) => [q.x, q.y]);
  const inside = side.getPoints(12).reverse().map((q) => [Math.max(q.x - 0.022, 0.0001), Math.max(q.y, 0.1)]);
  add(group, turned([[0, 0.05], ...wall, [0.33, 0.558], [0.32, 0.558], ...inside, [0, 0.1]]), china);
  for (const [a, b] of [[0.56, 0.66], [0.72, 0.76]]) add(group, turned(side.getPoints(50).slice(a * 50, b * 50 + 1).map((q) => [q.x + 0.0035, q.y])), band);
  add(group, new THREE.CircleGeometry(0.303, 48), kit.glaze(kit.col('tea'), quiet, { roughness: 0.12 }), [0, 0.49, 0], [-Math.PI / 2, 0, 0]);
  add(group, wire([[0.3, 0.46, 0], [0.42, 0.485, 0], [0.505, 0.41, 0], [0.47, 0.28, 0], [0.36, 0.2, 0], [0.255, 0.21, 0]], 0.03, 50), china);
  const s = new THREE.Group();
  s.position.set(-0.05, 0.13, 0.44); s.rotation.set(0, 0.32, 0.03);
  const bowl = new THREE.SphereGeometry(0.1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  bowl.scale(1.45, 0.42, 1);
  add(s, bowl, kit.steel(quiet, { side: THREE.DoubleSide }), [0.47, 0.05, 0]);
  const handle = sweep(curveOf([[0.34, 0.09, 0], [0.18, 0.12, 0], [-0.2, 0.07, 0], [-0.5, 0.06, 0]]), (t) => (t < 0.15 ? 0.03 - 0.08 * t : 0.018 + 0.022 * t ** 2.4) * (t > 0.97 ? 0.6 : 1), { along: 40, around: 14 });
  add(s, handle, kit.steel(quiet), [0, 0.01, 0]).scale.y = 0.45;
  group.add(s);
  return { group, quiet };
}

// The hob kettle: enamel, a black rim, a loose lid, a wooden grip.
export function kettle(kit) {
  const quiet = { value: 0 }, group = new THREE.Group();
  const enamel = kit.glaze(kit.mix('ground', 'object', 0.16), quiet, { roughness: 0.3 }), rim = kit.glaze(kit.col('soot'), quiet), steel = kit.steel(quiet);
  add(group, turned(flow([[0, 0], [0.62, 0], [0.72, 0.05], [0.8, 0.22], [0.79, 0.45], [0.68, 0.7], [0.5, 0.86], [0.4, 0.92]], 64), 72), enamel);
  add(group, new THREE.TorusGeometry(0.66, 0.02, 6, 64), rim, [0, 0.025, 0], [Math.PI / 2, 0, 0]);
  add(group, new THREE.TorusGeometry(0.4, 0.019, 8, 60), rim, [0, 0.925, 0], [Math.PI / 2, 0, 0]);
  add(group, turned(flow([[0.385, 0.925], [0.36, 0.965], [0.24, 1.01], [0.1, 1.03], [0, 1.032]], 30)), enamel);
  add(group, turned(flow([[0.03, 1.02], [0.035, 1.07], [0.08, 1.1], [0.09, 1.145], [0.06, 1.18], [0, 1.185]], 24), 40), rim);
  const pour = curveOf([[0.6, 0.36, 0], [0.86, 0.46, 0], [1, 0.68, 0], [1.14, 0.9, 0], [1.27, 0.98, 0]]);
  add(group, sweep(pour, (t, a) => (0.215 - 0.135 * t ** 0.8) * (1 + 0.1 * (1 - t) * Math.cos(2 * a)), { along: 28, around: 22 }), kit.glaze(kit.mix('ground', 'object', 0.16), quiet, { roughness: 0.3, side: THREE.DoubleSide }));
  add(group, new THREE.TorusGeometry(0.08, 0.014, 8, 36), rim, [1.27, 0.98, 0], [0, Math.PI / 2, 0]);
  for (const x of [-0.5, 0.5]) add(group, roundedBox({ width: 0.05, height: 0.16, depth: 0.12, radius: 0.02, segments: 2 }), enamel, [x * 0.98, 0.9, 0], [0, 0, x * -0.9]);
  add(group, wire([[-0.51, 0.93, 0], [-0.6, 1.2, 0], [-0.42, 1.5, 0], [0, 1.6, 0], [0.42, 1.5, 0], [0.6, 1.2, 0], [0.51, 0.93, 0]], 0.022, 80), steel);
  const grip = sweep(curveOf([[-0.36, 1.53, 0], [-0.18, 1.588, 0], [0, 1.603, 0], [0.18, 1.588, 0], [0.36, 1.53, 0]]), (t) => 0.05 + 0.02 * Math.sin(t * Math.PI), { along: 30, around: 18 });
  add(group, grip, kit.matte(kit.mix('wood', 'tea', 0.35), quiet, { roughness: 0.5, touch: { size: [0.8, 0.028, 0.028], drift: 0.3, wear: 0.16, waver: 0.0015 } }));
  return { group, quiet };
}

// The wind-up timer: its dial is up, so it reads from above.
export function timer(kit) {
  const quiet = { value: 0 }, group = new THREE.Group(), { theme } = kit;
  const body = kit.glaze(kit.mix('object', 'china', 0.12), quiet);
  add(group, turned(flow([[0, 0], [0.33, 0], [0.37, 0.03], [0.385, 0.1], [0.37, 0.16], [0.34, 0.18]], 30)), body);
  add(group, turned([[0.34, 0.18], [0.33, 0.2], [0, 0.2]]), body);
  const face = canvasTexture(512, 512, (g) => {
    g.fillStyle = theme.get('china'); g.fillRect(0, 0, 512, 512);
    g.translate(256, 256); g.fillStyle = theme.get('ink');
    for (let m = 0; m < 60; m++) { g.save(); g.rotate((m / 60) * Math.PI * 2); g.fillRect(m % 5 ? -2 : -4, -236, m % 5 ? 4 : 8, m % 5 ? 18 : 34); g.restore(); }
    g.font = '700 50px Solway, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let m = 0; m < 60; m += 10) { const a = (m / 60) * Math.PI * 2; g.fillText(String(m), Math.sin(a) * 166, -Math.cos(a) * 166 + 4); }
  });
  add(group, new THREE.CircleGeometry(0.325, 64), kit.matte(0xffffff, quiet, { map: face, roughness: 0.35 }), [0, 0.202, 0], [-Math.PI / 2, 0, 0]);
  const knob = new THREE.Group(); knob.position.y = 0.2; knob.rotation.y = -0.9; group.add(knob);
  add(knob, turned(flow([[0.12, 0], [0.125, 0.05], [0.115, 0.1], [0.09, 0.115], [0, 0.118]], 20), 48), body);
  add(knob, roundedBox({ width: 0.05, height: 0.1, depth: 0.27, radius: 0.022, segments: 2 }), body, [0, 0.12, -0.03]);
  add(knob, roundedBox({ width: 0.012, height: 0.006, depth: 0.12, radius: 0.003, segments: 1 }), kit.matte(kit.col('ink'), quiet), [0, 0.172, -0.09]);
  return { group, quiet, knob, faces: [face] };
}

// The telly's remote, its volume key bigger than the rest.
export function remote(kit) {
  const quiet = { value: 0 }, group = new THREE.Group();
  const shell = kit.matte(kit.col('soot'), quiet, { roughness: 0.42 }), key = kit.matte(kit.mix('steel', 'soot', 0.35), quiet, { roughness: 0.5 });
  const pale = kit.matte(kit.col('china'), quiet, { roughness: 0.4 });
  add(group, roundedBox({ width: 0.4, height: 0.13, depth: 1.45, radius: 0.055, segments: 4 }), shell, [0, 0.07, 0]);
  const keys = new THREE.InstancedMesh(turned(flow([[0.038, 0], [0.038, 0.014], [0.03, 0.022], [0, 0.024]], 8), 18), key, 18), m = new THREE.Matrix4();
  keys.castShadow = true;
  let i = 0;
  for (let c = -1; c <= 1; c++) for (const z of [-0.12, 0.06, 0.16, 0.26, 0.36, 0.52]) keys.setMatrixAt(i++, m.makeTranslation(c * 0.105, 0.132, z));
  group.add(keys);
  const rocker = roundedBox({ width: 0.09, height: 0.05, depth: 0.26, radius: 0.024, segments: 3 });
  add(group, rocker, pale, [-0.09, 0.14, -0.36]);
  add(group, rocker, key, [0.09, 0.14, -0.36]);
  add(group, turned(flow([[0.05, 0], [0.05, 0.02], [0.04, 0.028], [0, 0.03]], 8), 20), key, [-0.1, 0.13, -0.6]);
  return { group, quiet };
}

// The phone, ringing: the number is ours.
export function phone(kit) {
  const quiet = { value: 0 }, group = new THREE.Group(), { theme } = kit;
  add(group, roundedBox({ width: 0.62, height: 0.07, depth: 1.26, radius: 0.034, segments: 4 }), kit.matte(kit.col('soot'), quiet, { roughness: 0.3 }), [0, 0.036, 0]);
  const screen = canvasTexture(560, 1180, (g, w, h) => {
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 60); g.clip();
    g.fillStyle = theme.get('ground'); g.fillRect(0, 0, w, h);
    g.fillStyle = theme.get('light'); g.textAlign = 'center';
    g.font = '500 128px Solway, serif'; g.fillText('Hark', w / 2, 330);
    g.font = '400 54px "Atkinson Hyperlegible Next", sans-serif'; g.fillText('0191 498 0142', w / 2, 430);
    g.fillStyle = theme.get('muted-dark'); g.font = '400 42px "Atkinson Hyperlegible Next", sans-serif'; g.fillText('Tom or Maeve', w / 2, 510);
    g.fillStyle = theme.get('action'); g.beginPath(); g.arc(w / 2, 900, 96, 0, 7); g.fill();
    g.strokeStyle = theme.get('action-ink'); g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.arc(w / 2 + 26, 874, 64, Math.PI * 0.6, Math.PI * 1.0); g.stroke();
    g.restore();
  });
  add(group, new THREE.PlaneGeometry(0.575, 1.21), kit.matte(0x000000, quiet, { touch: null, roughness: 0.12, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0.85 }), [0, 0.0725, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  return { group, quiet, faces: [screen] };
}

// The banana. Audiologists call the place where speech lies on the chart "the speech banana".
export function banana(kit) {
  const quiet = { value: 0 }, group = new THREE.Group(), { theme } = kit;
  const R = 1.02, half = 0.98;
  const curve = curveOf(Array.from({ length: 9 }, (_, i) => { const a = -half + (i / 8) * half * 2; return [Math.sin(a) * R, 0, Math.cos(a) * R - R * 0.8]; }));
  const skin = canvasTexture(1024, 256, (g, w, h) => {
    const dark = theme.get('tea'), leaf = theme.get('object'), soot = theme.get('soot');
    const wash = (x0, x1, color, a) => { const l = g.createLinearGradient(x0, 0, x1, 0); l.addColorStop(0, color); l.addColorStop(1, `${color}00`); g.globalAlpha = a; g.fillStyle = l; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h); g.globalAlpha = 1; };
    g.fillStyle = theme.get('action'); g.fillRect(0, 0, w, h);
    wash(40, 260, leaf, 0.5); wash(w - 20, w - 190, leaf, 0.35);
    g.globalAlpha = 0.16; g.fillStyle = dark; for (let k = 0; k < 5; k++) g.fillRect(0, ((k + 0.5) / 5) * h - 3, w, 6);
    const rnd = seeded(5);
    for (let k = 0; k < 170; k++) { g.globalAlpha = 0.18 + rnd() * 0.45; const x = 200 + rnd() * 700, y = rnd() * h, r = 0.7 + rnd() * rnd() * 5; g.beginPath(); g.ellipse(x, y, r * (1 + rnd() * 1.6), r * 0.7, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1; wash(0, 70, soot, 0.9); g.fillStyle = soot; g.fillRect(w - 16, 0, 16, h); wash(w - 16, w - 60, soot, 0.8);
  });
  const shape = (t, a) => {
    const body = 0.205 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06) / 0.98))) ** 0.42;
    const stem = 0.052 + 0.02 * (1 - Math.min(1, t / 0.03));
    const r = t < 0.15 ? THREE.MathUtils.lerp(stem, Math.max(body, stem), THREE.MathUtils.smoothstep(t, 0.055, 0.15)) : Math.max(body, 0.035);
    return r * (1 + 0.055 * Math.cos(5 * a));
  };
  add(group, sweep(curve, shape, { along: 64, around: 30 }), kit.matte(0xffffff, quiet, { map: skin, roughness: 0.46 }), [0, 0.19, 0]);
  for (const t of [0, 1]) { const c = curve.getPointAt(t); add(group, new THREE.SphereGeometry(t ? 0.036 : 0.07, 12, 8), kit.matte(kit.col('soot'), quiet), [c.x, 0.19, c.z]); }
  return { group, quiet };
}

// A letter biscuit: one sound of speech, laid where that sound lies on the chart.
export function biscuit(kit, letter, seed = 1) {
  const quiet = { value: 0 }, group = new THREE.Group(), { theme } = kit;
  const word = (g, y = 0) => {
    g.font = `700 ${letter.length > 1 ? 118 : 150}px Solway, serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(letter, 128, y + (letter.length > 1 ? 166 : /[gpjy]/.test(letter) ? 158 : 172));
  };
  const top = canvasTexture(256, 256, (g, w) => {
    const rnd = seeded(seed * 97 + 13);
    g.fillStyle = theme.get('biscuit'); g.fillRect(0, 0, w, w);
    const l = g.createRadialGradient(128, 128, 60, 128, 128, 132); l.addColorStop(0, `${theme.get('tea')}00`); l.addColorStop(1, theme.get('tea')); g.globalAlpha = 0.6; g.fillStyle = l; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 260; k++) { g.globalAlpha = 0.05 + rnd() * 0.13; g.fillStyle = theme.get(rnd() > 0.5 ? 'tea' : 'china'); g.beginPath(); g.arc(rnd() * w, rnd() * w, 1 + rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = theme.get('ink'); word(g);
  });
  const relief = canvasTexture(256, 256, (g, w) => {
    g.fillStyle = '#bbb'; g.fillRect(0, 0, w, w); g.strokeStyle = '#555'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.fillStyle = '#000'; word(g);
  }, { colour: false });
  add(group, turned(flow([[0, 0], [0.2, 0], [0.225, 0.02], [0.23, 0.045], [0.215, 0.07], [0.2, 0.078]], 16), 48), kit.matte(kit.mix('biscuit', 'tea', 0.3), quiet, { roughness: 0.85, touch: { size: 0.05, drift: 0.14, wear: 0.06, waver: 0.003 } }));
  const turn = (seeded(seed * 41 + 7)() - 0.5) * 0.5;
  add(group, new THREE.CircleGeometry(0.202, 40), kit.matte(0xffffff, quiet, { map: top, bumpMap: relief, bumpScale: 1.6, roughness: 0.82 }), [0, 0.0785, 0], [-Math.PI / 2, 0, turn]).castShadow = false;
  return { group, quiet, faces: [top, relief] };
}

// ---------- what comes out of the van ----------
// Audiometric headphones: a tight steel band, red on the right ear, blue on the left.
export function headphones(kit) {
  const group = new THREE.Group(), pad = kit.matte(kit.col('soot'), NONE, { roughness: 0.78 }), steel = kit.steel();
  const flat = (w, k) => (t, a) => w(t) / Math.sqrt((Math.cos(a) * k) ** 2 + Math.sin(a) ** 2);
  add(group, sweep(curveOf([[-0.62, 0.36, 0.04], [-0.74, 0.36, -0.5], [-0.5, 0.36, -1.05], [0, 0.36, -1.28], [0.5, 0.36, -1.05], [0.74, 0.36, -0.5], [0.62, 0.36, 0.04]]), flat(() => 0.1, 5.5), { along: 56, around: 14 }), steel);
  add(group, sweep(curveOf([[-0.52, 0.36, -0.98], [-0.28, 0.36, -1.18], [0, 0.36, -1.25], [0.28, 0.36, -1.18], [0.52, 0.36, -0.98]]), flat((t) => 0.13 * Math.sin(Math.PI * (0.04 + 0.92 * t)) ** 0.3, 2), { along: 28, around: 16 }), pad);
  for (const [s, role] of [[-1, 'ear-r'], [1, 'ear-l']]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.55, 0.36, 0.06); ear.rotation.z = s * Math.PI / 2; group.add(ear);
    add(ear, new THREE.TorusGeometry(0.2, 0.115, 12, 36), pad, [0, 0.12, 0], [Math.PI / 2, 0, 0]);
    add(ear, turned(flow([[0, -0.15], [0.27, -0.14], [0.33, -0.08], [0.33, 0], [0.29, 0.06]], 24), 56), kit.glaze(kit.col(role)));
    add(ear, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), steel, [0, -0.16, 0]);
  }
  return { group };
}
// The portable audiometer: a sloped, pale instrument with a small green window.
export function audiometer(kit) {
  const group = new THREE.Group(), { theme } = kit;
  const side = new THREE.Shape();
  side.moveTo(0, 0); side.lineTo(1.3, 0); side.quadraticCurveTo(1.38, 0, 1.38, 0.08); side.lineTo(1.38, 0.15); side.quadraticCurveTo(1.37, 0.2, 1.3, 0.21);
  side.lineTo(0.42, 0.44); side.lineTo(0.12, 0.47); side.quadraticCurveTo(0, 0.47, 0, 0.36); side.lineTo(0, 0);
  const shell = new THREE.ExtrudeGeometry(side, { depth: 2.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 });
  shell.rotateY(-Math.PI / 2); shell.translate(1.05, 0.03, -0.69);
  add(group, shell, kit.matte(kit.mix('china', 'steel', 0.25), NONE, { roughness: 0.48 }));
  // The deck is tilted with the case: keys and the window sit on it.
  const deck = new THREE.Group(); deck.position.set(0, 0.365, 0.17); deck.rotation.x = Math.atan2(0.23, 0.88); group.add(deck);
  const lcd = canvasTexture(640, 220, (g, w, h) => {
    g.fillStyle = theme.get('ground'); g.fillRect(0, 0, w, h); g.fillStyle = theme.get('object');
    g.font = '600 74px "Atkinson Hyperlegible Next", sans-serif'; g.fillText('R', 34, 90); g.fillText('4000 Hz', 130, 90); g.fillText('60 dB HL', 34, 184);
  });
  add(deck, roundedBox({ width: 0.98, height: 0.03, depth: 0.36, radius: 0.012, segments: 2 }), kit.matte(kit.col('soot')), [0, 0.012, -0.25]);
  add(deck, new THREE.PlaneGeometry(0.88, 0.28), kit.matte(0x000000, NONE, { touch: null, emissive: 0xffffff, emissiveMap: lcd, emissiveIntensity: 0.9, roughness: 0.2 }), [0, 0.03, -0.25], [-Math.PI / 2, 0, 0]).castShadow = false;
  const cap = roundedBox({ width: 0.17, height: 0.06, depth: 0.1, radius: 0.025, segments: 2 }), dial = turned(flow([[0.13, 0], [0.13, 0.07], [0.11, 0.1], [0, 0.105]], 14), 40);
  const keys = new THREE.InstancedMesh(cap, kit.matte(kit.mix('steel', 'soot', 0.55)), 10), m = new THREE.Matrix4();
  keys.castShadow = true;
  let i = 0;
  for (let c = -2; c <= 2; c++) for (const z of [0.12, 0.3]) keys.setMatrixAt(i++, m.makeTranslation(c * 0.24, 0.028, z));
  deck.add(keys);
  for (const [x, role] of [[-0.8, 'ear-r'], [0.8, 'ear-l']]) {
    add(deck, cap, kit.matte(kit.col(role)), [x, 0.028, 0.12]);
    add(deck, dial, kit.matte(kit.col('soot')), [x, 0, -0.24]);
  }
  return { group, faces: [lcd], lcd };
}
// The response button the person holds: press it when you hear the tone, however faint.
export function button(kit) {
  const group = new THREE.Group();
  add(group, turned(flow([[0, -0.42], [0.1, -0.42], [0.125, -0.38], [0.13, 0], [0.115, 0.36], [0.09, 0.4], [0, 0.4]], 30), 40), kit.matte(kit.col('soot'), NONE, { roughness: 0.5 }), [0, 0.13, 0], [Math.PI / 2, 0, 0]);
  const knob = add(group, turned(flow([[0.066, 0], [0.066, 0.07], [0.05, 0.1], [0, 0.108]], 16), 32), kit.glaze(kit.col('action')), [0, 0.13, 0.39], [Math.PI / 2, 0, 0]);
  return { group, knob };
}
// A cable from here to there, lying on the cloth.
export function cable(kit, points, radius = 0.022) {
  const group = new THREE.Group();
  add(group, wire(points, radius, 110, 6), kit.matte(kit.col('soot')));
  return { group };
}

// ---------- the result ----------
// A ring for the right ear, a cross for the left, in glazed enamel, and the thread that joins them.
// Many of one kind in one draw. set(i, matrix) puts one down; a scale of nothing takes it away.
function many(geometry, material, n) {
  const mesh = new THREE.InstancedMesh(geometry, material, n);
  mesh.frustumCulled = false; mesh.castShadow = true;
  return mesh;
}
export function rings(kit, n) {
  const g = new THREE.TorusGeometry(0.15, 0.036, 10, 40); g.rotateX(Math.PI / 2); g.translate(0, 0.034, 0);
  return many(g, kit.glaze(kit.col('ear-r')), n);
}
export function crosses(kit, n) {
  const bar = (turn) => { const g = roundedBox({ width: 0.42, height: 0.062, depth: 0.075, radius: 0.028, segments: 2 }); g.rotateY(turn); g.translate(0, 0.034, 0); return g; };
  return many(mergeGeometries([bar(Math.PI / 4), bar(-Math.PI / 4)]), kit.glaze(kit.col('ear-l')), n);
}
// The threads lie along x, one unit long, and are stretched between two marks.
export function threads(kit, role, n) {
  const g = new THREE.CylinderGeometry(0.017, 0.017, 1, 8); g.rotateZ(-Math.PI / 2); g.translate(0.5, 0, 0);
  return many(g, kit.matte(kit.col(role), NONE, { roughness: 0.7 }), n);
}
// The soft dark under everything that stands on the cloth, all in one draw.
export function contacts(n) {
  const flat = contact(1, 1, 0.4), g = flat.geometry; g.rotateX(-Math.PI / 2);
  const mesh = many(g, flat.material, n); mesh.castShadow = false;
  return mesh;
}

// ---------- the room ----------
// Six-inch glazed tiles in the wall's green, each a little different, as they come out of a kiln.
export function tiles(kit, { width = 44, height = 20 } = {}) {
  const { theme } = kit, N = 1024, per = 8, px = N / per, rnd = seeded(23);
  const tones = Array.from({ length: per * per }, () => rnd());
  const map = canvasTexture(N, N, (g) => {
    g.fillStyle = theme.get('paper'); g.fillRect(0, 0, N, N);
    for (let i = 0; i < per * per; i++) { g.globalAlpha = tones[i] * 0.08; g.fillStyle = theme.get(i % 3 ? 'muted' : 'china'); g.fillRect((i % per) * px, Math.floor(i / per) * px, px, px); }
    g.globalAlpha = 0.25; g.fillStyle = theme.get('object');
    for (let i = 0; i < per; i++) { g.fillRect(i * px - 1.5, 0, 3, N); g.fillRect(0, i * px - 1.5, N, 3); }
  }, { repeat: true });
  const bump = canvasTexture(N, N, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.filter = 'blur(2px)'; g.fillStyle = '#333';
    for (let i = 0; i <= per; i++) { g.fillRect(i * px - 3, 0, 6, N); g.fillRect(0, i * px - 3, N, 6); }
  }, { repeat: true, colour: false });
  for (const t of [map, bump]) t.repeat.set(width / (per * 1.09), height / (per * 1.09));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.35, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34 }));
  return m;
}
// A sash window: three panes across, two down, a deep sill, and the roofs of a terrace beyond it.
export function sash(kit, { x0, x1, y0, y1, z }) {
  const group = new THREE.Group(), { theme } = kit, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const paint = kit.glaze(kit.col('china'), NONE, { roughness: 0.5, clearcoat: 0.4 });
  const bar = (bw, bh, bd, x, y, dz = 0) => { const m = add(group, roundedBox({ width: bw, height: bh, depth: bd, radius: 0.03, segments: 2 }), paint, [x, y, z + dz]); m.castShadow = false; return m; };
  const f = 0.2;
  bar(w + 2 * f, f, 0.34, cx, y1 + f / 2); bar(f, h, 0.34, x0 - f / 2, cy); bar(f, h, 0.34, x1 + f / 2, cy);
  bar(w, 0.16, 0.2, cx, cy);
  for (const k of [1, 2]) bar(0.075, h, 0.14, x0 + (w * k) / 3, cy);
  bar(w + 0.9, 0.15, 0.78, cx, y0 - 0.075, 0.24);
  const view = canvasTexture(1024, 976, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, theme.get('china')); sky.addColorStop(0.55, theme.get('china')); sky.addColorStop(1, theme.get('paper')); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // The backs of a terrace: one long roof, a stack with its pots at every party wall, the bedroom windows below.
    const terrace = (y, step, off, role, a, blur) => {
      g.filter = `blur(${blur}px)`; g.globalAlpha = a; g.fillStyle = theme.get(role);
      g.fillRect(-60, y, W + 120, H);
      for (let x = off - step; x < W + step; x += step) { g.fillRect(x, y - step * 0.2, step * 0.2, step * 0.3); for (let k = 0; k < 3; k++) g.fillRect(x + step * (0.015 + k * 0.065), y - step * 0.28, step * 0.036, step * 0.1); }
      g.globalAlpha = a * 0.6; g.fillStyle = theme.get('china');
      for (let x = off - step; x < W + step; x += step) for (const k of [0.36, 0.72]) g.fillRect(x + step * k, y + step * 0.42, step * 0.15, step * 0.24);
    };
    terrace(612, 210, 60, 'object', 0.2, 12); terrace(742, 330, 200, 'object', 0.38, 9);
    g.globalAlpha = 1; g.filter = 'none';
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: view, toneMapped: false }));
  sky.position.set(cx, cy, z - 0.1); group.add(sky);
  return { group };
}
// The sparrow on the sill. Stands on y = 0 and looks along -x.
export function sparrow(kit) {
  const group = new THREE.Group(), m = (role, k = 0, b = 'soot') => kit.matte(kit.mix(role, b, k), NONE, { roughness: 0.85 });
  const ball = (mat, at, s, turn = 0) => { const o = add(group, new THREE.SphereGeometry(1, 18, 12), mat, at, [0, 0, turn]); o.scale.set(...s); return o; };
  ball(m('tea', 0.35), [0.02, 0.36, 0], [0.31, 0.21, 0.2], -0.42);
  ball(m('biscuit', 0.25, 'china'), [-0.06, 0.31, 0], [0.25, 0.185, 0.185], -0.5);
  ball(m('tea', 0.55), [-0.235, 0.57, 0], [0.15, 0.135, 0.135]);
  ball(m('steel', 0.35), [-0.235, 0.63, 0], [0.12, 0.085, 0.1]);
  ball(m('china', 0.12), [-0.265, 0.53, 0], [0.1, 0.065, 0.142]);
  ball(m('soot'), [-0.29, 0.47, 0], [0.075, 0.09, 0.09]);
  add(group, new THREE.ConeGeometry(0.045, 0.12, 12), m('soot'), [-0.415, 0.56, 0], [0, 0, Math.PI / 2 + 0.12]);
  for (const s of [-1, 1]) { ball(m('soot', 0.4, 'tea'), [0.09, 0.38, s * 0.145], [0.27, 0.12, 0.07], -0.4); ball(m('soot'), [-0.31, 0.585, s * 0.115], [0.02, 0.02, 0.02]); add(group, new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), m('biscuit'), [-0.02 + s * 0.03, 0.09, s * 0.06]); }
  add(group, roundedBox({ width: 0.42, height: 0.035, depth: 0.12, radius: 0.015, segments: 2 }), m('soot', 0.35, 'tea'), [0.42, 0.22, 0], [0, 0, -0.36]);
  return { group };
}

// Where a thing meets the cloth: a soft dark under it, so nothing floats in the shade.
let soft = null;
export function contact(w, d, strength = 0.42) {
  soft ??= canvasTexture(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 8, 64, 64, 64); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(0.55, 'rgba(0,0,0,.72)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012;
  return m;
}

// A receiver-in-canal aid: the shell that sits behind the ear, the thin wire over it, the soft dome that goes in. The dot
// says which ear: red for the right, blue for the left. Drawn three times life size, or nobody would see it.
export function aid(kit, role) {
  const group = new THREE.Group(), shell = kit.glaze(kit.mix('steel', 'soot', 0.62), NONE, { roughness: 0.34 });
  const back = curveOf([[-0.3, 0.13, 0.26], [-0.34, 0.14, 0.02], [-0.22, 0.14, -0.22], [0.02, 0.13, -0.32]]);
  const body = add(group, sweep(back, (t, a) => (0.05 + 0.085 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.8)) ** 0.8) * (1 + 0.12 * Math.cos(2 * a)), { along: 34, around: 18 }), shell);
  for (const t of [0, 1]) { const c = back.getPointAt(t); add(group, new THREE.SphereGeometry(t ? 0.062 : 0.088, 20, 14), shell, [c.x, c.y, c.z]); }
  add(group, roundedBox({ width: 0.05, height: 0.03, depth: 0.15, radius: 0.013, segments: 2 }), kit.matte(kit.mix('steel', 'soot', 0.4)), [-0.305, 0.262, -0.02], [0, 0.25, 0]);
  add(group, new THREE.CylinderGeometry(0.028, 0.028, 0.014, 20), kit.glaze(kit.col(role)), [-0.245, 0.262, -0.17]);
  add(group, wire([[0.02, 0.13, -0.32], [0.16, 0.15, -0.36], [0.33, 0.14, -0.27], [0.4, 0.12, -0.05], [0.36, 0.11, 0.16], [0.28, 0.1, 0.26]], 0.013, 60, 10), kit.matte(kit.mix('steel', 'china', 0.5)));
  add(group, turned(flow([[0, -0.07], [0.04, -0.065], [0.05, 0], [0.036, 0.07], [0, 0.08]], 14), 24), kit.glaze(kit.col(role)), [0.26, 0.1, 0.29], [Math.PI / 2, 0, 0.35]);
  add(group, turned(flow([[0.03, -0.01], [0.095, 0], [0.1, 0.03], [0.075, 0.085], [0.03, 0.115], [0, 0.12]], 18), 32), kit.matte(kit.mix('china', 'steel', 0.4), NONE, { transparent: true, opacity: 0.72, roughness: 0.3 }), [0.24, 0.1, 0.36], [Math.PI / 2, 0, 0.35]);
  return { group, body };
}
