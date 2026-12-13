#!/usr/bin/env node
// depthsmith palette check: WCAG contrast for each role pair, and how far apart the action and object colours are.
// Roles are the ones in references/palette.md. Give the pairs the page uses: --ink with --paper for light
// sections, --light with --ground for dark ones, or both. Pairs with a missing role are skipped.
// Usage: node contrast.mjs --ink <hex> --paper <hex> [--ground <hex>] [--light <hex>] [--muted <hex>]
//          [--muted-dark <hex>] [--action <hex>] [--action-ink <hex>] [--object <hex>] [--product <hex>]... [--json]
// --action-ink is the button label colour the page uses. Without it the best of ink, ground and light is shown.
// "object vs ink" and "object vs paper" are advisory, printed as "check" without failing the run: the first
// matters only where an object touches dark letters, the second only if no shadow or rim draws the edge.
// The leading # is optional. In PowerShell, quote any value that has one ("#14231b"): an unquoted # starts a
// comment and drops the rest of the line.
// Usage (dark-only page): node contrast.mjs --light <hex> --ground <hex> --muted-dark <hex> --action <hex> --object <hex>
// A page whose ground changes mid-scroll often restyles the action and the object on the dark ground (a light
// button, a wireframe in a pale line). Give those as --action-dark, --action-ink-dark and --object-dark; the
// dark-ground rows then check them instead of the light-ground colours.
// --action-border <hex> is an outline the button draws. A fill that is too close to its ground passes when the
// outline gives the edge instead (3:1 on dark, 2.5:1 on light).
// --product <hex>, repeatable, is a colour of the product's own interface that shares the screen with the page's
// (its primary, from .depthsmith/product.md). Every chromatic page colour must be the same as it (deltaE under 2)
// or clearly different (12 or more): one step away in the same family, or the neighbouring family, measures 4 to
// 10 and reads as a mistake beside the product's own buttons (references/palette.md).
const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const roles = Object.fromEntries(['ink', 'paper', 'ground', 'light', 'muted', 'muted-dark', 'action', 'action-ink', 'object',
  'action-dark', 'action-ink-dark', 'object-dark', 'action-border'].map((k) => [k, get(k)]).filter(([, v]) => v));
if (!(roles.ink && roles.paper) && !(roles.light && roles.ground)) {
  console.error('Need a text and ground pair: --ink and --paper (light sections) or --light and --ground (dark). Optional: --ground --light --muted --muted-dark --action --action-ink --object --product --json');
  process.exit(1);
}

