// The canvas behind the page. One renderer, one layer for each place, each clipped to the section it belongs to, so a section
// scrolls over the last one the way paper slides over paper.
import * as THREE from 'three';
import { createStage } from '../../templates/blocks/stage.js';
import { createPost } from '../../templates/blocks/post.js';
import { openStudio } from '../../templates/blocks/studio.js';
import { range, slices } from '../../templates/blocks/engine.js';
import { createHero } from './hero.js';
import { createStep, createBench, createTest } from './scenes.js';

export async function createScene({ container, theme, words, lane, sections }) {
  const stage = createStage(container, { environment: false, keyLight: 0, maxDpr: innerWidth < 768 ? 1.5 : 2 });
  const { renderer, size } = stage;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Built in short steps, so the page answers a tap while the scene is made.
  const breathe = slices();
  await openStudio(renderer);
  const hero = await createHero({ renderer, theme, words, lane, breathe });
  const step = await createStep({ renderer, theme, breathe });
  const bench = await createBench({ renderer, theme, breathe });
  const test = await createTest({ renderer, theme, breathe });
  const places = [hero, step, bench, test];

  // the veil: the lamp goes off at the door and on at the bench, through the page's own dark
  const veil = { scene: new THREE.Scene(), camera: new THREE.Camera() };
  const dark = theme.bind(new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthTest: false, depthWrite: false }), 'ground');
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dark); quad.frustumCulled = false; veil.scene.add(quad);

  let now = { hero: 0, night: 0, cut: 0, sharp: true, back: 0, time: 0 };
  const poses = {
    top: [
      [step, () => now.hero > 0.1 && step.evening(now.night * 3)],
      [hero, () => now.hero < 0.995 && hero.pose(now.hero, now.time)],
    ],
    night: [
      [step, () => now.night < 0.34 && step.evening(now.night * 3)],
      [bench, () => now.night >= 0.34 && bench.pose(range(now.night, 0.36, 1))],
      [veil, () => { dark.opacity = Math.min(range(now.night, 0.29, 0.335), 1 - range(now.night, 0.345, 0.4)); return dark.opacity > 0; }],
    ],
    test: [[test, () => test.pose(now.cut, now.sharp)]],
    back: [[step, () => step.morning(now.back)]],
  };
  stage.layers.shift();
  for (const section of sections) for (const [{ scene, camera }, pose] of poses[section.id]) stage.layer({ scene, camera, section, pose, environment: false });
  const post = createPost(stage, { grain: 0.025, vignette: 0.14 });

  const layout = () => { for (const p of places) p.layout(size.width, size.height); };
  await breathe(); layout(); await breathe();
  return { stage, hero, step, bench, test, layout, warm: stage.warm, render(state) { now = state; post.render(Math.floor(scrollY) % 97); } };
}
