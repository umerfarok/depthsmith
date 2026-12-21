// The street: the end of a terrace, two front doors side by side as Tyneside flats have them, and the van that pulls up.
// 1 unit = 1 metre. x runs along the kerb, the houses face +z. The van keeps left, so we see the driver's side.
import * as THREE from 'three';
import { mergeStatic, roundedBox } from '../../templates/blocks/shapes.js';
import { ease, lerp } from '../../templates/blocks/engine.js';
import { add, canvasTexture, seeded } from './props.js';

const WHEEL = 0.33;

function brick(kit) {
  const { theme } = kit, W = 512, H = 512, rnd = seeded(31), base = kit.mix('biscuit', 'linen', 0.5), other = kit.mix('wood', 'linen', 0.42);
  return canvasTexture(W, H, (g) => {
    g.fillStyle = theme.get('linen'); g.fillRect(0, 0, W, H);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      g.fillStyle = `#${base.clone().lerp(other, rnd() ** 1.6).getHexString()}`;
      g.fillRect(c * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 57);
    }
  }, { repeat: true });
}
function slates(kit) {
  const rnd = seeded(47), a = kit.mix('muted', 'ground', 0.3), b = kit.mix('muted', 'steel', 0.35);
  return canvasTexture(512, 512, (g) => {
    for (let r = 0; r < 8; r++) for (let c = -1; c < 8; c++) {
      g.fillStyle = `#${a.clone().lerp(b, rnd()).getHexString()}`; g.fillRect(c * 64 + (r % 2) * 32, r * 64, 64, 64);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(c * 64 + (r % 2) * 32, r * 64 + 59, 64, 5); g.fillRect(c * 64 + (r % 2) * 32, r * 64, 2.5, 64);
    }
  }, { repeat: true });
}

