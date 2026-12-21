// depthsmith material presets. Tune them to the concept; see references/three.md.
import * as THREE from 'three';

// For a material with a clearcoat. Along a round thing's outline the smoothed normal turns past the edge and faces away, and
// the coat, which mirrors most there, mirrors nothing: a broken black line round every glossy object. Here the normal stops
// just short of the edge. The presets below have it; wrap a glossy material of your own.
export function coated(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      vec3 toEye = normalize( vViewPosition );
      normal = normalize( normal + toEye * max( 0.0, 0.12 - dot( normal, toEye ) ) );
      nonPerturbedNormal = normal;`);
  };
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
