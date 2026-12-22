// depthsmith material presets. Tune them to the concept; see references/three.md.
import * as THREE from 'three';

// For a material with a clearcoat. Along a round thing's outline the smoothed normal turns past the edge and faces away, and
// the coat, which mirrors most there, mirrors nothing: a broken black line round every glossy object. Here the normal stops
// just short of the edge. The presets below have it; wrap a glossy material of your own.
export function coated(material) {
  const { onBeforeCompile } = material, own = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer); // its own change stays: touched(), or a coat it already has
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      {
        vec3 toEye = normalize( vViewPosition );
        normal = normalize( normal + toEye * max( 0.0, 0.12 - dot( normal, toEye ) ) );
        nonPerturbedNormal = normal;
      }`);
  };
  material.customProgramCacheKey = () => `coated ${own}`;
  return material;
}

// No real surface is one value. An object in one even colour and one even shine reads as plastic, however well it is modelled.
// touched() lets a material drift, in the object's own space, so it needs no texture and no uv, and costs no download:
//   size    how large the patches are, in the object's units: about a sixth of its width. [x, y, z] stretches them: long in one
//           direction and thin in the others is the grain of wood, and thinner still is brushed metal
//   drift   how far the colour moves: 0.03 for paint and enamel, 0.1 for clay and bread, 0.2 for the grain of wood
//   wear    how far the shine moves: duller here, polished by hands there
//   waver   how far the surface leaves its perfect curve, so reflections bend: 0.01 for poured enamel and lacquer, 0.02 for
//           something pressed by hand the size of a loaf, 0 for a machined part
// Not on a lit screen, a printed face or glass: those are even. Look at it at full size beside a photograph. If you can see patches, it is too much.
const NOISE = `
uniform vec3 uTouch; varying vec3 vOwn;
// Whole numbers: two cells that share a corner must agree on it to the last bit, or the surface jumps there and sparkles.
float touchHash(ivec3 p) { uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u); return float((q.x ^ q.y ^ q.z) * 1597334673u) / 4294967295.0; }
float touchAt(vec3 p) { vec3 f = p - floor(p); ivec3 i = ivec3(floor(p)); f *= f * (3.0 - 2.0 * f);
  return mix(mix(mix(touchHash(i), touchHash(i + ivec3(1, 0, 0)), f.x), mix(touchHash(i + ivec3(0, 1, 0)), touchHash(i + ivec3(1, 1, 0)), f.x), f.y),
    mix(mix(touchHash(i + ivec3(0, 0, 1)), touchHash(i + ivec3(1, 0, 1)), f.x), mix(touchHash(i + ivec3(0, 1, 1)), touchHash(i + ivec3(1, 1, 1)), f.x), f.y), f.z) * 2.0 - 1.0; }`;
export function touched(material, { size = 0.3, drift = 0.04, wear = 0.12, waver = 0 } = {}) {
  const { onBeforeCompile } = material, own = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.uTouch = { value: new THREE.Vector3(drift, wear, waver) };
    shader.uniforms.uTouchSize = { value: new THREE.Vector3(...[size].flat().length === 3 ? size : [size, size, size]) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTouchSize; varying vec3 vOwn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position / uTouchSize;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Patches smaller than a pixel would shimmer as the camera moves: they fade out before that.
        float touchPixel = max(length(dFdx(vOwn)), length(dFdy(vOwn)));
        float touchWide = touchAt(vOwn) * (1.0 - smoothstep(0.4, 1.2, touchPixel)), touchFine = touchAt(vOwn * 5.3 + 7.0) * (1.0 - smoothstep(0.4, 1.2, touchPixel * 5.3));
        diffuseColor.rgb *= 1.0 + uTouch.x * (0.7 * touchWide + 0.5 * touchFine);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float touchWear = uTouch.y * (0.8 * touchAt(vOwn * 1.7 + 3.0) * (1.0 - smoothstep(0.4, 1.2, touchPixel * 1.7)) + 0.4 * touchFine);
        roughnessFactor = clamp(roughnessFactor + touchWear, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uTouch.z > 0.0) {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx);
          float height = touchAt(vOwn * 1.3 + 11.0) * uTouch.z, area = dot(sx, rx) * faceDirection;
          normal = normalize(abs(area) * normal - sign(area) * (dFdx(height) * rx + dFdy(height) * ry));
          nonPerturbedNormal = normal;
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoatRoughness = clamp(material.clearcoatRoughness + 0.4 * touchWear, 0.02, 1.0);
        #endif`);
  };
  material.customProgramCacheKey = () => `touched ${own}`;
  return material;
}

export function glass({ color = '#ffffff', tint = color, thickness = 0.8, ior = 1.4, roughness = 0.08 } = {}) {
  return coated(new THREE.MeshPhysicalMaterial({
    color,
    transmission: 1,
    thickness,
    ior,
    roughness,
    metalness: 0,
    attenuationColor: new THREE.Color(tint),
    attenuationDistance: 1.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  }));
}

export function satin({ color = '#c4b5fd', roughness = 0.35 } = {}) {
  return coated(new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 }));
}

export function pearl({ color = '#f4f2f7', sheenColor = '#ffffff', iridescence = 0.3 } = {}) {
  return coated(new THREE.MeshPhysicalMaterial({
    color, roughness: 0.3, metalness: 0, sheen: 1, sheenColor, sheenRoughness: 0.4,
    iridescence, iridescenceIOR: 1.3, clearcoat: 0.6, clearcoatRoughness: 0.2,
  }));
}

export function clay({ color = '#e8ded2', roughness = 0.85 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

export function metal({ color = '#d9d9de', roughness = 0.25 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });
}

export function emissive({ color = '#ff8a5b', intensity = 2 } = {}) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
}

// Wireframe outline of a geometry: thin lines (1px on most GPUs).
export function edges(geometry, { color = '#ffffff', threshold = 20, opacity = 1 } = {}) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, threshold),
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );
}
