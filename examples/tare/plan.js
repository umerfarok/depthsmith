// The page is seen from straight above, always. A plan keeps the picture and the paper under it in one measure: it says which
// metre of ground is in the middle of the canvas and how many pixels a metre takes.
import * as THREE from 'three';

export function createPlan(stage, layer, theme, { fov = 22, on = 'paper', night = false, mapSize = 2048 } = {}) {
  const { scene } = layer;
  const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));

  // Paper takes shadows only: the words are HTML under the canvas, and the shadows lie across them. `on` is
  // the paper this plan lies on: its shadows are that paper with less light on it. At this opacity the words
  // under them stay readable.
  // What lies under the paper is not seen, so the foot of a heap ends on a clean line and a deck can sink out of sight.
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, toneMapped: false }));
  const floor = new THREE.Mesh(paper.geometry, new THREE.MeshBasicMaterial({ colorWrite: false }));
  paper.receiveShadow = true;
  paper.renderOrder = -1; floor.renderOrder = -2; floor.position.y = -0.004;
  scene.add(floor, paper);
  theme.shade(paper.material, on);

  const sun = new THREE.DirectionalLight(night ? '#b9cbe8' : '#fff4e0', night ? 0.5 : 2.4);
  const sky = new THREE.HemisphereLight(night ? '#8ea4cf' : '#ffffff', night ? '#1a2032' : '#c9c6b4', night ? 0.42 : 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mapSize);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target, sky);
  const from = new THREE.Vector3(0.78, 1.0, -0.62).normalize();
  const lightView = new THREE.Matrix4(), sunUp = new THREE.Vector3(0, 1, 0), corner = new THREE.Vector3(), fit = new THREE.Box3();

  // x, z: the metre in the middle of the canvas. ppm: pixels to a metre, on the ground.
  function look({ x, z, ppm }, camera = layer.camera) {
    const { width, height } = stage.size;
    camera.fov = fov; camera.up.set(0, 0, -1);
    const d = height / ppm / 2 / tan;
    camera.position.set(x, d, z);
    camera.near = Math.max(0.5, d - 14); camera.far = d + 6;
    camera.lookAt(x, 0, z);
    camera.updateProjectionMatrix();
    // The shadow map covers what is on the screen and no more: its frame is the visible ground as the sun sees it.
    const reachX = width / ppm / 2 + 2, reachZ = height / ppm / 2 + 2, away = Math.max(60, reachX + reachZ);
    sun.target.position.set(x, 0, z);
    sun.position.copy(from).multiplyScalar(away).add(sun.target.position);
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    lightView.lookAt(sun.position, sun.target.position, sunUp).setPosition(sun.position).invert();
    fit.makeEmpty();
    for (let i = 0; i < 8; i++) fit.expandByPoint(corner.set(x + (i & 1 ? reachX : -reachX), i & 4 ? 3.6 : 0, z + (i & 2 ? reachZ : -reachZ)).applyMatrix4(lightView));
    Object.assign(sun.shadow.camera, { left: fit.min.x, right: fit.max.x, bottom: fit.min.y, top: fit.max.y, near: Math.max(0.1, -fit.max.z - 4), far: -fit.min.z + 4 });
    sun.shadow.camera.updateProjectionMatrix();
  }
  // Puts metre (x, z) of this plan on the middle of an element of the page.
  function pin(el, ppm, { x = 0, z = 0 } = {}) {
    const r = el.getBoundingClientRect(), { width, height } = stage.size;
    look({ x: x - (r.left + r.width / 2 - width / 2) / ppm, z: z - (r.top + r.height / 2 - height / 2) / ppm, ppm });
  }
  return { look, pin, sun, sky, paper };
}
