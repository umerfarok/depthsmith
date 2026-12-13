#!/usr/bin/env node
// depthsmith outline: a map of a long page or module with line numbers, so you read and change only the part you
// need instead of the whole file (SKILL.md, "Spend tokens on the page").
// Usage: node outline.mjs <file> [more files]
//   .html          the head, every <style> and <script> block with its groups, and the body's landmarks and
//                  sections (tag, id, first class and first heading), nested.
//   .css           comment headers at the top level, and @media, @supports, @container and @layer blocks.
//   .js .mjs .ts   imports, and every top-level function, class, constant and statement block, with comment
//                  headers that start a paragraph.
// Head each group of rules and each part of a script with a one-line comment: the outline lists them.
import { readFileSync } from 'node:fs';
import { extname, basename } from 'node:path';

const files = process.argv.slice(2);
if (!files.length) { console.error('Usage: node outline.mjs <file.html|.css|.js> [more files]'); process.exit(1); }

const range = (a, b) => `${String(a).padStart(5)}-${String(b).padEnd(5)}`;
// A comment line as a header: its markers and any rule of dashes or equals signs off.
const header = (t) => t.replace(/^\/[/*]+|\*+\/$/g, '').replace(/^[\s\-=#*~]+|[\s\-=#*~]+$/g, '');
const clip = (s, n = 70) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 3) + '...' : s; };

// CSS: comment headers and at-rule blocks at the outer level of a block of lines.
function cssOutline(lines, first, pad) {
  const out = [];
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length);
  const base = indents.length ? Math.min(...indents) : 0;
  let depth = 0;
  let open = null; // the at-rule block being measured
  lines.forEach((line, i) => {
    const n = first + i;
    const t = line.trim();
    const indent = line.match(/^\s*/)[0].length;
    if (depth === 0 && indent <= base + 2 && t.startsWith('/*')) out.push(`${pad}${String(n).padStart(5)}        ${clip(header(t))}`);
    if (depth === 0 && /^@(media|supports|container|layer)\b/.test(t) && t.includes('{')) open = { start: n, label: clip(t.replace(/\s*\{.*$/, ''), 60) };
    const code = line.replace(/\/\*.*?\*\//g, '').replace(/"[^"]*"|'[^']*'/g, '');
    for (const ch of code) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0 && open) { out.push(`${pad}${range(open.start, n)}  ${open.label}`); open = null; }
      }
    }
  });
  return out;
}

// JavaScript: every statement that starts at the block's outer indentation.
function jsOutline(lines, first, pad) {
  const out = [];
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length);
  const base = indents.length ? Math.min(...indents) : 0;
  const starts = [];
  let prev = '';
  lines.forEach((line, i) => {
    const t = line.trim();
    const indent = line.match(/^\s*/)[0].length;
    const continues = /[,([{=+\-*/?:&|]$|=>$/.test(prev) && !prev.startsWith('//');
    if (t && indent === base && !/^[})\].]/.test(t) && !continues) {
      const isComment = t.startsWith('//') || t.startsWith('/*');
      if (!isComment || !lines[i - 1]?.trim()) starts.push({ i, t, isComment });
    }
    if (t && !t.startsWith('//')) prev = t.replace(/\s*\/\/.*$/, '');
  });
  const end = (k) => {
    let e = (k + 1 < starts.length ? starts[k + 1].i : lines.length) - 1;
    while (e > starts[k].i && !lines[e].trim()) e--;
    return e;
  };
  const imports = starts.filter((s) => /^import\b/.test(s.t));
  if (imports.length) out.push(`${pad}${range(first + imports[0].i, first + imports.at(-1).i)}  imports (${imports.length})`);
  let shortConsts = [];
  const flush = () => {
    if (!shortConsts.length) return;
    out.push(`${pad}${range(first + shortConsts[0].from, first + shortConsts.at(-1).to)}  ${clip(shortConsts.map((c) => c.name).join(', '), 90)}`);
    shortConsts = [];
  };
  starts.forEach((s, k) => {
    if (/^import\b/.test(s.t)) return;
    const e = end(k);
    if (s.isComment) { flush(); out.push(`${pad}${String(first + s.i).padStart(5)}        ${clip(header(s.t))}`); return; }
    let m;
    let label;
    if ((m = s.t.match(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)/))) label = `function ${m[1]}()`;
    else if ((m = s.t.match(/^(?:export\s+)?(?:default\s+)?class\s+([\w$]+)/))) label = `class ${m[1]}`;
    else if ((m = s.t.match(/^(?:export\s+)?(?:const|let|var)\s+(\{[^}]*\}|\[[^\]]*\]|[\w$]+)\s*=\s*(.*)$/))) {
      const fn = /^(async\s+)?(\(|[\w$]+\s*=>|function)/.test(m[2]);
      const name = clip(m[1], 50) + (fn ? '()' : '');
      if (e - s.i < 3) { shortConsts.push({ name, from: s.i, to: e }); return; }
      label = name;
    } else if (e - s.i >= 4) label = clip(s.t.replace(/\{\s*$/, '{...'), 70);
    else return;
    flush();
    out.push(`${pad}${range(first + s.i, first + e)}  ${label}`);
  });
  flush();
  return out;
}

