#!/usr/bin/env node
// depthsmith palettes: turns the brand's own colours, and seeds the agent takes from the product's world, into complete
// role palettes that already pass every contrast rule, so the user chooses between palettes that work
// (references/identity.md, references/palette.md). Hues are never changed to pass: only lightness moves, and chroma
// gives way where sRGB runs out. Every move is reported.
//
// Usage: node palettes.mjs [--brand <hex>]... [--seeds <file.json>] [--out .depthsmith]
//        node palettes.mjs --pick <number> [--out .depthsmith]
//
//   --brand   a colour the brand already owns, the lead one first. Up to four palettes are derived from it, one per
//             job the colour can do: it acts (buttons), it is the object, it is the night, it is the field. The brand's
//             own colour is kept to the digit where it acts. A neutral brand colour derives nothing: give seeds.
//   --seeds   { "schemes": ["acts", "object", "night", "field"],     which brand palettes to derive (default: all)
//               "palettes": [ { "name": "Kiln", "from": "clay before and after firing",
//                               "paper": "#f3e9dc", "ground": "#2b1a14", "action": "#d2502c", "object": "#a9c2b4",
//                               "fixed": ["action"],
//                               "extra": { "due": "#b3261e", "tile": "#7d8f86" } } ] }
//             paper, ground, action and object are needed; ink, light, muted, muted-dark and action-ink are worked out
//             when missing. "lead" says which ground the page opens on: "paper" (the default) or "ground". "fixed"
//             roles are never moved: a fixed action that fails on one ground gets its own variant there
//             (action-dark, action-border) instead. A seed that gives "action-dark" or "object-dark" itself has one colour for
//             each ground: "action" and "object" then need to read on the paper only. "extra" holds the colours the trade brings besides the roles: its
//             code (a red stamp for overdue), a second paper, the one colour a real material has. They are never moved;
//             what may stand on each, and where each may stand, is printed. At the top of the file it goes into every palette.
//   --pick    writes the chosen palette's roles as palette.css, ready to import, and prints them.
//
// Writes palettes.json and prints a table for the chat. Exits 2 if a palette still fails or two are too alike.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runFolder } from './folder.mjs';
import { LABEL_NEED, NEUTRAL, PAIRS, apart, chroma, deltaE, fromLch, hexToRgb, hue, hueGap, ratio, toLch } from './color.mjs';

const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const fail = (message) => { console.error(message); process.exit(1); };
const out = flag('out') ? resolve(flag('out')) : runFolder();
const file = join(out, 'palettes.json');
const ORDER = ['paper', 'ground', 'ink', 'light', 'muted', 'muted-dark', 'action', 'action-ink', 'action-dark', 'action-ink-dark',
  'action-border', 'object', 'object-dark'];
const linesOf = (names, colours) => names.map((r) => `  --${r}: ${colours[r]};`).join('\n');
const cssOf = ({ roles, extra = {} }) => linesOf(ORDER.filter((r) => roles[r]), roles)
  + (Object.keys(extra).length ? `\n  /* The trade's own colours, each with one job. */\n${linesOf(Object.keys(extra), extra)}` : '');

if (flag('pick')) {
  if (!existsSync(file)) fail(`No ${file}. Run palettes.mjs with --brand or --seeds first.`);
  const { palettes } = JSON.parse(readFileSync(file, 'utf8'));
  const palette = palettes.find((p) => String(p.id) === flag('pick'));
  if (!palette) fail(`No palette ${flag('pick')}: there are ${palettes.map((p) => p.id).join(', ')}.`);
  const css = `/* Palette ${palette.id}, ${palette.name}: ${palette.from}. Written by palettes.mjs --pick. */\n:root {\n${cssOf(palette)}\n}\n`;
  writeFileSync(join(out, 'palette.css'), css);
  console.log(`${css}\n${join(out, 'palette.css')}`);
  process.exit(0);
}

const brand = args.flatMap((a, i) => (a === '--brand' ? [args[i + 1]] : []));
for (const c of brand) hexToRgb(c);
const seeds = flag('seeds') ? JSON.parse(readFileSync(resolve(flag('seeds')), 'utf8')) : {};
if (!brand.length && !seeds.palettes?.length) fail('Give --brand <hex>, --seeds <file.json>, or both.');

