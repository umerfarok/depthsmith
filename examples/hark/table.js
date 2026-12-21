// The kitchen table: the cloth that is a hearing chart, the things on it, the window's light, and the camera that rises
// from a chair to straight above. Every state is a pure function of the numbers given to pose().
import * as THREE from 'three';
import { studioEnvironment } from '../../templates/blocks/studio.js';
import { ease, lerp, range, slices } from '../../templates/blocks/engine.js';
import { mergeStatic } from '../../templates/blocks/shapes.js';
import * as P from './props.js';
import { EXAMPLE, LETTERS, ORDER, PITCHES, TESTED, THINGS, heard, xOf, zOf } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The morning through the window, for the table and the street alike: the stage's environment.
export const morning = (theme) => (renderer) => studioEnvironment(renderer, {
  ambient: theme.get('paper'), ambientPower: 0.62, blur: 0.012,
  panels: [
    { at: [4.5, 4.2, -7], size: [3.6, 4.4], color: theme.get('china'), power: 11 },
    { at: [-7, 4, 3], size: [3, 6], color: theme.get('paper'), power: 1.5 },
    { at: [0, 7, 3], size: [9, 5], color: theme.get('china'), power: 1.1 },
  ],
});

export async function createTable(stage, theme) {
  // A phone, or a tablet held upright: the chart has the whole width and the note lies under it. page.css has the same rule.
  const upright = () => stage.size.width < 768 || stage.size.width <= stage.size.height * 0.9;
  const { scene, camera } = stage, breathe = slices(), kit = P.createKit(theme);
  const items = new Map(), faces = [], grounds = [], room = new THREE.Group();

  // ---------- the room: tiles in the page's green, a sash window, the cloth, and the morning behind it ----------
  scene.background = kit.col('paper');
  scene.environmentIntensity = 0.92;
  const WALL = -3.1, WINDOW = { x0: 5.75, x1: 11.15, y0: 2.45, y1: 7.6, z: WALL + 0.2 };
  const wall = P.tiles(kit); wall.position.set(1.5, 7.2, WALL); wall.receiveShadow = false; scene.add(wall);
  // Daylight thins out away from the window, and gathers dark where the wall goes down behind the table.
  const dusk = P.canvasTexture(512, 256, (g, W, H) => {
    const ink = theme.get('ground'), fall = (l, stops) => { for (const [at, a] of stops) l.addColorStop(at, `${ink}${Math.round(a * 255).toString(16).padStart(2, '0')}`); g.fillStyle = l; g.fillRect(0, 0, W, H); };
    fall(g.createLinearGradient(0, H, 0, 0), [[0, 0.5], [0.07, 0.34], [0.13, 0.16], [0.24, 0.06], [0.42, 0]]);
    fall(g.createRadialGradient(W * 0.72, H * 0.42, 40, W * 0.72, H * 0.42, W * 0.72), [[0, 0], [0.35, 0.01], [1, 0.17]]);
  });
  const shadeOnWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.MeshBasicMaterial({ map: dusk, transparent: true, depthWrite: false, toneMapped: false }));
  shadeOnWall.position.set(3.4, 4.9, WALL + 0.02); scene.add(shadeOnWall);
  room.add(P.sash(kit, WINDOW).group); scene.add(P.cloth(kit)); await breathe();

  // The sun stands behind the window. The sparrow sits where its shadow falls on 6,000 Hz and 10 dB: the line from there to the
  // sun is followed back to the sill. What the light throws is projected from the real window, drawn soft.
  const SUN = V(14.6, 15.4, -18.4), birdAt = V(xOf(6000), 0, zOf(10));
  const toWall = (p) => p.clone().lerp(SUN, (WALL + 0.3 - p.z) / (SUN.z - p.z));
  const onCloth = (x, y, z) => { const k = SUN.y / (SUN.y - y); return [SUN.x + (x - SUN.x) * k, SUN.z + (z - SUN.z) * k]; };
  const perch = toWall(birdAt), birds = P.sparrow(kit);
  birds.group.position.set(perch.x, WINDOW.y0, WALL + 0.34); birds.group.scale.setScalar(1.05); room.add(birds.group);

  const sun = new THREE.SpotLight(kit.col('china').lerp(kit.col('action'), 0.1), 3.9, 0, 0.36, 0.4, 0);
  sun.position.copy(SUN); sun.target.position.set(3.4, 0, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  sun.shadow.camera.near = 12; sun.shadow.camera.far = 44;
  scene.add(sun, sun.target);
  sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
  const S = 1024, bird = { shown: 1 };
  const uv = (x, z) => { const q = V(x, 0, z).applyMatrix4(sun.shadow.matrix); return [q.x * S, (1 - q.y) * S]; };
  // Two layers, each blurred once: the panes, and the sparrow in front of them. Only their mix changes.
  const layer = (paint) => { const c = Object.assign(document.createElement('canvas'), { width: S, height: S }); paint(c.getContext('2d')); return c; };
  const light = layer((g) => {
    g.fillStyle = '#4e5552'; g.fillRect(0, 0, S, S);
    const shape = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...uv(x, z))); g.closePath(); g.fill(); };
    g.filter = 'blur(6px)'; g.fillStyle = '#fff';
    const { x0, x1, y0, y1, z } = WINDOW, w = (x1 - x0) / 3, mid = (y0 + y1) / 2;
    for (let c = 0; c < 3; c++) for (const [lo, hi] of [[y0, mid - 0.08], [mid + 0.08, y1]]) {
      const l = x0 + c * w + 0.05, r = x0 + (c + 1) * w - 0.05;
      shape([onCloth(l, lo, z), onCloth(r, lo, z), onCloth(r, hi, z), onCloth(l, hi, z)]);
    }
  });
  const shade = layer((g) => {
    g.filter = 'blur(2.5px)'; g.fillStyle = '#454b48';
    const o = uv(birdAt.x, birdAt.z), ax = uv(birdAt.x + 0.5, birdAt.z), az = uv(birdAt.x, birdAt.z + 0.5);
    g.setTransform(ax[0] - o[0], ax[1] - o[1], az[0] - o[0], az[1] - o[1], o[0], o[1]);
    // A sparrow in profile: beak, crown, back, tail, belly, breast; its feet are towards the window.
    g.scale(1, -1);
    g.beginPath(); g.moveTo(-0.98, -0.42); g.quadraticCurveTo(-0.8, -0.56, -0.74, -0.58);
    g.bezierCurveTo(-0.62, -0.86, -0.24, -0.84, -0.12, -0.52); g.bezierCurveTo(0.16, -0.42, 0.46, -0.24, 0.66, 0.06);
    g.lineTo(1.28, 0.36); g.lineTo(1.18, 0.5); g.lineTo(0.52, 0.36);
    g.bezierCurveTo(0.26, 0.6, -0.36, 0.62, -0.58, 0.24); g.bezierCurveTo(-0.76, -0.04, -0.72, -0.24, -0.76, -0.38); g.closePath(); g.fill();
    g.lineWidth = 0.05; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(-0.06, 0.5); g.lineTo(-0.12, 1.1); g.moveTo(0.1, 0.5); g.lineTo(0.08, 1.1); g.stroke();
  });
  const drawPanes = (g) => { g.drawImage(light, 0, 0); g.globalAlpha = bird.shown; g.drawImage(shade, 0, 0); g.globalAlpha = 1; };
  const panes = P.canvasTexture(S, S, drawPanes, { anisotropy: 4 });
  sun.map = panes;
  scene.add(new THREE.HemisphereLight(kit.col('china'), kit.mix('linen', 'object', 0.2), 0.95));
  await breathe();

  // ---------- the things, each at its own pitch and loudness ----------
  const FOOT = { timer: [1.05, 1.05], cup: [1.35, 1.35], banana: [2.3, 0.95], kettle: [2.3, 2.3], remote: [0.72, 1.9], phone: [0.95, 1.65] };
  const place = (id, made, { hz, db }, turn = 0, scale = 1) => {
    made.group.position.set(xOf(hz), 0, zOf(db)); made.group.rotation.y = turn; made.group.scale.setScalar(scale);
    mergeStatic(made.group); scene.add(made.group); faces.push(...(made.faces ?? [])); grounds.push([made.group, ...(FOOT[id] ?? [0.66, 0.66])]);
    items.set(id, { ...made, id, hz, db, home: made.group.position.clone() });
  };
  const thing = (id) => THINGS.find((t) => t.id === id);
  items.set('bird', { ...thing('bird'), quiet: { value: 0 }, home: birdAt.clone() });
  place('timer', P.timer(kit), thing('timer'), 0.35);
  place('cup', P.cup(kit), thing('cup'), 0.5); await breathe();
  place('banana', P.banana(kit), thing('banana'), 0.12); await breathe();
  place('kettle', P.kettle(kit), thing('kettle'), 0.62); await breathe();
  place('remote', P.remote(kit), thing('remote'), -0.42);
  place('phone', P.phone(kit), thing('phone'), 0.2); await breathe();
  for (const [i, l] of LETTERS.entries()) { place(l.id, P.biscuit(kit, l.id, i + 1), l); await breathe(); }

  // What came in the case: off the chart, at the side; on an upright screen the headphones lie in front, or its first screen would show a
  // kitchen and no test.
  const small = upright();
  const set = (made, x, z, turn = 0, foot) => { if (foot) grounds.push([made.group, ...foot]); made.group.position.set(x, 0, z); made.group.rotation.y = turn; room.add(made.group); faces.push(...(made.faces ?? [])); return made; };
  set(P.audiometer(kit), 9.0, 1.7, -0.28, [2.9, 2.1]);
  set(P.headphones(kit), small ? 3.35 : 7.55, small ? 6.15 : 4.1, small ? 0.3 : 0.42, [1.9, 1.3]);
  set(P.button(kit), 7.1, 5.2, -0.7, [0.5, 1.2]);
  room.add(P.cable(kit, small ? [[9.6, 0.03, 0.9], [8.2, 0.03, 3.6], [6.6, 0.03, 6.1], [5.2, 0.03, 6.6], [3.85, 0.2, 6.0]] : [[9.6, 0.03, 0.9], [10.3, 0.03, 1.2], [10.2, 0.03, 3.0], [9.2, 0.03, 3.9], [8.05, 0.2, 3.95]]).group);
  room.add(P.cable(kit, [[8.2, 0.03, 0.9], [7.75, 0.03, 1.0], [7.5, 0.03, 2.3], [7.42, 0.03, 3.9], [7.38, 0.12, 4.88]]).group);
  await breathe();

  // ---------- the result: rings, crosses and the threads between them ----------
  const marks = [], threads = [], put = new THREE.Object3D(), lay = (mesh, i) => { put.updateMatrix(); mesh.setMatrixAt(i, put.matrix); mesh.instanceMatrix.needsUpdate = true; };
  for (const [ear, mesh, line] of [['right', P.rings(kit, 6), P.threads(kit, 'ear-r', 5)], ['left', P.crosses(kit, 6), P.threads(kit, 'ear-l', 5)]]) {
    scene.add(mesh, line);
    ORDER.forEach((hz, i) => marks.push({ ear, mesh, i, at: V(xOf(hz), 0.02, zOf(EXAMPLE[ear][hz])) }));
    for (let k = 1; k < TESTED.length; k++) {
      const [a, b] = [TESTED[k - 1], TESTED[k]].map((hz) => V(xOf(hz), 0.05, zOf(EXAMPLE[ear][hz]))), d = b.clone().sub(a), long = d.length();
      threads.push({ mesh: line, i: k - 1, from: a.addScaledVector(d, 0.19 / long), long: long - 0.38, turn: -Math.atan2(d.z, d.x) });
    }
  }
  const fitted = [['ear-r', 1.72, 0.35], ['ear-l', 2.72, -0.2]].map(([role, z, turn]) => { const a = P.aid(kit, role).group; mergeStatic(a); a.scale.setScalar(1.15); a.position.set(6.62, 0, z); a.rotation.y = turn; a.visible = false; scene.add(a); grounds.push([a, 0.95, 0.95]); return a; });
  mergeStatic(room); scene.add(room);
  const under = P.contacts(grounds.length); scene.add(under);
  // The tone itself: a ring of light that opens on the cloth where it is being played.
  const tone = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72), new THREE.MeshBasicMaterial({ color: kit.col('ground'), transparent: true, depthWrite: false, toneMapped: false }));
  tone.rotation.x = -Math.PI / 2; tone.position.y = 0.03; scene.add(tone);
  await breathe();

  // The chart's own figures, printed on the cloth's edge.
  const figure = small ? 0.31 : 0.25, EDGE = { x: -1.3, z: -0.7, w: 8.4, d: 6.3 };
  const figures = P.canvasTexture(2048, 1536, () => {});
  const print = () => figures.redraw((g, W) => {
    const k = W / EDGE.w, write = (text, x, z) => g.fillText(text, (x - EDGE.x) * k, (z - EDGE.z) * k + 4);
    g.font = `500 ${Math.round(figure * k)}px Solway, serif`; g.fillStyle = theme.get('ground'); g.textBaseline = 'middle';
    g.textAlign = 'center'; for (const hz of PITCHES) write(hz.toLocaleString('en-GB'), xOf(hz), -0.36); if (!small) write('Hz', 6.76, -0.36);
    g.textAlign = 'right'; for (const db of [0, 20, 40, 60, 80, 100]) write(String(db), -0.18, zOf(db)); write('dB', -0.18, 0.5);
  });
  const prints = new THREE.Mesh(new THREE.PlaneGeometry(EDGE.w, EDGE.d), new THREE.MeshBasicMaterial({ map: figures, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  prints.rotation.x = -Math.PI / 2; prints.position.set(EDGE.x + EDGE.w / 2, 0.035, EDGE.z + EDGE.d / 2); scene.add(prints);
  theme.onChange(() => { print(); for (const f of faces) f.redraw(); }, { text: true });

  // ---------- the camera ----------
  // Where the words leave room, as shares of the screen (set by the page): `left` is what the note sheet takes beside the
  // chart, `seat` the band under the opening's words on an upright screen, `above` the band over the sheet there.
  const view = { left: 0, seat: [0, 1], above: [0, 1] };
  const aim = V(0, 0, 0), from = V(0, 0, 0);
  function frame(rise) {
    const { width, height } = stage.size, tallScreen = upright(), e = ease.inOutSine(rise);
    // The picture is composed inside this band, and carries on past it to the edges of the screen.
    const top = tallScreen ? lerp(view.seat[0], view.above[0], e) : 0, share = tallScreen ? lerp(view.seat[1], view.above[1], e) - top : 1;
    const band = share * height, wide = width / band;
    // Seated: the far edge of the table on the picture's middle, the kettle and the headphones cut by the frame.
    const seat = tallScreen ? { at: V(3.72, 4.1, 13.2), to: V(3.72, 0.5, 1.2), fov: 30.5 } : { at: V(4.3, 3.75, 11.9), to: V(4.75, 1.95, 0.6), fov: 34 };
    // Above: the whole chart in the room the words leave.
    const fov = 20, need = tallScreen ? { w: 7.7, h: 5.7 } : { w: 8.1, h: 6.8 };
    const room = tallScreen ? wide : wide * (1 - view.left);
    const tall = Math.max(need.h, need.w / room), up = tall / 2 / Math.tan((fov / 2) * Math.PI / 180);
    const cx = tallScreen ? 3.05 : 3.3 - (tall * wide * view.left) / 2, cz = tallScreen ? 1.95 : 2.3;
    aim.set(lerp(seat.to.x, cx, e), lerp(seat.to.y, 0, e), lerp(seat.to.z, cz, e));
    const lean = 0.13;
    from.set(lerp(seat.at.x, cx, e), lerp(seat.at.y, up * Math.cos(lean), ease.inOutCubic(rise)), lerp(seat.at.z, cz + up * Math.sin(lean), e));
    camera.position.copy(from); camera.fov = lerp(seat.fov, fov, e); camera.aspect = wide; camera.lookAt(aim);
    camera.near = 1; camera.far = 90; camera.setViewOffset(width, band, 0, -top * height, width, height);
  }

  // ---------- the state ----------
  // rise 0..1 chair to ceiling. test 0..1 twelve tones, then the threads. hush 0..1 what lies beyond the line goes pale.
  // aids 0..1 the soft high sounds come nearer, over the line. play is the sound being played: { id, hers, t 0..1 }.
  let birdWas = 0, castAt = '';
  const ink = kit.col('ground');
  function pose({ rise = 0, test = 0, hush = 0, aids = 0, play = null } = {}) {
    frame(rise);
    const printed = range(rise, 0.55, 0.95);
    prints.material.opacity = printed; prints.visible = printed > 0.01;
    const n = marks.length, run = range(test, 0, 0.82) * n;
    tone.visible = false;
    let landed = 0;
    marks.forEach((m, i) => {
      const t = range(run, i, i + 0.72), down = ease.outCubic(t);
      if (t === 1) landed++;
      put.position.copy(m.at); put.position.y += (1 - down) * 0.7; put.rotation.set(0, 0, 0); put.scale.setScalar(t > 0.02 ? lerp(0.7, 1, down) : 0); lay(m.mesh, m.i);
      if (test > 0 && run > i - 0.25 && run < i + 0.75 && test < 0.82) {
        const o = range(run, i - 0.25, i + 0.75);
        tone.visible = true; tone.position.x = m.at.x; tone.position.z = m.at.z; tone.scale.setScalar(0.2 + o * 0.75); tone.material.opacity = 0.7 * (1 - o);
        tone.material.color.copy(kit.col(m.ear === 'right' ? 'ear-r' : 'ear-l'));
      }
    });
    for (const t of threads) {
      const drawn = ease.inOutSine(range(test, 0.82 + t.i * 0.03, 0.88 + t.i * 0.03)); if (drawn === 1) landed++;
      put.position.copy(t.from); put.rotation.set(0, t.turn, 0); put.scale.set(t.long * drawn, drawn && 1, drawn && 1); lay(t.mesh, t.i);
    }
    for (const it of items.values()) {
      const out = !heard(EXAMPLE, it.hz, it.db);
      // Quietest first: the higher and softer it is, the sooner it goes.
      const late = out ? range(it.db, 5, 60) * 0.45 : 0;
      const gone = out ? ease.inOutSine(range(hush, late, late + 0.5)) : 0;
      // An aid makes a sound louder: nearer to you across the chart. The sparrow and the timer's tick stay out of reach.
      const reach = out && it.near ? ease.inOutCubic(range(aids, late * 0.8, late * 0.8 + 0.55)) : 0;
      let quiet = gone * (1 - range(reach, 0.45, 1));
      if (play?.id === it.id) {
        quiet = play.hers && out ? 1 : 0;
        tone.visible = true; tone.position.x = it.home.x; tone.position.z = it.home.z; tone.scale.setScalar(0.5 + play.t * 1.1); tone.material.opacity = (play.hers && out ? 0.22 : 0.8) * (1 - play.t); tone.material.color.copy(ink);
      }
      it.quiet.value = quiet;
      if (it.group) it.group.position.z = it.home.z + reach * it.near;
      const step = Math.round(quiet * 16) / 16;
      if (it.id === 'bird' && step !== birdWas) { birdWas = step; bird.shown = 1 - step; panes.redraw(); }
    }
    // Two aids are set down on the near side, red for the right ear and blue for the left.
    for (const [i, a] of fitted.entries()) { const t = ease.outCubic(range(aids, i * 0.08, 0.3 + i * 0.08)); a.visible = t > 0.01; a.position.y = (1 - t) * 1.1; }
    grounds.forEach(([g, w, d], i) => { put.position.set(g.position.x, 0.012, g.position.z); put.rotation.set(0, g.rotation.y, 0); put.scale.set(g.visible ? w : 0, 1, g.visible ? d : 0); lay(under, i); });
    // The light's depth picture is drawn again only when something has landed or moved.
    const now = `${landed} ${aids.toFixed(3)}`;
    if (now !== castAt) { castAt = now; sun.shadow.needsUpdate = true; }
  }
  // How far an aid brings each sound: over the line, and then to a place of its own.
  const REACH = { p: 0.3, ch: 0.28, sh: 0.3, k: 0.32, f: 0.42, s: 0.9, th: 0.28, cup: 1.5 };
  for (const it of items.values()) {
    let db = it.db; while (!heard(EXAMPLE, it.hz, db)) db += 5;
    it.near = REACH[it.id] ? zOf(db - it.db) + REACH[it.id] : 0;
  }
  return { pose, items, view, kit };
}
