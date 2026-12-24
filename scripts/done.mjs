#!/usr/bin/env node
// depthsmith done: what a run has done, and what it still owes. A page is finished when this says so, and not when it feels so.
//
// Usage: node done.mjs [--step 1..5]      in the project, or in the folder that holds .depthsmith
//   --step   only as far as that step: run it at the end of each one
//
// It reads the run's own files in .depthsmith/, the answers of its readers in .depthsmith/readers/ (saved word for word), and the
// receipts that shoot.mjs, look.mjs, perf.mjs and content-diff.mjs leave behind. A check that ran before the page's last change counts
// as not run, and so does one of another page: state.md says where the page's files are ("- **Page:** `path`") and where it is served
// ("- **Address:** http://...").
// What does not apply to this product, or cannot be done here, is not left out in silence: a line in .depthsmith/waived.md, "- <key>:
// <why>", with the key this script prints. Every waiver is printed again at the end, for the user to see.
// Exits 0 when nothing is owed, 3 when something is, and 4 when everything is done and the page is still not finished: an independent
// reader puts it under the bar, or none has seen it. Then it is shown to the user as that.
// The bar is the reader's letter as it is, and that letter is strict: a page people call premium gets about 7 from it, and holds its
// story for 60% of the way or more.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { runFolder } from './folder.mjs';

const SCORE = 7, HOLDS = 0.6, WON = 1; // out of 10; the share of the way before the story breaks; of the pairs beside the best pages
const args = process.argv.slice(2), upTo = args.includes('--step') ? Number(args[args.indexOf('--step') + 1]) : 5;
if (!(upTo >= 1 && upTo <= 5)) { console.error('--step is a number from 1 to 5.'); process.exit(1); }
const run = runFolder(), project = dirname(run);
if (!existsSync(run)) { console.error(`There is no ${run}: no run was ever started here. Step 1 of SKILL.md makes it.`); process.exit(3); }

const read = (name) => (existsSync(join(run, name)) ? readFileSync(join(run, name), 'utf8').replaceAll('\r\n', '\n') : null);
// What a form still holds of its template: <something to fill in>. A tag such as <main>, and "< 14 %", are none.
const open = (text) => text.match(/<(?=\p{L})[^<>\n/=]*[ ,][^<>\n/=]*>/gu) ?? [];
const waived = new Map((read('waived.md') ?? '').split('\n').map((l) => l.match(/^\s*[-*]\s*([\w-]+):\s*(\S.*)$/)).filter(Boolean).map(([, key, why]) => [key, why]));
const used = new Set(), owed = [[], [], [], [], [], []], spared = [0, 0, 0, 0, 0, 0];
const owes = (step, key, text) => { if (waived.has(key)) { used.add(key); spared[step]++; } else owed[step].push(`${text}  [${key}]`); };
const written = (step, name, what, key = name.replace(/\.\w+$/, '')) => {
  const text = read(name);
  if (text === null || text.trim().length < 80) owes(step, key, `${name}: ${what}`);
  else if (open(text).length) owes(step, key, `${name}: ${open(text).length} place(s) of the form are still open, the first: ${open(text)[0].slice(0, 70)}`);
  return text;
};
// "Name: value" on a line of its own, bold or not, with a dash before it or not. The last one counts: a letter ends with its answer.
const says = (text, name) => [...(text ?? '').matchAll(new RegExp(`^\\W*${name}\\**\\s*:\\s*\\**\\s*(\\S.*)$`, 'gim'))].at(-1)?.[1].trim();

const receipts = (read('receipts.jsonl') ?? '').split('\n').filter(Boolean).map((l) => JSON.parse(l));
// What a reader said, in the letter's last lines, and where that leaves the page.
const verdict = (name, looked) => {
  const text = read(`readers/${name}.md`), story = says(text, 'Story'), score = Number(says(text, 'Score')?.match(/\d+(\.\d+)?/)?.[0]);
  const broke = Number(story?.match(/^breaks\D*(\d+)/i)?.[1]), holds = /^whole/i.test(story ?? '') || broke / looked?.pictures >= HOLDS;
  const picks = says(text, 'Pairs')?.match(/\b[AB]\b/g) ?? [], ours = looked?.ours ?? [], won = ours.filter((o, i) => picks[i] === o).length;
  return { text, story, score, holds, won, of: ours.length, passed: score >= SCORE && holds && (won >= WON || !ours.length) };
};
const looks = receipts.filter((r) => r.check === 'look' && !r.until && !r.retell);