// ---------- palettes from the brand's own colour, one per job it can do ----------
// Always six digits: model.py reads palette.css too, and knows no others.
const norm = (h) => `#${hexToRgb(h).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
const derived = () => {
  if (!brand.length) return [];
  const lead = norm(brand[0]);
  const b = toLch(lead);
  if (b.c < NEUTRAL) { console.log(`${lead} is a neutral: it carries no hue to build on, so the palettes come from the seeds.`); return []; }
  // The partner is the brand's own second colour when it stands apart, exactly as it is; otherwise a hue worked out from the first.
  const second = brand.slice(1).map(norm).find((c) => apart(lead, c).pass && chroma(c) >= NEUTRAL);
  const partner = second ? toLch(second) : { l: 0.7, c: 0.13, h: (b.h + 180) % 360 };
  const tint = (l, c, h = b.h) => fromLch({ l, c, h });
  const pressed = (made) => (second ? { action: second, fixed: ['action'] } : { action: made });
  const all = {
    acts: { name: 'Your colour acts', from: `${lead} exactly as it is, on every button and link`, paper: tint(0.975, 0.006), ground: tint(0.19, 0.022),
      action: lead, object: second ?? fromLch({ l: 0.82, c: 0.08, h: partner.h }), fixed: ['action'], lead: 'paper' },
    object: { name: 'Your colour is the object', from: `${lead}'s hue on the 3D, ${second ? `your ${second}` : 'its opposite'} on the buttons`, paper: tint(0.965, 0.012, partner.h), ground: tint(0.18, 0.03),
      ...pressed(fromLch({ l: 0.68, c: Math.max(0.15, partner.c), h: partner.h })), object: fromLch({ l: 0.8, c: Math.min(b.c, 0.12), h: b.h }), lead: 'ground' },
    night: { name: 'Your colour is the night', from: `${lead} taken down to a deep ground${second ? `, your ${second} on the buttons` : ''}`, paper: tint(0.95, 0.025), ground: fromLch({ l: 0.3, c: Math.min(b.c, 0.11), h: b.h }),
      ...pressed(fromLch({ l: 0.8, c: 0.15, h: (partner.h + 60) % 360 })), object: fromLch({ l: 0.82, c: Math.min(b.c, 0.085), h: b.h }), lead: 'ground' },
    field: { name: 'Your colour is the field', from: `${lead} as a full field of colour behind the words${second ? `, your ${second} on the buttons` : ''}`, paper: fromLch({ l: 0.86, c: Math.min(b.c, 0.12), h: b.h }), ground: tint(0.2, 0.05),
      ...pressed(fromLch({ l: 0.5, c: 0.16, h: partner.h })), object: tint(0.97, 0.015), lead: 'paper' },
  };
  const wanted = seeds.schemes ?? Object.keys(all);
  return wanted.map((k) => all[k] ?? fail(`Unknown scheme "${k}": use ${Object.keys(all).join(', ')}.`));
};

// ---------- the solver ----------
// The lightness nearest to the colour's own that satisfies ok(hex), or null when none does.
const nearest = (colour, ok) => {
  const lch = toLch(colour);
  for (let d = 0; d <= 1; d += 0.004) {
    for (const l of d ? [lch.l + d, lch.l - d] : [lch.l]) {
      if (l < 0 || l > 1) continue;
      const c = d ? fromLch({ ...lch, l }) : colour;
      if (ok(c)) return c;
    }
  }
  return null;
};
// A hair over each limit, so rounding to hex never lands a pair just under it.
const MARGIN = 1.02;
const meets = (a, b, need) => ratio(a, b) >= need * MARGIN;

