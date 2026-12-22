// Six places seen from straight above, on one canvas. Each is drawn only while its section is on the screen, and every one is
// posed from `state`, which page.js fills from the scroll and the controls. Nothing here remembers a frame, except the bridges
// that drive in when a price changes.
import * as THREE from 'three';
import { createStage } from '../../templates/blocks/stage.js';
import { damp, lerp, range, slices } from '../../templates/blocks/engine.js';
import { createPaints, lorryGeometry, buildLorry, buildLoad, heapGeometry, stoneTexture, buildSpill, buildDeck, DECK, LORRY } from './lorry.js';
import { createPlan } from './plan.js';

const KINDS = ['stone', 'concrete', 'barley'];
const UP = Math.PI / 2;                         // a lorry standing upright on the screen, nose at the top

export async function createScene({ el, theme, state, els }) {
  const breathe = slices();
  const phone = innerWidth < 768;
  const stage = createStage(el, { shadows: true, keyLight: 0, far: 900, maxDpr: phone ? 1.5 : 2, environmentIntensity: 0.55, exposure: 0.8 });
  const paints = createPaints(theme), mapSize = phone ? 1024 : 2048;
  const place = (section, pose, options = {}) => {
    const layer = stage.layer({ section, pose });
    layer.scene.environmentIntensity = options.night ? 0.1 : 0.55;
    return { scene: layer.scene, layer, plan: createPlan(stage, layer, theme, { mapSize, ...options }) };
  };
  stage.layers.shift();

  // Loads are built once and shown wherever they are needed
  const loads = { tray: {}, loose: {} };
  for (const k of KINDS) { loads.tray[k] = buildLoad(k, paints); await breathe(); loads.loose[k] = buildLoad(k, paints, { loose: true }); await breathe(); }
  const three = (kind) => { const g = new THREE.Group(); for (const k of KINDS) { const c = loads[kind][k].clone(); c.name = k; g.add(c); } return g; };
  const show = (group, k) => { for (const c of group.children) c.visible = c.name === k; };
  const holder = (scene, ...parts) => { const at = new THREE.Group(), run = new THREE.Group(); run.add(...parts); at.add(run); scene.add(at); return { at, run }; };

  // ---------- 1. the sum ----------
  const poseWorld = (w, el, camera) => {
    if (!w) return false;
    const r = el.getBoundingClientRect(), { ppm } = w.view;
    world.plan.look({ x: w.view.x - r.left / ppm, z: w.view.z - r.top / ppm, ppm }, camera);
    [gross, empty, net].forEach((h, i) => h.at.position.set(w.bays[i].x, 0, w.bays[i].z));
    for (const d of [deck, shortDeck]) { d.position.y = lerp(0, -DECK.height - 0.5, w.sink); d.visible = w.sink < 1 && d === (w.small ? shortDeck : deck); }
    gross.run.position.y = lerp(DECK.height, 0, w.sink);
    empty.run.position.x = lerp(-w.away, 0, w.empty);
    netLorry.position.x = w.net < 1 ? lerp(-w.away, 0, w.net) : lerp(0, w.away, w.leave);
    netLorry.visible = w.leave < 1; empty.at.visible = w.empty > 0; net.at.visible = w.net > 0;
    const dropped = range(w.leave, 0.0, 0.16);
    netTray.visible = dropped === 0; netTray.position.x = netLorry.position.x;
    netLoose.visible = dropped > 0;
    netLoose.position.y = lerp(1.2, 0, dropped);
    netLoose.scale.set(lerp(0.93, 1, dropped), 1, lerp(0.72, 1, dropped));
    for (const g of [grossLoad, netTray, netLoose]) show(g, state.load);
    // The load switch: the lorry on the deck pulls away to the right, the next one comes on from the left
    const { t, from } = state.swap, gone = range(t, 0, 0.42), come = range(t, 0.42, 0.9);
    gross.run.position.x = t < 0.42 ? gone * gone * 30 : -34 * (1 - come) ** 3;
    if (t < 0.42) show(grossLoad, from);
  };
  const world = place(els.worldPin, () => poseWorld(state.world, els.worldPin));
  // Without motion the opening is a picture of its own, above the finished ticket
  const calm = stage.layer({ scene: world.scene, section: els.opening, pose: () => (state.hero ? poseWorld(state.hero, els.opening, calm.camera) : false) });
  const deck = buildDeck(paints), shortDeck = buildDeck(paints, { ramps: false }), grossLoad = three('tray'), netTray = three('tray'), netLoose = three('loose'), netLorry = buildLorry(paints);
  const gross = holder(world.scene, buildLorry(paints), grossLoad), empty = holder(world.scene, buildLorry(paints)), net = holder(world.scene, netLorry, netTray, netLoose);
  deck.add(buildSpill(paints)); shortDeck.add(buildSpill(paints));
  gross.at.add(deck, shortDeck);
  shortDeck.position.x = -1.5;                                        // on a phone the lorry has pulled right up to the end of the deck
  await breathe();

  // ---------- 2. the queue ----------
  // Eleven lorries, two abreast, one bridge. The one at the head of either file goes next, so a file moves up every second time.
  const N = 11, FILE = 2.05, lean = lorryGeometry({ lean: true }), dummy = new THREE.Object3D();
  const rowOf = (at) => Math.floor((at - 1) / 2), soft = (t) => t * t * (3 - 2 * t);
  const queue = place(els.lanes, () => {
    const q = state.queue, upright = stage.size.width < 768, ppm = upright ? 5.7 : Math.max(8, stage.size.width / 120);
    queue.plan.pin(els.lanes, ppm);
    const pin = els.lanes.getBoundingClientRect();
    lanes.forEach((lane, i) => {
      const r = lane.el.getBoundingClientRect(), long = (upright ? r.height : r.width) / ppm;
      lane.at.position.set((r.left + r.width / 2 - pin.left - pin.width / 2) / ppm, 0, (r.top + r.height / 2 - pin.top - pin.height / 2) / ppm);
      lane.at.rotation.y = upright ? UP : 0;
      const stop = long / 2 - (upright ? 11 : 17);
      lane.deck.position.x = stop;
      lane.line.position.x = stop - DECK.length / 2 - 3;
      for (const g of lane.gate) g.position.x = stop - DECK.length / 2 - 3;
      const done = q.t / q.dwell[i], n = Math.floor(done), f = soft(range(done - n, 0.72, 1));
      for (let k = 0; k < N; k++) {
        const at = k - n, side = k % 2 ? -FILE : FILE, wait = (row) => stop - 21 - row * 15.4;
        let x, z = side, turn = 0;
        if (at > 1) x = lerp(wait(rowOf(at)), wait(rowOf(at - 1)), f);
        else if (at === 1) { x = lerp(wait(0), stop, f); z = side * (1 - soft(range(f, 0, 0.7))); turn = Math.sign(side) * Math.sin(range(f, 0, 0.7) * Math.PI) * 0.16; }
        else x = stop - at * 70 + f * 70, z = 0;
        dummy.position.set(x, Math.abs(x - stop) < 9 ? DECK.height : 0, z);
        dummy.rotation.y = turn;
        dummy.scale.setScalar(x > long / 2 + 9 ? 0.0001 : 1);
        dummy.updateMatrix();
        for (const m of lane.crowd) m.setMatrixAt(k, dummy.matrix);
      }
      for (const m of lane.crowd) m.instanceMatrix.needsUpdate = true;
    });
  }, { on: 'ground' });
  const white = paints.mixed('light', 'object', 0.25, { roughness: 0.9 });
  const crowdStone = paints.mixed('light', 'light', 0, { roughness: 0.95, map: stoneTexture().map, normalMap: stoneTexture().normalMap });
  const heap = heapGeometry(), tint = new THREE.Color(), pale = new THREE.Color(), tones = ['object', 'object', 'concrete', 'object', 'barley', 'object', 'concrete', 'object', 'barley', 'concrete', 'object'];
  const lanes = [els.roadBefore, els.roadAfter].map((road) => {
    const at = new THREE.Group(); queue.scene.add(at);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 7.4).rotateX(-Math.PI / 2).translate(0, 0.012, 0), white); line.receiveShadow = true;
    const gate = [-1, 1].map((s) => { const g = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.5).translate(0, 1.3, s * 4.9), paints.rail); g.castShadow = true; return g; });
    const d = buildDeck(paints);
    const crowd = Object.entries(lean).map(([k, g]) => new THREE.InstancedMesh(g, paints[k], N));
    const heaps = new THREE.InstancedMesh(heap, crowdStone, N);
    theme.onChange(() => { tones.forEach((role, k) => heaps.setColorAt(k, tint.set(theme.get(role)).lerp(pale.set(theme.get('light')), 0.3))); heaps.instanceColor.needsUpdate = true; });
    crowd.push(heaps);
    for (const m of crowd) { m.castShadow = m.material === paints.body; m.receiveShadow = true; m.frustumCulled = false; }
    at.add(line, ...gate, d, ...crowd);
    return { el: road, at, line, gate, deck: d, crowd };
  });
  await breathe();

  // ---------- 3. the driver's side ----------
  const driver = place(els.driver, () => {
    const d = state.driver, r = els.bay.getBoundingClientRect(), ppm = Math.min(r.width / 4.6, r.height / 18.4);
    driver.plan.pin(els.bay, ppm);
    const full = (d.gross - 14980) / (43620 - 14980);
    dLoad.position.y = Math.min(0.24, (full - 1) * 1.16);
    dLoad.visible = full > 0.02;
    show(dLoad, 'stone');
  });
  const dLoad = three('tray'), dLorry = holder(driver.scene, buildLorry(paints), dLoad);
  dLorry.at.rotation.y = UP; dLorry.run.position.y = DECK.height; dLorry.at.add(buildDeck(paints, { ramps: false }));

  // ---------- 4. the night ----------
  const night = place(els.nightPin, () => {
    const n = state.night;
    night.layer.section = n.upright ? els.track : els.nightPin;          // on a phone the kiosk's panel stands where the picture ends
    night.plan.pin(els.track, n.ppm);
    nLorry.at.position.set(n.x, DECK.height * n.on, n.z);
    nDeck.position.set(n.upright ? 0 : n.deckAt, 0, n.upright ? n.deckAt : 0);
    nLorry.at.rotation.y = nDeck.rotation.y = n.upright ? UP : 0;
    show(nLoad, 'stone');
  }, { on: 'ground', night: true });
  const nLoad = three('tray'), nLorry = holder(night.scene, buildLorry(paints), nLoad), nDeck = buildDeck(paints, { ramps: false });
  night.scene.add(nDeck);
  // What gives light of its own: headlamps, tail lamps, the roof beacons and the kiosk by the deck
  const glows = [['paper', 7.24, 0.86, 1.5, 1], ['paper', 7.24, -0.86, 1.5, 1], ['stop', -7.3, 0.95, 1.5, 1], ['stop', -7.3, -0.95, 1.5, 1], ['paper', 6.28, 0.9, 0.9, 3.2], ['paper', 6.28, -0.9, 0.9, 3.2]];
  const spot = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.16, '#ffffffcc'); g.addColorStop(0.4, '#ffffff33'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  for (const [role, x, z, s, y] of glows) { const m = theme.bind(new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), role); const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).translate(x, y, z), m); nLorry.run.add(p); }
  await breathe();

  // ---------- 6. the bridges you pay for ----------
  const PITCH = 5.3;
  const yard = place(els.yard, () => {
    const want = state.bridges, r = els.yard.getBoundingClientRect(), goalPpm = Math.min(r.width / 13, r.height / (want * PITCH + 0.6));
    const ppm = (state.ppm = state.still ? goalPpm : damp(state.ppm ?? goalPpm, goalPpm, 0.22, state.dt));
    if (Math.abs(ppm - goalPpm) > 0.02) state.moving = true;
    yard.plan.pin(els.yard, ppm, { x: 9.2 - r.width / ppm / 2 });
    const off = r.width / ppm + 4;
    rows.forEach((row, i) => {
      const goal = i < want ? 0 : -off;
      row.x = state.still ? goal : damp(row.x ?? goal, goal, 0.22, state.dt);
      if (Math.abs(row.x - goal) < 0.01) row.x = goal; else state.moving = true;
      row.g.position.set(row.x, 0, (i - (Math.max(want, 1) - 1) / 2) * PITCH);
      row.g.visible = row.x > -off + 0.5;
      row.lamp.visible = state.kiosk;
    });
  }, { on: 'paper-white' });
  const rows = ['stone', 'barley', 'concrete', 'stone', 'concrete'].map((k) => {
    const g = new THREE.Group(), l = new THREE.Group(), load = three('tray');
    show(load, k); l.add(buildLorry(paints), load); l.position.y = DECK.height; g.add(buildDeck(paints, { ramps: false }), l);
    const lamp = new THREE.Group(), post = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.5, 0.5).translate(6.4, 0.75, 2.12), paints.dark), light = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.3).translate(6.4, 1.53, 2.12), theme.bind(new THREE.MeshBasicMaterial({ toneMapped: false }), 'action-dark'));
    post.castShadow = true; lamp.add(post, light); g.add(lamp); yard.scene.add(g);
    return { g, lamp };
  });

  // ---------- 9. the empty deck ----------
  const last = place(els.plate, () => {
    const r = els.plate.getBoundingClientRect(), ppm = r.height / 4.05;
    last.plan.pin(els.plate, ppm);
    lLorry.run.position.set(state.off * 28, DECK.height, 0);
    const fit = Math.min(1, (r.width - 36) / (8.4 * ppm));
    name.scale.set(fit, 1, fit);
  }, { on: 'ground' });
  const lDeck = buildDeck(paints), lLorry = holder(last.scene, buildLorry(paints));
  last.scene.add(lDeck);
  // The name, in rail paint on the plate, worn where the wheels run
  const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 700 }), x = c.getContext('2d'), paint = new THREE.CanvasTexture(c);
  paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 8;
  theme.onChange(() => {
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 2048, 700);
    x.fillStyle = theme.get('paper'); x.font = '400 720px "Special Gothic Expanded One", "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.letterSpacing = '-26px';
    x.fillText('Tare', 1010, 606, 2000);
    x.globalCompositeOperation = 'destination-out';
    let s = 9; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 2600; i++) { const y = rnd() < 0.7 ? (rnd() < 0.5 ? 150 : 545) + (rnd() + rnd() - 1) * 120 : rnd() * 700; x.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.5})`; x.fillRect(rnd() * 2048, y, 4 + rnd() * 46, 1 + rnd() * 3); }
    paint.needsUpdate = true;
  }, { text: true });
  const name = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.87).rotateX(-Math.PI / 2).translate(0, DECK.height + 0.006, 0), new THREE.MeshStandardMaterial({ map: paint, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  name.receiveShadow = true; lDeck.add(name);

  await stage.warm();
  return stage;
}