// 1. Research
if (!read('content.md') && !read('facts.txt')) owes(1, 'content', 'content.md or facts.txt: what the page has to say is not written down');
written(1, 'trade.md', "the trade's own things and the insider's facts");
written(1, 'brief.md', 'the brief');
if (!read('state.md')) owes(1, 'state', 'state.md: the run has no memory (templates/state.md)');
const pictures = (dir) => (existsSync(join(run, dir)) ? readdirSync(join(run, dir), { withFileTypes: true }).filter((d) => d.isDirectory() && readdirSync(join(run, dir, d.name)).some((f) => /\.(png|jpe?g|webp)$/i.test(f))).length : 0);
if (pictures('bar') < 6) owes(1, 'bar', `bar/: pictures of ${pictures('bar')} of the best pages, and at least six are needed`);
written(1, 'bar.md', 'what makes those pages finished, and the five devices this one needs', 'bar');

// 2. Identity
if (!read('palette.css')) owes(2, 'palette', 'palette.css: the colours have no roles yet');
written(2, 'brand.md', 'what the brand has fixed, and what was chosen');

// 3. Opening
const concepts = read('concepts.md') ?? '', ideas = concepts.split(/^(?=## )/m).filter((s) => /^\W*Bet\**\s*:/m.test(s));
if (ideas.length < 3) owes(3, 'concepts', `concepts.md: ${ideas.length} concept(s) with a bet, and three are needed`);
const chosen = ideas.find((s) => /^## .*\(chosen\)/im.test(s)), name = chosen?.match(/^## (?:[A-Z]\.\s*)?(.*?)\s*\(chosen\)/im)?.[1] ?? '';
if (!chosen) owes(3, 'concepts', 'concepts.md: none is marked "(chosen)" in its heading');
else if ((says(chosen, 'Thread') ?? '').length < 30 || open(says(chosen, 'Thread')).length) owes(3, 'thread', 'concepts.md: the chosen concept has no Thread: what goes through the whole page, and how it has changed at the end');
if (!says(read('readers/concepts.md'), 'Order')) owes(3, 'ranking', 'readers/concepts.md: no independent reader has ranked the three (templates/choose.md)');
if (!read('readers/first.md')) owes(3, 'first-look', 'readers/first.md: nobody who does not know the page has looked at the opening (look.mjs --until)');

// 4. Page
const layout = written(4, 'layout.md', 'the storyboard (templates/layout.md)') ?? '';
const tables = layout.split(/\n(?!\|)/).map((t) => t.split('\n').filter((l) => l.startsWith('|')).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))).filter((t) => t.length > 2);
const board = tables.find(([head]) => head.some((c) => /^comes in$/i.test(c)) && head.some((c) => /^goes on as$/i.test(c)));
if (!board) owes(4, 'storyboard', 'layout.md: no storyboard, the table with "Comes in" and "Goes on as"');
else {
  const [head, , ...rows] = board, col = (title) => head.findIndex((c) => c.toLowerCase() === title), stems = (s) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter((w) => !['the', 'and', 'with', 'its', 'for', 'now'].includes(w)));
  const nothing = (c) => !c || /^(rest|-+|none|nothing|same|n\/a|\.+)$/i.test(c);
  const holes = rows.filter((r) => r.some((c, i) => !c && i !== col('changes')));
  if (holes.length) owes(4, 'storyboard', `layout.md: ${holes.length} row(s) of the storyboard are not filled in, the first: ${holes[0][0]}`);
  const resting = rows.filter((r) => nothing(r[col('changes')]));
  if (resting.length > rows.length / 4) owes(4, 'storyboard', `layout.md: nothing happens to the thread in ${resting.length} of ${rows.length} parts (${resting.map((r) => r[0]).join(', ')}): join them to others, or give it something to do there`);
  const cuts = rows.slice(1).map((r, i) => [rows[i], r]).filter(([a, b]) => { const from = stems(a[col('goes on as')] ?? ''), to = stems(b[col('comes in')] ?? ''), kept = [...from].filter((w) => to.has(w)).length; return !kept || kept / Math.min(from.size, to.size) < 0.4; });
  if (cuts.length) owes(4, 'joins', `layout.md: what one part hands on is not what the next begins with: ${cuts.map(([a, b]) => `${a[0]} to ${b[0]}`).join(', ')}`);
}
const form = tables.find(([head]) => head.some((c) => /^picture/i.test(c)) && head.some((c) => /^move$/i.test(c)));
if (board && !form) owes(4, 'form', 'layout.md: no table of the form each part takes (Pattern and ground, Shot, Picture, Move)');
else if (board) {
  const [, , ...rows] = form, empty = rows.filter((r) => r.some((c) => !c)), left = board.slice(2).map((r) => r[0]).filter((p) => !rows.some((r) => r[0] === p));
  if (empty.length || left.length) owes(4, 'form', `layout.md: the form is open for ${[...new Set([...left, ...empty.map((r) => r[0])])].join(', ')}`);
}
if (!read('readers/insider-plan.md')) owes(4, 'insider-plan', 'readers/insider-plan.md: nobody of the trade has read layout.md in words (trade.md, section 5)');
const plan = verdict('plan', receipts.filter((r) => r.check === 'look' && r.retell).at(-1));
if (!plan.holds) owes(4, 'grey', plan.story ? `readers/plan.md: the reader of the page in grey says the story ${plan.story}. The plan is changed, not the pictures` : 'readers/plan.md: nobody has retold the page in grey (look.mjs --retell)');
const lines = (read('history.md') ?? '').split('\n').filter((l) => / · /.test(l));
if (!name || !lines.some((l) => l.toLowerCase().includes(name.toLowerCase()))) owes(4, 'history', `history.md: no line for this page${name ? `, "${name}"` : ''} (concept.md, "The history")`);

