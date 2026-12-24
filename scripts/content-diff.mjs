#!/usr/bin/env node
// depthsmith content diff: what the old page said that the new page does not. Zero dependencies.
// Usage: node content-diff.mjs <old.json> <new.json> [--ignore dropped.txt] [--json]
//   The inventories come from `shoot.mjs <url> --content` (or scripts/content.js pasted in a browser).
//        node content-diff.mjs <facts.txt> <new.json>      when there is no old page
//   A .txt or .md list holds the facts from the product's documents or the user's words, one on a line: every figure in it
//   must be on the page (a small one may be spelled out), and a fact none of whose wording is there is listed to check.
//   --ignore  a text file, one line per item the user agreed to drop, as it is printed here; any old item containing that line
//             (case ignored) is not reported. Write the user's decision next to it in .depthsmith/content.md.
//
// Prices, percentages, counts and links must survive exactly: each one missing is a FAIL. Headings and
// text may be rephrased, so they are matched by their content words; one that matches nothing is listed
// to check. So is a sentence that kept its words and changed what it says: another number in it, a "not" that came or went, a
// figure that stood under one plan and now stands under another. Exits 2 when a number or a link is missing, and 3 when only
// wording is left to check: read the list, and pass what was rephrased or dropped with the user's agreement to --ignore,
// until it exits 0.
import { readFileSync } from 'node:fs';
import { receipt } from './folder.mjs';

const args = process.argv.slice(2);
const files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--ignore');
if (files.length !== 2) {
  console.error('Usage: node content-diff.mjs <old.json> <new.json> [--ignore dropped.txt] [--json]');
  process.exit(1);
}
const after = JSON.parse(readFileSync(files[1], 'utf8'));
const facts = /\.(txt|md)$/i.test(files[0])
  ? readFileSync(files[0], 'utf8').split('\n').map((l) => l.trim().replace(/^(?:[*+-]+|\d{1,3}[.)])\s+/, '')).filter((l) => l && !l.startsWith('#'))
  : null;
const figures = (s) => s.match(/\d+(?:[.,:]\d+)*/g) ?? [];
const before = facts
  ? { url: files[0], words: facts.join(' ').split(/\s+/).length, headings: [], links: [], blocks: facts, numbers: [...new Set(facts.flatMap(figures))] }
  : JSON.parse(readFileSync(files[0], 'utf8'));
const ignoreFile = args.includes('--ignore') ? args[args.indexOf('--ignore') + 1] : null;
const ignored = ignoreFile
  ? readFileSync(ignoreFile, 'utf8').split('\n').map((l) => l.trim().replace(/^- /, '').replace(/\.\.\.$/, '').toLowerCase()).filter(Boolean) // as this script prints them
  : [];
const isIgnored = (text) => ignored.some((line) => text.toLowerCase().includes(line));

const STOP = new Set(('the and for with you your our are not but can from that this into all any its out own one '
  + 'per was were will just than then them they what when where who how why get has have had more most '
  + 'also each every only very off use using used yes').split(' '));
const words = (s) => new Set(s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));

const afterBlocks = [...after.blocks, ...after.headings.map((h) => h.text)].map(words);
const afterAll = words([after.title, after.description, ...after.blocks, ...after.headings.map((h) => h.text)].join(' '));

// Covered: one new block shares at least half of the old item's words both ways (a rephrasing), or 80% of
// the old item's words appear somewhere on the new page (split or merged into other sentences).
function covered(text) {
  const w = words(text);
  if (!w.size) return true;
  let inPage = 0;
  for (const x of w) if (afterAll.has(x)) inPage++;
  if (inPage / w.size >= 0.8) return true;
  for (const b of afterBlocks) {
    let shared = 0;
    for (const x of w) if (b.has(x)) shared++;
    if (shared / w.size >= 0.5 && shared / Math.max(b.size, 1) >= 0.5) return true;
  }
  return false;
}

