// depthsmith three.js stage: renderer, camera, environment light, resize, visibility, disposal.
// See references/three.md.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createStage(container, {
  fov = 32,
  distance = 6,
  maxDpr = 2,
  exposure = 1,
  toneMapping = THREE.ACESFilmicToneMapping,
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

  let pmrem = null;
  if (environment) {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = environmentIntensity;
  }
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

  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '200px' });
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
    render() { if (visible) renderer.render(scene, camera); },
    dispose() {
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((mat) => {
          for (const v of Object.values(mat)) if (v?.isTexture) v.dispose();
          mat.dispose();
        });
      });
      scene.environment?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
