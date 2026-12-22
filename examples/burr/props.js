// Burr props: every object in the scenes, built from code. One unit is 10 cm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { extrudeSvg, mergeStatic } from '../../templates/blocks/shapes.js';
import { noiseTexture } from '../../templates/blocks/world.js';

export const MARK = ['M0 14H31.8L50 82L68.2 14H100V100H0Z', 'M34.5 0H65.5L50 58Z'];
export const DISPLAY = '900 1em "Roboto Serif"';

// ---------- colour: every material is a role, or a mix of two ----------
// Mixed as the eye mixes them, in sRGB: a linear mix of a light and a dark role is nearly all light.
export const hexMix = (a, b, t) => {
  const [p, q] = [a, b].map((c) => new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace));
  return new THREE.Color().setRGB(p.r + (q.r - p.r) * t, p.g + (q.g - p.g) * t, p.b + (q.b - p.b) * t, THREE.SRGBColorSpace);
};
export function tint(theme, target, a, b, t, property = 'color') {
  theme.onChange(() => target[property].copy(hexMix(theme.get(a), theme.get(b), t)));
  return target;
}

// ---------- surfaces ----------
// A rounded box whose texture has one scale on every face: UVs are world units, by the side each point faces.
export function box(w, h, d, r = 0.05, seg = 2) {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const { position: p, normal: n, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i), p.getZ(i));
    else if (az >= ax) uv.setXY(i, p.getX(i), p.getY(i));
    else uv.setXY(i, p.getZ(i), p.getY(i));
  }
  return g;
}
const once = (make) => { let made; return () => (made ??= make()); };   // four knives, one drawing of the steel
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function canvasTexture(w, h, draw, { srgb = false, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
// Lines ground into steel: many, thin, nearly parallel, from spine to edge, as a blade is ground.
const grindLines = once(() => canvasTexture(1024, 512, (g, w, h) => {
  const r = rng(5), base = 150, spread = 70;
  g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const v = base + (r() - 0.5) * 2 * spread;
    g.strokeStyle = `rgba(${v},${v},${v},${0.12 + r() * 0.3})`;
    g.lineWidth = 0.5 + r() * 1.4;
    g.beginPath();
    const x = r() * w, y = r() * h * 0.6; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + h * (0.25 + r() * 0.7));
    g.stroke();
  }
}, { repeat: [1, 1] }));
const woodGrain = once(() => canvasTexture(1024, 256, (g, w, h) => {
  const r = rng(11);
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const v = r() > 0.5 ? 235 : 60, y0 = r() * h;
    g.strokeStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath(); g.moveTo(-10, y0);
    for (let x = 0; x <= w; x += 64) g.lineTo(x, y0 + Math.sin(x * 0.006 + y0 * 0.05) * 7 + (r() - 0.5) * 3);
    g.stroke();
  }
}, { srgb: true, repeat: [1, 1] }));

