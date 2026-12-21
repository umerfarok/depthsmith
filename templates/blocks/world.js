// depthsmith world: the set an object lives in, so the page shows a place and not a demo of three.js.
// A curved backdrop, a light rig with a rim, atmosphere and surface detail. See references/craft.md and
// references/three.md. Every part takes the concept's colours; nothing here has a look of its own.
import * as THREE from 'three';

// A seamless studio backdrop: a floor that curves up into a back wall, so there is no horizon line.
// The floor's front edge is at z = depth / 2, the curve starts at z = -depth / 2.
export function cyclorama({ width = 24, depth = 10, height = 8, radius = 3, color = '#cccccc', roughness = 0.9,
  detail = null, segments = 96 } = {}) {
  if (radius > height) throw new Error('cyclorama: radius must not exceed height');
  const arc = (Math.PI / 2) * radius;
  const length = depth + arc + (height - radius);
  const geometry = new THREE.PlaneGeometry(width, length, 1, segments);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getY(i) + length / 2; // 0 at the front edge, length at the top of the wall
    let y, z;
    if (s <= depth) { y = 0; z = depth / 2 - s; }
    else if (s <= depth + arc) {
      const a = (s - depth) / radius;
      y = radius - radius * Math.cos(a);
      z = -depth / 2 - radius * Math.sin(a);
    } else { y = radius + (s - depth - arc); z = -depth / 2 - radius; }
    pos.setXYZ(i, pos.getX(i), y, z);
  }
  geometry.computeVertexNormals();
  // Detail goes into the bump only: as a roughness map, noise makes a matte floor read as wet.
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  if (detail) { material.bumpMap = detail; material.bumpScale = 0.6; }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Key, rim and fill. The key is a spot with a soft edge, so it lays a pool of light on the set that falls
// off into the corners, the way a studio light does; it casts the shadow. The rim draws a light edge that
// separates the object from a ground of a similar value; the fill keeps the shadow side from going black.
// Use PCFSoftShadowMap on the renderer (createStage({ shadows: true })).
export function lightRig(scene, { key = 2.4, rim = 1.6, fill = 0.4, keyColor = '#ffffff', rimColor = '#ffffff',
  fillColor = '#ffffff', target = new THREE.Vector3(0, 0.5, 0), pool = Math.PI / 6, shadows = true } = {}) {
  const aim = (light, x, y, z) => {
    light.position.set(target.x + x, target.y + y, target.z + z);
    light.target.position.copy(target);
    scene.add(light, light.target);
    return light;
  };
  const k = aim(new THREE.SpotLight(keyColor, key, 0, pool, 0.85, 0), 4, 7, 5);
  const r = aim(new THREE.DirectionalLight(rimColor, rim), -3, 4, -6);
  const f = aim(new THREE.DirectionalLight(fillColor, fill), -5, 2, 4);
  if (shadows) {
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    k.shadow.camera.near = 1;
    k.shadow.camera.far = 40;
    k.shadow.bias = -0.0003;
    k.shadow.normalBias = 0.02;
  }
  return { key: k, rim: r, fill: f };
}

// Height haze: depths separate the way they do in air. Colour it with the ground so far things fade into it.
export function haze(scene, { color = '#cccccc', near = 8, far = 30 } = {}) {
  scene.fog = new THREE.Fog(color, near, far);
  return scene.fog;
}

// Dust in the light: a few hundred soft points drifting slowly inside a box. Drift is time-based, which is
// allowed at rest (references/motion.md); call update(time) from the frame loop, and skip it under reduced motion.
export function dust({ count = 300, box = [8, 4, 6], center = [0, 2, 0], size = 0.025, color = '#ffffff', opacity = 0.5, seed = 7 } = {}) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    base[i * 3] = center[0] + (rand() - 0.5) * box[0];
    base[i * 3 + 1] = center[1] + (rand() - 0.5) * box[1];
    base[i * 3 + 2] = center[2] + (rand() - 0.5) * box[2];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const material = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const points = new THREE.Points(geometry, material);
  const pos = geometry.attributes.position;
  return {
    points,
    update(time) {
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        pos.array[k] = base[k] + Math.sin(time * 0.11 + i) * 0.12;
        pos.array[k + 1] = base[k + 1] + Math.sin(time * 0.07 + i * 1.7) * 0.08;
      }
      pos.needsUpdate = true;
    },
  };
}

// Value noise on a canvas, for roughness and bump maps: surfaces that are not one flat colour.
// scale is the feature size in pixels; contrast spreads the values around the middle grey. It repeats without a seam.
export function noiseTexture({ size = 512, scale = 8, contrast = 0.35, seed = 3, repeat = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const img = g.createImageData(size, size);
  const pixels = new Uint32Array(img.data.buffer);
  const cells = Math.max(1, Math.round(size / scale)); // whole features across, so the last meets the first
  let s = seed;
  const grid = Float32Array.from({ length: cells * cells }, () => (s = (s * 16807) % 2147483647) / 2147483647);
  // Where each pixel falls between two features: the same for every row and column.
  const from = new Uint16Array(size), to = new Uint16Array(size), part = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const at = (i / size) * cells, t = at % 1;
    from[i] = at;
    to[i] = (from[i] + 1) % cells;
    part[i] = t * t * (3 - 2 * t);
  }
  let fine = (seed * 2654435761) | 1;
  for (let y = 0; y < size; y++) {
    const a = from[y] * cells, b = to[y] * cells, ty = part[y];
    for (let x = 0; x < size; x++) {
      const l = from[x], r = to[x], tx = part[x];
      const top = grid[a + l] + (grid[a + r] - grid[a + l]) * tx;
      const bottom = grid[b + l] + (grid[b + r] - grid[b + l]) * tx;
      fine ^= fine << 13; fine ^= fine >>> 17; fine ^= fine << 5; // a fast random number for the finest grain
      const v = 0.5 + (top + (bottom - top) * ty + (fine >>> 0) / 17179869184 - 0.625) * 2 * contrast;
      const grey = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
      pixels[y * size + x] = 0xff000000 | (grey << 16) | (grey << 8) | grey;
    }
  }
  g.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  return texture;
}

// Surface detail at one size on every side of a shape. A box's own UVs run from 0 to 1 on each face, so noise on a long
// bench smears into streaks. This lays the texture out in world units instead: tile is the length one repeat covers.
//   new THREE.Mesh(worldUv(roundedBox({ width: 6, height: 0.2, depth: 1.5 }), 0.8), wood)
export function worldUv(geometry, tile = 1) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.crossVectors(b.sub(a), c.sub(a));
    const [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    // The side the triangle faces most: seen from the side, from above, or from the front.
    const [u, v] = x >= y && x >= z ? ['getZ', 'getY'] : y >= z ? ['getX', 'getZ'] : ['getX', 'getY'];
    for (let k = i; k < i + 3; k++) { uv[k * 2] = p[u](k) / tile; uv[k * 2 + 1] = p[v](k) / tile; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
