// depthsmith stills: render a stage to an image, for phones, reduced motion and social cards.
// See references/three.md and references/phones-a11y.md.

// Render the stage at a given pixel size and return a Blob (WebP by default).
// `pose()` puts the scene in the state you want (for example chapter(1)). It is called when the stage already has the size of
// the picture, so a camera that frames itself by stage.size frames the still. On a stage with layers, hide the scenes the
// picture is not about in `pose` (layer.scene.visible = false): sections do not clip a still.
export async function renderStill(stage, { width = 1200, height = 630, pose, type = 'image/webp', quality = 0.9 } = {}) {
  const { renderer, size } = stage;
  const prev = { w: size.width, h: size.height, dpr: renderer.getPixelRatio() };
  renderer.setPixelRatio(1);
  stage.setSize(width, height);
  pose?.();
  stage.draw({ whole: true });
  const blob = await new Promise((resolve) => renderer.domElement.toBlob(resolve, type, quality));
  renderer.setPixelRatio(prev.dpr);
  stage.setSize(prev.w, prev.h);
  stage.draw();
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