const hex = (h) => {
  let s = h.replace('#', '').trim();
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) throw new Error(`Not a hex colour: ${h}`);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const oklab = (h) => {
  const [r, g, b] = hex(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const hue = (h) => { const [, a, b] = oklab(h); return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360; };
const chroma = (h) => { const [, a, b] = oklab(h); return Math.hypot(a, b); };
// Below this OKLab chroma a colour reads as a neutral, and its hue angle is noise.
const NEUTRAL = 0.04;

const rows = [];
const add = (label, a, b, need, note = '', advisory = false) => {
  if (!roles[a] || !roles[b]) return;
  const r = ratio(roles[a], roles[b]);
  let pass = r >= need;
  // A button whose fill sits close to its ground can still read through its outline.
  if (!pass && a.startsWith('action') && !a.startsWith('action-ink') && roles['action-border']) {
    const edge = ratio(roles['action-border'], roles[b]);
    if (edge >= need) { pass = true; note = `edge from --action-border (${edge.toFixed(2)}:1)`; }
  }
  rows.push({ pair: label, a: roles[a], b: roles[b], ratio: +r.toFixed(2), need, pass, note, advisory });
};
const onDark = (role) => (roles[`${role}-dark`] ? `${role}-dark` : role);
add('ink on paper', 'ink', 'paper', 7, 'body text');
add('muted on paper', 'muted', 'paper', 4.5, 'secondary text');
add('light on ground', 'light', 'ground', 7, 'text on dark');
add('muted on ground', 'muted-dark', 'ground', 4.5, 'secondary text on dark');
add('paper vs ground', 'paper', 'ground', 3, 'section change reads');
add('action on paper', 'action', 'paper', 2.5, 'buttons and marks visible');
add(`${onDark('action')} on ground`, onDark('action'), 'ground', 3, 'buttons and marks visible');
add('object vs ink', 'object', 'ink', 7, 'only where an object touches dark letters', true);
add('object vs paper', 'object', 'paper', 1.4, 'below this the edge must come from a shadow or rim', true);
add(`${onDark('object')} vs ground`, onDark('object'), 'ground', 4.5, 'objects on dark');
const buttonLabel = (action, given, name) => {
  if (!roles[action]) return;
  const candidates = roles[given] ? [given] : ['ink', 'ground', 'light'].filter((k) => roles[k]);
  const label = candidates.map((k) => [k, ratio(roles[k], roles[action])]).sort((a, b) => b[1] - a[1])[0];
  const note = roles[given] ? 'button text' : `button text, best available; pass --${given} to check yours`;
  if (label) rows.push({ pair: `label (${label[0]}) on ${name}`, a: roles[label[0]], b: roles[action], ratio: +label[1].toFixed(2), need: 4.5, pass: label[1] >= 4.5, note, advisory: false });
};
buttonLabel('action', 'action-ink', 'action');
if (roles['action-dark']) buttonLabel('action-dark', 'action-ink-dark', 'action-dark');
// Two chromatic colours must sit 60 degrees apart in hue. When either is a neutral its hue means nothing, so
// the two must instead differ by deltaE (OKLab, x100) of 20 or more.
let distance = null;
if (roles.action && roles.object) {
  const [l1, a1, b1] = oklab(roles.action); const [l2, a2, b2] = oklab(roles.object);
  const de = Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100;
  const neutral = Math.min(chroma(roles.action), chroma(roles.object)) < NEUTRAL;
  const d = Math.abs(hue(roles.action) - hue(roles.object));
  const hd = Math.min(d, 360 - d);
  distance = neutral
    ? { test: 'deltaE, one colour is neutral', hueDegrees: null, deltaE: +de.toFixed(1), pass: de >= 20 }
    : { test: 'hue', hueDegrees: +hd.toFixed(0), deltaE: +de.toFixed(1), pass: hd >= 60 };
}
const deltaE = (x, y) => { const [l1, a1, b1] = oklab(x); const [l2, a2, b2] = oklab(y); return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100; };
const products = args.flatMap((a, i) => (a === '--product' ? [args[i + 1]] : []));
const productRows = [];
for (const product of products) {
  hex(product);
  for (const role of ['action', 'object', 'action-dark', 'object-dark']) {
    // Neutrals are left out: near-black inks and off-white grounds sit close to every product's without clashing.
    if (!roles[role] || chroma(roles[role]) < NEUTRAL || chroma(product) < NEUTRAL) continue;
    const de = deltaE(roles[role], product);
    productRows.push({ role, colour: roles[role], product, deltaE: +de.toFixed(1),
      verdict: de < 2 ? 'same' : de < 12 ? 'near miss' : 'clearly different', pass: de < 2 || de >= 12 });
  }
}
const failed = rows.some((r) => !r.pass && !r.advisory) || (distance && !distance.pass) || productRows.some((r) => !r.pass);

if (args.includes('--json')) { console.log(JSON.stringify({ roles, rows, actionObject: distance, productColours: productRows }, null, 2)); process.exit(failed ? 2 : 0); }
const pad = (s, n) => String(s).padEnd(n);
const width = Math.max(30, ...rows.map((r) => r.pair.length + 2));
console.log(pad('pair', width) + pad('ratio', 8) + pad('need', 6) + pad('', 6) + 'note');
for (const r of rows) console.log(pad(r.pair, width) + pad(r.ratio, 8) + pad(r.need, 6) + pad(r.pass ? 'ok' : r.advisory ? 'check' : 'FAIL', 6) + r.note);
if (distance) {
  console.log(distance.test === 'hue'
    ? `\naction vs object: ${distance.hueDegrees} degrees apart in hue, deltaE ${distance.deltaE} ${distance.pass ? 'ok' : 'FAIL (they may merge; aim for 60+ degrees)'}`
    : `\naction vs object: one is a neutral, so hue is not compared; deltaE ${distance.deltaE} ${distance.pass ? 'ok' : 'FAIL (they may merge; aim for 20+)'}`);
}
if (productRows.length) {
  console.log('\nproduct colours (the same, or clearly different):');
  for (const r of productRows) {
    console.log(`  ${r.role} ${r.colour} vs product ${r.product}: deltaE ${r.deltaE}, ${r.verdict} ${r.pass ? 'ok' : 'FAIL (use the product\'s colour exactly, or move 12 or more away)'}`);
  }
} else if (products.length) {
  console.log('\nproduct colours: nothing to compare (the page colours or the product colours given are neutrals).');
}
process.exit(failed ? 2 : 0);