// The van: one side profile, extruded, with its arches cut out; glass, seams and lettering lie on that side.
function van(kit) {
  const group = new THREE.Group(), body = new THREE.Group(), { theme } = kit, HALF = 0.93;
  const paint = kit.glaze(kit.mix('ground', 'object', 0.12), undefined, { roughness: 0.32 }), dark = kit.matte(kit.mix('soot', 'ink', 0.4)), glass = kit.glaze(kit.mix('ink', 'steel', 0.2), undefined, { roughness: 0.08 }), chrome = kit.steel();
  const s = new THREE.Shape(), arch = (x) => { s.lineTo(x - 0.46, 0.36); s.absarc(x, 0.36, 0.46, Math.PI, 0, true); };
  s.moveTo(-2.44, 0.36); arch(-1.5); arch(1.52); s.lineTo(2.36, 0.36);
  s.quadraticCurveTo(2.5, 0.4, 2.48, 0.66); s.quadraticCurveTo(2.46, 0.96, 2.24, 1.06); s.lineTo(1.74, 1.2);
  s.quadraticCurveTo(1.3, 1.72, 1.02, 1.95); s.quadraticCurveTo(0.9, 2.05, 0.66, 2.06); s.lineTo(-2.16, 2.02); s.quadraticCurveTo(-2.44, 2, -2.47, 1.72); s.lineTo(-2.44, 0.36);
  const shell = new THREE.ExtrudeGeometry(s, { depth: HALF * 2 - 0.24, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.07, bevelOffset: -0.07, bevelSegments: 5, curveSegments: 28 });
  shell.translate(0, 0, -HALF + 0.12); add(body, shell, paint);
  add(body, roundedBox({ width: 4.7, height: 0.34, depth: 1.5, radius: 0.04, segments: 2 }), dark, [0, 0.44, 0]);
  const panel = (pts, mat, z = HALF + 0.002) => { const p = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return add(body, new THREE.ExtrudeGeometry(p, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.02, bevelSegments: 2 }), mat, [0, 0, z]); };
  panel([[0.5, 1.26], [1.55, 1.24], [1.13, 1.72], [0.96, 1.86], [0.5, 1.88]], glass);
  add(body, new THREE.BoxGeometry(0.72, 0.012, 1.5), glass, [1.42, 1.64, 0], [0, 0, -0.93]);
  const seam = (x, y0, y1) => add(body, new THREE.BoxGeometry(0.014, y1 - y0, 0.012), dark, [x, (y0 + y1) / 2, HALF + 0.001]);
  seam(0.4, 0.42, 1.94); seam(1.66, 0.86, 1.2); seam(-2.3, 0.5, 1.9);
  add(body, new THREE.BoxGeometry(2.62, 0.012, 0.012), dark, [-0.96, 1.92, HALF + 0.001]);
  add(body, roundedBox({ width: 0.2, height: 0.045, depth: 0.05, radius: 0.02, segments: 2 }), dark, [0.62, 1.1, HALF + 0.03]);
  add(body, roundedBox({ width: 0.16, height: 0.26, depth: 0.2, radius: 0.05, segments: 3 }), dark, [1.5, 1.28, HALF + 0.16]);
  for (const x of [-2.4, 2.38]) add(body, roundedBox({ width: 0.24, height: 0.24, depth: 1.84, radius: 0.08, segments: 3 }), dark, [x, 0.5, 0]);
  add(body, roundedBox({ width: 0.26, height: 0.2, depth: 0.34, radius: 0.08, segments: 3 }), kit.glaze(kit.col('china'), undefined, { roughness: 0.1 }), [2.3, 0.88, 0.75]);
  add(body, roundedBox({ width: 0.07, height: 0.42, depth: 0.16, radius: 0.03, segments: 2 }), kit.glaze(kit.col('tea')), [-2.455, 1.12, 0.84]);
  mergeStatic(body); group.add(body);
  const face = canvasTexture(1400, 660, () => {});
  const draw = () => face.redraw((g) => {
    g.save(); g.scale(2.0, 2.0); g.translate(6, 26);
    g.fillStyle = theme.get('ear-r-dark'); g.fill(new Path2D('M50 7A43 43 0 1 1 49.99 7ZM50 27A23 23 0 1 0 50.01 27Z'));
    g.fillStyle = theme.get('ear-l-dark'); g.translate(98, 0); g.fill(new Path2D('M7 21.2L21.2 7L50 35.8L78.8 7L93 21.2L64.2 50L93 78.8L78.8 93L50 64.2L21.2 93L7 78.8L35.8 50Z')); g.restore();
    g.fillStyle = theme.get('light'); g.textBaseline = 'alphabetic';
    g.font = '500 262px Solway, serif'; g.letterSpacing = '-12px'; g.fillText('Hark', 440, 240);
    g.letterSpacing = '-2px'; g.font = '500 96px Solway, serif'; g.fillText('Hearing tests at home', 22, 440);
    g.fillText('0191 498 0142', 22, 570);
  });
  draw();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.1), new THREE.MeshStandardMaterial({ map: face, transparent: true, roughness: 0.5 }));
  sign.position.set(-0.98, 1.36, HALF + 0.012); group.add(sign);
  const wheels = [-1.5, 1.52].flatMap((x) => [-0.8, 0.8].map((z) => {
    const w = new THREE.Group(), out = Math.sign(z);
    const tyre = new THREE.CylinderGeometry(WHEEL, WHEEL, 0.22, 44); tyre.rotateX(Math.PI / 2); add(w, tyre, dark);
    const hub = new THREE.CylinderGeometry(0.215, 0.225, 0.03, 36); hub.rotateX(Math.PI / 2); add(w, hub, chrome, [0, 0, out * 0.11]);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, hole = new THREE.CylinderGeometry(0.034, 0.034, 0.034, 12); hole.rotateX(Math.PI / 2); add(w, hole, dark, [Math.cos(a) * 0.145, Math.sin(a) * 0.145, out * 0.112]); }
    mergeStatic(w); w.position.set(x, WHEEL, z); group.add(w); return w;
  }));
  return { group, body, wheels, draw };
}

