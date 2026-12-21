#!/usr/bin/env node
// depthsmith contact sheet: pictures from different pages or runs on one image, to compare them in one look: the studies
// beside each other, ours beside the bar for the blind test. shoot.mjs --sheet does the same for the stops of one page.
// Needs Node 22+ and Chrome, Edge or Chromium. Installs nothing.
//
// Usage: node sheet.mjs <picture> <picture>... --out pairs.jpg [--height 420] [--crop-top 90] [--on '#f3efe6'] [--names a,b,...] [--title text]
//   --height    the height every picture is drawn at. Their shapes are kept
//   --crop-top  takes this many pixels off the top of each picture first: the navigation, whose logo gives a page away
//   --on        the colour behind a picture with a clear ground, a light grey without it
//   --names     the label over each picture, in order. File names without it; for a blind test give letters
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './chrome.mjs';

// Runs in a blank page: lays the cells out in rows, a new row where the width `w` of the shots changes.
export const compose = (cells, title) => `(async () => {
  const cells = ${JSON.stringify(cells)};
  const imgs = await Promise.all(cells.map(async (c) => { const i = new Image(); i.src = c.src; await i.decode(); return i; }));
  const limit = 1920, pad = 10, label = 18;
  let x = pad, y = pad + 26, rowH = 0, right = 0, lastW = null;
  const at = imgs.map((im, k) => {
    if ((lastW !== null && cells[k].w !== lastW) || x + im.width + pad > limit) { x = pad; y += rowH + label + pad; rowH = 0; }
    const p = [x, y];
    x += im.width + pad; right = Math.max(right, x); rowH = Math.max(rowH, im.height); lastW = cells[k].w;
    return p;
  });
  const canvas = document.createElement('canvas');
  canvas.width = right; canvas.height = y + rowH + label + pad;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#111'; g.font = '600 15px system-ui, sans-serif'; g.fillText(${JSON.stringify(title)}, pad, 20);
  g.font = '12px system-ui, sans-serif';
  imgs.forEach((im, k) => {
    const [px, py] = at[k];
    g.fillStyle = '#555'; g.fillText(cells[k].name, px, py + 13);
    g.drawImage(im, px, py + label);
    g.strokeStyle = '#ccc'; g.strokeRect(px - 0.5, py + label - 0.5, im.width + 1, im.height + 1);
  });
  return canvas.toDataURL('image/jpeg', 0.85);
})()`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
  const files = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
  const out = flag('out');
  if (!files.length || !out) { console.error('Usage: node sheet.mjs <picture>... --out <file.jpg> [--height 420] [--crop-top 0] [--on colour] [--names a,b] [--title text]'); process.exit(1); }
  const names = flag('names')?.split(',') ?? files.map((f) => basename(f, extname(f)));
  if (names.length !== files.length) { console.error(`--names: ${names.length} names for ${files.length} pictures.`); process.exit(1); }
  const type = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp' };
  const sources = files.map((f) => {
    if (!existsSync(f)) { console.error(`There is no picture ${f}.`); process.exit(1); }
    const kind = type[extname(f).toLowerCase()];
    if (!kind) { console.error(`${f} is not a png, jpg or webp.`); process.exit(1); }
    return `data:image/${kind};base64,${readFileSync(f).toString('base64')}`;
  });
  const { evaluate, close } = await launch();
  try {
    const cells = [];
    for (const [i, src] of sources.entries()) {
      cells.push({ name: names[i], w: 0, src: await evaluate(`(async () => {
        const img = new Image(); img.src = ${JSON.stringify(src)}; await img.decode();
        const top = Math.min(${Number(flag('crop-top', 0))}, img.height - 1), scale = ${Number(flag('height', 420))} / (img.height - top);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = ${Number(flag('height', 420))};
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.fillStyle = ${JSON.stringify(flag('on', '#d9d9d6'))}; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, top, img.width, img.height - top, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.9);
      })()`) });
    }
    const jpeg = await evaluate(compose(cells, flag('title', '')));
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, Buffer.from(jpeg.split(',')[1], 'base64'));
    console.log(resolve(out));
  } finally {
    await close();
  }
}
