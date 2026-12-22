// depthsmith outdoors: a place under the sky. One sun whose shadow is fitted to what the camera is near, many copies of a
// thing in one draw call, and one weather that every material shares. See references/three.md, "A place outdoors".
// Nothing here has a look of its own: the colours and the weather are the concept's.
import * as THREE from 'three';

// The sun, or the moon. Its shadow map covers only `box` around `target`, so it stays sharp: give it the part of the place
// that is near the camera, never the whole of it. from is the direction the light comes from.
//   const light = sun(scene, { from: [4, 6, 3], color, box: [30, 8, 20] });
//   light.aim({ from: [6, 1.5, 2], target: [0, 0, -40] });  // the hour or the camera changed
// Start the stage with keyLight: 0 and shadows: true: this is the only light that casts.
export function sun(scene, { from = [4, 6, 3], target = [0, 0, 0], box = [30, 8, 20], color = '#ffffff', intensity = 3, mapSize = 2048 } = {}) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(mapSize);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.03;
  scene.add(light, light.target);
  const reach = new THREE.Vector3(...box).length() / 2;
  const corner = new THREE.Vector3(), view = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  let at = target, rays = from;
  light.aim = ({ from: direction = rays, target: centre = at } = {}) => {
    rays = direction;
    at = centre;
    light.target.position.set(...at);
    light.position.set(...rays).normalize().multiplyScalar(reach + 1).add(light.target.position);
    light.target.updateMatrixWorld();
    // The box as the light sees it: the shadow camera is cut to its eight corners.
    view.lookAt(light.position, light.target.position, up).setPosition(light.position).invert();
    const fit = new THREE.Box3();
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5).multiply({ x: box[0], y: box[1], z: box[2] }).add(light.target.position);
      fit.expandByPoint(corner.applyMatrix4(view));
    }
    Object.assign(light.shadow.camera, { left: fit.min.x, right: fit.max.x, bottom: fit.min.y, top: fit.max.y, near: Math.max(0.01, -fit.max.z), far: -fit.min.z });
    light.shadow.camera.updateProjectionMatrix();
  };
  light.aim();
  return light;
}

// Many copies of one thing in one draw call: boats, trees, houses, posts, windows. Each place is { x, y, z } with, where it
// needs them, turn (radians, around the vertical), tilt, scale (a number, or [x, y, z]) and color, which multiplies the
// material's own. Vary turn, scale and color a little, or a crowd reads as wallpaper.
//   scene.add(copies(postGeometry, wood, places));
// A thing made of several materials is one copies() a part, all from the same places. Every copy costs its triangles, once
// more in the shadow pass: give the far ones a simpler geometry and cast: false.
// A whole object made of parts, such as loadModel()'s, is copiesOf(): one draw call a part. scale is then times its own size.
//   scene.add(copiesOf((await loadModel('chair.glb', { height: 0.9 })).object, places));
// Count first: a model of 4,000 triangles, a hundred times, with a shadow, is 800,000, and a page has 100,000 in all.
export function copies(geometry, material, places, { cast = true, receive = true, part = new THREE.Matrix4() } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  const dummy = new THREE.Object3D(), tone = new THREE.Color();
  const coloured = places.some((p) => p.color != null);
  dummy.rotation.order = 'YXZ';
  places.forEach(({ x = 0, y = 0, z = 0, turn = 0, tilt = 0, scale = 1, color }, i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(tilt, turn, 0);
    if (Array.isArray(scale)) dummy.scale.set(...scale); else dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix.multiply(part));
    if (coloured) mesh.setColorAt(i, tone.set(color ?? '#ffffff'));
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function copiesOf(object, places, options) {
  object.updateMatrixWorld(true);
  const group = new THREE.Group(), toObject = object.matrixWorld.clone().invert();
  object.traverse((o) => {
    if (!o.isMesh) return;
    const part = toObject.clone().multiply(o.matrixWorld);
    if (part.determinant() < 0) throw new Error(`copiesOf: "${o.name}" is mirrored, and three.js draws a mirrored copy inside out. Apply its scale in the model`);
    group.add(copies(o.geometry, o.material, places, { ...options, part }));
  });
  return group;
}

// One weather for the whole place: mist that lies in a valley, water that colours whatever is under it, dust that thickens
// with distance, snow on whatever faces up. three.js fog knows distance only. Write the body of one GLSL function and wrap
// every material of the place with the function this returns, so nothing in it stands in different air.
//   const air = weather({ uniforms: { uMist: { value: new THREE.Color(paper) }, uTop: { value: 3 } }, body: `
//     return mix(color, uMist, 0.8 * (1.0 - smoothstep(0.0, uTop, position.y)));` });
//   const stone = air(new THREE.MeshStandardMaterial({ color }));
// The body gets color (lit, linear, before tone mapping), position (world), normal (world) and away (metres from the camera), and returns
// a colour. Change a uniform's value in the frame loop and every material follows. Every wrapped material shares one body,
// so equal materials still share one compiled shader.
let kinds = 0;
export function weather({ uniforms = {}, body }) {
  if (!body?.includes('return')) throw new Error('weather: the body must return a colour');
  const key = `depthsmith-weather-${++kinds}`;
  const type = (v) => (typeof v === 'number' ? 'float' : v.isColor || v.isVector3 ? 'vec3' : v.isVector2 ? 'vec2' : v.isVector4 ? 'vec4' : v.isTexture ? 'sampler2D' : null);
  const declared = Object.entries(uniforms).map(([name, { value }]) => {
    if (!type(value)) throw new Error(`weather: uniform ${name} is a kind this block does not know`);
    return `uniform ${type(value)} ${name};`;
  }).join('\n');
  return (material) => {
    const { onBeforeCompile } = material; // its own change stays (materials.js, coated)
    const own = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      onBeforeCompile.call(material, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      const lit = shader.fragmentShader.includes('#include <normal_fragment_begin>');
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 place = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            place = instanceMatrix * place;
          #endif
          vPlace = (modelMatrix * place).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\n${declared}\nvec3 weatherAt(vec3 color, vec3 position, vec3 normal, float away) {\n${body}\n}`)
        .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = weatherAt(gl_FragColor.rgb, vPlace, ${lit ? 'inverseTransformDirection(normal, viewMatrix)' : 'vec3(0.0, 1.0, 0.0)'}, length(cameraPosition - vPlace));\n#include <tonemapping_fragment>`);
    };
    material.customProgramCacheKey = () => key + own;
    return material;
  };
}
