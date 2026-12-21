// depthsmith model: a real model (GLB) brought to the stage: at the size the scene needs, standing on its ground, its named parts
// ready to move and its materials ready to follow the palette. scripts/model.mjs makes one with Blender and says what it weighs.
//
//   const pot = await loadModel('pot.glb', { height: 1.8, materials: { steel: touched(metal({ color: '#d4d6d8' })) } });
//   stage.scene.add(pot.object);                 // its foot is at y = 0 and its middle on the axis it turns about
//   pot.parts.lid.position.y = 0.4 * lift();     // parts keep the names they have in Blender
//   theme.bind(pot.materials.handle, 'ink');     // and so do materials: the ones the file brought, or yours in their place
//
// - Load it before stage.warm(), with the rest of the scene, and name the file in <link rel="preload" as="fetch" crossorigin>.
// - A material given here replaces the one of that name. Blender's own come across too, but a glossy one is better made with
//   materials.js, which cures the black line a clearcoat draws.
// - about: the part whose middle is the axis, for an object with something sticking out to one side (a key, a handle, a spout):
//   without it the axis is the middle of everything, and the body swings round as the object turns.
// - Sizes are the scene's. Parts move in the model's own metres, scaled with it: pot.scale turns one into the other.
// - decoder: where the Draco decoder is, for a model made with --draco: import.meta.resolve('three/addons/libs/draco/gltf/') under an
//   import map, or the folder copied beside the site's own files in a port. A model that needs it and has none is an error.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export async function loadModel(url, { height, width, materials = {}, shadows = true, decoder = null, about = null } = {}) {
  if (!height === !width) throw new Error('loadModel: give the height or the width it has in the scene');
  const loader = new GLTFLoader();
  const draco = decoder ? new DRACOLoader().setDecoderPath(decoder) : null;
  if (draco) loader.setDRACOLoader(draco);
  const { scene: model, animations } = await loader.loadAsync(url);
  draco?.dispose();

  const parts = {}, found = {};
  model.traverse((o) => {
    if (o !== model && o.name) parts[o.name] = o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = shadows;
    const { name } = o.material;
    if (materials[name] && o.material !== materials[name]) { o.material.dispose(); o.material = materials[name]; }
    found[name] = o.material;
  });
  for (const name of Object.keys(materials)) if (!found[name]) throw new Error(`loadModel: ${url} has no material "${name}". It has ${Object.keys(found).join(', ')}`);

  const box = new THREE.Box3().setFromObject(model);
  if (about && !parts[about]) throw new Error(`loadModel: ${url} has no part "${about}". It has ${Object.keys(parts).join(', ')}`);
  const size = box.getSize(new THREE.Vector3());
  const middle = (about ? new THREE.Box3().setFromObject(parts[about]) : box).getCenter(new THREE.Vector3());
  const scale = height ? height / size.y : width / size.x;
  model.position.set(-middle.x, -box.min.y, -middle.z).multiplyScalar(scale);
  model.scale.setScalar(scale);
  return { object: new THREE.Group().add(model), parts, materials: found, animations, scale, size: size.multiplyScalar(scale) };
}