// 5. Review. The page's last change, and the checks since, of this page alone.
const NOT_THE_PAGE = new Set(['node_modules', 'dist', 'build', 'out', 'target', 'coverage']);
const NOTES = new Set(['bar', 'before', 'after', 'category', 'shots', 'perf', 'readers', 'edits']), BOARDS = new Set(['identity.html', 'type.html', 'kit.html', 'sheet.html']);
const PART = new Set(['.html', '.css', '.js', '.mjs', '.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg', '.glb', '.gltf', '.bin', '.hdr', '.mp4', '.webm', '.woff2', '.ktx2']);
const files = (path, keep) => (statSync(path).isDirectory() ? readdirSync(path, { withFileTypes: true }).filter((e) => !NOT_THE_PAGE.has(e.name) && !e.name.startsWith('.') && keep(e)).flatMap((e) => files(join(path, e.name), keep)) : [path]);
const newest = (path, keep = () => true) => files(path, keep).reduce((last, f) => Math.max(last, statSync(f).mtimeMs), 0);
// A page inside .depthsmith is whatever a browser could load from there, and not the run's notes, shots and boards.
const inRun = (e) => (e.isDirectory() ? !NOTES.has(e.name) : PART.has(extname(e.name)) && !BOARDS.has(e.name));
const state = read('state.md') ?? '', where = [...(says(state, 'Page') ?? '').matchAll(/`([^`]+)`/g)].map(([, p]) => p).filter((p) => !p.startsWith('<') && existsSync(resolve(project, p)));
const changed = where.length ? Math.max(...where.map((p) => { const full = resolve(project, p); return dirname(full) === run ? newest(run, inRun) : newest(full); })) : null;
if (!changed) owes(5, 'page', "state.md: it does not say where the page's files are, or nothing is there (- **Page:** `path`, from the project's folder)");
const place = (url) => { try { const u = new URL(url); return u.origin + (u.pathname.replace(/\/$/, '') || '/'); } catch { return null; } };
const address = place(says(state, 'Address')?.match(/https?:[^\s`>)]+/)?.[0]);
if (!address) owes(5, 'address', 'state.md: it does not say where the page is served (- **Address:** http://127.0.0.1:4477/example.html)');