// HTML: head, style and script blocks, and the body's landmarks and sections.
function htmlOutline(text) {
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  const lineOf = (index) => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= index) lo = mid; else hi = mid - 1; } return lo + 1; };
  const allLines = text.split('\n');
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const LANDMARK = new Set(['head', 'header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'dialog', 'form', 'template']);
  const items = [];
  const stack = [];
  const tag = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let m;
  while ((m = tag.exec(text))) {
    if (m[0].startsWith('<!--')) continue;
    const [whole, closing, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    const at = lineOf(m.index);
    if (!closing && (name === 'script' || name === 'style')) {
      const close = text.indexOf(`</${name}>`, tag.lastIndex);
      const endIndex = close < 0 ? text.length : close;
      const startLine = lineOf(tag.lastIndex);
      const endLine = lineOf(endIndex);
      const type = attrs.match(/type="([^"]+)"/)?.[1];
      items.push({ start: at, end: lineOf(endIndex), depth: stack.filter((s) => s.item).length, label: `<${name}${type ? ` type="${type}"` : ''}>`, block: { kind: name === 'style' ? 'css' : type && !/module|javascript/.test(type) ? null : 'js', from: startLine, to: endLine } });
      tag.lastIndex = close < 0 ? text.length : close + name.length + 3;
      continue;
    }
    if (closing) {
      const k = stack.map((s) => s.name).lastIndexOf(name);
      if (k < 0) continue;
      for (const s of stack.splice(k)) if (s.item) s.item.end = lineOf(m.index + whole.length - 1);
      continue;
    }
    const heading = /^h[1-6]$/.test(name);
    if (heading) {
      const close = text.indexOf(`</${name}>`, tag.lastIndex);
      const words = clip(text.slice(tag.lastIndex, close).replace(/<[^>]+>/g, ' '), 50);
      for (const s of stack) if (s.item && !s.item.heading) s.item.heading = words;
    }
    if (VOID.has(name) || whole.endsWith('/>')) continue;
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const cls = attrs.match(/\bclass="([^"]+)"/)?.[1]?.split(/\s+/)[0];
    const entry = { name };
    if (LANDMARK.has(name) || id) {
      entry.item = { start: at, end: at, depth: stack.filter((s) => s.item).length, label: `${name}${cls ? '.' + cls : ''}${id ? '#' + id : ''}`, landmark: LANDMARK.has(name) };
      items.push(entry.item);
    }
    stack.push(entry);
  }
  const out = [];
  for (const it of items.sort((a, b) => a.start - b.start)) {
    // An element with only an id earns a line when it holds a part of the page, not a single control.
    if (!it.block && !it.landmark && it.end - it.start < 8) continue;
    const pad = '  '.repeat(it.depth);
    out.push(`${range(it.start, it.end)}${pad}${it.label}${it.heading ? `  "${it.heading}"` : ''}`);
    if (it.block?.kind) {
      const lines = allLines.slice(it.block.from - 1, it.block.to);
      out.push(...(it.block.kind === 'css' ? cssOutline : jsOutline)(lines, it.block.from, pad + '    '));
    }
  }
  return out;
}

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const ext = extname(file).toLowerCase();
  console.log(`${basename(file)}  ${lines.length} lines`);
  const out = ext === '.html' || ext === '.htm' ? htmlOutline(text)
    : ['.css', '.scss', '.less'].includes(ext) ? cssOutline(lines, 1, '')
    : ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'].includes(ext) ? jsOutline(lines, 1, '')
    : (() => { throw new Error(`outline.mjs reads .html, .css and .js files, not ${ext}`); })();
  console.log(out.join('\n'));
  if (files.length > 1) console.log();
}
