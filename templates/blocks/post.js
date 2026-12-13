// depthsmith finish: the last pass over the canvas. Film grain and a soft vignette make a render read as a
// photograph of a place; bloom, only above a high threshold, makes lights glow without washing the scene.
// Use it in place of stage.render(). See references/craft.md and references/three.md.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Finish = {
  uniforms: { tDiffuse: { value: null }, grain: { value: 0.04 }, vignette: { value: 0.22 }, seed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float grain; uniform float vignette; uniform float seed; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= 1.0 - vignette * smoothstep(0.35, 0.85, d);
      c.rgb += (hash(vUv * 1000.0) - 0.5) * grain * c.a; // premultiplied: no grain where nothing is drawn
      gl_FragColor = c;
    }`,
};

// stage: from createStage. A transparent canvas keeps its alpha through grain and vignette, so the page
// ground still shows where the scene draws nothing. Bloom does not keep alpha: use it with a world that
// fills the frame (world.js), not with an object floating over the page.
export function createPost(stage, { grain = 0.04, vignette = 0.22, bloom = null } = {}) {
  const { renderer, scene, camera, size } = stage;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  let bloomPass = null;
  if (bloom) {
    const { strength = 0.5, radius = 0.4, threshold = 0.9 } = bloom;
    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, threshold);
    composer.addPass(bloomPass);
  }
  const finish = new ShaderPass(Finish);
  finish.uniforms.grain.value = grain;
  finish.uniforms.vignette.value = vignette;
  composer.addPass(finish);
  composer.addPass(new OutputPass());

  let w = 0, h = 0;
  return {
    composer,
    finish,
    // Grain moves only when seed changes; pass a still seed under reduced motion and for stills.
    render(seed = 0) {
      if (!stage.visible) return;
      if (size.width !== w || size.height !== h) {
        w = size.width; h = size.height;
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(w, h);
      }
      finish.uniforms.seed.value = seed;
      composer.render();
    },
    dispose() { bloomPass?.dispose(); composer.dispose(); target.dispose(); },
  };
}