// ---------- the knife ----------
// Blade profiles: the edge and the spine as heights over the length.
const CHEF = { L: 2.1, nu: 120, edgeY: (x) => (x < 0.5 ? 0 : 0.235 * ((x - 0.5) / 1.6) ** 2.05), spineY: (x) => 0.47 - 0.03 * (x / 2.1) - 0.205 * (x / 2.1) ** 4.6 };
const BREAD = { L: 2.55, nu: 620, edgeY: (x) => 0.12 + 0.022 * Math.abs(Math.sin(x * 17)) * (x < 2.42 ? 1 : 0) + 0.05 * (x / 2.55) + 0.1 * (x / 2.55) ** 16, spineY: (x) => 0.45 - 0.02 * (x / 2.55) - 0.16 * (x / 2.55) ** 22 };
function strip(L, nu, rows) { // rows: x => [y, z] for each row of a side
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < rows.length; j++) for (let i = 0; i <= nu; i++) {
    const x = L * (1 - (1 - i / nu) ** 1.35);
    const [y, z] = rows[j](x);
    pos.push(x, y, z); uv.push(x / L, y / 0.47);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const flip = (g) => { const f = g.clone(); f.scale(1, 1, -1); const i = f.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; f.computeVertexNormals(); return f; };
export const PROFILES = { chef: CHEF, bread: BREAD };
// fine: the knife the first screen is about. The ones in the box and on the bench take a third of its triangles.
export function buildKnife(theme, { L, nu: full, edgeY, spineY } = CHEF, { fine = false } = {}) {
  const nu = fine ? full : Math.round(full / 2.5);
  const group = new THREE.Group();
  const ts = (x) => 0.021 * (1 - 0.6 * (x / L));                    // half the spine
  const hb = (x) => Math.min(0.036, (spineY(x) - edgeY(x)) * 0.5);  // height of the ground edge
  const tb = (x) => hb(x) * Math.tan((15 * Math.PI) / 180);         // 15 degrees a side, true to the page
  const mid = (t) => (x) => { const a = spineY(x), b = edgeY(x) + hb(x); return [a + (b - a) * t, Math.min(ts(x), ts(x) + (tb(x) - ts(x)) * t)]; };
  const face = strip(L, nu, [mid(0), mid(0.33), mid(0.66), mid(1)]);
  const bevel = strip(L, nu, [mid(1), (x) => [edgeY(x), 0]]);
  const spine = strip(L, nu, [(x) => [spineY(x), -ts(x)], (x) => [spineY(x), ts(x)]]);
  const heel = new THREE.BufferGeometry();
  heel.setAttribute('position', new THREE.Float32BufferAttribute([0, edgeY(0), 0, 0, edgeY(0) + hb(0), tb(0), 0, spineY(0), ts(0), 0, spineY(0), -ts(0), 0, edgeY(0) + hb(0), -tb(0)], 3));
  heel.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(10).fill(0), 2));
  heel.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4]); heel.computeVertexNormals();
  const lines = grindLines();
  const steel = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.42, roughnessMap: lines, bumpMap: lines, bumpScale: 0.25, side: THREE.DoubleSide, envMapIntensity: 1.15 });
  tint(theme, steel, 'object', 'light', 0.55);
  const edgeSteel = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.16, side: THREE.DoubleSide, envMapIntensity: 1.5 });
  tint(theme, edgeSteel, 'object', 'light', 0.9);
  const blade = new THREE.Mesh(mergeGeometries([face, flip(face), spine, heel]), steel);
  const edge = new THREE.Mesh(mergeGeometries([bevel, flip(bevel)]), edgeSteel);
  // the handle: tang, two scales, three rivets, a bolster
  const outline = (o = 0) => {
    const s = new THREE.Shape();
    s.moveTo(-0.13, 0.475 + o); s.bezierCurveTo(-0.5, 0.5 + o, -0.9, 0.47 + o, -1.22, 0.42 + o);
    s.bezierCurveTo(-1.34 - o, 0.4, -1.36 - o, 0.2, -1.27, 0.1 - o); s.bezierCurveTo(-1.18, 0.07 - o, -1.1, 0.16 - o, -0.95, 0.19 - o);
    s.bezierCurveTo(-0.7, 0.22 - o, -0.5, 0.1 - o, -0.13, 0.17 - o); s.closePath();
    return s;
  };
  const scaleGeo = (z) => { const g = new THREE.ExtrudeGeometry(outline(-0.045), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: fine ? 5 : 3, curveSegments: fine ? 18 : 10 }); g.translate(0, 0, z); return g; };
  const front = scaleGeo(0.012 + 0.05), back = scaleGeo(-0.012 - 0.05 - 0.012);
  for (const g of [front, back]) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.7, p.getY(i) * 1.6); }
  const grain = woodGrain();
  const wood = new THREE.MeshPhysicalMaterial({ roughness: 0.42, map: grain, bumpMap: grain, bumpScale: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  tint(theme, wood, 'ground', 'paper', 0.2);
  const scales = new THREE.Mesh(mergeGeometries([front, back].map((g) => { g.clearGroups(); return g; })), wood);
  const tang = new THREE.Mesh(new THREE.ExtrudeGeometry(outline(0.003), { depth: 0.024, bevelEnabled: false, curveSegments: fine ? 18 : 10 }).translate(0, 0, -0.012), steel);
  const rivet = new THREE.CylinderGeometry(0.036, 0.036, 0.256, fine ? 32 : 14).rotateX(Math.PI / 2);
  const rivets = new THREE.Mesh(mergeGeometries([[-0.36, 0.3], [-0.68, 0.32], [-1.0, 0.31]].map(([x, y]) => rivet.clone().translate(x, y, 0))), edgeSteel);
  const bolster = new THREE.Mesh(box(0.17, 0.33, 0.19, 0.07, fine ? 6 : 3).translate(-0.07, 0.315, 0), steel);
  group.add(blade, edge, scales, tang, rivets, bolster);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  mergeStatic(group);
  return Object.assign(group, { steel });
}

// ---------- a sheet of newsprint that a tip can cut along a horizontal line ----------
// draw(g, w, h) prints it. cut(tip, spread, drop): tip is the cut's end in x; spread opens it; drop lets the halves go.
// The material is the caller's, and outlives the sheet: a page that lays out again prints a new texture, not a new shader.
export const paperMaterial = (envMapIntensity) => new THREE.MeshStandardMaterial({ bumpMap: paperBump(), bumpScale: 1.1, roughness: 0.94, side: THREE.DoubleSide, envMapIntensity });
export function buildSheet({ width, height, cutY = 0, material, nx = 80, ny = 22 }) {
  const group = new THREE.Group();
  const halves = [1, -1].map((sign) => {
    const D = sign > 0 ? height / 2 - cutY : cutY + height / 2;
    const pos = [], uv = [], rest = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = -width / 2 + (width * i) / nx;
      const d = D * (j / ny) ** 1.7;                                 // rows crowd toward the cut, where the paper bends
      const y = cutY + sign * d;
      rest.push(x, d); pos.push(x, y, 0); uv.push((x + width / 2) / width, (y + height / 2) / height);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (sign > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    group.add(mesh);
    return { sign, D, rest, mesh };
  });
  let key = "";
  function cut({ tip = -1e3, spread = 1, curl = 1, drop = 0, wave = 0, time = 0 } = {}) {
    const k = [tip, spread, curl, drop, wave, wave ? time : 0].map((v) => v.toFixed(4)).join();
    if (k === key) return; key = k;
    for (const { sign, D, rest, mesh } of halves) {
      const p = mesh.geometry.attributes.position;
      const zone = Math.min(D, 1.25);                                // how much of the paper bends
      for (let i = 0; i < p.count; i++) {
        const x = rest[i * 2], d = rest[i * 2 + 1];
        const behind = THREE.MathUtils.clamp((tip - x) / 2.6, 0, 1);  // 0 at the tip, 1 well behind it
        const o = behind * behind * (3 - 2 * behind) * spread;
        const t = Math.max(0, zone - d);                             // distance into the bend
        const K = (o * curl * (sign > 0 ? 1.15 : 0.9)) / zone * 1.35;
        const y = K > 1e-4 ? Math.sin(K * t) / K : t;
        const z = K > 1e-4 ? (1 - Math.cos(K * t)) / K : 0;
                const flat = Math.max(d, zone);
        const ripple = wave * o * Math.sin(x * 2.3 + time * 1.4 + sign) * (t / zone) * 0.05;
        // measured from the held edge toward the cut
        p.setXYZ(i, x, cutY + sign * (flat - y + o * 0.05) , z + ripple);
      }
      p.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      // letting go: the top half swings up and over, the bottom half drops away
      const e = drop * drop * (3 - 2 * drop);
      if (sign > 0) { mesh.position.set(0, e * height * 0.75, e * 2.2); mesh.rotation.set(-e * 0.9, 0, e * 0.05); }
      else { mesh.position.set(0, -e * height * 0.95, e * 1.4); mesh.rotation.set(e * 0.8, 0, -e * 0.07); }
    }
  }
  cut();
  return { group, material, cut, halves, forget() { key = ''; } };
}

// The fibres of the paper, drawn once and laid under every sheet.
const fibres = once(() => canvasTexture(640, 640, (g, w, h) => {
  const r = rng(29);
  for (let i = 0; i < 750; i++) {
    g.strokeStyle = r() > 0.45 ? `rgba(255,255,255,${0.05 + r() * 0.1})` : `rgba(60,10,40,${0.02 + r() * 0.05})`;
    g.lineWidth = 0.6 + r() * 0.8; const x = r() * w, y = r() * h, a = r() * 6.3, l = 4 + r() * 14;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}).image);
// Newsprint: fibres, a fold, and the ghost of the page behind, mirrored. print(g, w, h) sets what this side says.
export function printSheet(w, h, { paper, ink, print, ghost = true }) {
  const r = rng(29);
  const texture = canvasTexture(w, h, (g) => {
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    if (ghost) {
      g.save(); g.translate(w, 0); g.scale(-1, 1); g.globalAlpha = 0.035; g.fillStyle = ink;
      const cols = Math.max(3, Math.round(w / 260)), cw = w / cols;
      for (let c = 0; c < cols; c++) for (let y = h * 0.03; y < h * 0.98; y += 9 * (w / 1800)) {
        if (r() < 0.04) continue;
        g.fillRect(c * cw + cw * 0.06, y, cw * (r() < 0.12 ? 0.3 + r() * 0.4 : 0.88), 3.6 * (w / 1800));
      }
      g.restore();
    }
    g.fillStyle = g.createPattern(fibres(), 'repeat'); g.fillRect(0, 0, w, h);
    // the folds of a paper that came through a letterbox
    for (const [vertical, at] of [[true, 0.5], [false, 0.62]]) {
      const c = (vertical ? w : h) * at, e = 26 * (w / 1800);
      const f = vertical ? g.createLinearGradient(c - e, 0, c + e, 0) : g.createLinearGradient(0, c - e, 0, c + e);
      f.addColorStop(0, 'rgba(60,10,40,0)'); f.addColorStop(0.48, 'rgba(60,10,40,.07)'); f.addColorStop(0.52, 'rgba(255,255,255,.13)'); f.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = f; if (vertical) g.fillRect(c - e, 0, e * 2, h); else g.fillRect(0, c - e, w, e * 2);
    }
    g.fillStyle = ink; g.strokeStyle = ink;
    print?.(g, w, h);
  }, { srgb: true });
  return texture;
}
export const paperBump = once(() => noiseTexture({ size: 512, scale: 55, contrast: 0.45, seed: 9 }));

// ---------- the bench: stones and strop ----------
export function buildStone(theme, rubber, { grit, a, b, t, grain, wet = 0.6 }) {
  const group = new THREE.Group();
  const bump = noiseTexture({ size: 512, scale: grain, contrast: 0.9, seed: grit });
  bump.repeat.set(1.4, 1.4);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.72, bumpMap: bump, bumpScale: grain > 8 ? 1.3 : grain > 4 ? 0.7 : 0.25, clearcoat: wet, clearcoatRoughness: 0.22 });
  tint(theme, mat, a, b, t);
  const stone = new THREE.Mesh(box(2.1, 0.27, 0.74, 0.035, 3), mat);
  stone.position.y = 0.33;
  const base = new THREE.Mesh(box(2.45, 0.2, 0.92, 0.05, 3), rubber);
  base.position.y = 0.1;
  // the grit, printed on the long side, in the page's own face
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.22), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  theme.onChange(() => {
    label.material.map?.dispose();
    label.material.map = canvasTexture(512, 182, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = grit === 400 ? theme.get('light') : theme.get('ground');
      g.font = '900 170px "Roboto Serif"'; g.fontStretch = 'ultra-condensed'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(grit), w / 2, h / 2 + 8);
    }, { srgb: true });
    label.material.needsUpdate = true;
  }, { text: true });
  label.position.set(0.68, 0.33, 0.3705);
  // slurry: a thin wet film with an uneven edge, left by the strokes
  const film = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), new THREE.MeshPhysicalMaterial({ transparent: true, roughness: 0.06, clearcoat: 1, depthWrite: false, alphaMap: canvasTexture(512, 192, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = rng(grit); g.filter = 'blur(5px)';
    for (let i = 0; i < 46; i++) { const v = 60 + r() * 90; g.fillStyle = `rgba(${v},${v},${v},.7)`; g.beginPath(); g.ellipse(w * (0.12 + r() * 0.76), h * (0.2 + r() * 0.6), 14 + r() * 60, 5 + r() * 18, (r() - 0.5) * 0.7, 0, 7); g.fill(); }
  }) }));
  tint(theme, film.material, a, 'light', 0.5);
  film.rotation.x = -Math.PI / 2; film.position.y = 0.4665;
  group.add(stone, base, label, film);
  group.traverse((o) => { if (o.isMesh && o !== film && o !== label) { o.castShadow = o.receiveShadow = true; } });
  group.userData.film = film;
  return group;
}
export function buildStrop(theme) {
  const group = new THREE.Group();
  const grain = woodGrain().clone(); grain.repeat.set(0.45, 1.6);
  const wood = new THREE.MeshStandardMaterial({ roughness: 0.6, map: grain, bumpMap: grain, bumpScale: 0.4 });
  tint(theme, wood, 'ground', 'paper', 0.42);
  const pebble = noiseTexture({ size: 512, scale: 7, contrast: 0.9, seed: 77 }); pebble.repeat.set(1.7, 1.7);
  const leather = new THREE.MeshPhysicalMaterial({ roughness: 0.62, bumpMap: pebble, bumpScale: 0.6, sheen: 0.5, sheenRoughness: 0.5 });
  tint(theme, leather, 'paper', 'ground', 0.6);
  const board = new THREE.Mesh(box(3.1, 0.16, 0.8, 0.05, 3), wood); board.position.y = 0.08;
  const grip = new THREE.Mesh(box(1.1, 0.16, 0.34, 0.07, 3), wood); grip.position.set(1.95, 0.08, 0);
  const strap = new THREE.Mesh(box(2.9, 0.07, 0.68, 0.03, 2), leather); strap.position.set(-0.03, 0.19, 0);
  group.add(board, grip, strap);
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return group;
}