function solve(seed) {
  for (const r of ['paper', 'ground', 'action', 'object']) if (!seed[r]) fail(`Palette "${seed.name}" has no ${r}.`);
  const fixed = new Set(seed.fixed ?? []);
  const roles = Object.fromEntries(ORDER.filter((r) => seed[r]).map((r) => [r, norm(seed[r])]));
  const changes = [];
  const move = (role, ok, why) => {
    if (fixed.has(role)) return ok(roles[role]);
    const next = nearest(roles[role], ok);
    if (!next) return false;
    if (next !== roles[role]) { changes.push(`${role} ${roles[role]} ==> ${next}: ${why}`); roles[role] = next; }
    return true;
  };
  const WHITE = '#ffffff', BLACK = '#000000';
  // The grounds first: each must leave room for text on it.
  move('ground', (c) => ratio(WHITE, c) >= 9, 'dark enough for light text');
  move('paper', (c) => ratio(BLACK, c) >= 9 && meets(c, roles.ground, 3), 'light enough for ink, and apart from the ground');
  // Text takes its temperature from the grounds unless the seed gives it.
  const text = { ink: [roles.ground, 0.21, 0.03, 'paper', 7], light: [roles.paper, 0.965, 0.012, 'ground', 7],
    muted: [roles.ground, 0.5, 0.03, 'paper', 4.5], 'muted-dark': [roles.paper, 0.74, 0.025, 'ground', 4.5] };
  for (const [role, [base, l, c, on, need]] of Object.entries(text)) {
    const t = toLch(base);
    const given = !!roles[role];
    roles[role] ??= fromLch({ l, c: Math.min(t.c, c), h: t.h });
    const next = fixed.has(role) ? null : nearest(roles[role], (x) => meets(x, roles[on], need));
    if (next && next !== roles[role]) { if (given) changes.push(`${role} ${roles[role]} ==> ${next}: ${need}:1 on the ${on}`); roles[role] = next; }
  }
  // The label on an action: the seed's own, or whichever text colour reads best on it. A mid-tone brand colour can defeat
  // every tinted text colour; pure white or black always reaches 4.5:1, so one of them takes the label there.
  const best = (c, options) => options.sort((a, b) => ratio(b, c) - ratio(a, c))[0];
  const labelFor = (c) => {
    const tinted = best(c, ['ink', 'light', 'ground', 'paper'].map((r) => roles[r]));
    return ratio(tinted, c) >= LABEL_NEED ? tinted : best(c, [WHITE, BLACK]);
  };
  const labelled = (c) => meets(roles['action-ink'] ?? labelFor(c), c, LABEL_NEED);
  const onPaper = (c) => meets(c, roles.paper, 2.5), onGround = (c) => meets(c, roles.ground, 3);
  const two = !!roles['action-dark']; // the seed has a button for each ground
  const darkVariant = () => {
    if (two) move('action-dark', (c) => onGround(c) && meets(roles['action-ink-dark'] ?? labelFor(c), c, LABEL_NEED), 'reads on the ground and carries its label');
    else {
      roles['action-dark'] = nearest(roles.action, (c) => onGround(c) && meets(labelFor(c), c, LABEL_NEED));
      changes.push(`action-dark ${roles['action-dark']}: the same hue, set to read on the ground`);
    }
    roles['action-ink-dark'] ??= labelFor(roles['action-dark']);
  };
  // One lightness that serves both grounds can cost a loud colour its voice: a clear yellow turns olive. Past a small move it
  // is kept as it is instead, the way a brand's own colour is.
  const where = two ? 'the paper' : 'both grounds';
  const reads = (c) => onPaper(c) && (two || onGround(c)) && labelled(c);
  const shade = fixed.has('action') ? null : nearest(roles.action, reads);
  const muddied = shade && deltaE(shade, roles.action) > 12;
  if (muddied) changes.push(`action ${roles.action} kept: the shade that reads on ${where} would be ${shade}, a different colour`);
  if (fixed.has('action') || muddied) {
    // A brand colour stays as it is. Where one ground swallows it, that ground gets a variant of the same hue.
    if (!onPaper(roles.action)) { roles['action-border'] ??= roles.ink; changes.push(`action-border ${roles['action-border']}: draws the edge ${roles.action} lacks on the paper`); }
    if (two || !onGround(roles.action)) darkVariant();
  } else if (!move('action', reads, `reads on ${where} and carries its label`)) {
    // No single lightness serves both grounds: one for each.
    move('action', (c) => onPaper(c) && labelled(c), 'reads on the paper and carries its label');
    darkVariant();
  } else if (two) darkVariant();
  roles['action-ink'] ??= labelFor(roles.action);
  // The object reads on the ground and stands apart from the action: by lightness where that is enough, else by turning
  // its hue the shortest way out of the action's neighbourhood.
  if (fixed.has('object')) {
    if (!roles['object-dark'] && !meets(roles.object, roles.ground, 4.5)) {
      roles['object-dark'] = nearest(roles.object, (c) => meets(c, roles.ground, 4.5));
      changes.push(`object-dark ${roles['object-dark']}: the same hue, lifted to read on the ground`);
    }
  } else {
    // Lightness alone must not bleach it: a chromatic object keeps most of its strength, or its hue turns instead.
    const strength = chroma(roles.object) < NEUTRAL ? 0 : chroma(roles.object) * 0.6;
    if (roles['object-dark']) move('object-dark', (c) => meets(c, roles.ground, 4.5), 'reads on the ground');
    const lifted = (c) => !!roles['object-dark'] || meets(c, roles.ground, 4.5);
    const stands = (c) => lifted(c) && chroma(c) >= strength && apart(roles.action, c).pass;
    if (!move('object', stands, 'reads on the ground, apart from the action')) {
      const o = toLch(roles.object), a = hue(roles.action);
      const turned = [a + 64, a - 64].map((h) => (h + 360) % 360).sort((x, y) => hueGap(x, o.h) - hueGap(y, o.h))[0];
      const next = nearest(fromLch({ l: o.l, c: Math.max(o.c, 0.07), h: turned }), (c) => lifted(c) && apart(roles.action, c).pass);
      if (next) { changes.push(`object ${roles.object} ==> ${next}: its hue stood too close to the action's. If ${roles.object} is a real material (wood, brass, clay), put it in "extra", which is never moved, and give another colour of the thing as the object`); roles.object = next; }
    }
  }

  const failing = [];
  for (const [label, a, b, need, , advisory] of PAIRS) {
    if (advisory) continue;
    const role = b === 'ground' && roles[`${a}-dark`] && a !== 'muted' ? `${a}-dark` : a;
    let r = ratio(roles[role], roles[b]);
    if (r < need && role === 'action' && roles['action-border']) r = ratio(roles['action-border'], roles[b]);
    if (r < need) failing.push(`${label} ${r.toFixed(2)}:1, needs ${need}:1`);
  }
  const label = ratio(roles['action-ink'], roles.action);
  if (label < LABEL_NEED) failing.push(`button label ${label.toFixed(2)}:1, needs ${LABEL_NEED}:1`);
  const night = roles['action-dark'] ? ratio(roles['action-ink-dark'], roles['action-dark']) : Infinity;
  if (night < LABEL_NEED) failing.push(`button label on the ground ${night.toFixed(2)}:1, needs ${LABEL_NEED}:1`);
  const distance = apart(roles.action, roles.object);
  if (!distance.pass) failing.push(`action and object merge (${distance.test === 'hue' ? `${distance.hueDegrees} degrees apart` : `deltaE ${distance.deltaE}`})${fixed.has('action') && fixed.has('object') ? '. A brand with one strong colour gives it to one of the two; the other takes a neutral' : ''}`);
  if (roles['action-dark']) {
    const night = apart(roles['action-dark'], roles['object-dark'] ?? roles.object);
    if (!night.pass) failing.push(`action and object merge on the ground (${night.test === 'hue' ? `${night.hueDegrees} degrees apart` : `deltaE ${night.deltaE}`})`);
  }
  if (!['paper', 'ground', undefined].includes(seed.lead)) fail(`Palette "${seed.name}": lead is "paper" or "ground".`);
  const extra = Object.fromEntries(Object.entries({ ...seeds.extra, ...seed.extra }).map(([name, hex]) => {
    if (ORDER.includes(name)) fail(`Palette "${seed.name}": "${name}" is a role, not an extra colour.`);
    if (!/^[\w-]+$/.test(name)) fail(`Palette "${seed.name}": "${name}" becomes the CSS variable --${name}: letters, digits and hyphens only.`);
    return [name, norm(hex)];
  }));
  return { name: seed.name, from: seed.from ?? '', lead: seed.lead ?? 'paper', extra, roles: Object.fromEntries(ORDER.filter((r) => roles[r]).map((r) => [r, roles[r]])),
    text: +Math.min(ratio(roles.ink, roles.paper), ratio(roles.light, roles.ground)).toFixed(1), label: +label.toFixed(1), actionObject: distance, changes, failing };
}

