// The three places behind the page: the doorstep, the bench, and the line the test sheets hang from.
// Every pose is a pure function of its progress.
import * as THREE from 'three';
import { range, lerp, ease } from '../../templates/blocks/engine.js';
import { studioEnvironment } from '../../templates/blocks/studio.js';
import { noiseTexture } from '../../templates/blocks/world.js';
import { mergeStatic } from '../../templates/blocks/shapes.js';
import { buildKnife, buildSheet, buildStone, buildStrop, buildBox, buildDoorstep, printSheet, paperMaterial, box as roundBox, tint, hexMix, STONES } from './props.js';
import { CODE } from './data.js';

const spot = (color, power, angle, at, to, map = 2048) => {
  const l = new THREE.SpotLight(color, power, 0, angle, 0.85, 2);
  l.position.set(...at); l.target.position.set(...to); l.castShadow = true;
  l.shadow.mapSize.set(map, map); l.shadow.camera.near = 1; l.shadow.camera.far = 40; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02;
  return l;
};
const V = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const base = (fov) => ({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(fov, 1, 0.1, 80) });
const LAMP = '#ffead6';            // tungsten: a light source, not a palette role

// ---------- the doorstep: 8 pm to 7 am ----------
export async function createStep({ theme, breathe }) {
  const { scene, camera } = base(32);
  const set = buildDoorstep(theme); await breathe();
  const box = buildBox(theme); await breathe();
  box.group.position.set(1.1, 0.02, 0.7); box.group.rotation.y = -0.2;
  // three knives of one kind on the foam: one build, laid three times, merged to a draw call a material
  const kind = buildKnife(theme), inside = new THREE.Group();
  Object.assign(kind.steel, { metalness: 0.35, roughness: 0.42, envMapIntensity: 1.6 });
  [-0.42, 0, 0.42].forEach((z, i) => {
    const k = kind.clone(); k.scale.setScalar(0.92); k.rotation.set(-Math.PI / 2, 0, i % 2 ? Math.PI : 0);
    k.position.set(i % 2 ? 0.5 : -0.5, 0.97, z + (i % 2 ? -0.2 : 0.2)); inside.add(k);
  });
  box.group.add(mergeStatic(inside)); await breathe();
  const lamp = spot(LAMP, 260, 0.72, [3.6, 9, 3.6], [1.4, 0, 0]);
  const sun = new THREE.DirectionalLight('#fff', 0); sun.position.set(-10, 5, 7); sun.target.position.set(1, 1, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -5, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const sky = new THREE.HemisphereLight('#fff', '#000', 0);
  scene.add(set.group, box.group, lamp, lamp.target, sun, sun.target, sky);
  scene.background = new THREE.Color();
  const light = (renderer) => studioEnvironment(renderer, { ambient: theme.get('ground'), rim: theme.get('object') });
  let night, dawn;
  theme.onChange(() => {
    night = new THREE.Color(theme.get('ground')); dawn = new THREE.Color(theme.get('paper'));
    sun.color.copy(hexMix(theme.get('light'), theme.get('paper'), 0.35)); sky.color.copy(dawn); sky.groundColor.copy(hexMix(theme.get('ground'), theme.get('object'), 0.4));
  });
  const view = { phone: false, aspect: 1.6 };
  const cast = () => { for (const l of [lamp, sun]) l.shadow.autoUpdate = l.intensity > 0; };   // a light that is off draws no shadows
  const aim = (p, t) => { camera.position.set(...p); camera.lookAt(...t); };
  return {
    scene, camera, light, inside, box,
    layout(w, h) { view.phone = w < 768; view.aspect = w / h; camera.aspect = w / h; camera.fov = view.phone ? 38 : 32; camera.updateProjectionMatrix(); },
    // 8 pm: lid shuts, the wheels turn, the camera comes in on the lock
    evening(p) {
      const shut = ease.inOutCubic(range(p, 0.12, 0.5)), near = ease.inOutSine(range(p, 0.3, 0.95));
      box.open(1 - shut); box.code(CODE, ease.outCubic(range(p, 0.5, 0.86)));
      inside.visible = shut < 0.999;
      lamp.intensity = 260; sun.intensity = 0; sky.intensity = 0; scene.environmentIntensity = 0.24; scene.background.copy(night); cast();
      if (view.phone) aim(V([0.6, 7.6, 16], [1.9, 3.2, 12.5], near), V([1.1, -1.2, 0], [1.35, -1.0, 0.7], near));
      else aim(V([-3.4, 6.2, 12.4], [-0.6, 2.3, 9.6], near), V([-1.3, 1.6, 0], [-0.55, 0.95, 0.7], near));
    },
    // 7 am: the lamp hands over to the sun, then the lid comes up on sharp knives
    morning(p) {
      const day = ease.inOutSine(range(p, 0.08, 0.62)), up = ease.inOutCubic(range(p, 0.55, 0.92));
      box.open(up * 0.92); box.code(CODE, 1);
      inside.visible = up > 0.001;
      lamp.intensity = 260 * (1 - day); sun.intensity = 8.5 * day; sky.intensity = 0.75 * day; scene.environmentIntensity = lerp(0.24, 0.5, day); cast();
      scene.background.copy(night).lerp(dawn, day);
      const t = ease.inOutSine(p);
      if (view.phone) aim(V([2.4, 4.2, 17], [0.6, 8.2, 15.4], t), V([1.2, 2.3, 0], [1.15, 2.2, 0], t));
      else aim(V([-1.4, 3.1, 13.6], [-2.9, 6.9, 11.2], t), V([-0.7, 2.0, 0], [-1.35, 1.35, 0], t));
    },
  };
}

// ---------- the bench: three stones and a strop under one lamp ----------
export async function createBench({ theme, breathe }) {
  const { scene, camera } = base(30);
  const GAP = 3.3;
  const grain = noiseTexture({ size: 1024, scale: 7, contrast: 0.55, seed: 23 }); grain.repeat.set(0.13, 1.6); await breathe();
  const top = new THREE.MeshPhysicalMaterial({ roughness: 0.7, bumpMap: grain, bumpScale: 0.45, map: grain, clearcoat: 0.25, clearcoatRoughness: 0.5 }); tint(theme, top, 'ground', 'paper', 0.5);
  const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.95 }); tint(theme, wallMat, 'ground', 'object', 0.3);
  const add = (g, m, x, y, z) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; scene.add(k); return k; };
  for (let i = 0; i < 4; i++) add(roundBox(30, 0.4, 1.38, 0.04, 1), top, 5, -0.2, -1.6 + i * 1.4);       // planks
  for (let i = 0; i < 22; i++) add(roundBox(1.36, 9, 0.2, 0.05, 1), wallMat, -9 + i * 1.4, 4, -3.4);       // boarded wall
  const rubber = new THREE.MeshStandardMaterial({ roughness: 0.85 }); tint(theme, rubber, 'ground', 'paper', 0.06);
  const stones = [];
  for (const s of STONES) { const k = buildStone(theme, rubber, s); k.position.set(stones.length * GAP, 0, 0); scene.add(k); stones.push(k); await breathe(); }
  const strop = buildStrop(theme); strop.position.set(3 * GAP + 0.5, 0, 0.1); strop.rotation.y = 0.12; scene.add(strop); await breathe();
  // the things a wet bench has: a bowl of water, a cloth, tomorrow's test sheets
  const enamel = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, side: THREE.DoubleSide }); tint(theme, enamel, 'object', 'light', 0.2);
  const bowl = add(new THREE.LatheGeometry([[0, 0.02], [0.5, 0.03], [0.62, 0.1], [0.86, 0.5], [0.95, 0.62], [0.99, 0.62], [0.97, 0.58]].map((p) => new THREE.Vector2(...p)), 72), enamel, 1.65, 0, -1.75);
  const water = add(new THREE.CircleGeometry(0.83, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ roughness: 0.03, metalness: 0.1, clearcoat: 1 }), 1.65, 0.46, -1.75); tint(theme, water.material, 'ground', 'object', 0.35);
  const press = () => printSheet(512, 380, { paper: theme.get('paper'), ink: theme.get('ink'), ghost: false, print: (g, w, h) => { g.font = '900 86px "Roboto Serif"'; g.fillText('Sharp by seven.', 26, 104); for (let c = 0; c < 4; c++) for (let y = 140; y < h - 20; y += 9) g.fillRect(26 + c * 118, y, 104 - ((y * 7 + c * 31) % 40) * 0.5, 4); } });
  const pile = new THREE.MeshStandardMaterial({ roughness: 0.95 }); tint(theme, pile, 'paper', 'light', 0.1);
  for (let i = 0; i < 5; i++) { const s = add(roundBox(2.3, 0.055, 1.7, 0.02), pile, 7.6 + (i % 2) * 0.05, 0.03 + i * 0.058, -1.75); s.rotation.y = 0.16 + (i % 3) * 0.03; }
  const face = add(new THREE.PlaneGeometry(2.24, 1.64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95 }), 7.6, 0.295, -1.75); face.rotation.y = 0.16; face.castShadow = false;
  theme.onChange(() => { face.material.map?.dispose(); face.material.map = press(); }, { text: true });
  await breathe();
  mergeStatic(scene);                                                 // everything that stays on the bench, a draw call a material
  // the lamp rides with the camera's subject, as a bench lamp is pulled across
  const lamp = spot(LAMP, 250, 0.52, [0, 6, 2.2], [0, 0, 0]);
  const wash = new THREE.SpotLight(LAMP, 60, 0, 0.9, 1, 2); scene.add(wash, wash.target);   // the lamp's spill on the boards
  const shade = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0.5], [0.2, 0.46], [0.34, 0.2], [0.74, -0.12], [0.78, -0.16]].map((p) => new THREE.Vector2(...p)), 60), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide })); tint(theme, shell.material, 'object', 'ground', 0.35);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3df', toneMapped: false })); bulb.position.y = -0.02;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 8, 8), wallMat); cord.position.y = 4.4;
  shade.add(shell, bulb, cord); scene.add(shade, lamp, lamp.target);
  await breathe();
  const knife = buildKnife(theme); scene.add(knife); await breathe();
  const light = (renderer) => studioEnvironment(renderer, { ambient: theme.get('ground'), ambientPower: 0.7, rim: theme.get('object'), panels: [
    { at: [0, 7, 1.5], size: [5, 3], color: LAMP, power: 6 }, { at: [-6, 2, 2], size: [1.4, 7], color: theme.get('object'), power: 3 }, { at: [5, 2.4, -5], size: [3, 6], color: theme.get('paper'), power: 3 }, { at: [0.6, 6.5, -4.6], size: [5, 2.6], color: theme.get('light'), power: 4.5 }] });
  theme.onChange(() => {
    scene.background = hexMix(theme.get('ground'), theme.get('paper'), 0.04);
    scene.fog = new THREE.Fog(scene.background, 9, 24);
  });
  scene.environmentIntensity = 0.95;
  const view = { phone: false };
  return {
    scene, camera, light, stones, lamp,
    layout(w, h) { view.phone = w < 768; camera.aspect = w / h; camera.fov = view.phone ? 36 : 30; camera.updateProjectionMatrix(); },
    // p runs over four stations: 0 to 3 are the stones, 3 to 4 the strop. Each holds, then the camera moves on.
    pose(p) {
      const x = p * 4, i = Math.min(3, Math.floor(x)), f = x - i;
      const at = i < 3 ? i + ease.inOutCubic(range(f, 0.72, 1)) : 3;
      const cx = at < 2 ? at * GAP : lerp(2 * GAP, 3 * GAP + 0.5, at - 2);
      const strokes = i < 3 ? range(f, 0, 0.72) : f;
      const swing = Math.sin(strokes * Math.PI * 5) * 0.52 * (i < 3 ? 1 : 1.25);
      const lift = Math.sin(range(f, 0.72, 1) * Math.PI) * (i < 3 ? 0.55 : 0);
      const onStrop = range(at, 2, 3);
      knife.rotation.order = 'YXZ';
      knife.rotation.set(-Math.PI / 2 + 0.262, lerp(0.95, 0.72, onStrop), 0);
      const yaw = knife.rotation.y, mid = 1.12;
      knife.position.set(cx + swing - Math.cos(yaw) * mid, lerp(0.475, 0.235, onStrop) + lift, Math.sin(yaw) * mid + lerp(0, 0.08, onStrop));
      lamp.position.set(cx - 0.6, 5.4, 1.9); lamp.target.position.set(cx, 0, 0); shade.position.set(cx + 0.9, 3.55, -1.7); wash.position.set(cx + 0.9, 3.9, -1.2); wash.target.position.set(cx + 0.9, 1.2, -3.4);
      stones.forEach((s, k) => { s.userData.film.material.opacity = 0.85 * range(at + strokes * 0.7, k, k + 0.6); });
      const low = ease.inOutSine(onStrop);
      const off = view.phone ? 0 : lerp(-1.42, 0.12, low);
      if (view.phone) { camera.position.set(cx + 0.5, lerp(4.6, 3.6, low), lerp(8.8, 8.2, low)); camera.lookAt(cx + lerp(0.05, -0.4, low), lerp(-0.95, -1.05, low), 0); }
      else { camera.position.set(cx + off + lerp(1.0, -0.9, low) + (p - 0.5) * 0.3, lerp(2.9, 2.1, low), lerp(6.4, 6.9, low)); camera.lookAt(cx + off, lerp(0.75, 0.72, low), 0); }
    },
  };
}

