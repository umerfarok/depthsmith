// depthsmith labels: HTML elements pinned to points on 3D objects (callouts, values, leader lines).
// The text stays real HTML, so it is readable, selectable and indexed. See references/three.md.
import * as THREE from 'three';

// createLabels(stage) returns { add, update }.
//   add(el, point, object): pins `el` to `point` (a THREE.Vector3 in `object`'s local space) and returns el.
//     The label keeps a reference to `point`, so changing the vector moves the label.
//     `el` must sit in an absolutely positioned layer over the canvas, the same size as the stage container.
//     Its top-left corner goes on the point; shift it with CSS (for example translate(-50%, -100%)) on a child.
//   update(): moves every label. Call it after stage.render() in the same frame.
// A label is hidden when its point is behind the camera or outside the view.
export function createLabels(stage) {
  const items = [];
  const p = new THREE.Vector3();
  return {
    add(el, point, object = stage.scene) {
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.willChange = 'transform';
      items.push({ el, point, object });
      return el;
    },
    update() {
      const { width, height } = stage.size;
      for (const { el, point, object } of items) {
        object.updateWorldMatrix(true, false);
        p.copy(point);
        object.localToWorld(p);
        p.project(stage.camera);
        const inView = p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
        el.style.visibility = inView ? '' : 'hidden';
        el.style.transform = `translate(${((p.x + 1) / 2) * width}px, ${((1 - p.y) / 2) * height}px)`;
      }
    },
  };
}