// Each check is asked for each screen or profile by itself: one that passed on a desktop says nothing of a phone.
const check = (key, what, how, test, bad) => {
  const last = receipts.filter((r) => place(r.url) === address && test(r)).at(-1);
  if (!last) owes(5, key, `${what}: never run on this page (${how})`);
  else if (changed && Date.parse(last.at) < changed) owes(5, key, `${what}: last run ${Math.max(1, Math.round((changed - Date.parse(last.at)) / 6e4))} minute(s) before the page changed (${how})`);
  else if (bad(last)) owes(5, key, `${what}: ended with ${bad(last)} problem(s)${last.busy > 30 ? `, measured while the computer was ${last.busy}% busy with other work: once more with --when-quiet 20` : ''} (${how})`);
  return last;
};
const wide = (r, w) => Object.keys(r.problems ?? {}).find((v) => v === `w${w}` || v.startsWith(`w${w}x`));
const shot = (r) => r.check === 'shoot' && !r.no3d && !r.noWords, all = (r) => r.sections || r.stops >= 8;
for (const w of address ? [1440, 375] : []) {
  const here = (r) => r.problems[wide(r, w)];
  check(`legible-${w}`, `every part at ${w}, its words and the audit`, `shoot.mjs --widths ${w} --at sections --legible --audit`, (r) => shot(r) && !r.reducedMotion && r.legible && r.audit && all(r) && wide(r, w), here);
  const walked = check(`walk-${w}`, `the whole way down at ${w}`, `shoot.mjs --widths ${w} --walk`, (r) => shot(r) && !r.reducedMotion && r.walk && wide(r, w), here), on = walked?.thread?.[wide(walked, w)];
  if (walked && !(on >= 0)) owes(5, 'thread-marked', `the walk at ${w}: nothing on the page wears data-thread, so nobody can say where the thread goes`);
  else if (walked && on < 60) owes(5, 'thread-marked', `the walk at ${w}: the thread is on ${on}% of the way down, and at least 60 is needed`);
  check(`reduced-motion-${w}`, `with less movement at ${w}`, `shoot.mjs --widths ${w} --at sections --reduced-motion --legible`, (r) => shot(r) && r.reducedMotion && all(r) && wide(r, w), here);
  check(`content-${w}`, `nothing lost at ${w}`, `content-diff.mjs with content-w${w}.json, until it exits 0`, (r) => r.check === 'content' && r.width === w, (r) => r.problems);
}
// Words that clear the picture at 375 by 812 run into it on a narrower, a wider or a shorter phone, and a page that is as wide as the
// screen there can be pushed sideways here.
const PHONES = ['360', '430x932', '375x667'];
for (const size of address ? PHONES : []) check(`legible-${size}`, `every part on a phone of ${size}`, `shoot.mjs --widths ${PHONES.join()} --at sections --legible --audit`, (r) => shot(r) && !r.reducedMotion && r.legible && r.audit && all(r) && `w${size}` in (r.problems ?? {}), (r) => r.problems[`w${size}`]);
for (const p of address ? ['phone', 'desktop'] : []) check(`perf-${p}`, `what it costs a visitor on a ${p}`, `perf.mjs --profiles ${p}`, (r) => r.check === 'perf' && p in r.problems, (r) => r.problems[p]);

