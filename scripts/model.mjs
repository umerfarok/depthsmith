#!/usr/bin/env node
// depthsmith model: builds, checks, exports and photographs a real 3D model with Blender, in the background and without touching
// a Blender that is open. Needs Blender 4.2 or newer (BLENDER_PATH picks one). Installs nothing.
//
// Usage: node model.mjs <build.py | model.blend | model.glb> [--palette palette.css] [--look] [--glb out.glb] [--bake 2048] [--turn 72] [--out .depthsmith/model]
//        node model.mjs --which     prints the Blender it would use, or says there is none
//
//   build.py   a script that models the object with bpy, in metres, standing on z = 0, its front toward -y. It starts in an empty
//              scene and finds these beside bpy:
//                role('object')                      a colour of palette.css, ready for a shader
//                material('enamel', role('object'), roughness=0.3, coat=1, metallic=0)
//                finish(obj, enamel, bevel=0.002, smooth=2)   rounds the edges, smooths, and gives the material
//                wood(), brushed(), lathed(), cast(), paint(), stone(), cloth(), bricks(), glass(), liquid(), printed(), worn()
//                                                    real matter: scripts/matter.py says what each takes
//                turned(), cut(), loft(), bent(), wheel(), screw(), coil(), carved(), poured(), sheet(), label(), joined()
//                                                    made things: scripts/shape.py
//              A place (a room, a street) and a film bring their own light: a function light(hour) in the script, made with
//                sky(role('paper'), 0.8)             what comes from everywhere, and how much
//                lamp('sun', at, to, power=5, color=linear('#ffe6bd'), size=0.6)   or 'spot', 'area', 'point'; a sun's size is in degrees
//                pane(at, to, wide, high, bright=3)  a window to see in glass and metal, or the card behind a bottle that makes it glow
//              A film has a camera of its own: a function shot(p) in the script, p from 0 to 1, which moves what moves and calls
//                camera(at, to, lens=60, focus=(0, 0, 0.1), sharp=0.04)            sharp: how deep the sharp part is, in metres
//   --look     four quick pictures (front, turned, side, above), to look at after every change
//   --close    lid,valve: each of these parts (or groups of parts) filling the picture, from two sides, seen from where it is on the
//              object. One that is hidden from every side is taken without the rest. What gives a model away shows here
//   --glb      the model for the live scene (blocks/model.js), modifiers applied. --draco compresses it, which pays from about half a
//              megabyte: the decoder is 60 KB of its own
//   --skin     1024: the surfaces of the matter library, written into three pictures in the model, so that they are there live too.
//              What opens on the page is taken open: a function apart() in the script moves such parts out of each other's way,
//              and knob['close'] = 3 gives a part three times as fine a share of the pictures
//   --bake     2048: the light of a place, written into one picture that wide beside the model, and a half of it for phones. The page
//              draws soft, true shadows from it with no lamp at all (blocks/model.js, light). --hours noon,night calls light() with each
//              and writes one a piece. --samples 256
//   --turn     a photographed turn for blocks/sequence.js: this many WebP frames with the shadow, on a clear ground. Frame 0 is
//              the poster. --widths 1600,800 (one folder each), --view 25,12 (degrees round and up), --samples 96, --height 1 (of
//              the width), --lens 32 (the stage's own field of view), --on paper (the role it stands on, for the colour of its
//              shadow: --ground without it)
//   --film     60: that many frames of shot(p), as the scroll will play them (blocks/sequence.js). --at 0,0.5,1 with it makes only those, to look at.
//              --height 0.5625 of the width; more than 1 is for a phone, and shot(p, tall) hears of it. --widths, --samples 128,
//              --quality 82, --clear for no ground, --stands for the shadow on it, --resume to go on with a film that was cut short. Then, once the film is made, the same line with --sharp 0,0.5,1: a picture half as
//              large again for each place where the scroll comes to rest, laid beside the frames
//   --shot     night,close: the films of shot_night(p) and shot_close(p) in the same script, one after another, each into a folder of its
//              name (night/film-w1600). Beside each the script may have light_night(hour), its own light, and set_night(), which builds what
//              only that film shows and hides what it does not (o.hide_render = True)
//   --still    frame 0 alone, for a poster, a phone still or the social picture
//   --without  parts to leave out of the pictures, by name (cover,screws), to see or show what is behind them. The model keeps them
//
// Long renders (--film, --turn, --bake) wait for each other by themselves, across projects. Start them all, and go on with the page.
//
// The light is the studio of blocks/studio.js where the script has none, and the colours are tone-mapped as the stage does it, so a photograph and the
// live scene can stand on one page.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';

