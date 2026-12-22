// depthsmith studio light: the softboxes a product photographer would hang, as an environment map. A glossy object is
// what it reflects: in a plain white room it looks like grey plastic; under a few shaped lights in the palette's own
// temperature it gets long clean highlights, a bright edge and a dark side. See references/three.md.
//
//   import { studioEnvironment } from './blocks/studio.js';
//   const stage = createStage(el, {
//     environment: (renderer) => studioEnvironment(renderer, { ambient: theme.get('ground'), rim: theme.get('object') }),
//   });
//
// ambient: the colour of the room itself, seen in every soft reflection. On a dark page give it the ground, so the
//          shadow side falls into the page; on a light page the paper. ambientPower sets how much of it there is.
// key, fill, rim: colours of the overhead box, the side strip and the strip behind. White until the concept says
//          otherwise; the rim is where a palette colour does most.
// front:   the strength of the wide box behind the camera. It is what lights a flat face turned to the viewer, such as
//          a logo's: without it a white mark reads grey. Lower it for a moodier object with a dark face.
// floor:   how brightly the ground under the object is lit, in the ambient colour, 0 for none. About 0.9 is lit paper. Steel, chrome
//          and lacquer that stand on a light page need it: faces that lean down mirror it, and without it they go a dull taupe.
// panels:  replaces the four with your own: [{ at: [x, y, z], size: [w, h], color, power }]. Each faces the object.
//          A flat polished face (a blade, a screen, a tray) mirrors one spot of the room and is black or white by chance:
//          mirrorPanel() says where that spot is.
// blur:    softness of the edges of the reflections, 0 (hard strips, for chrome and glass) to about 0.04, the most the filter can do.
import * as THREE from 'three';

// One studio for each renderer. A shader lives as long as a material that uses it, so a room built and thrown away each time
// would compile again for every scene and every palette.
const studios = new WeakMap();
const studioOf = (renderer) => {
  if (!studios.has(renderer)) {
    const room = new THREE.Scene();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
    room.add(shell);
    studios.set(renderer, { generator: new THREE.PMREMGenerator(renderer), room, shell, boxes: [], sheet: new THREE.PlaneGeometry(1, 1) });
  }
  return studios.get(renderer);
};

// Waits for the shaders the browser is compiling. three.js's own compileAsync() waits for one shader of each material, and a
// material has several when one object is drawn once and another in copies: the page would stand still for the rest.
// Then it asks each one for its uniforms, which three.js does at the first draw. The answer waits for everything sent to the
// graphics chip before the question, and by then that is every texture of the scene.
// A graphics context that is taken away takes its shaders with it, and three.js starts a new list when it comes back: so the list
// is read each time, and nothing is asked while the context is gone.
export async function linked(renderer) {
  while (renderer.info.programs.some((program) => !program.isReady())) await new Promise((r) => setTimeout(r, 10));
  if (!renderer.getContext().isContextLost()) for (const program of renderer.info.programs) program.getUniforms();
}

// Compiles a scene beside the page, for drawing into a texture: there a material is another shader than on the canvas.
// `lit` is the scene whose lights count, when that is another one.
export function compileInto(renderer, scene, camera = new THREE.Camera(), lit = null) {
  const target = new THREE.WebGLRenderTarget(1, 1);
  renderer.setRenderTarget(target);
  renderer.compile(scene, camera, lit);
  renderer.setRenderTarget(null);
  target.dispose();
  return linked(renderer);
}

// A room's shaders, compiled beside the page. The first studioEnvironment() otherwise waits for them, and on a first visit the
// page stands still for 100 ms longer. stage.warm() does this for its own rooms; await it where the page makes them itself.
export async function openStudio(renderer) {
  const { room } = studioOf(renderer);
  const box = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  room.add(box);
  await compileInto(renderer, room);
  room.remove(box);
}

export function studioEnvironment(renderer, {
  ambient = '#ffffff',
  ambientPower = 0.35,
  key = '#ffffff',
  fill = '#ffffff',
  rim = '#ffffff',
  front = 1.7,
  power = 1,
  blur = 0.025,
  floor = 0,
  panels = [
    { at: [0.5, 6, 2.5], size: [7, 4], color: key, power: 4.6 },
    { at: [-6, 1, 3], size: [1.6, 7], color: fill, power: 2.6 },
    { at: [5.5, 1.5, -4], size: [2.2, 8], color: rim, power: 6 },
    { at: [1.5, 2.5, 9], size: [14, 9], color: key, power: front },
  ],
} = {}) {
  const { generator, room, shell, boxes, sheet } = studioOf(renderer);
  shell.material.color.set(ambient).multiplyScalar(ambientPower);
  const lit = floor ? [...panels, { at: [0, -4, 0], size: [40, 40], color: ambient, power: floor / power }] : panels;
  while (boxes.length < lit.length) {
    const box = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    boxes.push(box);
    room.add(box);
  }
  boxes.forEach((box, i) => {
    const p = lit[i];
    box.visible = !!p;
    if (!p) return;
    box.material.color.set(p.color ?? '#ffffff').multiplyScalar((p.power ?? 5) * power);
    box.scale.set(...p.size, 1);
    box.position.set(...p.at);
    box.lookAt(0, 0, 0);
  });
  const target = generator.fromScene(room, blur);
  // The texture belongs to a render target, which holds the memory: disposing the one frees the other.
  target.texture.addEventListener('dispose', () => target.dispose());
  return target.texture;
}

// The panel a flat face mirrors into the camera. Give it the camera in its pose for the chapter, the face's normal in the
// world and a point on the face, and add the result to `panels`. A panel about as large as `spread` lights the face evenly;
// a smaller one, or one moved a little to a side with `shift`, leaves a gradient across it, which is what reads as metal.
//   const normal = new THREE.Vector3(0, 0, 1).transformDirection(blade.matrixWorld);
//   panels: [...own, mirrorPanel(camera, normal, blade.getWorldPosition(new THREE.Vector3()), { spread: 7, shift: [2, 0] })]
export function mirrorPanel(camera, normal, point = new THREE.Vector3(), { distance = 9, spread = 6, shift = [0, 0], color = '#ffffff', power = 3 } = {}) {
  camera.updateMatrixWorld();
  const view = point.clone().sub(new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld)).normalize();
  const out = view.reflect(normal.clone().normalize());
  const side = new THREE.Vector3(0, 1, 0).cross(out);
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0); // the face looks straight up or down
  side.normalize();
  const at = out.clone().multiplyScalar(distance).addScaledVector(side, shift[0]).addScaledVector(out.clone().cross(side), shift[1]);
  return { at: at.toArray(), size: [spread, spread], color, power };
}