const again = read('readers/again.md') !== null && verdict('again', looks.at(-1)), outside = verdict('outside', again ? looks.at(-2) ?? looks.at(-1) : looks.at(-1));
const own = !outside.text && read('readers/own.md') !== null && verdict('own', looks.at(-1)), told = again || own || outside, fixes = read('fixes.md');
if (!outside.text && !own) owes(5, 'outside', 'readers/outside.md: no outside reader has seen the finished page (look.mjs --bar ...). Where none can be started: readers/own.md (critique.md, "The review")');
else if (!(told.score >= 0) || !told.story) owes(5, 'outside', `readers/${again ? 'again' : own ? 'own' : 'outside'}.md: the answer has no "Score:" and "Story:" line. Ask the same reader for them`);
else if (!looks.length) owes(5, 'outside', 'readers/: there is an answer, and look.mjs never made the pictures of the whole page for it');
else if (told.of < 3) owes(5, 'pairs', `the review was made with ${told.of} pair(s) beside the best pages, and three are needed (look.mjs --bar)`);
if (!read('readers/insider.md')) owes(5, 'insider', 'readers/insider.md: nobody of the trade has checked it (look.mjs --insider)');
if (outside.text && !fixes) owes(5, 'fixes', 'fixes.md: what the readers found is on no list');
const items = (fixes ?? '').match(/^\s*[-*] \[.\].*$/gm) ?? [], unstruck = items.filter((l) => /\[ \]/.test(l)), unnamed = items.filter((l) => !/^\s*[-*] \[.\]\s*\W*(cut|replace|repair|ask|leave)\b/i.test(l));
if (unstruck.length) owes(5, 'fixes', `fixes.md: ${unstruck.length} line(s) are not struck off, the first: ${unstruck[0].trim().slice(6, 90)}`);
if (unnamed.length) owes(5, 'fixes', `fixes.md: ${unnamed.length} line(s) do not begin with cut, replace, repair, ask or leave, the first: ${unnamed[0].trim().slice(6, 90)}`);
const redone = items.some((l) => /^\s*[-*] \[x\]\s*\W*replace\b/i.test(l));
if (outside.text && outside.story && (redone || !outside.passed) && !again) owes(5, 'again', `readers/again.md: ${outside.passed ? 'main things were replaced' : `the first answer was ${outside.score} of 10, story ${outside.story}, ${outside.won} of ${outside.of} pairs`}, and nobody new has looked since (critique.md, "The second look")`);

const NAMES = ['', 'Research', 'Identity', 'Opening', 'Page', 'Review'];
console.log(`depthsmith: ${project}\n`);
for (let s = 1; s <= upTo; s++) {
  console.log(`${s} ${NAMES[s].padEnd(9)} ${owed[s].length ? `owes ${owed[s].length}` : spared[s] ? `done, but for ${spared[s]} thing(s) waived` : 'done'}`);
  for (const text of owed[s]) console.log(`    - ${text}`);
}
if (used.size) console.log(`\nWaived, and to be said to the user:\n${[...used].map((k) => `    - ${k}: ${waived.get(k)}`).join('\n')}`);
const strange = [...waived.keys()].filter((k) => !used.has(k));
if (upTo === 5 && strange.length) console.log(`\nIn waived.md, and nothing this script asks for: ${strange.join(', ')}. Say it to the user yourself.`);
const left = owed.slice(1, upTo + 1).flat().length, independent = Boolean(told.text) && !own, finished = independent && told.passed;
const heard = `${told.score} of 10, says of the story: ${told.story}, and prefers it in ${told.won} of ${told.of} pairs beside the best pages`;
if (left) console.log(`\nNOT FINISHED. ${left} thing(s) are owed. Do them, or waive them with a reason; do not tell the user that ${upTo === 5 ? 'the page' : `step ${upTo}`} is done.`);
else if (upTo < 5) console.log(`\nStep ${upTo} is done.`);
else if (finished) console.log(`\nFINISHED. An independent reader gives it ${heard}.`);
else if (independent) console.log(`\nCHECKED, AND UNDER THE BAR. An independent reader gives it ${heard}. The bar is ${SCORE}, a story that holds for ${HOLDS * 100}% of the way, and ${WON} pair. Tell the user this first, with what you would replace.`);
else console.log(`\nCHECKED BY ITS MAKER ALONE. ${own ? `Its maker gives it ${heard}.` : 'It has no score.'} No independent reader has seen it: tell the user this first.`);
process.exitCode = left ? 3 : upTo === 5 && !finished ? 4 : 0;
