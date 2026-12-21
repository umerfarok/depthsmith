// depthsmith three.js stage: renderer, camera, environment light, resize, visibility, warm-up, adaptive
// resolution, disposal. See references/three.md.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// False on a machine without WebGL 2 (a locked-down browser, an old phone, a disabled GPU). Check it before
// createStage: such a page shows its stills and every word, and its controls still work (references/port.md).
export function canRender3D() {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  // A browser allows about 16 contexts on a page and then drops the oldest scene, so the test gives its own back.
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

const texturesOf = (o) => {
  const m = o.material;
  return (Array.isArray(m) ? m : m ? [m] : []).flatMap((mat) => Object.values(mat).filter((v) => v?.isTexture));
};

// createStage(container, options)
//   adaptive: when frames run long for about a second, step the pixel ratio down by 0.25, never below minDpr
//     and never back up. A phone that cannot hold its frames at 2x usually can at 1.5x.
//   toneMapping: Neutral keeps a brand colour the colour it is. ACES and AgX give a filmic roll-off and pull saturated
//     colours toward grey: choose them for a photographic scene, never for a brand mark.
//   environment: true for a plain bright room, a function (renderer) => texture for a designed one (studio.js, or an
//     HDRI through PMREMGenerator), false for none.
//   render(): draws a frame while the container is on screen. post.js calls pace() itself.
//   warm(): compiles every material and uploads every texture and geometry, visible or not. Await it once the scene is
//     built, behind the poster, so no chapter stalls the first time it shows and no control waits on a shader.
//   A phone may take the graphics context away (a call, a long time in the background) and give it back empty. three.js
//     uploads its own data again; the stage makes the environment light again, or every object would come back black.
export function createStage(container, {
  fov = 32,
  distance = 6,
  maxDpr = 2,
  minDpr = 1,
  adaptive = true,
  exposure = 1,
  toneMapping = THREE.NeutralToneMapping,
  environment = true,
  environmentIntensity = 1,
  keyLight = 1.4,
  shadows = false,
} = {}) {
  if (!container) throw new Error('createStage: container not found');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = exposure;
  // Shadows ground a light object on a light ground, where its edge alone does not read (references/palette.md).
  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(0, 0, distance);

  const room = () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    target.texture.addEventListener('dispose', () => target.dispose());
    return target.texture;
  };
  const light = () => {
    if (environment) scene.environment = typeof environment === 'function' ? environment(renderer) : room();
  };
  light();
  const restored = () => { light(); renderer.render(scene, camera); };
  canvas.addEventListener('webglcontextrestored', restored);
  scene.environmentIntensity = environmentIntensity;
  let key = null;
  if (keyLight) {
    key = new THREE.DirectionalLight(0xffffff, keyLight);
    key.position.set(3, 4, 5);
    if (shadows) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
      key.shadow.bias = -0.0005;
    }
    scene.add(key);
  }
  if (shadows && !key) throw new Error('createStage: shadows need the key light');

  const size = { width: 1, height: 1 };
  const resize = () => {
    size.width = Math.max(1, container.clientWidth);
    size.height = Math.max(1, container.clientHeight);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // Adaptive resolution. Frame times are judged in windows of half a second (and at least five frames) by their
  // median, so one long frame (a decode, a garbage collection) never counts. The budget is 25 frames a second, so a
  // browser that caps frames at 30 (a phone in low-power mode) is not mistaken for a slow one. Two slow windows in a
  // row step the pixel ratio down. A pause (a hidden tab, the stage off screen) restarts the clock, and the first
  // second after load and after each step is not judged: uploads and the new size settle then.
  const BUDGET = 40;
  const times = [];
  let last = 0;
  let windowStart = 0;
  let slowWindows = 0;
  let hold = 1000;
  const restart = () => { windowStart = 0; times.length = 0; };
  const pause = () => { last = 0; restart(); };
  document.addEventListener('visibilitychange', pause);
  const pace = () => {
    const now = performance.now();
    const dt = last ? now - last : 0;
    last = now;
    if (!adaptive || !dt) return;
    if (hold > 0) { hold -= dt; return; }
    times.push(dt);
    windowStart ||= now;
    if (now - windowStart < 500 || times.length < 5) return;
    const median = times.sort((a, b) => a - b)[times.length >> 1];
    restart();
    slowWindows = median > BUDGET ? slowWindows + 1 : 0;
    const dpr = renderer.getPixelRatio();
    if (slowWindows < 2 || dpr <= minDpr) return;
    renderer.setPixelRatio(Math.max(minDpr, dpr - 0.25));
    slowWindows = 0;
    hold = 1000;
  };

  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; pause(); }, { rootMargin: '200px' });
  io.observe(container);

  return {
    THREE,
    renderer,
    scene,
    camera,
    canvas,
    size,
    key,
    // A floor that shows only the shadows falling on it. Set castShadow on the meshes that should cast.
    shadowGround({ y = -1, size: extent = 12, opacity = 0.18 } = {}) {
      if (!shadows) throw new Error('shadowGround: create the stage with { shadows: true }');
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(extent, extent), new THREE.ShadowMaterial({ opacity }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = y;
      floor.receiveShadow = true;
      scene.add(floor);
      return floor;
    },
    get visible() { return visible; },
    pace,
    render() {
      if (!visible) return;
      pace();
      renderer.render(scene, camera);
    },
    async warm() {
      await renderer.compileAsync(scene, camera);
      scene.traverse((o) => texturesOf(o).forEach((t) => renderer.initTexture(t)));
      // One frame with everything in it, drawn into a single pixel: it uploads the geometry of the chapters still hidden or
      // out of view, and compiles the shadow pass.
      const changed = [];
      scene.traverse((o) => {
        if (o.isLight || (o.visible && !o.frustumCulled)) return;
        changed.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      for (const [o, shown, culled] of changed) { o.visible = shown; o.frustumCulled = culled; }
    },
    dispose() {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', pause);
      scene.traverse((o) => {
        o.geometry?.dispose();
        texturesOf(o).forEach((t) => t.dispose());
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((mat) => mat.dispose());
      });
      scene.environment?.dispose();
      canvas.removeEventListener('webglcontextrestored', restored);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
