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
// panels:  replaces the four with your own: [{ at: [x, y, z], size: [w, h], color, power }]. Each faces the object.
//          A flat polished face (a blade, a screen, a tray) mirrors one spot of the room and is black or white by chance:
//          mirrorPanel() says where that spot is.
// blur:    softness of the edges of the reflections, 0 (hard strips, for chrome and glass) to about 0.04, the most the filter can do.
import * as THREE from 'three';

// One generator for each renderer: a new one compiles its shaders again, and a page makes several rooms and remakes them with
// the palette.
const generators = new WeakMap();
const generatorOf = (renderer) => {
  if (!generators.has(renderer)) generators.set(renderer, new THREE.PMREMGenerator(renderer));
  return generators.get(renderer);
};

export function studioEnvironment(renderer, {
  ambient = '#ffffff',
  ambientPower = 0.35,
  key = '#ffffff',
  fill = '#ffffff',
  rim = '#ffffff',
  front = 1.7,
  power = 1,
  blur = 0.025,
  panels = [
    { at: [0.5, 6, 2.5], size: [7, 4], color: key, power: 4.6 },
    { at: [-6, 1, 3], size: [1.6, 7], color: fill, power: 2.6 },
    { at: [5.5, 1.5, -4], size: [2.2, 8], color: rim, power: 6 },
    { at: [1.5, 2.5, 9], size: [14, 9], color: key, power: front },
  ],
} = {}) {
  const room = new THREE.Scene();
  const own = [];
  const lit = (geometry, color, strength, side) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side });
    own.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    room.add(mesh);
    return mesh;
  };
  lit(new THREE.SphereGeometry(20, 32, 16), ambient, ambientPower, THREE.BackSide);
  for (const p of panels) {
    const mesh = lit(new THREE.PlaneGeometry(...p.size), p.color ?? '#ffffff', (p.power ?? 5) * power, THREE.DoubleSide);
    mesh.position.set(...p.at);
    mesh.lookAt(0, 0, 0);
  }
  const target = generatorOf(renderer).fromScene(room, blur);
  for (const o of own) o.dispose();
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
