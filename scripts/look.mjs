#!/usr/bin/env node
// depthsmith look: puts a page in front of somebody who has never seen it (references/critique.md). It shoots the page from top to
// bottom on a desktop and a phone, numbers the pictures, lays three of them beside pictures of the best pages, and prints the letter
// to send to the reader, ready to paste. The folder lies outside the project: a reader who finds the project's files and rules
// beside the pictures knows what was meant, and stops seeing what is there.
//
// Usage: node look.mjs <url> [--bar a.png,b.png,c.png] [--insider "a ship's cook"] [--stops 26] [--until 1] [--one] [--out folder]
//   --bar     pictures of other pages at 1440 as shoot.mjs named them (w1440-p050.png): each is paired with ours at the same place
//   --insider who does the work the page is about: prints a second letter, to a reader who answers as one of them, on the same pictures
//   --one     one browser after the other, for a computer that is busy with something else
//   --stops   how many pictures from top to bottom, for each of the two screens. A long pinned story needs more
//   --until   where to stop: '#opening', the end of the part with that id, or a place from 0 to 1. For when only the opening is built
//   --out     the folder. A new one in the system's temporary files without it
// Exits 3, as shoot.mjs does, when the page itself has problems: they are printed, and are yours to fix before anybody looks.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const fail = (message) => { console.error(message); process.exit(1); };
const url = args.find((a) => /^https?:/.test(a));
if (!url) fail('Usage: node look.mjs <url> [--bar a.png,b.png,c.png] [--insider "a ship\'s cook"] [--stops 26] [--until 1] [--one] [--out folder]');
const bar = (flag('bar') ?? '').split(',').filter(Boolean).map((f) => resolve(f)), stops = Number(flag('stops', 26)), part = flag('until')?.match(/^#[\w-]+$/)?.[0], until = part ? 1 : Number(flag('until', 1));
if (!(stops > 1) || !(until > 0 && until <= 1)) fail('--stops is a number above 1, --until a place from 0 to 1, or the #id of the part that ends there.');
if (args.includes('--insider') && (!flag('insider') || flag('insider').startsWith('--'))) fail('--insider says who does the work the page is about: --insider "a ship\'s cook"');
for (const f of bar) {
  if (!existsSync(f)) fail(`--bar: no picture ${f}`);
  if (!/w1440-p\d{3}/.test(f)) fail(`--bar: ${f} does not say where on its page it was taken. Give one that shoot.mjs made: w1440-p050.png`);
}
const out = flag('out') ? resolve(flag('out')) : mkdtempSync(join(tmpdir(), 'look-'));
mkdirSync(out, { recursive: true });
if (readdirSync(out).length) fail(`${out} is not empty: the reader would see old pictures too.`);

const run = (script, ...rest) => new Promise((done) => {
  const child = spawn(process.execPath, [join(here, script), ...rest]);
  let said = '';
  child.stdout.on('data', (d) => { said += d; });
  child.stderr.on('data', (d) => { said += d; });
  child.on('close', (code) => done({ code, said }));
});
const at = Array.from({ length: stops }, (_, i) => Math.round(1000 * until * i / (stops - 1)) / 1000);
const place = (file) => Number(file.match(/-p?(\d{3})\.png$/)[1]) / 100;

// Two browsers at once, and no more: a third makes the first two miss their frames.
const screens = [['desktop', 1440, 900], ['phone', 375, 812]];
const raw = join(out, 'raw');
const shoot = ([name, w, h]) => run('shoot.mjs', url, '--widths', w, '--height', h, '--at', at.map((p) => (part ? `${part}:${p}` : p)).join(','), '--legible', '--out', join(raw, name));
const shot = args.includes('--one') ? [await shoot(screens[0]), await shoot(screens[1])] : await Promise.all(screens.map(shoot));
const count = {}, ours = [];
for (const [i, [name]] of screens.entries()) {
  const { code, said } = shot[i];
  if (code !== 0 && code !== 3) fail(`${name}: ${said.trim()}`);
  const problems = said.slice(said.search(/\d+ page problem/) >>> 0).trim();
  if (code === 3) console.error(`${name}: ${problems}\n`);
  const files = readdirSync(join(raw, name)).filter((f) => f.endsWith('.png')).sort((a, b) => place(a) - place(b));
  mkdirSync(join(out, name));
  count[name] = files.length;
  files.forEach((f, n) => {
    const file = join(out, name, `${String(n + 1).padStart(2, '0')}.png`);
    renameSync(join(raw, name, f), file);
    if (name === 'desktop') ours.push({ file, p: place(f) });
  });
}
rmSync(raw, { recursive: true, force: true });

const key = [];
for (const [i, theirs] of bar.entries()) {
  const mine = ours.reduce((a, b) => (Math.abs(b.p - place(theirs)) < Math.abs(a.p - place(theirs)) ? b : a)).file;
  const first = i % 2 === 0; // ours is A, then B, then A
  const { code, said } = await run('sheet.mjs', ...(first ? [mine, theirs] : [theirs, mine]), '--crop-top', '90', '--names', 'A,B', '--out', join(out, `pair-${i + 1}.jpg`));
  if (code) fail(said.trim());
  key.push(`pair ${i + 1}: ours is ${first ? 'A' : 'B'}`);
}

const letterFrom = (name) => readFileSync(join(here, '../templates', name), 'utf8').replaceAll('\r\n', '\n').split('\n---\n')[1].trim()
  .replaceAll('{folder}', out).replaceAll('{desktop}', String(count.desktop).padStart(2, '0')).replaceAll('{phone}', String(count.phone).padStart(2, '0'));
const line = '='.repeat(60), insider = flag('insider');
const letter = letterFrom('reader.md').replace(/\{pairs\}[\s\S]*?\{\/pairs\}\n*/, (part) => (bar.length ? part.replace(/\{\/?pairs\}\n?/g, '') : ''));
if (insider) console.log(`${letterFrom('insider.md').replaceAll('{insider}', insider)}\n\n${line}\nThe insider's letter ends here. The outside reader's follows: two readers, one letter each.\n${line}\n`);
console.log(`${letter}\n\n${line}\nThe letter ends here. For you alone: ${key.length ? key.join(', ') : 'no pairs were made (--bar)'}. Pictures: ${out}`);
process.exitCode = shot.some((s) => s.code === 3) ? 3 : 0;
