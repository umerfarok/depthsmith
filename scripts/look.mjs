#!/usr/bin/env node
// depthsmith look: puts a page in front of somebody who has never seen it (references/critique.md). It shoots the page from top to
// bottom on a desktop and a phone, numbers the pictures, shows every passage from one part into the next as a row of five, lays three
// screens beside screens of the best pages that do the same job, and prints the letter to send to the reader, ready to paste. The folder lies outside the project: a reader who finds the project's files and rules
// beside the pictures knows what was meant, and stops seeing what is there.
//
// Usage: node look.mjs <url> [--bar 'a.png=0,b.png=#chapter:0.5,c.png=#pricing'] [--insider "a ship's cook"] [--retell] [--stops 26] [--until 1] [--one] [--out folder]
//   --bar     pictures of other pages at 1440, each with the screen of ours that does the same job: a first screen with 0, a chapter of
//             their story with a chapter of ours, their prices with our prices. #id is the middle of that part, #id:0.2 a place in it,
//             a number a place on the page. Halfway down one page is a peak, and halfway down another a price list: they compare nothing
//   --retell  for the page in grey (references/example.md): prints the short letter that asks for the story alone
//   --insider who does the work the page is about: prints a second letter, to a reader who answers as one of them, on the same pictures
//   --one     one browser after the other, for a computer that is busy with something else
//   --stops   how many pictures from top to bottom, for each of the two screens. A long pinned story needs more
//   --until   where to stop, from the top of the page: '#opening', the end of the part with that id, or a place from 0 to 1. For when only
//             the first parts are built
//   --out     the folder. A new one in the system's temporary files without it
// Exits 3, as shoot.mjs does, when the page itself has problems: they are printed, and are yours to fix before anybody looks.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { receipt } from './folder.mjs';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const fail = (message) => { console.error(message); process.exit(1); };
const url = args.find((a) => /^https?:/.test(a));
if (!url) fail('Usage: node look.mjs <url> [--bar "a.png=0,b.png=#chapter:0.5,c.png=#pricing"] [--insider "a ship\'s cook"] [--retell] [--stops 26] [--until 1] [--one] [--out folder]');
const retell = args.includes('--retell');
const bar = (flag('bar') ?? '').split(',').filter(Boolean).map((pair) => {
  const [, file, spot] = pair.match(/^(.*)=(#[\w-]+(?::[\d.]+)?|[\d.]+)$/) ?? fail(`--bar: "${pair}" does not say which screen of ours does the same job. Write "${pair}=0" for a first screen, "${pair}=#pricing" for a part.`);
  return { file: resolve(file), spot: /^#[\w-]+$/.test(spot) ? `${spot}:0.5` : spot };
});
const stops = Number(flag('stops', 26)), part = flag('until')?.match(/^#[\w-]+$/)?.[0], until = part ? 1 : Number(flag('until', 1));
if (!(stops > 1) || !(until > 0 && until <= 1)) fail('--stops is a number above 1, --until a place from 0 to 1, or the #id of the part that ends there.');
if (args.includes('--insider') && (!flag('insider') || flag('insider').startsWith('--'))) fail('--insider says who does the work the page is about: --insider "a ship\'s cook"');
for (const { file } of bar) if (!existsSync(file)) fail(`--bar: no picture ${file}`);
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
const shoot = ([name, w, h]) => run('shoot.mjs', url, '--widths', w, '--height', h, '--at', at.map((p) => (part ? `^${part}:${p}` : p)).join(','), '--legible', '--out', join(raw, name));
const shot = args.includes('--one') ? [await shoot(screens[0]), await shoot(screens[1])] : await Promise.all(screens.map(shoot));
const count = {};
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
  });
}
// The passages between the parts, and the screens of ours that stand beside the bar's.
const joined = !flag('until'), beside = bar.map(({ spot }) => spot);
const both = [
  () => joined && run('shoot.mjs', url, '--widths', 1440, '--at', 'joins', '--settle', 300, '--out', join(raw, 'joins')),
  () => beside.length && run('shoot.mjs', url, '--widths', 1440, '--at', beside.join(','), '--out', join(raw, 'beside')),
];
const [passages, twins] = args.includes('--one') ? [await both[0](), await both[1]()] : await Promise.all(both.map((f) => f()));
for (const r of [passages, twins]) if (r && r.code !== 0 && r.code !== 3) fail(r.said.trim());
count.joins = 0;
const strips = joined ? readdirSync(join(raw, 'joins')).filter((n) => /^joins-.*\.jpg$/.test(n)).sort() : [];
if (strips.length) { // a page of one part has none
  mkdirSync(join(out, 'joins'));
  for (const f of strips) renameSync(join(raw, 'joins', f), join(out, 'joins', `${++count.joins}.jpg`));
}

const key = [];
for (const [i, { file: theirs, spot }] of bar.entries()) {
  const [id, p] = spot.startsWith('#') ? spot.slice(1).split(':') : ['', spot];
  const mine = join(raw, 'beside', `w1440-${id ? `${id}-` : 'p'}${String(Math.round(p * 100)).padStart(3, '0')}.png`);
  const first = i % 2 === 0; // ours is A, then B, then A
  const { code, said } = await run('sheet.mjs', ...(first ? [mine, theirs] : [theirs, mine]), '--crop-top', '90', '--names', 'A,B', '--out', join(out, `pair-${i + 1}.jpg`));
  if (code) fail(said.trim());
  key.push(`pair ${i + 1}: ours is ${first ? 'A' : 'B'}`);
}
rmSync(raw, { recursive: true, force: true });

const letterFrom = (name) => readFileSync(join(here, '../templates', name), 'utf8').replaceAll('\r\n', '\n').split('\n---\n')[1].trim()
  .replaceAll('{folder}', out).replaceAll('{desktop}', String(count.desktop).padStart(2, '0')).replaceAll('{phone}', String(count.phone).padStart(2, '0')).replaceAll('{joins}', count.joins);
const line = '='.repeat(60), insider = flag('insider');
const only = (text, name, yes) => text.replace(new RegExp(`\\{${name}\\}[\\s\\S]*?\\{/${name}\\}\\n*`, 'g'), (part) => (yes ? part.replace(new RegExp(`\\{/?${name}\\}\\n?`, 'g'), '') : ''));
const letter = only(only(letterFrom(retell ? 'retell.md' : 'reader.md'), 'pairs', bar.length), 'passages', count.joins)
  .replace(/^\d+\. /gm, ((n) => () => `${++n}. `)(0)); // a question left out leaves no hole in the numbers
if (insider) console.log(`${letterFrom('insider.md').replaceAll('{insider}', insider)}\n\n${line}\nThe insider's letter ends here. The outside reader's follows: two readers, one letter each.\n${line}\n`);
console.log(`${letter}\n\n${line}\nThe letter ends here. For you alone: ${key.length ? key.join(', ') : 'no pairs were made (--bar)'}. Pictures: ${out}\nSave each answer word for word in .depthsmith/readers/: ${retell ? 'plan.md' : flag('until') ? 'first.md' : `outside.md${insider ? ', insider.md' : ''} (again.md on the second look)`}. done.mjs reads them.`);
receipt('look', true, { url, until: flag('until') ?? null, insider: Boolean(insider), ours: bar.map((_, i) => 'AB'[i % 2]), pictures: count.desktop, retell });
process.exitCode = shot.some((s) => s.code === 3) ? 3 : 0;
