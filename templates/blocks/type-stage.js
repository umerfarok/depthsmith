// depthsmith type stage: giant words with 3D objects standing between their letters. The words are the page's own HTML;
// the canvas sits over them, and a second copy on top shows only the letters that stand in front of the object. Whole
// letters go on one side or the other: half a letter in front reads as a rendering error. See references/three.md.
//
//   <div class="type" id="words">                    position: sticky or relative, a height, overflow: clip
//     <p class="word" data-front="1 2">GRAIN</p>     data-front: the letters, counted from 0, in front of the object
//     <p class="word" data-front="0 1">FLOUR</p>     .word is position: absolute in the page's CSS, so nothing shifts
//     <div class="canvas"></div>                     position: absolute; inset: 0. The stage's container.
//   </div>
//
//   const type = createTypeStage(host, stage, { fill: 0.9 });
//   engine.onFrame(() => {
//     const at = chapter() * (type.count - 1);       // 0 the first word is centred, 1 the second
//     type.update(at);
//     objects.forEach((o, i) => {
//       const b = type.box(i, [1, 2]);               // where those letters are now, in scene units at z = 0
//       o.position.set(b.x, b.y, 0);
//       o.scale.setScalar(b.height * 1.3);           // for an object modelled one unit tall
//     });
//     stage.render();
//   });
//
// - The stage's camera must sit on the z axis and look straight down it, as createStage() leaves it.
// - fill: the share of the host's width the widest word takes; every word gets its own size, so short and long ones are
//   equally wide, up to `tall` of the host's height.
// - The word must still read. Put the object behind two letters (both in data-front) and let it reach out past them, at
//   1.2 to 1.6 times their height. A letter that stands behind the object keeps at least two thirds of itself: a
//   solid block over a whole letter loses the word.
// - freeze(draw) is the page without scroll motion: the words become ordinary blocks one under another, each with a
//   still of its object between its layers. Call it under reduced motion, after stage.warm(), in place of update().
export function createTypeStage(host, stage, { fill = 0.92, tall = 0.62, spacing = 1 } = {}) {
  const words = [...host.querySelectorAll('.word')];
  if (!words.length) throw new Error('createTypeStage: no .word in the host');
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2';
  const items = words.map((back) => {
    const text = back.textContent.trim();
    const front = new Set((back.dataset.front ?? '').split(/\s+/).filter(Boolean).map(Number));
    for (const n of front) if (!(n < [...text].length)) throw new Error(`createTypeStage: "${text}" has no letter ${n}`);
    const letters = [...text].map((letter) => { const s = document.createElement('span'); s.textContent = letter; return s; });
    back.replaceChildren(...letters);
    back.style.cssText += ';position:absolute;left:0;right:0;top:0;margin:0;text-align:center;white-space:nowrap;line-height:1;z-index:0;will-change:transform';
    const over = back.cloneNode(true);
    over.removeAttribute('id');
    over.style.zIndex = '';
    [...over.children].forEach((s, i) => { if (!front.has(i)) s.style.visibility = 'hidden'; });
    layer.append(over);
    return { back, over, letters, offsets: [], size: 0, top: 0 };
  });
  stage.canvas.parentElement.style.zIndex = '1';
  host.append(layer);

  let width = 1, height = 1, at = 0;
  const lift = (i) => (i - at) * height * spacing;
  const place = () => {
    items.forEach((w, i) => {
      const t = `translateY(${w.top + lift(i)}px)`;
      const away = Math.abs(lift(i)) > height ? 'hidden' : '';
      for (const el of [w.back, w.over]) { el.style.transform = t; el.style.visibility = away; }
    });
  };
  const measure = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!height) throw new Error('createTypeStage: the host has no height; its words are absolute, so its CSS must give it one');
    for (const w of items) {
      // Set at a known size, then scaled: letter widths grow in proportion, so one reading is exact.
      w.back.style.fontSize = '100px';
      const run = w.letters.at(-1).getBoundingClientRect().right - w.letters[0].getBoundingClientRect().left;
      w.size = Math.min((width * fill * 100) / run, height * tall);
      for (const el of [w.back, w.over]) el.style.fontSize = `${w.size}px`;
      w.top = (height - w.size) / 2;
      const base = w.back.getBoundingClientRect();
      w.offsets = w.letters.map((s) => { const r = s.getBoundingClientRect(); return [r.left - base.left, r.right - base.left]; });
    }
    place();
  };
  let gone = false; // the visitor may leave before the web font arrives
  const observer = new ResizeObserver(measure);
  observer.observe(host);
  measure();
  document.fonts?.ready.then(() => { if (!gone) measure(); });

  return {
    count: items.length,
    measure,
    update(next) { at = next; place(); },
    // The box round some letters of word i (all of them by default), where they are now, in scene units at z = 0.
    // Its height is the capitals' height, not the line's.
    box(i, letters = items[i].letters.map((_, k) => k)) {
      const unit = (2 * Math.tan((stage.camera.fov * Math.PI) / 360) * stage.camera.position.z) / height;
      const w = items[i];
      const left = Math.min(...letters.map((k) => w.offsets[k][0]));
      const right = Math.max(...letters.map((k) => w.offsets[k][1]));
      return { x: ((left + right) / 2 - width / 2) * unit, y: -lift(i) * unit, width: (right - left) * unit, height: w.size * 0.72 * unit };
    },
    // draw(i) poses word i's object and renders the stage. It waits for the web font, which sets the letters' places.
    async freeze(draw) {
      await document.fonts.ready;
      if (gone) return;
      observer.disconnect();
      measure();
      // Every still first: drawing one word moves and hides the others, so the layers are laid out only afterwards.
      const stills = items.map((_, i) => {
        at = i;
        place();
        draw(i);
        const still = new Image();
        still.alt = '';
        still.src = stage.canvas.toDataURL('image/webp', 0.9);
        still.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1';
        return still;
      });
      const panels = items.map((w, i) => {
        const panel = document.createElement('div');
        panel.style.cssText = `position:relative;height:${height}px;overflow:clip`;
        for (const el of [w.back, w.over]) { el.style.transform = `translateY(${w.top}px)`; el.style.visibility = ''; }
        w.over.style.zIndex = '2';
        w.over.setAttribute('aria-hidden', 'true');
        panel.append(w.back, stills[i], w.over);
        return panel;
      });
      layer.remove();
      stage.canvas.parentElement.remove();
      host.style.height = 'auto';
      host.append(...panels);
    },
    dispose() { gone = true; observer.disconnect(); layer.remove(); },
  };
}