export function createStreet(stage, theme, kit, environment) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 80), set = new THREE.Group();
  scene.environment = environment; scene.environmentIntensity = 0.62;
  scene.background = kit.mix('ground', 'ink', 0.25);   // the road, on down past the frame
  const plain = (role, b, t, o) => kit.matte(b ? kit.mix(role, b, t) : kit.col(role), undefined, { roughness: 0.9, ...o });
  const stone = plain('linen', 'steel', 0.35), frame = plain('china'), pane = kit.glaze(kit.mix('ground', 'steel', 0.38), undefined, { roughness: 0.12 }), net = plain('china', 'steel', 0.3);
  const wallMap = brick(kit), roofMap = slates(kit), WALL = -3.2, EAVES = 5.5;
  const surface = (w, h, map, u, v) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / u, uv.getY(i) * h / v); return g; };
  const box = (w, h, d, mat, x, y, z) => add(set, new THREE.BoxGeometry(w, h, d), mat, [x, y, z]);
  const wall = new THREE.MeshStandardMaterial({ map: wallMap, roughness: 0.95 }), roof = new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.8 });

  // The terrace, from x = 0 to the right: a pair of flats to every 6 metres, their two doors side by side.
  const X0 = -0.7, UNIT = 6, UNITS = 4;
  add(set, surface(UNIT * UNITS, EAVES, wallMap, 0.92, 0.6), wall, [X0 + (UNIT * UNITS) / 2, EAVES / 2 + 0.14, WALL]);
  const slope = add(set, surface(UNIT * UNITS + 0.4, 3.2, roofMap, 2.4, 2), roof, [X0 + (UNIT * UNITS) / 2, EAVES + 1.12, WALL - 1.02], [-0.86, 0, 0]); slope.castShadow = false;
  box(UNIT * UNITS + 0.3, 0.14, 0.2, frame, X0 + (UNIT * UNITS) / 2, EAVES + 0.12, WALL + 0.12);
  const window_ = (x, y, w, h) => {
    box(w + 0.36, 0.2, 0.1, stone, x, y + h / 2 + 0.1, WALL + 0.03); box(w + 0.3, 0.12, 0.2, stone, x, y - h / 2 - 0.05, WALL + 0.08);
    box(w, h, 0.03, pane, x, y, WALL + 0.005);
    for (const k of [-1, 1]) { box(0.09, h, 0.07, frame, x + k * (w / 2 - 0.045), y, WALL + 0.03); box(w * 0.23, h - 0.12, 0.012, net, x + k * w * 0.32, y, WALL + 0.024); }
    for (const k of [-1, 0, 1]) box(w, k ? 0.09 : 0.075, 0.07, frame, x, y + k * (h / 2 - 0.045), WALL + 0.035);
  };
  const doors = [kit.mix('object', 'ground', 0.25), kit.mix('ground', 'ink', 0.2), kit.mix('muted', 'linen', 0.15), kit.mix('wood', 'tea', 0.4)];
  for (let u = 0; u < UNITS; u++) {
    const x = X0 + u * UNIT + 3;
    window_(x - 1.98, 1.75, 1.15, 1.65); window_(x + 1.98, 1.75, 1.15, 1.65); window_(x - 1.98, 4.25, 1.05, 1.5); window_(x + 1.98, 4.25, 1.05, 1.5); window_(x, 4.25, 0.72, 1.35);
    for (const k of [-1, 1]) {
      const dx = x + k * 0.56, paint = kit.glaze(doors[(u * 2 + (k > 0)) % 4], undefined, { roughness: 0.4 });
      box(0.94, 2.1, 0.06, paint, dx, 1.32, WALL + 0.01); box(0.8, 0.34, 0.03, pane, dx, 2.62, WALL + 0.01);
      for (const [y, h] of [[0.86, 0.72], [1.82, 0.78]]) for (const s of [-1, 1]) box(0.27, h, 0.02, paint, dx + s * 0.19, y, WALL + 0.045);
      box(0.24, 0.05, 0.03, kit.steel(), dx, 1.36, WALL + 0.06); box(1.02, 0.14, 0.44, stone, dx, 0.2, WALL + 0.2);
    }
    box(0.12, 2.7, 0.12, stone, x, 1.5, WALL + 0.04); for (const k of [-1, 1]) box(0.12, 2.7, 0.12, stone, x + k * 1.1, 1.5, WALL + 0.04); box(2.4, 0.22, 0.16, stone, x, 2.94, WALL + 0.05);
    box(1.1, 1.9, 0.7, wall, x + 3, EAVES + 2.2, WALL - 1.9); for (const k of [-0.32, 0, 0.32]) add(set, new THREE.CylinderGeometry(0.1, 0.12, 0.42, 14), plain('wood', 'tea', 0.35), [x + 3 + k, EAVES + 3.35, WALL - 1.9]);
  }
  // The gable at the corner, rendered smooth and painted: the plain wall the headline is set on.
  const g = new THREE.Shape(); g.moveTo(-13, 0); g.lineTo(-1.5, 0); g.lineTo(-1.5, 6); g.lineTo(-7.2, 10.6); g.lineTo(-13, 6);
  const gable = new THREE.ExtrudeGeometry(g, { depth: 0.3, bevelEnabled: false });
  add(set, gable, plain('linen', 'paper', 0.3), [0, 0.14, WALL + 0.1]);
  box(12, 0.7, 0.06, plain('ground', 'object', 0.3), -7.4, 0.49, WALL + 0.42);
  // Pavement, kerb, road.
  box(60, 0.14, 3.3, plain('steel', 'linen', 0.35), 0, 0.07, WALL + 1.65); box(60, 0.17, 0.16, stone, 0, 0.085, WALL + 3.36);
  const road = add(set, new THREE.PlaneGeometry(60, 26), new THREE.ShadowMaterial({ opacity: 0.45 }), [0, 0, WALL + 16.3], [-Math.PI / 2, 0, 0]); road.castShadow = false;
  mergeStatic(set); scene.add(set);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ color: kit.mix('china', 'paper', 0.55), toneMapped: false })); sky.position.set(0, 20, WALL - 6); scene.add(sky);

  const it = van(kit); it.group.position.z = 1.35; scene.add(it.group);
  const sun = new THREE.DirectionalLight(kit.col('china').lerp(kit.col('biscuit'), 0.18), 2.7);
  sun.position.set(-7, 9, 9.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -8, near: 1, far: 34 }); scene.add(sun);
  scene.add(new THREE.HemisphereLight(kit.col('china'), kit.col('object'), 0.55));
  theme.onChange(() => it.draw(), { text: true });

  // p 0..1: the van comes along the kerb from the left and stops; the wheels turn by the distance it has gone.
  const room = { ground: 0.2 };     // the share of the height the words on the road take (set by the page)
  function pose(p = 1) {
    const { width, height } = stage.size, phone = width < 768, stop = phone ? -3.5 : 2.55;
    const x = lerp(stop - (phone ? 7.4 : 14.5), stop, ease.outCubic(p));
    it.group.position.x = x;
    for (const w of it.wheels) w.rotation.z = -(x - stop) / WHEEL;
    it.body.rotation.z = -0.012 * Math.sin(Math.PI * Math.min(1, p * 1.0)) * p;
    const wide = width / height, span = phone ? 5.9 : Math.max(14.4, 8.6 * wide), tall = span / wide, fov = 18;
    const d = tall / 2 / Math.tan((fov / 2) * Math.PI / 180), cx = phone ? -3.5 : 0.3, y = tall * (0.5 - room.ground) + 0.05;
    camera.fov = fov; camera.aspect = wide; camera.near = d - 12; camera.far = d + 14;
    camera.position.set(cx, y + d * 0.075, 1.35 + d); camera.lookAt(cx, y, 1.35); camera.updateProjectionMatrix();
  }
  return { scene, camera, pose, room, sun };
}
