// depthsmith three.js stage: renderer, camera, environment light, resize, visibility, warm-up, adaptive
// resolution, disposal. See references/three.md.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { slices, takeContext } from './engine.js';
import { compileInto, linked, openStudio } from './studio.js';

const texturesOf = (o) => {
  const m = o.material;
  return (Array.isArray(m) ? m : m ? [m] : []).flatMap((mat) => Object.values(mat).filter((v) => v?.isTexture));
};

// createStage(container, options)
//   adaptive: when frames run long for about a second, step the pixel ratio down by 0.25, never below minDpr
//     and never back up. A phone that cannot hold its frames at 2x usually can at 1.5x.
//   far: how far the camera sees. A room needs 100, a harbour or a valley 500 or more; the near plane follows, so depth stays
//     fine enough that distant surfaces do not flicker into each other.
//   shadows: turns shadow maps on, and lets the stage's key light cast one. A set with its own sun or lamps takes
//     keyLight: 0 and casts from those. 'soft' blurs the edge, as under a wide lamp: for one thing on a plain ground. Whatever
//     receives such a shadow must cast as well, which shadowGround() does.
//   toneMapping: Neutral keeps a brand colour the colour it is. ACES and AgX give a filmic roll-off and pull saturated
//     colours toward grey: choose them for a photographic scene, never for a brand mark.
//   environment: true for a plain bright room, a function (renderer) => texture for a designed one (studio.js, or an
//     HDRI through PMREMGenerator), false for none.
//   render(): draws a frame while the container is on screen, and only once warm() has finished: until then the poster shows.
//     A page that never calls warm() gets an error, not a page that stands still while every shader compiles. What draws in
//     its place (post.js) asks ready() first.
//   layer({ scene, camera, section, pose, environment }): one more scene on the same canvas, drawn over the ones before it with a
//     depth of its own. With a section (an element), it shows only inside that element's box, so scenes meet along the
//     edges of the page's sections and scroll with them. The stage's own scene is layers[0], and takes a section too:
//     stage.layers[0].section = element. environment: true shares the stage's light, a function makes its own, false is
//     none. pose() runs just before the layer is drawn, and only while its section is on screen: put the scene and the camera
//     where the scroll wants them there, and return false to leave the layer out of this frame. One scene may stand in two
//     layers, posed differently in each. Where every place brings its own scene, drop the stage's with stage.layers.shift().
//     Never start a second renderer for a second scene.
//   warm(): compiles every material and uploads every texture and geometry of every layer, visible or not. Await it once the scene is
//     built, behind the poster, so no chapter stalls the first time it shows and no control waits on a shader. It gives true, or
//     false when the stage was disposed of meanwhile: the visitor has left, so stop there.
//   relight(): makes every environment light again. Call it when the palette has changed: theme.onChange(stage.relight). A light
//     that does not exist yet is left to warm().
//   dispose(): safe at any moment, also while the scene is still being built or warmed. The finish (post.js) goes with it.
//   A phone may take the graphics context away (a call, a long time in the background) and give it back empty. three.js
//     uploads its own data again; the stage makes the environment lights again, or every object would come back black. It can only
//     make those it was given as a function: set scene.environment by hand to nothing but a picture file (an HDRI).
export function createStage(container, {
  fov = 32,
  distance = 6,
  far = 100,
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

  const renderer = new THREE.WebGLRenderer(takeContext());
  renderer.setPixelRatio(Math.min(devicePixelRatio, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = exposure;
  // Shadows ground a light object on a light ground, where its edge alone does not read (references/palette.md).
  const soft = shadows === 'soft';
  if (shadows) {
    renderer.shadowMap.enabled = true;
    // PCF with a smooth edge: three.js 0.182 gave it the plain name.
    const smooth = parseInt(THREE.REVISION) < 182 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.shadowMap.type = soft ? THREE.VSMShadowMap : smooth;
  }
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.stage = 'warming'; // 'ready' once warm() has finished: shoot.mjs waits for it
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, far / 1000, far);
  camera.position.set(0, 0, distance);

  const plain = environment === true ? new RoomEnvironment() : null;
  const room = () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(plain, 0.04);
    pmrem.dispose();
    target.texture.addEventListener('dispose', () => target.dispose());
    return target.texture;
  };
  // The stage's own light is `true` for every layer, so the ones that share it hold one texture.
  const layers = [{ scene, camera, section: null, pose: null, environment: !!environment }];
  const common = plain ? room : environment;
  let shared = null;
  const makerOf = (layer) => (layer.environment === true ? common && (() => (shared ??= common(renderer))) : layer.environment);
  // Made when the first frame needs it, or by warm(), which compiles its shaders beside the page. A scene the page has given
  // a light of its own by then keeps it.
  const dark = (layer) => makerOf(layer) && !layer.scene.environment;
  const lit = (layer) => { if (dark(layer)) layer.scene.environment = makerOf(layer)(renderer); };
  const light = () => layers.forEach(lit);
  // A picture file a scene is lit with stays: three.js uploads that again itself.
  const relight = () => {
    const made = layers.filter((layer) => makerOf(layer) && layer.scene.environment?.isRenderTargetTexture);
    shared = null;
    for (const layer of made) { layer.scene.environment?.dispose(); layer.scene.environment = null; }
    if (made.length) light();
  };
  const restored = () => { relight(); if (warm) paint(); };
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
      if (soft) Object.assign(key.shadow, { radius: 7, blurSamples: 20 });
    }
    scene.add(key);
  }

  const extras = []; // { compile, draw, dispose } of what draws over the stage
  const size = { width: 1, height: 1 };
  const fit = (view) => {
    if (!view.isPerspectiveCamera) return; // an orthographic camera is framed by the page
    view.aspect = size.width / size.height;
    view.updateProjectionMatrix();
  };
  // Every camera follows the canvas. stills.js calls it with the size of the picture.
  const setSize = (width, height) => {
    size.width = Math.max(1, width);
    size.height = Math.max(1, height);
    renderer.setSize(size.width, size.height, false);
    layers.forEach((layer) => fit(layer.camera));
  };
  const resize = () => setSize(container.clientWidth, container.clientHeight);

  // Draws every layer, back to front. `whole` ignores the sections and the poses: a still shows its scene over the full
  // picture, as its maker posed it.
  const draw = ({ whole = false } = {}) => {
    light();
    const [first] = layers;
    if (layers.length === 1 && !first.section && !first.pose) { renderer.render(first.scene, first.camera); return; }
    const autoClear = renderer.autoClear;
    const box = canvas.getBoundingClientRect(), ratio = renderer.getPixelRatio();
    renderer.setClearAlpha(renderer.getClearAlpha()); // a layer with a background colour leaves it as the clear colour
    renderer.clear();
    renderer.autoClear = false;
    for (const layer of layers) {
      if (layer.section && !whole) {
        const r = layer.section.getBoundingClientRect();
        const top = Math.max(r.top, box.top), bottom = Math.min(r.bottom, box.bottom);
        const left = Math.max(r.left, box.left), right = Math.min(r.right, box.right);
        // Measured from the bottom, and cut at whole pixels of the canvas: two sections that meet inside one would leave it empty.
        const [x, y, x2, y2] = [left - box.left, box.bottom - bottom, right - box.left, box.bottom - top].map((v) => Math.round(v * ratio) / ratio);
        if (x2 <= x || y2 <= y) continue;
        renderer.setScissor(x, y, x2 - x, y2 - y);
        renderer.setScissorTest(true);
      }
      if ((!whole && layer.pose?.() === false) || !layer.scene.visible) { renderer.setScissorTest(false); continue; }
      renderer.clearDepth();
      renderer.render(layer.scene, layer.camera);
      renderer.setScissorTest(false);
    }
    renderer.autoClear = autoClear;
  };
  let paint = draw; // or the finish (post.js), which draws in its place
  // A canvas is empty once it has a new size, and this comes after the page has drawn its frame. Without a second one the scene
  // blinks at every step of a resize, and is gone when the loop is at rest.
  const ro = new ResizeObserver(() => { resize(); if (warm && visible) paint(); });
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
  const pace = () => { // one call a frame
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
  let gone = false;
  let warming = null; // the promise of the last warm()
  let warm = false; // it has finished once: a second call, for a scene added later, does not stop the drawing
  const ready = () => {
    if (!warming) throw new Error('stage: await stage.warm() before the first frame');
    if (gone || !warm || !visible) return false;
    pace();
    return true;
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; pause(); }, { rootMargin: '200px' });
  io.observe(container);

  // three.js draws shadows with materials it makes for itself, in the middle of the first frame. Their twins, made here, bring
  // the same shaders in beside the page. They stay as long as the stage: a shader goes with the last material that uses it, and a
  // lamp that is off in that frame asks for its own later. An object that bends in its vertex
  // shader brings its own (customDepthMaterial), which three.js dresses in the same way.
  const twinsMade = [];
  const compileShadows = (own, view) => {
    const lamps = new Set(), twins = new Map(), casters = new THREE.Group();
    own.traverse((o) => { if (o.isLight && o.castShadow) lamps.add(o.isPointLight ? THREE.MeshDistanceMaterial : THREE.MeshDepthMaterial); });
    const turned = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
    const dress = ({ map = null, alphaMap = null, alphaTest, displacementMap = null, side, shadowSide }) => ({ map, alphaMap, alphaTest, displacementMap, side: shadowSide ?? (soft ? side : turned[side]) });
    const twin = (m, Kind) => {
      const made = new Kind(dress(m));
      if (made.isMeshDepthMaterial && parseInt(THREE.REVISION) < 182) made.depthPacking = THREE.RGBADepthPacking;
      return made;
    };
    own.traverse((o) => {
      if (!o.castShadow || !o.material) return;
      for (const Kind of lamps) {
        const custom = Kind === THREE.MeshDistanceMaterial ? o.customDistanceMaterial : o.customDepthMaterial;
        const material = [o.material].flat().map((m) => {
          if (custom) return Object.assign(custom, dress(m));
          const kinds = twins.get(m) ?? twins.set(m, new Map()).get(m);
          return kinds.get(Kind) ?? kinds.set(Kind, twin(m, Kind)).get(Kind);
        });
        casters.children.push(Object.create(o, { material: { value: material }, children: { value: [] } }));
      }
    });
    const { fog } = own;
    own.fog = null; // a shadow is drawn without it
    compileInto(renderer, casters, view, own);
    own.fog = fog;
    for (const kinds of twins.values()) twinsMade.push(...kinds.values());
  };

  // three.js still asks after a shader it is compiling, so a stage that is gone waits for the ones it started and starts no more.
  const heat = async () => {
    if (gone) return false;
    const breathe = slices();
    if (layers.some(dark)) await Promise.all([openStudio(renderer), plain && compileInto(renderer, plain)]);
    for (const layer of layers) { if (gone) return false; lit(layer); await breathe(); }
    const places = [...new Map(layers.map((layer) => [layer.scene, layer])).values()];
    // The browser compiles them side by side, so the scenes wait for the slowest shader and not for the sum.
    const compiling = [];
    for (const { scene: own, camera: view } of places) {
      if (gone) break;
      renderer.compile(own, view);
      if (renderer.shadowMap.enabled) compileShadows(own, view);
      await breathe();
    }
    for (const { compile } of extras) { if (gone) break; compiling.push(compile()); await breathe(); }
    await Promise.all([linked(renderer), ...compiling]);
    for (const { scene: own, camera: view } of places) {
      const textures = new Set();
      own.traverse((o) => texturesOf(o).forEach((t) => textures.add(t)));
      for (const t of textures) { if (gone) return false; renderer.initTexture(t); await breathe(); }
      if (gone) return false;
      // One frame with everything in it, drawn into a single pixel: it uploads the geometry of the chapters still hidden
      // or out of view.
      const changed = [];
      own.traverse((o) => {
        if (o.isLight || (o.visible && !o.frustumCulled)) return;
        changed.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      renderer.render(own, view);
      renderer.setScissorTest(false);
      for (const [o, shown, culled] of changed) { o.visible = shown; o.frustumCulled = culled; }
      await breathe();
    }
    // The page is ahead of the graphics chip by now. A scene shown before the chip has caught up stalls at the first scroll.
    const gl = renderer.getContext(), sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    while (!gone && !gl.isContextLost() && gl.getSyncParameter(sent, gl.SYNC_STATUS) !== gl.SIGNALED) await new Promise((r) => setTimeout(r, 10));
    gl.deleteSync(sent);
    canvas.dataset.stage = 'ready';
    return warm = !gone;
  };
  const release = () => {
    for (const { scene: own } of layers) {
      own.traverse((o) => {
        o.geometry?.dispose();
        texturesOf(o).forEach((t) => t.dispose());
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((mat) => mat.dispose());
      });
      own.environment?.dispose();
    }
    for (const extra of extras) extra.dispose();
    twinsMade.forEach((m) => m.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };

  return {
    THREE,
    renderer,
    scene,
    camera,
    canvas,
    size,
    key,
    layers,
    setSize,
    draw,
    layer({ scene: own = new THREE.Scene(), camera: view = new THREE.PerspectiveCamera(fov, 1, 0.1, 100), section = null, pose = null, environment: made = true } = {}) {
      const layer = { scene: own, camera: view, section, pose, environment: made };
      layers.push(layer);
      fit(view);
      return layer;
    },
    // A floor that shows only the shadows falling on it. Set castShadow on the meshes that should cast.
    shadowGround({ y = -1, size: extent = 12, opacity = 0.18 } = {}) {
      if (!shadows) throw new Error('shadowGround: create the stage with { shadows: true }');
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(extent, extent), new THREE.ShadowMaterial({ opacity, toneMapped: false }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = y;
      floor.receiveShadow = true;
      floor.castShadow = soft;
      scene.add(floor);
      return floor;
    },
    light,
    relight,
    ready,
    render() { if (ready()) draw(); },
    // What draws over the stage (post.js) is compiled by the warm-up and goes with the stage. compile() returns a promise, draw()
    // draws the last frame again.
    over(extra) { extras.push(extra); paint = extra.draw; },
    warm() { return warming = heat(); },
    dispose() {
      gone = true;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', pause);
      canvas.removeEventListener('webglcontextrestored', restored);
      canvas.remove();
      // A warm-up that failed has told its own caller.
      if (warming) warming.catch(() => {}).then(release);
      else release();
    },
  };
}
