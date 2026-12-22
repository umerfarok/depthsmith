// depthsmith model: a real model (GLB) brought to the stage: at the size the scene needs, standing on its ground, its named parts
// ready to move and its materials ready to follow the palette. scripts/model.mjs makes one with Blender and says what it weighs.
//
//   const pot = await loadModel('pot.glb', { height: 1.8, materials: { steel: touched(metal({ color: '#d4d6d8' })) } });
//   stage.scene.add(pot.object);                 // its foot is at y = 0 and its middle on the axis it turns about
//   pot.parts.lid.position.y = 0.4 * lift();     // parts keep their names from Blender, but Lid.001 is Lid001 and "big lid" is big_lid
//   theme.bind(pot.materials.handle, 'ink');     // and so do materials: the ones the file brought, or yours in their place
//
//
//   const yard = await loadModel('yard.glb', { width: 12, light: ['yard-light-noon.webp', 'yard-light-night.webp'] });
//   yard.hour.value = dusk();                    // 0 is the first light, 1 the second, and anything between
//
// - light: what model.mjs --bake wrote, one picture or two. Every surface is then its colour times that light: soft, true shadows with
//   no lamp in the scene, the same on a phone (give it the "-phone" pictures). Metal and glass keep mirroring the stage's
//   environment, and what glows glows. A material of yours in `materials` keeps its kind and gets the light under its colour: a
//   MeshBasicMaterial, unless the stage has no light of its own. For what stands still while the camera moves: a part that turns
//   takes its shadow along.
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

export async function loadModel(url, { height, width, materials = {}, light = null, shadows = !light, decoder = null, about = null } = {}) {
  if (!height === !width) throw new Error('loadModel: give the height or the width it has in the scene');
  const loader = new GLTFLoader();
  const draco = decoder ? new DRACOLoader().setDecoderPath(decoder) : null;
  if (draco) loader.setDRACOLoader(draco);
  const { scene: model, animations } = await loader.loadAsync(url);
  draco?.dispose();

  const lit = light ? await bakedLight([light].flat()) : null;
  const parts = {}, found = {};
  model.traverse((o) => {
    if (o !== model && o.name) parts[o.name] = o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = shadows;
    const { name } = o.material;
    if (materials[name] && o.material !== materials[name]) { o.material.dispose(); o.material = materials[name]; }
    if (lit) o.material = found[name] ?? (materials[name] ? lit.under(o.material) : lit.matt(o.material));
    if (lit) {
      // The light's coordinates are the last of those a part has, after the ones its own pictures lie on.
      const { uv, uv1, uv2, uv3 } = o.geometry.attributes;
      if (!uv) throw new Error(`loadModel: "${o.name}" in ${url} has no coordinates for the light. Bake it with model.mjs --bake`);
      o.geometry.setAttribute('uv3', uv3 ?? uv2 ?? uv1 ?? uv);
    }
    found[name] = o.material;
  });
  for (const name of Object.keys(materials)) if (!found[name]) throw new Error(`loadModel: ${url} has no material "${name}". It has ${Object.keys(found).join(', ')}`);

  // Measured point by point: a part that is turned in the file (a ball, a ring) has a box larger than itself.
  const box = new THREE.Box3().setFromObject(model, true);
  if (about && !parts[about]) throw new Error(`loadModel: ${url} has no part "${about}". It has ${Object.keys(parts).join(', ')}`);
  const size = box.getSize(new THREE.Vector3());
  const middle = (about ? new THREE.Box3().setFromObject(parts[about], true) : box).getCenter(new THREE.Vector3());
  const scale = height ? height / size.y : width / size.x;
  model.position.set(-middle.x, -box.min.y, -middle.z).multiplyScalar(scale);
  model.scale.setScalar(scale);
  return { object: new THREE.Group().add(model), parts, materials: found, animations, scale, size: size.multiplyScalar(scale), hour: lit?.hour ?? null };
}

// White in the picture is twice the light that shows a colour as it is (BRIGHTEST in model.py), and three.js divides by pi.
const FULL = 2 * Math.PI;
async function bakedLight(urls) {
  if (urls.length > 2) throw new Error('loadModel: light takes one picture or two');
  const [first, second] = await Promise.all(urls.map((url) => new THREE.TextureLoader().loadAsync(url)
    .catch((cause) => { throw new Error(`loadModel: the light ${url} did not load`, { cause }); })));
  for (const picture of [first, second]) if (picture) Object.assign(picture, { flipY: false, channel: 3, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
  const hour = { value: 0 };
  // The light, under a material's colour. With two pictures it is a mix of them, by the hour.
  const under = (material) => {
    Object.assign(material, { lightMap: first, lightMapIntensity: FULL });
    if (!second) return material;
    const { onBeforeCompile } = material, own = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      onBeforeCompile.call(material, shader, renderer);
      Object.assign(shader.uniforms, { lightMap2: { value: second }, uHour: hour });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps)
        .replace('#include <common>', '#include <common>\nuniform sampler2D lightMap2; uniform float uHour;')
        .replace('texture2D( lightMap, vLightMapUv )', 'mix( texture2D( lightMap, vLightMapUv ), texture2D( lightMap2, vLightMapUv ), uHour )');
    };
    material.customProgramCacheKey = () => `two hours ${own}`;
    return material;
  };
  // What the file brought, without the live light: the picture is all that falls on it. Metal and glass stay as they are, and so does
  // what the file calls unlit. One material may be metal here and paint there, or glow in places, by a picture: it keeps its kind.
  const matt = (material) => {
    if (material.isMeshBasicMaterial) return material;
    const { name, color, map, emissive, emissiveIntensity, emissiveMap, metalness, metalnessMap, transmission = 0, side, transparent, opacity, alphaTest, vertexColors } = material;
    if (emissiveMap || (metalness > 0.5 && metalnessMap)) return under(material);
    if (metalness > 0.5 || transmission > 0) return material;
    material.dispose();
    const glows = emissive.getHex() > 0;
    const made = new THREE.MeshBasicMaterial({ name, side, transparent, opacity, alphaTest, vertexColors,
      ...(glows ? { color: emissive.clone().multiplyScalar(emissiveIntensity) } : { color, map }) });
    return glows ? made : under(made);
  };
  return { hour, under, matt };
}
