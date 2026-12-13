// depthsmith text split: wraps each word of an element in a mask and a mover, groups the words into the lines the
// browser wrapped them into, and gives each line (or word) its share of a progress. A statement can then arrive
// line by line, or be read word by word, as the scroll passes. Mechanics only: the page decides what an item does
// with its share (rise out of its mask, fade in, darken from muted to ink). See references/motion.md, "Scroll moves".
//
//   import { splitText } from '../blocks/lines.js';
//   const text = splitText(document.querySelector('#promise h2'));
//   const promise = engine.chapter(document.querySelector('#promise'), { start: 0.9, end: 0.5 });
//   engine.onFrame(() => text.each(promise(), (item, t) => {
//     item.style.transform = `translateY(${(1 - t) * 110}%)`;
//   }, { by: 'line', spread: 0.5 }));
//
// - Split display text only: a heading, a short statement. Body copy stays plain text.
// - The words stay in the DOM in order with the spaces between them, so the text reads, copies, indexes and
//   inventories as before. The wrappers are plain spans; a screen reader reads the sentence.
// - Lines are measured once the web font has loaded and again whenever the element's width changes.
// - Under reduced motion the engine reports the chapter at rest (1), so every item gets t = 1: write the end state
//   for t = 1 exactly, with no leftover offset.
// - each() writes only items whose share changed since the last frame.
import { clamp, range } from './engine.js';

export function splitText(el) {
  if (!el) throw new Error('splitText: element not found');
  const original = el.innerHTML;
  const words = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.textContent.trim()) continue;
    const fragment = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (!part.trim()) { fragment.append(part); continue; }
      // The mask clips the word as it rises; its padding keeps ascenders and descenders of tight display type
      // inside the clip, and the matching negative margin keeps the line where it was.
      const mask = document.createElement('span');
      mask.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding:0.1em 0 0.14em;margin:-0.1em 0 -0.14em';
      const item = document.createElement('span');
      item.style.display = 'inline-block';
      item.textContent = part;
      mask.append(item);
      fragment.append(mask);
      words.push(item);
    }
    node.replaceWith(fragment);
  }

  let lines = [];
  const last = { line: [], word: [] };
  const measure = () => {
    lines = [];
    let top = null;
    for (const word of words) {
      const t = word.parentElement.getBoundingClientRect().top;
      if (top === null || Math.abs(t - top) > 2) { lines.push([]); top = t; }
      lines.at(-1).push(word);
    }
    last.line = [];
    last.word = [];
  };
  let width = -1;
  const observer = new ResizeObserver(([entry]) => {
    if (Math.abs(entry.contentRect.width - width) < 0.5) return;
    width = entry.contentRect.width;
    measure();
  });
  observer.observe(el);
  measure();
  document.fonts?.ready.then(measure);

  return {
    words,
    lines: () => lines,
    // Each item's share of p: the items start one after another across `spread` of the progress, and each takes
    // the rest, so the first starts at p = 0 and the last ends at p = 1.
    each(p, fn, { by = 'line', spread = 0.5 } = {}) {
      const groups = by === 'word' ? words.map((w) => [w]) : lines;
      const s = clamp(spread, 0, 0.95);
      const n = groups.length;
      groups.forEach((group, i) => {
        const a = n > 1 ? (i / (n - 1)) * s : 0;
        const t = range(p, a, a + 1 - s);
        if (last[by][i] === t) return;
        last[by][i] = t;
        for (const item of group) fn(item, t, i);
      });
    },
    destroy() {
      observer.disconnect();
      el.innerHTML = original;
    },
  };
}