// ---------- the test: a sheet on a line, and one knife ----------
export async function createTest({ theme, breathe, words }) {
  const { scene, camera } = base(30);
  const H = 3.1, W = 2.35;
  const turn = new THREE.Group(); scene.add(turn);
  const columns = (g, w, h, text) => {                              // a page of our own words, set in four columns
    g.save(); g.setTransform(0, -1, 1, 0, 0, g.canvas.height);      // the sheet hangs sideways: page right is up the canvas
    const k = w / 900;
    g.scale(k, k);
    g.font = '900 78px "Roboto Serif"'; g.letterSpacing = '-2px'; g.fillText('Burr', 40, 92);
    g.letterSpacing = '0px'; g.font = '600 20px "Libre Franklin"'; g.textAlign = 'right'; g.fillText('Leeds, Tuesday and Thursday nights', 860, 86); g.textAlign = 'left';
    g.fillRect(40, 112, 820, 6);
    g.font = '900 236px "Roboto Serif"'; g.letterSpacing = '-7px'; g.fillText('No push.', 30, 322);
    g.fillRect(40, 372, 820, 2);
    g.letterSpacing = '0px'; g.font = '400 17.5px "Libre Franklin"';
    const words = Array(9).fill(text).join(' ').split(' '); let i = 0;
    for (let c = 0; c < 4; c++) { let y = 408; while (y < h / k - 34 && i < words.length) { let line = ''; while (i < words.length && g.measureText(line + words[i]).width < 188) line += `${words[i++]} `; g.fillText(line, 40 + c * 210, y); y += 24; } }
    g.restore();
  };
  const TEXT = 'Every knife is ground on three water stones, 400, 1000 and 6000 grit, then stropped on leather. Then it is tried on a sheet of newspaper, one like this, held up by its top edge. It has to go through with no push. We take a photo of that cut and send it to you with your knives. Most kitchen knives are blunt at about 25 degrees a side. We set them back to 15.';
  let sheet = null, scraps = [];
  const news = paperMaterial(0.5);
  const mat = { wall: new THREE.MeshStandardMaterial({ roughness: 0.96, bumpMap: noiseTexture({ size: 1024, scale: 60, contrast: 0.6, seed: 61 }), bumpScale: 1.4 }), wire: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.7 }), clip: new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7 }) };
  tint(theme, mat.wall, 'object', 'light', 0.05); tint(theme, mat.wire, 'ground', 'object', 0.25); tint(theme, mat.clip, 'ground', 'paper', 0.08);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), mat.wall); wall.position.z = -2.3; wall.receiveShadow = true; scene.add(wall);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 16, 10).rotateZ(Math.PI / 2), mat.wire); wire.position.set(8 - 3.9, H / 2 + 0.17, 0); wire.castShadow = true; turn.add(wire);
  const hook = new THREE.Group(); hook.position.set(-3.9, H / 2 + 0.17, 0); hook.rotation.y = 0.62;      // where the wire meets the wall
  hook.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 32).rotateX(Math.PI / 2), mat.clip), new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 12, 28).translate(0, 0, 0.08), mat.wire)); hook.traverse((o) => { o.castShadow = true; }); turn.add(hook);
  const clip = (x) => { const g = new THREE.Group(); const b = new THREE.Mesh(roundBox(0.3, 0.2, 0.12, 0.04), mat.clip); const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.017, 10, 28), mat.wire); r.position.y = 0.15; g.add(b, r); g.position.set(x, H / 2 - 0.02, 0); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); turn.add(g); return g; };
  [-0.86, 0.86, 3.24, 4.96].forEach(clip);
  await breathe();
  mergeStatic(turn);                                                 // the wire, its hook and the clips
  const knife = buildKnife(theme); knife.rotation.y = Math.PI / 2; turn.add(knife); await breathe();
  const key = new THREE.DirectionalLight('#fff', 2.5); key.position.set(-3.5, 5.5, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 20 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; scene.add(key);
  const light = (renderer) => {
    const [object, white, ground, paper] = ['object', 'light', 'ground', 'paper'].map(theme.get);
    return studioEnvironment(renderer, { ambient: object, ambientPower: 0.55, panels: [
      { at: [0, 7, 3], size: [9, 3], color: white, power: 4 }, { at: [6, 0.6, 5], size: [2.4, 9], color: white, power: 5 }, { at: [8, -1, 0], size: [3, 8], color: ground, power: 0.6 }, { at: [-6, 1, 5], size: [4, 7], color: paper, power: 2 }] });
  };
  theme.onChange(() => { scene.background = new THREE.Color(theme.get('object')); });
  await breathe();
  theme.onChange(() => {
    const paper = theme.get('paper');
    for (const s of [sheet, ...scraps]) if (s) { turn.remove(s.group); s.halves.forEach((h) => h.mesh.geometry.dispose()); }
    const texture = printSheet(1500, Math.round((1500 * W) / H), { paper, ink: theme.get('ink'), print: (g, w, h) => columns(g, h, w, TEXT) });
    news.map?.dispose(); news.map = texture;
    const make = () => { const s = buildSheet({ width: H, height: W, material: news, nx: 64, ny: 20 }); s.group.rotation.z = -Math.PI / 2; turn.add(s.group); return s; };
    sheet = make();
    // last week's tests, still on the line, each with its cut
    scraps = [[4.1, 0.6]].map(([x, tip]) => { const s = make(); s.group.position.x = x; s.cut({ tip, spread: 0.55, curl: 1.1 }); return s; });
  }, { text: true });
  const view = { phone: false, y: -0.31, far: 9.8 };
  const above = 0.12, knifeHigh = above + 0.45;                       // where the edge starts over the paper, and the back of the knife with it
  // Blunt: the sheet gives instead of parting. s is the distance down from the top edge, y across it.
  function buckle(a) {
    for (const { sign, rest, mesh } of sheet.halves) {
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = rest[i * 2], y = sign * rest[i * 2 + 1], s = x + H / 2, near = Math.exp(-((y / 0.62) ** 2)), low = Math.exp(-s / 1.15);
        const fold = Math.sin(Math.abs(y) * 9 - s * 5.5) * 0.16 * a * Math.exp(-((y / 0.95) ** 2) - s / 1.3) * (1 - Math.exp(-Math.abs(y) * 5));
        p.setXYZ(i, x + a * near * low, y * (1 - 0.2 * a * low), -0.5 * a * Math.exp(-((y / 0.5) ** 2)) * Math.exp(-s / 0.8) + fold);
      }
      p.needsUpdate = true; mesh.geometry.computeVertexNormals();
    }
  }
  return {
    scene, camera, light,
    layout(w, h) {
      view.phone = w < 768; view.aspect = w / h; camera.aspect = w / h; camera.fov = 30; camera.updateProjectionMatrix();
      if (!view.phone || !words) return;
      // On a phone the knife and the paper fill what the menu and the words leave free, however tall the phone is.
      const menu = 64, unit = (words.offsetTop + 12 - menu) / (H + knifeHigh);   // pixels to one unit of the scene
      view.far = h / unit / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
      view.y = -0.1 + (h / 2 - menu) / unit - H / 2 - knifeHigh;
    },
    // v: how far the knife has been drawn, 0 to 1. sharp: 15 degrees a side, or 25.
    pose(v, sharp) {
      const topY = H / 2, start = topY + above;
      const reach = above + (sharp ? H + 0.28 : 0.62);
      const y = start - v * reach;
      const slide = lerp(0.35, 1.5, v);                             // heel to tip as it goes, which is what "no push" means
      knife.position.set(0, y, slide);
      knife.rotation.x = 0; knife.rotation.z = 0.04;
      const went = topY - y;                                        // how deep the edge is below the top edge
      for (const h of sheet.halves) { h.mesh.position.set(0, 0, 0); h.mesh.rotation.set(0, 0, 0); }
      if (sharp) {
        sheet.cut({ tip: went > 0 ? -H / 2 + went : -1e3, spread: 0.5, curl: 1.25 });
        // the strip on the right is only held by one clip's worth of paper: once it is through, it falls
        const fall = range(v, 0.88, 1), e = fall * fall;
        const right = sheet.halves[0].mesh; right.position.set(e * 1.5, e * 0.5, e * 0.5); right.rotation.set(e * 0.3, e * 0.5, e * 0.42);
      } else { sheet.forget(); sheet.cut({}); buckle(Math.max(0, went) * 0.9); sheet.forget(); }
      turn.rotation.y = -0.62;
      const phone = view.phone;
      turn.position.set(phone ? 0 : 1.75, view.y, 0);
      camera.position.set(phone ? 0.3 : 0.5, phone ? 0.35 : 0.3, view.far); camera.lookAt(phone ? 0 : 0.25, phone ? -0.1 : 0, 0);
    },
  };
}
