#!/usr/bin/env node
// depthsmith palette check: WCAG contrast for each role pair, and how far apart the action and object colours are.
// Roles are the ones in references/palette.md. Give the pairs the page uses: --ink with --paper for light
// sections, --light with --ground for dark ones, or both. Pairs with a missing role are skipped.
// Usage: node contrast.mjs --css .depthsmith/palette.css [--product <hex>]...      every role the chosen palette has
//        node contrast.mjs --ink <hex> --paper <hex> [--ground <hex>] [--light <hex>] [--muted <hex>]
//          [--muted-dark <hex>] [--action <hex>] [--action-ink <hex>] [--object <hex>] [--product <hex>]... [--json]
// --css reads the roles from the :root of a CSS file; a role given as a flag as well wins, to try a change.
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
import { readFileSync } from 'node:fs';
import { NEUTRAL, LABEL_NEED, PAIRS, apart, chroma, deltaE, hexToRgb, ratio } from './color.mjs';

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const css = get('css') ? readFileSync(get('css'), 'utf8') : '';
const fromCss = (role) => css.match(new RegExp(`--${role}:\\s*(#[0-9a-fA-F]{3,8})\\b`))?.[1];
const roles = Object.fromEntries(['ink', 'paper', 'ground', 'light', 'muted', 'muted-dark', 'action', 'action-ink', 'object',
  'action-dark', 'action-ink-dark', 'object-dark', 'action-border'].map((k) => [k, get(k) ?? fromCss(k)]).filter(([, v]) => v));
if (!(roles.ink && roles.paper) && !(roles.light && roles.ground)) {
  console.error('Need --css <palette.css>, or a text and ground pair: --ink and --paper (light sections) or --light and --ground (dark). Optional: --muted --muted-dark --action --action-ink --action-dark --action-ink-dark --action-border --object --object-dark --product --json');
  process.exit(1);
}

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
for (const [label, a, b, need, note, advisory] of PAIRS) {
  const role = b === 'ground' ? onDark(a) : a;
  add(label.replace(a, role), role, b, need, note, advisory);
}
const buttonLabel = (action, given, name) => {
  if (!roles[action]) return;
  const candidates = roles[given] ? [given] : ['ink', 'ground', 'light'].filter((k) => roles[k]);
  const label = candidates.map((k) => [k, ratio(roles[k], roles[action])]).sort((a, b) => b[1] - a[1])[0];
  const note = roles[given] ? 'button text' : `button text, best available; pass --${given} to check yours`;
  if (label) rows.push({ pair: `label (${label[0]}) on ${name}`, a: roles[label[0]], b: roles[action], ratio: +label[1].toFixed(2), need: LABEL_NEED, pass: label[1] >= LABEL_NEED, note, advisory: false });
};
buttonLabel('action', 'action-ink', 'action');
if (roles['action-dark']) buttonLabel('action-dark', 'action-ink-dark', 'action-dark');
const distance = roles.action && roles.object ? apart(roles.action, roles.object) : null;
const products = args.flatMap((a, i) => (a === '--product' ? [args[i + 1]] : []));
const productRows = [];
for (const product of products) {
  hexToRgb(product);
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
    ? `\naction vs object: ${distance.hueDegrees} degrees apart in hue, deltaE ${distance.deltaE} ${distance.pass ? 'ok' : 'FAIL (they may merge; aim for 60+ degrees, or 30+ with a deltaE of 20)'}`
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