const normNumber = (n) => n.toLowerCase().replace(/\s+/g, '').replace(/^(rs\.?|pkr)/, 'rs');
const SPELLED = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const afterText = [after.title, after.description, ...after.blocks, ...after.headings.map((h) => h.text), ...after.numbers].join(' ');
const afterNumbers = new Set(facts
  ? [...figures(afterText), ...SPELLED.flatMap((w, i) => (new RegExp(`\\b${w}\\b`, 'i').test(afterText) ? [String(i)] : []))]
  : after.numbers.map(normNumber));
// A link survives if the new page links to the same address, whatever its words. Links to the site itself compare
// by path: the site is the old page's host and the new page's host (a local build of the redesign links to the
// live domain), with or without www. A link to a place on its own page is that place, wherever the page is served, and it is
// kept while the new page still has the place: a visitor gets there by reading on.
const bare = (host) => host.replace(/^www\./, '');
const ownHosts = new Set((facts ? [after.url] : [before.url, after.url]).map((u) => bare(new URL(u).host)));
const normHref = (h, page) => {
  try {
    const u = new URL(h), at = new URL(page);
    if (u.hash && u.origin + u.pathname + u.search === at.origin + at.pathname + at.search) return u.hash;
    const path = u.pathname.replace(/\/$/, '') || '/';
    return (ownHosts.has(bare(u.host)) ? path : bare(u.host) + path) + u.search + u.hash;
  } catch { return h; }
};
const afterHrefs = new Set([...after.links.map((l) => normHref(l.href, after.url)), ...(after.anchors ?? []).map((id) => '#' + encodeURI(id))]);
const samePage = (h) => normHref(h, before.url) === normHref(before.url, before.url);
const linkLine = (l) => `${l.text || '(no text)'} ==> ${l.href}`;
const linkKept = (l) => afterHrefs.has(normHref(l.href, before.url));

