#!/usr/bin/env node
// depthsmith model: builds, checks, exports and photographs a real 3D model with Blender, in the background and without touching
// a Blender that is open. Needs Blender 4.2 or newer (BLENDER_PATH picks one). Installs nothing.
//
// Usage: node model.mjs <build.py | model.blend | model.glb> [--palette palette.css] [--look] [--glb out.glb] [--turn 72] [--out .depthsmith/model]
//        node model.mjs --which     prints the Blender it would use, or says there is none
//
//   build.py   a script that models the object with bpy, in metres, standing on z = 0, its front toward -y. It starts in an empty
//              scene and finds these beside bpy:
//                role('object')                      a colour of palette.css, ready for a shader
//                material('enamel', role('object'), roughness=0.3, coat=1, metallic=0)
//                finish(obj, enamel, bevel=0.002, smooth=2)   rounds the edges, smooths, and gives the material
//   --look     four quick pictures (front, turned, side, above), to look at after every change
//   --glb      the model for the live scene (blocks/model.js), modifiers applied. --draco compresses it, which pays from about half a
//              megabyte: the decoder is 60 KB of its own
//   --turn     a photographed turn for blocks/sequence.js: this many WebP frames with the shadow, on a clear ground. Frame 0 is
//              the poster. --widths 1600,800 (one folder each), --view 25,12 (degrees round and up), --samples 96, --height 1 (of
//              the width), --lens 32 (the stage's own field of view), --on paper (the role it stands on, for the colour of its
//              shadow: --ground without it)
//   --still    frame 0 alone, for a poster, a phone still or the social picture
//   --without  parts to leave out of the pictures, by name (cover,screws), to see or show what is behind them. The model keeps them
//
// The light is the studio of blocks/studio.js, and the colours are tone-mapped as the stage does it, so a photograph and the
// live scene can stand on one page.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';

const args = process.argv.slice(2);
const source = args[0] === '--which' ? null : args[0];
if (source !== null) check();
function check() {
  if (!source || source.startsWith('--')) { console.error('Usage: node model.mjs <build.py | model.blend | model.glb> [--palette palette.css] [--look] [--glb out.glb] [--turn 72] [--out dir]'); process.exit(1); }
  if (!existsSync(source)) { console.error(`No file ${resolve(source)}`); process.exit(1); }
}

const windows = 'C:/Program Files/Blender Foundation';
const installed = existsSync(windows) ? readdirSync(windows).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map((v) => join(windows, v, 'blender.exe')) : [];
const onPath = (process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':').map((d) => join(d, process.platform === 'win32' ? 'blender.exe' : 'blender'));
const blender = [process.env.BLENDER_PATH, ...onPath, ...installed, '/Applications/Blender.app/Contents/MacOS/Blender', '/snap/bin/blender'].filter(Boolean).find((p) => existsSync(p));
if (!blender) { console.error('No Blender found. Set BLENDER_PATH, or build the object in code (references/three.md, "Where the object comes from").'); process.exit(1); }
if (source === null) { console.log(blender); process.exit(0); }

const run = spawn(blender, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', join(dirname(fileURLToPath(import.meta.url)), 'model.py'), '--', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
// Blender talks a lot. What the script says starts with a mark; an error is shown whole.
let said = '';
for (const stream of [run.stdout, run.stderr]) stream.on('data', (chunk) => {
  said += chunk;
  const lines = said.split(/\r?\n/);
  said = lines.pop();
  for (const line of lines) { if (line.startsWith('| ')) console.log(line.slice(2)); else log.push(line); }
});
const log = [];
run.on('exit', (code) => {
  if (code) { console.error(log.slice(-30).join('\n')); process.exitCode = 1; return; }
  if (!args.includes('--glb')) return;
  const glb = resolve(args[args.indexOf('--glb') + 1]), bytes = readFileSync(glb);
  console.log(`glb       ${Math.round(bytes.length / 1024)} KB, ${Math.round(brotliCompressSync(bytes).length / 1024)} KB from a server that compresses it: ${glb}`);
});
