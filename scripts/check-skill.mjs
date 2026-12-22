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
// Prints each problem and exits with 1 if there is one.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
for (const file of sources) {
  const run = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: read(file).replace(/^#!.*/, ''), encoding: 'utf8' });
  if (run.status !== 0) problems.push(`${file}: ${run.stderr.split('\n').find((l) => /Error/.test(l)) ?? run.stderr.trim()}`);
}

for (const p of problems) console.log(`- ${p}`);
console.log(problems.length ? `\n${problems.length} problem(s).` : `Skill is sound: frontmatter, ${documents.length} documents, ${sources.length} sources.`);
process.exit(problems.length ? 1 : 0);
