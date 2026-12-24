#!/usr/bin/env node
// depthsmith self-check, for work on the skill itself: run it before every commit. Installs nothing.
//
// Usage: node scripts/check-skill.mjs
//
// 1. SKILL.md's frontmatter is YAML an agent can read: a strict subset (key: value, or key: >- with one indent), a name
//    that matches the folder rules, and a description of at most 1024 characters. A description whose lines are indented
//    differently is a YAML error, and an agent then loads the skill without it.
// 2. Every file named in backticks in the guides, templates and README exists, and every guide is reachable from SKILL.md.
// 3. Every script and block parses.
// 4. The two scripts a run is held to hold: content-diff.mjs finds a swapped limit and a lost "not" and lets a rephrasing pass, and
//    done.mjs calls a whole run finished, and no run finished that has a hole. Every case is a mistake somebody has made.
// Prints each problem and exits with 1 if there is one.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const list = (dir, ext) => readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)).map((f) => `${dir}/${f}`);
const problems = [];

// 1. Frontmatter
const skill = read('SKILL.md');
const front = skill.match(/^---\n([\s\S]*?)\n---\n/);
if (!front) problems.push('SKILL.md: no frontmatter between --- lines');
else {
  const fields = {};
  let key = null;
  let indent = null;
  for (const line of front[1].split('\n')) {
    const field = line.match(/^([a-z][\w-]*):\s*(.*)$/);
    if (field) {
      key = field[1];
      indent = null;
      const folded = field[2] === '>-';
      if (!folded && /: |\s#/.test(field[2]) && !/^(["']).*\1$/.test(field[2])) problems.push(`SKILL.md: ${key} needs quotes: it holds ": " or " #"`);
      fields[key] = { folded, text: folded ? [] : [field[2]] };
      continue;
    }
    const spaces = line.match(/^ */)[0].length;
    if (!key || !fields[key].folded || !spaces) { problems.push(`SKILL.md: frontmatter line is neither a field nor part of one: "${line}"`); continue; }
    indent ??= spaces;
    if (spaces !== indent) problems.push(`SKILL.md: ${key} is indented by ${indent} spaces and then by ${spaces}: "${line.trim().slice(0, 40)}..."`);
    fields[key].text.push(line.trim());
  }
  const name = fields.name?.text.join(' ') ?? '';
  const description = fields.description?.text.join(' ') ?? '';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) problems.push(`SKILL.md: name "${name}" must be lower case words joined by hyphens, at most 64 characters`);
  if (!description) problems.push('SKILL.md: no description');
  if (description.length > 1024) problems.push(`SKILL.md: description is ${description.length} characters; the limit is 1024`);
}

