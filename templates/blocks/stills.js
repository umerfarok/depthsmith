// depthsmith stills: render a stage to an image, for phones, reduced motion and social cards.
// See references/three.md and references/phones-a11y.md.

// Render the stage at a given pixel size and return a Blob (WebP by default).
// `pose()` is called first so the scene is in the state you want (for example chapter(1)).
export async function renderStill(stage, { width = 1200, height = 630, pose, type = 'image/webp', quality = 0.9 } = {}) {
  const { renderer, camera, scene, size } = stage;
  const prev = { w: size.width, h: size.height, dpr: renderer.getPixelRatio(), aspect: camera.aspect };
  pose?.();
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const blob = await new Promise((resolve) => renderer.domElement.toBlob(resolve, type, quality));
  renderer.setPixelRatio(prev.dpr);
  renderer.setSize(prev.w, prev.h, false);
  camera.aspect = prev.aspect;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  if (!blob) throw new Error('renderStill: the browser returned no image');
  return blob;
}

// Save a Blob as a file download (run from the browser console or a dev-only button).
export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