const args = process.argv.slice(2);
const source = args[0] === '--which' ? null : args[0];
if (source !== null) check();
function check() {
  if (!source || source.startsWith('--')) { console.error('Usage: node model.mjs <build.py | model.blend | model.glb> [--palette palette.css] [--look] [--glb out.glb] [--turn 72] [--out dir]'); process.exit(1); }
  if (!existsSync(source)) { console.error(`No file ${resolve(source)}`); process.exit(1); }
  const known = ['palette', 'look', 'close', 'glb', 'draco', 'skin', 'bake', 'hours', 'samples', 'turn', 'widths', 'view', 'height', 'lens', 'on', 'film', 'at', 'sharp', 'quality', 'clear', 'stands', 'resume', 'still', 'without', 'shot', 'out'];
  const odd = args.filter((a) => a.startsWith('--') && !known.includes(a.slice(2)));
  if (odd.length) { console.error(`No option ${odd.join(', ')}. There are: ${known.map((k) => `--${k}`).join(' ')}`); process.exit(1); }
}

const windows = 'C:/Program Files/Blender Foundation';
const installed = existsSync(windows) ? readdirSync(windows).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map((v) => join(windows, v, 'blender.exe')) : [];
const onPath = (process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':').map((d) => join(d, process.platform === 'win32' ? 'blender.exe' : 'blender'));
const asked = process.env.BLENDER_PATH;
if (asked && !existsSync(asked)) { console.error(`BLENDER_PATH is ${asked}, and there is nothing there.`); process.exit(1); }
const blender = [asked, ...onPath, ...installed, '/Applications/Blender.app/Contents/MacOS/Blender', '/snap/bin/blender'].filter(Boolean).find((p) => existsSync(p));
if (!blender) { console.error('No Blender found. Set BLENDER_PATH, or build the object in code (references/three.md, "Where the object comes from").'); process.exit(1); }
if (source === null) { console.log(blender); process.exit(0); }

// Two long renders at once each take more than twice as long, and one may come out black. So a film, a turn and a bake wait for each other,
// whichever project they belong to; a quick look goes straight through. The one that renders holds a port, which the system takes
// back when it ends, however it ends.
const QUEUE = 27391, HELLO = 'depthsmith renders ';
const has = (name) => args.includes(`--${name}`);
if (has('turn') || has('bake') || (has('film') && !has('at'))) {
  const me = `${HELLO}${basename(source)}${has('shot') ? ` ${args[args.indexOf('--shot') + 1]}` : ''} (process ${process.pid})\n`;
  for (let told = false; ;) {
    const server = createServer((line) => { line.on('error', () => {}).unref(); line.write(me); });
    const mine = await new Promise((done, broken) => {
      server.once('error', (e) => (e.code === 'EADDRINUSE' ? done(false) : broken(e))).listen(QUEUE, '127.0.0.1', () => done(true));
    });
    if (mine) { server.unref(); break; }
    // The line stays open as long as the other one renders.
    await new Promise((done, broken) => {
      const line = connect(QUEUE, '127.0.0.1').setEncoding('utf8');
      const strange = () => broken(new Error(`Another program holds port ${QUEUE}, by which long renders wait for each other. Close it and start again.`));
      const late = setTimeout(strange, 5000);
      let heard = '';
      line.on('data', (said) => {
        heard += said;
        if (!heard.endsWith('\n')) return;
        clearTimeout(late);
        if (!heard.startsWith(HELLO)) return strange();
        if (!told) console.log(`waiting: ${heard.trim()}`);
        told = true;
      }).on('error', () => {}).on('close', () => { clearTimeout(late); done(); });
    });
  }
}

const run = spawn(blender, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', join(dirname(fileURLToPath(import.meta.url)), 'model.py'), '--', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
// Stopped halfway, it takes its Blender along: one that renders on alone holds the graphics card for nobody.
process.on('exit', () => { if (run.exitCode === null) run.kill(); });
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => process.exit(130));
// Blender talks a lot. What the script says starts with a mark; an error is shown whole.
const log = [];
for (const stream of [run.stdout, run.stderr]) {
  let said = '';
  const hear = (line) => { if (line.startsWith('| ')) console.log(line.slice(2)); else log.push(line); };
  stream.setEncoding('utf8').on('data', (chunk) => {
    const lines = (said + chunk).split(/\r?\n/);
    said = lines.pop();
    lines.forEach(hear);
  }).on('end', () => hear(said));
}
run.on('close', (code, signal) => {
  // Without a code it was ended from outside, or crashed: on macOS and Linux that comes as a signal.
  if (code !== 0) { console.error([...log.slice(-30), signal ? `Blender ended with ${signal}` : '', args.includes('--film') && !args.includes('--at') ? 'The frames made so far are kept: the same line with --resume goes on from there.' : ''].filter(Boolean).join('\n')); process.exitCode = 1; return; }
  if (!args.includes('--glb')) return;
  const glb = resolve(args[args.indexOf('--glb') + 1]), bytes = readFileSync(glb);
  console.log(`glb       ${Math.round(bytes.length / 1024)} KB, ${Math.round(brotliCompressSync(bytes).length / 1024)} KB from a server that compresses it: ${glb}`);
});