// ---------- the box: steel, hinged lid, four code wheels, the mark ----------
export function buildBox(theme) {
  const group = new THREE.Group();
  const W = 4.4, H = 1.15, D = 1.75, T = 0.05;
  const noise = noiseTexture({ size: 512, scale: 5, contrast: 0.45, seed: 14 }); noise.repeat.set(1.1, 1.1);
  const steel = new THREE.MeshPhysicalMaterial({ metalness: 0.55, roughness: 0.5, bumpMap: noise, bumpScale: 0.22, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  tint(theme, steel, 'object', 'light', 0.12);
  const dark = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  tint(theme, dark, 'ground', 'paper', 0.1);
  const wall = (w, h, d, x, y, z, m = steel) => { const k = new THREE.Mesh(box(w, h, d, Math.min(w, h, d) * 0.42), m); k.position.set(x, y, z); return k; };
  const body = new THREE.Group();
  body.add(wall(W, H, T, 0, H / 2, D / 2), wall(W, H, T, 0, H / 2, -D / 2), wall(T, H, D, -W / 2, H / 2, 0), wall(T, H, D, W / 2, H / 2, 0), wall(W, T, D, 0, T / 2, 0));
  // pressed ribs on the front, a rolled rim, a foam bed with slots
  for (const y of [0.24, 0.32]) body.add(wall(W * 0.94, 0.03, 0.03, 0, y, D / 2 + 0.028));
  for (const z of [-1, 1]) body.add(wall(W + 0.08, 0.07, 0.08, 0, H, (z * D) / 2));
  for (const x of [-1, 1]) body.add(wall(0.08, 0.07, D + 0.08, (x * W) / 2, H, 0));
  body.add(wall(W - 0.12, 0.5, D - 0.12, 0, 0.64, 0, dark));
  for (const x of [-1.95, 1.95]) for (const z of [-0.7, 0.7]) body.add(wall(0.3, 0.1, 0.3, x, -0.03, z, dark));
  // lid, on its hinge at the back
  const lid = new THREE.Group(); lid.position.set(0, H + 0.03, -D / 2);
  lid.add(wall(W + 0.14, 0.06, D + 0.14, 0, 0.2, D / 2), wall(W + 0.14, 0.2, 0.05, 0, 0.1, D + 0.05), wall(W + 0.14, 0.2, 0.05, 0, 0.1, -0.05), wall(0.05, 0.2, D + 0.12, -W / 2 - 0.05, 0.1, D / 2), wall(0.05, 0.2, D + 0.12, W / 2 + 0.05, 0.1, D / 2));
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 12, 40, Math.PI).scale(1.25, 0.62, 1), dark); strap.position.set(0, 0.22, D / 2);
  lid.add(strap);
  // the lock: a plate and four wheels, each with its ten digits
  const lock = new THREE.Group(); lock.position.set(1.25, 0.74, D / 2 + 0.05);
  const plate = new THREE.Mesh(box(0.98, 0.4, 0.08, 0.035, 3), dark); lock.add(plate);
  const digits = () => canvasTexture(1280, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b0a15'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) { g.save(); g.translate((i + 0.5) * 128, 64); g.rotate(Math.PI / 2); g.font = '900 104px "Roboto Serif"'; g.fontStretch = 'ultra-condensed'; g.fillText(String(i), 0, 6); g.restore(); }
  }, { srgb: true });
  const wheelFace = new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5 }); tint(theme, wheelFace, 'light', 'object', 0.15);
  theme.onChange(() => { wheelFace.map?.dispose(); wheelFace.map = digits(); }, { text: true });
  const wheels = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.17, 30, 1, true), wheelFace);   // its ends never show
    m.rotation.z = Math.PI / 2; const holder = new THREE.Group(); holder.add(m); holder.position.set((i - 1.5) * 0.215, 0, 0.0); lock.add(holder); return holder;
  });
  body.add(lock);
  // the mark, printed on the front in the ink of the page
  const mark = new THREE.Mesh(extrudeSvg(MARK, { size: 0.5, depth: 5, bevel: 1 }), dark); mark.position.set(-1.72, 0.74, D / 2 + 0.045); body.add(mark);
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.5), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  theme.onChange(() => { word.material.map?.dispose(); word.material.map = canvasTexture(690, 300, (g, w, h) => { g.fillStyle = theme.get('ground'); g.font = '900 290px "Roboto Serif"'; g.fontStretch = 'ultra-condensed'; g.letterSpacing = '-7px'; g.textBaseline = 'middle'; g.fillText('Burr', 6, h / 2 + 12); }, { srgb: true }); word.material.needsUpdate = true; }, { text: true });
  word.position.set(-0.78, 0.735, D / 2 + 0.027); body.add(word);
  group.add(body, lid);
  group.traverse((o) => { if (o.isMesh && o !== word) { o.castShadow = o.receiveShadow = true; } });
  mergeStatic(lid); mergeStatic(body, { keep: wheels });
  return { group, lid, wheels, size: { W, H, D },
    open(t) { lid.rotation.x = -t * 1.85; },
    // Wheel faces sit a tenth of a turn apart; code is four digits, spin 0..1 rolls them in from anywhere.
    code(d, spin = 1) { wheels.forEach((w, i) => { w.rotation.x = (d[i] / 10) * Math.PI * 2 + (1 - spin) * (3 + i * 1.7); }); } };
}

