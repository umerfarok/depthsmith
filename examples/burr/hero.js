// The parted page: the first screen is a printed sheet, a knife lies on it as the rule between the two lines of the
// headline, and scrolling draws one cut along that rule. Words are measured from the HTML and printed at the same place.
import * as THREE from 'three';
import { range, lerp, ease, clamp } from '../../templates/blocks/engine.js';
import { studioEnvironment } from '../../templates/blocks/studio.js';
import { buildKnife, buildSheet, printSheet, paperBump } from './props.js';

const DIST = 6, FOV = 32;
const MARGIN = 1.3;                        // the sheet runs off every edge of the screen

// Print the HTML's own words into the texture, word by word, on the baseline the browser used.
function printWords(g, host, scale, offsetX, offsetY) {
  const base = host.getBoundingClientRect();
  g.save(); g.scale(scale, scale); g.translate(offsetX - base.left, offsetY - base.top);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  for (const el of host.querySelectorAll('[data-fill]')) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    g.fillStyle = s.backgroundColor; g.beginPath(); g.roundRect(r.left, r.top, r.width, r.height, parseFloat(s.borderTopLeftRadius) || 0); g.fill();
  }
  for (const el of host.querySelectorAll('[data-rule]')) { const r = el.getBoundingClientRect(); g.fillStyle = getComputedStyle(el).color; g.fillRect(r.left, r.bottom, r.width, 2); }
  const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const node = walk.currentNode, s = getComputedStyle(node.parentElement);
    if (!node.textContent.trim() || !node.parentElement.offsetParent) continue;
    g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; g.fillStyle = s.color;
    for (const m of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect(); if (!r.width) continue;
      const f = g.measureText(m[0]);
      g.fillText(m[0], r.left, r.top + (r.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent);
    }
  }
  g.restore();
}

export async function createHero({ renderer, theme, words, lane, breathe }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(-3.4, 5, 5.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3.6, near: 1, far: 16 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01;
  scene.add(key);
  theme.onChange(() => {
    scene.environment?.dispose();
    const [paper, object, ground] = ['paper', 'object', 'ground'].map(theme.get);
    scene.environment = studioEnvironment(renderer, { ambient: paper, ambientPower: 0.42, blur: 0.02, panels: [
      { at: [0.5, 6, 3], size: [9, 2.6], color: '#ffffff', power: 5 }, { at: [-5, -1.6, 5], size: [5, 1.4], color: '#ffffff', power: 5.5 },
      { at: [6, 2, 1], size: [1.6, 8], color: object, power: 6 }, { at: [2, 1, 9], size: [5, 7], color: '#ffffff', power: 1.6 },
      { at: [-3.5, 2, 8], size: [2.6, 9], color: ground, power: 0.5 },
      { at: [0, -4.6, 7.6], size: [18, 2.4], color: '#ffffff', power: 7 }, { at: [-5, 7, 1], size: [7, 5], color: '#ffffff', power: 3.2 }, { at: [-9, 1, -3], size: [6, 9], color: '#ffffff', power: 2.2 },
      { at: [-1.6, -6, -2.6], size: [3.2, 2.2], color: '#ffffff', power: 2 },    // what the blade shows while it cuts
    ] });
  });
  await breathe();
  const knife = buildKnife(theme, undefined, { fine: true });
  await breathe();
  const holder = new THREE.Group(); holder.add(knife); scene.add(holder);
  let sheet = null, view = { w: 1, h: 1, k: 1, phone: false }, laneY = 0, size = 1;

  // Print again whenever the words move: a resize, the web font, a new palette.
  function layout(w, h) {
    view = { w, h, k: (2 * DIST * Math.tan((FOV * Math.PI) / 360)) / h, phone: w < 768 };
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const host = words.getBoundingClientRect(), r = lane.getBoundingClientRect();
    laneY = (h / 2 - (r.top - host.top + r.height / 2)) * view.k;
    const W = w * MARGIN, H = h * MARGIN, scale = Math.min(2560 / Math.max(W, H), 2);
    const texture = printSheet(Math.round(W * scale), Math.round(H * scale), { paper: theme.get('paper'), ink: theme.get('ink'), print: (g) => printWords(g, words, scale, (W - w) / 2, (H - h) / 2) });
    if (sheet) { scene.remove(sheet.group); sheet.material.map.dispose(); sheet.halves.forEach((x) => x.mesh.geometry.dispose()); sheet.material.dispose(); }
    sheet = buildSheet({ width: W * view.k, height: H * view.k, cutY: laneY, texture, bump: paperBump() });
    sheet.material.envMapIntensity = 0.55;
    scene.add(sheet.group);
    // the knife fills the measure on a desktop and runs off the edge on a phone
    size = view.phone ? (w * 1.36 * view.k) / 3.4 : Math.min((w * 0.8 * view.k) / 3.4, (r.height * 0.725 * view.k) / 0.47);
  }

  // p: 0 the page at rest; about 0.14 the tip is in; 0.66 the cut has crossed; 1 both halves are gone.
  function pose(p, time = 0) {
    const half = (view.w * view.k) / 2;
    const lift = ease.inOutCubic(range(p, 0, 0.16));
    const draw = ease.inOutSine(range(p, 0.13, 0.62));
    const away = ease.inOutSine(range(p, 0.58, 0.8));
    const drop = range(p, 0.6, 1);
    // at rest: flat on the paper, tip to the left, centred in the lane
    const restTip = view.phone ? -half * 0.9 : -(3.35 * size) / 2;
    const tipX = lerp(lerp(restTip, -half * 1.02, lift), half * 1.25, draw);
    const yaw = lerp(0, 0.62, lift), roll = lerp(0, -1.02, lift);
    holder.scale.setScalar(size);
    // the holder turns about the tip, which stays in the cut
    knife.position.set(-2.1, -0.235, 0);
    holder.rotation.set(0, 0, 0); holder.rotation.order = 'YXZ';
    holder.rotation.y = Math.PI - yaw - away * 0.25; holder.rotation.x = roll + Math.sin(draw * Math.PI * 3) * 0.04 * lift; holder.rotation.z = lerp(0.012, 0.03, lift);
    holder.position.set(tipX, laneY - (1 - lift) * 0.03 * size, lerp(0.1 * size, -0.16, lift) + away * 1.4);
    sheet.cut({ tip: p < 0.1 ? -1e3 : tipX - 0.02, spread: range(p, 0.12, 0.3), curl: lerp(0.9, 1.7, range(p, 0.3, 0.7)), drop, wave: range(p, 0.2, 0.5), time });
    // one move: the camera leans round to watch the blade, then goes through the gap
    const lean = ease.inOutSine(range(p, 0.02, 0.4)) * (1 - ease.inOutSine(range(p, 0.55, 0.85)));
    const through = ease.inOutSine(range(p, 0.6, 1));
    camera.position.set(lean * (view.phone ? 0.5 : 1.3), laneY * lean * 0.5 - lean * 0.9, DIST - lean * 0.5 - through * 1.2);
    camera.lookAt(0, laneY * lean * 0.6, 0);
    const gone = p >= 0.995;
    scene.visible = !gone;
  }
  return { scene, camera, layout, pose, knife, get ready() { return !!sheet; } };
}
