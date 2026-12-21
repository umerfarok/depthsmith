// depthsmith particles that form things: sample shapes, morph between them on the GPU.
// See references/three.md.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

// Sample `count` points from a mesh's surface. Returns a Float32Array of xyz.
export function sampleMesh(mesh, count) {
  const sampler = new MeshSurfaceSampler(mesh).build();
  const out = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(v);
    out.set([v.x, v.y, v.z], i * 3);
  }
  return out;
}

// Sample `count` points from a geometry (wraps it in a temporary mesh).
export const sampleGeometry = (geometry, count) => sampleMesh(new THREE.Mesh(geometry), count);

// Points scattered in a sphere shell: a neutral "before" state.
export function scatter(count, radius = 3, seed = 1) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = rnd() * 2 - 1;
    const t = rnd() * Math.PI * 2;
    const r = radius * Math.cbrt(rnd());
    const k = Math.sqrt(1 - u * u);
    out.set([r * k * Math.cos(t), r * k * Math.sin(t), r * u], i * 3);
  }
  return out;
}

// createMorphPoints(targets, options): one THREE.Points that blends through targets in order.
//   targets: Float32Arrays of equal length (count * 3).
//   setProgress(t): 0 shows targets[0], 1 shows the last; values between blend neighbours.
export function createMorphPoints(targets, { size = 0.06, color = '#ffffff', opacity = 1 } = {}) {
  if (targets.length < 2) throw new Error('createMorphPoints: need at least two targets');
  const n = targets[0].length;
  if (targets.some((t) => t.length !== n)) throw new Error('createMorphPoints: targets differ in length');
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(targets[0].slice(), 3));
  geometry.setAttribute('aFrom', new THREE.BufferAttribute(targets[0].slice(), 3)); // written over from segment to segment
  geometry.setAttribute('aTo', new THREE.BufferAttribute(targets[1].slice(), 3));
  const seeds = new Float32Array(n / 3).map(() => Math.random());
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uSize: { value: size },
      uScale: { value: 1 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aFrom; attribute vec3 aTo; attribute float aSeed;
      uniform float uT; uniform float uSize; uniform float uScale;
      void main() {
        float t = smoothstep(0.0, 1.0, clamp(uT * 1.25 - aSeed * 0.25, 0.0, 1.0));
        vec3 p = mix(aFrom, aTo, t);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(uColor, uOpacity * smoothstep(0.5, 0.3, d));
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // three.js would judge every shape by where the first one stands
  let segment = 0;

  return {
    points,
    material,
    // Point size depends on the canvas height so it looks the same at every size.
    setViewportHeight(h, dpr = 1) { material.uniforms.uScale.value = h * dpr * 0.5; },
    setProgress(t) {
      const span = targets.length - 1;
      const x = Math.min(span - 1e-6, Math.max(0, t * span));
      const s = Math.floor(x);
      if (s !== segment) {
        segment = s;
        geometry.attributes.aFrom.array.set(targets[s]);
        geometry.attributes.aTo.array.set(targets[s + 1]);
        geometry.attributes.aFrom.needsUpdate = true;
        geometry.attributes.aTo.needsUpdate = true;
      }
      material.uniforms.uT.value = x - s;
    },
  };
}