// ---------- the doorstep: brick, door, step, lamp ----------
export function buildDoorstep(theme) {
  const group = new THREE.Group();
  const brickDraw = (kind) => (g, w, h) => {
    const r = rng(41), rows = 16, bw = w / 8, bh = h / rows;
    g.fillStyle = kind === 'map' ? '#5b5358' : '#2c2c2c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < rows; y++) for (let x = -1; x < 9; x++) {
      const v = 120 + r() * 95, ox = y % 2 ? bw / 2 : 0;
      g.fillStyle = kind === 'map' ? `rgb(${v},${v * 0.94},${v * 0.96})` : `rgb(${165 + r() * 50},${165 + r() * 50},${165 + r() * 50})`;
      g.beginPath(); g.roundRect(x * bw + ox + 3, y * bh + 3, bw - 6, bh - 6, 4); g.fill();
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},0,30,${r() * 0.09})`; g.fillRect(x * bw + ox + r() * bw, y * bh + r() * bh, 2 + r() * 14, 1 + r() * 5); }
    }
  };
  const brickMap = canvasTexture(1024, 768, brickDraw('map'), { srgb: true, repeat: [3, 2.2] });
  const brickBump = canvasTexture(1024, 768, brickDraw('bump'), { repeat: [3, 2.2] });
  const brick = new THREE.MeshStandardMaterial({ map: brickMap, bumpMap: brickBump, bumpScale: 3, roughness: 0.9 }); tint(theme, brick, 'paper', 'ground', 0.3);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), brick); wall.position.set(0, 7, -2.6);
  const paint = new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2 }); tint(theme, paint, 'object', 'ground', 0.22);
  const frame = new THREE.MeshStandardMaterial({ roughness: 0.55 }); tint(theme, frame, 'light', 'object', 0.3);
  const steel = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.3 }); tint(theme, steel, 'light', 'object', 0.3);
  const slab = noiseTexture({ size: 512, scale: 44, contrast: 0.6, seed: 51 }); slab.repeat.set(0.35, 0.35);
  const stone = new THREE.MeshPhysicalMaterial({ roughness: 0.62, bumpMap: slab, bumpScale: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.35 }); tint(theme, stone, 'object', 'ground', 0.4);
  const add = (w, h, d, x, y, z, m, r = 0.05) => { const k = new THREE.Mesh(box(w, h, d, r, 1), m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; group.add(k); return k; };
  wall.receiveShadow = true; group.add(wall);
  const X = 2.2;
  add(8.6, 0.05, 0.2, X, 0.03, -2.2, frame);
  add(0.42, 11.4, 0.5, X - 4.3, 5.7, -2.4, frame); add(0.42, 11.4, 0.5, X + 4.3, 5.7, -2.4, frame);
  add(8.1, 11.2, 0.28, X, 5.6, -2.5, paint, 0.03);
  for (const [x, y, w, h] of [[-1.95, 2.15, 3.1, 2.9], [1.95, 2.15, 3.1, 2.9], [-1.95, 7.6, 3.1, 5], [1.95, 7.6, 3.1, 5]]) {
    add(w, h, 0.12, X + x, y, -2.36, paint, 0.055); add(w - 0.5, h - 0.5, 0.12, X + x, y, -2.29, paint, 0.055);
  }
  add(2.6, 0.62, 0.1, X, 4.25, -2.33, steel, 0.045); add(2.2, 0.34, 0.06, X, 4.25, -2.27, steel, 0.03);
  add(11.5, 0.9, 5.2, X, -0.45, -0.2, stone, 0.09);                 // the step
  add(60, 0.6, 17, 0, -1.2, 4.4, stone, 0.05);                      // the pavement
  mergeStatic(group);
  return { group, brick, paint };
}
// The three stones, coarse to fine. Each colour is two roles mixed: slate, brick, cream.
export const STONES = [
  { grit: 400, a: 'object', b: 'ground', t: 0.55, grain: 14 },
  { grit: 1000, a: 'paper', b: 'ground', t: 0.34, grain: 6 },
  { grit: 6000, a: 'light', b: 'paper', t: 0.18, grain: 2.5 },
];
