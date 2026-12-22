// depthsmith finish: the last pass over the canvas. Film grain and a soft vignette make a render read as a
// photograph of a place; bloom, only above a high threshold, makes lights glow without washing the scene.
// Use it in place of stage.render(). See references/craft.md and references/three.md.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { compileInto, linked } from './studio.js';

// A hash without sin(), which loses precision at screen-sized coordinates and shows as a pattern.
const hash = `float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx + seed * 17.0) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
const fade = 'float fade(vec2 uv) { return 1.0 - vignette * smoothstep(0.35, 0.85, distance(uv, vec2(0.5))); }';

// stage: from createStage.
//
// Without bloom, the scene is drawn the stage's own way, with tone mapping in every material, and the grain
// and vignette are multiplied over it. So a material with toneMapped: false keeps its exact colour, fog set
// to the page colour still dissolves into the page, and transparent pixels stay transparent.
//
// Every layer of the stage gets the finish, clipped to its section as stage.draw() clips it.
//
// Bloom needs a render target, and three.js tone-maps a render target only at the end. With bloom, a
// material's toneMapped: false is ignored and fog no longer matches the page. Use bloom only with a set that
// fills the frame (world.js), on a stage with one scene, and it does not keep alpha.
export function createPost(stage, { grain = 0.04, vignette = 0.22, bloom = null } = {}) {
  const pass = bloom ? composed(stage, grain, vignette, bloom) : overlaid(stage, grain, vignette);
  let last = 0;
  const frame = (seed) => { last = seed; pass.frame(seed); };
  stage.over({ compile: pass.compile, draw: () => frame(last), dispose: pass.dispose });
  return {
    // Grain moves only when seed changes; pass a still seed under reduced motion.
    render(seed = 0) {
      if (stage.ready()) frame(seed);
    },
    // A still drawn while the canvas may be off screen: read it with canvas.toDataURL() in the same task.
    still: (seed = 0) => frame(seed),
  };
}

// The result is 2 x overlay x canvas: an overlay of 0.5 leaves a pixel as it was, and alpha is untouched.
function overlaid(stage, grain, vignette) {
  const { renderer } = stage;
  const material = new THREE.ShaderMaterial({
    uniforms: { grain: { value: grain }, vignette: { value: vignette }, seed: { value: 0 }, size: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform float grain; uniform float vignette; uniform float seed; uniform vec2 size; varying vec2 vUv;
      ${hash} ${fade}
      void main() { gl_FragColor = vec4(vec3(0.5 * fade(vUv) * (1.0 + 2.0 * grain * (hash(floor(vUv * size)) - 0.5))), 1.0); }`,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const over = new THREE.Scene().add(quad), still = new THREE.Camera();
  return {
    frame(seed) {
      stage.draw();
      renderer.getDrawingBufferSize(material.uniforms.size.value);
      material.uniforms.seed.value = seed;
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(over, still);
      renderer.autoClear = autoClear;
    },
    compile() { renderer.compile(over, still); return linked(renderer); },
    dispose() { quad.geometry.dispose(); material.dispose(); },
  };
}

function composed(stage, grain, vignette, { strength = 0.5, radius = 0.4, threshold = 0.9 }) {
  if (stage.layers.length > 1) throw new Error('createPost: bloom draws one scene. Leave it off on a stage with layers.');
  const { renderer, scene, camera, size } = stage;
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, threshold);
  composer.addPass(bloomPass);
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, grain: { value: grain }, vignette: { value: vignette }, seed: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float grain; uniform float vignette; uniform float seed; varying vec2 vUv;
      ${hash} ${fade}
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        c.rgb *= fade(vUv);
        c.rgb += (hash(vUv * 1000.0) - 0.5) * grain * c.a; // premultiplied: no grain where nothing is drawn
        gl_FragColor = c;
      }`,
  });
  composer.addPass(finish);
  composer.addPass(new OutputPass());

  let w = 0, h = 0, dpr = 0;
  const pass = {
    frame(seed) {
      // The stage can lower its pixel ratio while the size stays (stage.js, adaptive).
      if (size.width !== w || size.height !== h || renderer.getPixelRatio() !== dpr) {
        w = size.width; h = size.height; dpr = renderer.getPixelRatio();
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
      }
      finish.uniforms.seed.value = seed;
      stage.light();
      composer.render();
    },
    // Once with every pass, into one pixel.
    async compile() {
      await compileInto(renderer, scene, camera);
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      pass.frame(0);
      renderer.setScissorTest(false);
    },
    dispose() { bloomPass.dispose(); composer.dispose(); target.dispose(); },
  };
  return pass;
}