// Same words, another meaning. Each sentence of the old page is held against the one of the new page that is nearest to it in its
// words, numbers left out: near enough to be the same statement, it has to give the same figures and to say yes or no alike.
const NOT = /(?<!\p{L})(?:not|never|no|none|cannot|nothing|nobody|neither|nor|without|\p{L}+n[’']t|nicht|nie|kein\p{L}*|ohne|pas|jamais|sans|aucune?|nunca|sin|ningun[oa]?|نہیں|نہ|بغیر)(?!\p{L})/iu;
const sentences = (page) => [...page.headings.map((h) => h.text), ...page.blocks].flatMap((t) => t.split(/(?<=[.!?۔])\s+/)).filter(Boolean);
const subject = (s) => new Set([...words(s)].filter((w) => !/\d/.test(w) && !NOT.test(w)));
const alike = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
const told = sentences(after).map((text) => ({ text, about: subject(text) }));
const turned = [];
for (const text of facts ? facts.flatMap((f) => f.split(/(?<=[.!?۔])\s+/)) : sentences(before)) {
  const about = subject(text);
  if (about.size < 3) continue;
  const near = told.map((s) => ({ ...s, score: alike(about, s.about) })).filter((s) => s.score >= 0.5).sort((a, b) => b.score - a.score);
  // One of the nearest says the same: a page may well say it twice, once shorter.
  const best = near.filter((s) => s.score > (near[0]?.score ?? 0) - 0.15);
  if (!best.length) continue;
  const mine = figures(text), wrong = (s) => {
    const theirs = figures(s.text);
    if (mine.some((n) => !theirs.includes(n)) && theirs.some((n) => !mine.includes(n))) return 'another number';
    return NOT.test(text) !== NOT.test(s.text) ? 'the opposite' : null;
  };
  if (best.every(wrong)) turned.push(`${wrong(best[0])}: "${text}" is now "${best[0].text}"`);
}
// A figure on a line of its own ("5 projects") says whose it is by the heading, or the row and column, it stands under.
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const named = (a, b) => { const x = words(a), y = words(b); return x.size && y.size ? alike(x, y) >= 0.5 : plain(a) === plain(b); };
const owner = (a, b) => { // the row and the column each for itself: "File size / Starter" is not "File size / Pro"
  const [x, y] = [a.split(' / '), b.split(' / ')];
  return x.length === y.length ? x.every((part, i) => named(part, y[i])) : named(a, b);
};
for (const { text, under } of facts ? [] : before.places ?? []) {
  const now = (after.places ?? []).filter((p) => plain(p.text) === plain(text));
  if (!under || !now.length || now.some((p) => owner(p.under, under))) continue;
  // Moved to a heading of its own is a new layout. Moved to what was somebody else's is a mistake.
  const taken = now.find((p) => before.places.some((o) => o.under && !owner(o.under, under) && owner(o.under, p.under)));
  if (taken) turned.push(`another owner: "${text}" stood under "${under}" and now stands under "${taken.under}"`);
}

const missing = {
  numbers: before.numbers.filter((n) => !afterNumbers.has(normNumber(n)) && !isIgnored(n)),
  links: before.links.filter((l) => !samePage(l.href) && !linkKept(l) && !isIgnored(linkLine(l))),
  headings: before.headings.filter((h) => !covered(h.text) && !isIgnored(h.text)).map((h) => h.text),
  text: before.blocks.filter((b) => words(b).size >= 3 && !covered(b) && !isIgnored(b)),
  meaning: turned.filter((t) => !isIgnored(t)),
};
const totals = {
  numbers: before.numbers.length,
  links: before.links.filter((l) => !samePage(l.href)).length,
  headings: before.headings.length,
  text: before.blocks.filter((b) => words(b).size >= 3).length,
  meaning: (facts ?? sentences(before)).length,
};
const lost = missing.numbers.length + missing.links.length > 0;
const unmatched = missing.headings.length + missing.text.length + missing.meaning.length > 0;
const code = lost ? 2 : unmatched ? 3 : 0;
receipt('content', code === 0, { url: after.url, width: Number(files[1].match(/-w(\d+)/)?.[1]) || null, problems: Object.values(missing).flat().length });

if (args.includes('--json')) {
  console.log(JSON.stringify({ before: before.url, after: after.url, totals, missing, words: { before: before.words, after: after.words } }, null, 2));
  process.exit(code);
}

const pct = (k) => totals[k] ? Math.round(100 * (1 - missing[k].length / totals[k])) : 100;
console.log(`old: ${before.url} (${before.words} words)\nnew: ${after.url} (${after.words} words)\n`);
console.log('kind       kept      missing');
for (const k of Object.keys(totals)) {
  console.log(`${k.padEnd(10)} ${String(pct(k) + '%').padEnd(9)} ${missing[k].length} of ${totals[k]}`);
}
const show = (title, list, fmt = (x) => x) => {
  if (!list.length) return;
  console.log(`\n${title}:`);
  for (const x of list) console.log(`  - ${fmt(x)}`);
};
show('Missing numbers (FAIL: a fact the visitor acts on)', missing.numbers);
show('Missing links (FAIL: a page the visitor can no longer reach)', missing.links, linkLine);
show('Headings with no match (check: rephrased, moved or lost?)', missing.headings);
show('Kept its words and says something else (check each: a visitor acts on this)', missing.meaning);
show('Text with no match (check: rephrased, moved or lost?)', missing.text, (t) => (t.length > 140 ? t.slice(0, 137) + '...' : t));
if (!facts && before.words > after.words * 1.25) {
  console.log(`\nThe new page has ${after.words} words against ${before.words}: a redesign keeps the depth of the old page.`);
}
console.log(lost
  ? `\nSomething ${facts ? 'in the list' : 'the old page said'} is missing. Carry it over, or list it in --ignore after the user agrees to drop it.`
  : unmatched ? '\nEvery number and link is kept. Check the wording listed above: rephrased is fine, lost is not.' : `\nEverything ${facts ? 'in the list' : 'the old page said'} is on the new page.`);
process.exit(code);