// 2. Files the documents name. A bare name is looked for where the guides mean it: beside them, or in the skill's folders.
const folders = ['', 'references', 'scripts', 'templates', 'templates/blocks', 'examples', 'docs'];
const known = new Set(folders.flatMap((d) => readdirSync(join(root, d), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name)));
const documents = ['SKILL.md', 'README.md', 'AGENTS.md', ...list('references', '.md'), ...list('templates', '.md')];
for (const doc of documents) {
  const text = read(doc);
  for (const [, path] of text.matchAll(/`(?:<skill>\/)?((?:references|scripts|templates|examples|docs)\/[\w./-]+)`/g)) {
    if (!existsSync(join(root, path))) problems.push(`${doc}: names ${path}, which does not exist`);
  }
  for (const [, path] of text.matchAll(/`blocks\/([\w.-]+)`/g)) if (!existsSync(join(root, 'templates/blocks', path))) problems.push(`${doc}: names blocks/${path}, which does not exist`);
  for (const [, path] of text.matchAll(/\]\((?!https?:|#)([^)]+)\)/g)) if (!existsSync(join(root, path))) problems.push(`${doc}: links to ${path}, which does not exist`);
}
// A guide named on its own, `palette.md`, must be a guide, a template, or a working file the run writes.
const working = new Set([...skill.matchAll(/`([\w-]+\.md)`/g)].map((m) => m[1]).concat('history.md', 'layout.md', 'bar.md', 'concepts.md', 'product.md'));
for (const doc of list('references', '.md')) {
  for (const [, name] of read(doc).matchAll(/`([\w-]+\.md)`/g)) if (!known.has(name) && !working.has(name)) problems.push(`${doc}: names ${name}, which is no guide, template or working file`);
}
for (const guide of list('references', '.md')) if (!skill.includes(guide.split('/')[1])) problems.push(`${guide}: SKILL.md never points to it`);
for (const block of list('templates/blocks', '.js')) {
  const name = block.split('/').at(-1).replace('.js', '');
  if (!new RegExp(`\\b${name}\\b`, 'i').test(skill)) problems.push(`${block}: SKILL.md's table of blocks leaves it out`);
}

// 3. Syntax. Blocks are browser modules without a package.json beside them, so they are checked as modules from stdin.
const sources = [...list('scripts', '.mjs'), ...list('scripts', '.js'), ...list('templates/blocks', '.js')];
const parse = (file) => new Promise((done) => {
  const child = spawn(process.execPath, ['--input-type=module', '--check']);
  let said = '';
  child.stderr.on('data', (d) => { said += d; });
  child.on('close', (status) => done(status ? `${file}: ${said.split('\n').find((l) => /Error/.test(l)) ?? said.trim()}` : null));
  child.stdin.end(read(file).replace(/^#!.*/, ''));
});
problems.push(...(await Promise.all(sources.map(parse))).filter(Boolean));

// 4. The guards themselves
const bench = mkdtempSync(join(tmpdir(), 'depthsmith-check-'));
const node = (cwd, script, ...rest) => spawnSync(process.execPath, [join(root, 'scripts', script), ...rest], { cwd, encoding: 'utf8' });
try {
  const page = (blocks, places, more) => JSON.stringify({ url: 'http://a.test/', title: '', description: '', words: 9, headings: [], links: [], numbers: [], blocks, places, ...more });
  const plans = ['Starter holds 5 boats for ten pounds a month', 'We do not sell your logbook to anyone'], stand = [{ text: '5 boats', under: 'Starter' }, { text: '50 boats', under: 'Harbour' }];
  writeFileSync(join(bench, 'old.json'), page(plans, stand));
  for (const [what, want, blocks, places] of [
    ['the same page', 0, plans, stand],
    ['a rephrasing', 0, ['For ten pounds a month, Starter holds 5 boats', 'We never sell your logbook to anyone'], stand],
    ['another number in a sentence', 3, ['Starter holds 50 boats for ten pounds a month', plans[1]], stand],
    ['a lost "not"', 3, [plans[0], 'We sell your logbook to anyone'], stand],
    ['a limit under another plan', 3, plans, [{ text: '5 boats', under: 'Harbour' }, { text: '50 boats', under: 'Starter' }]],
  ]) {
    writeFileSync(join(bench, 'new.json'), page(blocks, places));
    const { status } = node(bench, 'content-diff.mjs', 'old.json', 'new.json');
    if (status !== want) problems.push(`content-diff.mjs: ${what} exits ${status}, not ${want}`);
  }
  const links = [{ text: 'See the report', href: 'http://a.test/#report' }, { text: 'Terms', href: 'http://a.test/terms' }];
  writeFileSync(join(bench, 'old.json'), page(plans, stand, { links }));
  for (const [what, want, more] of [
    ['a place that is still on the page', 0, { links: [links[1]], anchors: ['report'] }],
    ['a place that is gone', 2, { links: [links[1]], anchors: ['plans'] }],
    ['a page nobody links to any more', 2, { links: [links[0]] }],
  ]) {
    writeFileSync(join(bench, 'new.json'), page(plans, stand, more));
    const { status } = node(bench, 'content-diff.mjs', 'old.json', 'new.json');
    if (status !== want) problems.push(`content-diff.mjs: ${what} exits ${status}, not ${want}`);
  }
  writeFileSync(join(bench, 'new.json'), page(plans, [{ text: '5 boats', under: 'Harbour' }, { text: '50 boats', under: 'Starter' }]));
  const printed = node(bench, 'content-diff.mjs', 'old.json', 'new.json').stdout.split('\n').filter((l) => l.startsWith('  - ')).join('\n');
  writeFileSync(join(bench, 'yes.txt'), printed);
  if (node(bench, 'content-diff.mjs', 'old.json', 'new.json', '--ignore', 'yes.txt').status) problems.push('content-diff.mjs: its own printed lines, given back to --ignore, are not taken');

  const run = join(bench, 'project/.depthsmith'), put = (name, text) => { mkdirSync(dirname(join(run, name)), { recursive: true }); writeFileSync(join(run, name), text); };
  const long = 'What this product is, who buys it and why, written down from its sources, with the page of each.';
  for (const name of ['content.md', 'trade.md', 'brief.md', 'bar.md', 'brand.md', 'palette.css']) put(name, long);
  for (let i = 0; i < 6; i++) put(`bar/site-${i}/w1440-p000.png`, '');
  put('state.md', '- **Page:** `page` and its styles\n- **Address:** `http://127.0.0.1:4477/`\n');
  put('concepts.md', '## A. The sail  (chosen)\nBet: a\nThread: the torn sail comes in, is stitched, and goes out to sea again\n\n## B. x\nBet: b\n\n## C. y\nBet: c\n');
  put('layout.md', `${long}\n\n| Part | Comes in | Changes | The product does | Now they know | Goes on as |\n| --- | --- | --- | --- | --- | --- |\n| #top | a torn sail | it is measured | the quote | the price | the measured sail |\n| #loft | the measured sail | it is stitched | the work | who does it | the stitched sail |\n| #price | the stitched sail | it is weighed | the plans | what it costs | the sail on the boat |\n\n| Part | Its one thing | Pattern and ground | Shot | Picture | Move |\n| --- | --- | --- | --- | --- | --- |\n${['#top', '#loft', '#price'].map((id) => `| ${id} | a sail | split, paper | close | a film | none |\n`).join('')}`);
  put('history.md', '2026-12-24 · Sailmaker · The sail\n');
  put('fixes.md', '- [x] repair, 04: a seam is cut off ==> crop it lower\n- [?] ask, 07: a photograph of the loft\n');
  for (const [name, text] of [['concepts', 'Order: A, C, B'], ['first', long], ['plan', 'Story: whole'], ['insider-plan', long], ['outside', 'Story: breaks at 21\nWeakest: 03 7\nPairs: B, B, A\nScore: 7.5'], ['insider', long]]) put(`readers/${name}.md`, text);
  mkdirSync(join(bench, 'project/page')); writeFileSync(join(bench, 'project/page/index.html'), '');
  const hour = new Date(Date.now() - 36e5); utimesSync(join(bench, 'project/page/index.html'), hour, hour);
  // What the checks leave behind on a page that passes them all.
  const both = { w1440: 0, w375: 0 }, ours = ['A', 'B', 'A'], full = {
    words: { check: 'shoot', sections: true, stops: 9, legible: true, audit: true, problems: both },
    walk: { check: 'shoot', walk: true, stops: 0, problems: both, thread: { w1440: 80, w375: 72 } },
    calm: { check: 'shoot', sections: true, stops: 9, reducedMotion: true, legible: true, problems: both },
    phones: { check: 'shoot', sections: true, stops: 9, legible: true, audit: true, problems: { w360: 0, w430x932: 0, w375x667: 0 } },
    lost: { check: 'content', width: 1440, problems: 0 }, lost375: { check: 'content', width: 375, problems: 0 }, perf: { check: 'perf', problems: { phone: 0, desktop: 0 } },
    grey: { check: 'look', retell: true, pictures: 26, ours: [] }, look: { check: 'look', pictures: 26, ours },
  };
  const receipts = (changes = {}, ...later) => [...Object.values({ ...full, ...changes }), ...later].filter(Boolean).map((r) => JSON.stringify({ url: 'http://127.0.0.1:4477/#top', at: new Date().toISOString(), ...r })).join('\n');
  put('receipts.jsonl', receipts());
  const verdict = (what, want) => {
    const { status, stdout, stderr } = node(join(bench, 'project'), 'done.mjs');
    if (status !== want) problems.push(`done.mjs: ${what} exits ${status}, not ${want}: ${(stdout + stderr).trim().split('\n').filter((l) => /^    - /.test(l)).join(' ') || (stderr || stdout).trim().slice(-300)}`);
  };
  const whole = (name) => readFileSync(join(run, name), 'utf8'), OUTSIDE = whole('readers/outside.md'), BOARD = whole('layout.md'), IDEAS = whole('concepts.md');
  // Each run differs from the whole one in this alone: [what it is, how done.mjs has to end, { file: its text, or null for none }]
  for (const [what, want, files] of [
    ['a whole run', 0, {}],
    ['a page in .depthsmith, as the form names it', 0, { 'state.md': '- **Page:** `.depthsmith/example.html` and its files\n- **Address:** `http://127.0.0.1:4477/`', 'example.html': '' }],
    ['a review board written last', 0, { 'state.md': '- **Page:** `.depthsmith/example.html`\n- **Address:** http://127.0.0.1:4477/', 'example.html': '', 'sheet.html': 'written last' }],
    ['a figure that looks like an open field', 0, { 'trade.md': `${long} Moisture < 14 %, never > 16 %.` }],
    ['an answer in bold, with a heading of the same name before it', 0, { 'readers/outside.md': `**Story:** a sail goes through it\n\n**Pairs:** see above\n\n**Story**: Whole.\n**Pairs**: A, A, A\n**Score:** 7.5.` }],
    ['a page whose address has a place in it', 0, { 'receipts.jsonl': receipts({}, { ...full.words, url: 'http://127.0.0.1:4477/kit.html', problems: { w1440: 9, w375: 9 } }) }],
    ['a trade test after the walk', 0, { 'receipts.jsonl': receipts({}, { ...full.walk, noWords: true, problems: { w1440: 3, w375: 3 }, thread: {} }) }],
    ['a run whose story breaks off between two parts', 3, { 'layout.md': BOARD.replace('| #price | the stitched sail |', '| #price | three cards |') }],
    ['two parts joined by one word', 3, { 'layout.md': BOARD.replace('| who does it | the stitched sail |', '| who does it | the stitched sail, its seams marked in red |').replace('| #price | the stitched sail |', '| #price | a sail printed on three cards |') }],
    ['a plan with a part that has no form', 3, { 'layout.md': BOARD.replace('| #loft | a sail | split, paper | close | a film | none |', '| #loft | a sail | | | | |') }],
    ['a plan nobody could retell', 3, { 'readers/plan.md': 'Story: breaks at 05' }],
    ['a concept without a thread', 3, { 'concepts.md': IDEAS.replace(/^Thread:.*$/m, 'Thread: <the one thing that goes through the whole page: how it comes in, how it leaves>') }],
    ['a history of other pages only', 3, { 'history.md': '2020-01-01 · Baker · The loaf\n' }],
    ['words measured on the first screen only', 3, { 'receipts.jsonl': receipts({ words: { ...full.words, sections: false, stops: 1 } }) }],
    ['a page measured on a busy computer', 3, { 'receipts.jsonl': receipts({ perf: { check: 'perf', busy: 82, problems: { phone: 2, desktop: 0 } } }) }],
    ['a phone that failed before a desktop that passed', 3, { 'receipts.jsonl': receipts({ perf: { check: 'perf', problems: { phone: 4 } } }, { check: 'perf', problems: { desktop: 0 } }) }],
    ['a walk down one screen size only', 3, { 'receipts.jsonl': receipts({ walk: { ...full.walk, problems: { w375: 0 }, thread: { w375: 90 } } }) }],
    ['a thread that is gone after the opening', 3, { 'receipts.jsonl': receipts({ walk: { ...full.walk, thread: { w1440: 25, w375: 80 } } }) }],
    ['words that run into the picture on a narrow phone', 3, { 'receipts.jsonl': receipts({ phones: { ...full.phones, problems: { ...full.phones.problems, w360: 2 } } }) }],
    ['a narrow phone whose width nobody measured', 3, { 'receipts.jsonl': receipts({ phones: { ...full.phones, audit: false } }) }],
    ['something lost on the phone', 3, { 'receipts.jsonl': receipts({ lost375: { ...full.lost375, problems: 2 } }) }],
    ['checks that are older than the page', 3, { 'receipts.jsonl': receipts().replaceAll(/"at":"[^"]+"/g, '"at":"2020-01-01T00:00:00Z"') }],
    ['a review without pairs', 3, { 'receipts.jsonl': receipts({ look: { ...full.look, ours: [] } }) }],
    ['a list with an open line', 3, { 'fixes.md': '- [ ] repair, 04: a seam is cut off ==> crop it lower' }],
    ['a list that does not say what kind', 3, { 'fixes.md': '- [x] 04: a fake boat ==> a photograph takes its place' }],
    ['a picture replaced that nobody new has seen', 3, { 'fixes.md': '- [x] replace, 04: a fake boat ==> a photograph' }],
    ['a score of 6 that nobody looked at again', 3, { 'readers/outside.md': OUTSIDE.replace('7.5', '6') }],
    ['a story that breaks after the opening', 3, { 'readers/outside.md': OUTSIDE.replace('21', '04') }],
    ['a page that loses beside every one of the best', 3, { 'readers/outside.md': OUTSIDE.replace('B, B, A', 'B, A, B') }],
    ['a page without an insider', 3, { 'readers/insider.md': null }],
    ['a waiver with its reason', 0, { 'readers/insider.md': null, 'waived.md': '- insider: nobody of the trade could be asked' }],
    ['a second look that is under the bar', 4, { 'readers/outside.md': OUTSIDE.replace('7.5', '5'), 'readers/again.md': OUTSIDE.replace('7.5', '6') }],
    ['a second look that is over it', 0, { 'readers/outside.md': OUTSIDE.replace('7.5', '5'), 'readers/again.md': OUTSIDE }],
    ['a page only its maker has judged', 4, { 'readers/outside.md': null, 'readers/own.md': OUTSIDE, 'fixes.md': null }],
  ]) {
    const was = Object.fromEntries(Object.keys(files).map((name) => [name, existsSync(join(run, name)) ? whole(name) : null]));
    const lay = (set) => { for (const [name, text] of Object.entries(set)) if (text === null) rmSync(join(run, name), { force: true }); else put(name, text); };
    lay(files);
    if (files['example.html'] !== undefined) for (const f of readdirSync(run)) if (/\.(html|css)$/.test(f) && f !== 'sheet.html') utimesSync(join(run, f), hour, hour);
    verdict(what, want);
    lay(was);
  }
} finally {
  rmSync(bench, { recursive: true, force: true });
}

for (const p of problems) console.log(`- ${p}`);
console.log(problems.length ? `\n${problems.length} problem(s).` : `Skill is sound: frontmatter, ${documents.length} documents, ${sources.length} sources, and its guards hold.`);
process.exit(problems.length ? 1 : 0);