const palettes = [...derived(), ...(seeds.palettes ?? [])].map((seed, i) => ({ id: i + 1, ...solve(seed) }));

if (!palettes.length) fail('No palettes to show: a neutral brand colour needs --seeds.');

// Two palettes the eye would call the same are not a choice: every role is close, the buttons and the grounds alike.
const alike = [];
for (let i = 0; i < palettes.length; i++) for (let j = i + 1; j < palettes.length; j++) {
  const [a, b] = [palettes[i], palettes[j]];
  const furthest = Math.max(...['paper', 'ground', 'action', 'object'].map((r) => deltaE(a.roles[r], b.roles[r])));
  if (furthest < 8) alike.push(`${a.id} and ${b.id} are too alike (no role is further apart than deltaE ${furthest.toFixed(1)}): replace one`);
}

mkdirSync(out, { recursive: true });
writeFileSync(file, JSON.stringify({ brand: brand.map(norm), palettes }, null, 2));
console.log('| # | Palette | Paper | Dark | Action | Object | Where it comes from |\n| --- | --- | --- | --- | --- | --- | --- |');
for (const p of palettes) console.log(`| ${p.id} | ${p.name} | ${p.roles.paper} | ${p.roles.ground} | ${p.roles.action} | ${p.roles.object} | ${p.from} |`);
console.log('');
for (const p of palettes) {
  console.log(`${p.id}. ${p.name}: text at least ${p.text}:1, button label ${p.label}:1${p.failing.length ? '' : ', every pair passes'}`);
  for (const c of p.changes) console.log(`   moved  ${c}`);
  for (const f of p.failing) console.log(`   FAIL   ${f}`);
  for (const [name, hex] of Object.entries(p.extra)) {
    const on = (role) => `${role} ${ratio(p.roles[role], hex).toFixed(1)}`;
    console.log(`   extra  ${name} ${hex}: beside it ${on('paper')}, ${on('ground')}; words on it ${on('ink')}, ${on('muted')}, ${on('light')} (words need 4.5, marks 3)`);
  }
}
for (const a of alike) console.log(`FAIL ${a}`);
console.log(`\n${file}`);
process.exit(palettes.some((p) => p.failing.length) || alike.length ? 2 : 0);
