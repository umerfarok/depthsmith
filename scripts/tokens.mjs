#!/usr/bin/env node
// depthsmith product theme: what the product's own interface is made of, read from its source, so the page's
// palette and its product frames start from the product (references/palette.md, references/craft.md "The
// product kit"). One run replaces opening dozens of files. It reports:
//   - the stack: Tailwind version, component primitives, icon set, motion libraries, font packages;
//   - theme variables (CSS custom properties, Tailwind @theme) by selector, so light, dark and named themes sit
//     side by side, each resolved to hex;
//   - colours in use, ranked by count: surfaces (bg), text, lines (border, ring, divide, outline), other
//     (gradients, fill, stroke), dark variants, plain CSS colours by property, and literals in code;
//   - type (families, sizes, weights), shape (radii, shadows) and motion (durations, easings) in use;
//   - files that look like theme or template definitions, to read next.
// Tailwind's defaults are read from the installed package (theme.css in v4, colors.js and defaultTheme.js in v3),
// never from memory. Without it, class names are listed without values; --tailwind <dir> points at a checkout
// where the package is installed.
// Usage: node tokens.mjs <product source dir> [more dirs] [--tailwind <dir>] [--top 8] [--out product.md]
//                        [--json product.json]
// With --out the report goes to that file and only a summary is printed.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const VALUE_FLAGS = ['--tailwind', '--top', '--out', '--json'];
const flag = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const roots = args.filter((a, i) => !a.startsWith('--') && !VALUE_FLAGS.includes(args[i - 1])).map((p) => resolve(p));
if (!roots.length) {
  console.error('Usage: node tokens.mjs <product source dir> [more dirs] [--tailwind <dir>] [--top 8] [--out product.md] [--json product.json]');
  process.exit(1);
}
for (const r of roots) if (!existsSync(r) || !statSync(r).isDirectory()) { console.error(`Not a folder: ${r}`); process.exit(1); }
const TOP = Number(flag('top') ?? 8);
const show = (p) => relative(process.cwd(), p).split(sep).join('/') || '.';
const read = (p) => readFileSync(p, 'utf8');
const notes = [];

// ---------- files ----------
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', 'vendor', 'storybook-static', '__tests__', '__mocks__']);
const CODE = new Set(['.tsx', '.jsx', '.ts', '.js', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.html', '.mdx']);
const STYLE = new Set(['.css', '.scss', '.less', '.pcss', '.postcss']);
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    let s;
    try { s = statSync(path); } catch { continue; }
    if (s.isDirectory()) { walk(path); continue; }
    if (s.size > 1_000_000 || /\.(test|spec|d)\.[jt]sx?$|\.min\.(js|css)$|^package(-lock)?\.json$/.test(name)) continue;
    const ext = extname(name).toLowerCase();
    if (CODE.has(ext) || STYLE.has(ext) || ext === '.json') files.push({ path, ext, text: read(path) });
  }
};
for (const r of roots) walk(r);
if (!files.length) { console.error(`Nothing to read in ${roots.join(', ')}: no code, styles or JSON there. Give the folder with the product's source.`); process.exit(1); }
const code = files.filter((f) => CODE.has(f.ext));
const styles = files.filter((f) => STYLE.has(f.ext));
// CSS inside components (Vue, Svelte, Astro, HTML) is parsed with the style files.
const cssSources = [
  ...styles.map((f) => ({ path: f.path, css: f.text })),
  ...code.filter((f) => /\.(vue|svelte|astro|html)$/.test(f.ext))
    .flatMap((f) => [...f.text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ path: f.path, css: m[1] }))),
];

// The project's package.json files, from each source folder up to the repository root.
const upFrom = (start, test) => {
  const found = [];
  for (let dir = start; ; dir = dirname(dir)) {
    const hit = test(dir);
    if (hit) found.push(hit);
    if (existsSync(join(dir, '.git')) || dirname(dir) === dir) return found;
  }
};
const packages = [...new Set(roots.flatMap((r) => upFrom(r, (d) => (existsSync(join(d, 'package.json')) ? join(d, 'package.json') : null))))];
const deps = {};
for (const p of packages) {
  const j = JSON.parse(read(p));
  Object.assign(deps, j.devDependencies, j.dependencies);
}

// ---------- CSS declarations ----------
// Comments out, then walk the braces: every declaration with the chain of selectors and at-rules it sits in.
function cssDecls(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const stack = [];
  let buf = '';
  let depth = 0;
  const decl = (b) => {
    const m = b.trim().match(/^(--[\w-]+|\$[\w-]+|@[\w-]+|[a-z-]+)\s*:\s*([\s\S]+)$/i);
    if (m) out.push({ name: m[1], value: m[2].trim().replace(/\s*!important$/, ''), scope: stack.join(' ').replace(/\s+/g, ' ').trim() });
  };
  for (const ch of css) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth > 0) { buf += ch; continue; }
    if (ch === '{') { stack.push(buf.trim()); buf = ''; }
    else if (ch === '}') { decl(buf); buf = ''; stack.pop(); }
    else if (ch === ';') { decl(buf); buf = ''; }
    else buf += ch;
  }
  return out;
}

// ---------- colour maths ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toHex255 = (rgb) => '#' + rgb.map((c) => Math.round(clamp01(c) * 255).toString(16).padStart(2, '0')).join('');
const hslToRgb = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
};
const oklchToRgb = (L, C, H) => {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(gamma);
};
const num = (v, scale = 1) => (v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v) / scale);
// A CSS colour value to hex, or null when it is not one this script can read (color-mix, a gradient).
function toHex(value) {
  const v = value.trim().toLowerCase();
  if (v === 'white') return '#ffffff';
  if (v === 'black') return '#000000';
  let m;
  if ((m = v.match(/^#([0-9a-f]{3,8})$/))) {
    const h = m[1];
    if (h.length === 3 || h.length === 4) return '#' + [...h.slice(0, 3)].map((c) => c + c).join('');
    if (h.length === 6 || h.length === 8) return '#' + h.slice(0, 6);
    return null;
  }
  if ((m = v.match(/^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)/))) return toHex255([m[1], m[2], m[3]].map((c) => num(c, 255)));
  if ((m = v.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/))) return toHex255(hslToRgb(+m[1], m[2] / 100, m[3] / 100));
  // A bare HSL triplet, the way shadcn/ui v1 stores its variables for hsl(var(--x)).
  if ((m = v.match(/^([\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%$/))) return toHex255(hslToRgb(+m[1], m[2] / 100, m[3] / 100));
  if ((m = v.match(/^oklch\(\s*([\d.]+%?)\s+([\d.]+%?)\s+([\d.]+)(?:deg)?/))) {
    const C = m[2].endsWith('%') ? (parseFloat(m[2]) / 100) * 0.4 : +m[2];
    return toHex255(oklchToRgb(num(m[1]), C, +m[3]));
  }
  return null;
}
// OKLab chroma of a hex colour: under about 0.04 it reads as a neutral.
const chroma = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s);
};
const isColourText = (v) => /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\(|white$|black$|[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%$)/i.test(v.trim());

// ---------- Tailwind defaults ----------
const twFrom = (dir) => {
  for (const p of [join(dir, 'node_modules', 'tailwindcss'), dir]) {
    const pj = join(p, 'package.json');
    if (existsSync(pj) && JSON.parse(read(pj)).name === 'tailwindcss') return p;
  }
  return null;
};
let twDir = null;
if (flag('tailwind')) {
  twDir = upFrom(resolve(flag('tailwind')), twFrom)[0] ?? null;
  if (!twDir) { console.error(`--tailwind: no tailwindcss package in or above ${flag('tailwind')}`); process.exit(1); }
} else twDir = roots.map((r) => upFrom(r, twFrom)[0]).find(Boolean) ?? null;

const defaults = new Map();
const twDeclared = deps.tailwindcss ?? deps['@tailwindcss/vite'] ?? deps['@tailwindcss/postcss'] ?? null;
let twInstalled = null;
if (twDir) {
  twInstalled = JSON.parse(read(join(twDir, 'package.json'))).version;
  if (existsSync(join(twDir, 'theme.css'))) {
    for (const d of cssDecls(read(join(twDir, 'theme.css')))) if (d.name.startsWith('--')) defaults.set(d.name, d.value);
  } else {
    // Tailwind 3: the palette and the default theme are CommonJS modules in the package.
    const req = createRequire(join(twDir, 'package.json'));
    const colors = req(join(twDir, 'colors.js'));
    for (const key of Object.keys(colors)) {
      if (Object.getOwnPropertyDescriptor(colors, key).get) continue; // renamed families warn when read
      const v = colors[key];
      if (typeof v === 'string') defaults.set(`--color-${key}`, v);
      else for (const [shade, hex] of Object.entries(v)) defaults.set(`--color-${key}-${shade}`, hex);
    }
    const theme = req(join(twDir, 'defaultTheme.js'));
    const named = (prefix, obj, pick = (x) => x) => {
      for (const [k, v] of Object.entries(obj ?? {})) defaults.set(k === 'DEFAULT' ? prefix : `${prefix}-${k}`, String(pick(v)));
    };
    named('--radius', theme.borderRadius);
    named('--shadow', theme.boxShadow);
    named('--text', theme.fontSize, (v) => (Array.isArray(v) ? v[0] : v));
    named('--font', theme.fontFamily, (v) => (Array.isArray(v) ? v.join(', ') : v));
    named('--font-weight', theme.fontWeight);
  }
} else if (twDeclared) {
  notes.push(`Tailwind ${twDeclared} is a dependency but is not installed here, so class names show without values. Install the project's packages, or pass --tailwind <dir> where it is installed.`);
}

// ---------- the project's own variables ----------
const decls = cssSources.flatMap((s) => cssDecls(s.css).map((d) => ({ ...d, path: s.path })));
// Base scopes are the ones every screen sees: @theme, :root, html, body. Others are themes (dark, named) or a
// component's own variables.
const isBase = (scope) => !/dark|\[data-|theme-|\.theme|prefers-color-scheme/i.test(scope)
  && /(^|[\s,])(@theme|:root|:host|html|body)\b/.test(scope);
const base = new Map();
const scoped = new Map(); // scope ==> Map(name ==> value)
for (const d of decls) {
  if (!/^(--|\$|@)/.test(d.name) || d.name.startsWith('@import')) continue;
  if (isBase(d.scope)) base.set(d.name, d.value);
  else {
    if (!scoped.has(d.scope)) scoped.set(d.scope, new Map());
    scoped.get(d.scope).set(d.name, d.value);
  }
}
// Tailwind 3 keeps custom colours in its config. Load it when it is plain JavaScript.
const configs = roots.flatMap((r) => upFrom(r, (d) => ['js', 'cjs', 'mjs', 'ts'].map((x) => join(d, `tailwind.config.${x}`)).find(existsSync)));
for (const cfg of [...new Set(configs)]) {
  if (cfg.endsWith('.ts')) { notes.push(`${show(cfg)} is TypeScript and was not loaded: its custom colours show under "Names not resolved".`); continue; }
  try {
    const mod = await import(pathToFileURL(cfg).href);
    const conf = mod.default ?? mod;
    const add = (prefix, obj) => {
      for (const [k, v] of Object.entries(obj ?? {})) {
        const name = k === 'DEFAULT' ? prefix : `${prefix}-${k}`;
        if (typeof v === 'string') base.set(name, v);
        else if (v && typeof v === 'object') add(name, v);
      }
    };
    for (const colours of [conf.theme?.colors, conf.theme?.extend?.colors]) {
      if (typeof colours === 'function') notes.push(`${show(cfg)} computes its colours in a function; they were not read.`);
      else add('--color', colours);
    }
  } catch (e) {
    notes.push(`${show(cfg)} could not be loaded (${e.message.split('\n')[0]}); its custom colours show under "Names not resolved".`);
  }
}

const lookup = (name, scope) => scope?.get(name) ?? base.get(name) ?? defaults.get(name);
function resolveVars(value, scope, seen = new Set()) {
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, name, fallback) => {
    if (seen.has(name)) return m;
    const v = lookup(name, scope);
    if (v == null) return fallback ? resolveVars(fallback, scope, seen) : m;
    return resolveVars(v, scope, new Set([...seen, name]));
  }).replace(/^hsla?\(\s*([\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%)\s*\)$/i, '$1');
}
const hexOf = (value, scope) => (value == null ? null : toHex(resolveVars(value, scope)));

// ---------- counting ----------
const bump = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by);
const varUse = new Map();
for (const f of files) for (const m of f.text.matchAll(/var\(\s*(--[\w-]+)/g)) bump(varUse, m[1]);

const colourNames = new Set([...defaults.keys(), ...base.keys()].filter((k) => k.startsWith('--color-')).map((k) => k.slice(8)));
const textSizes = new Set([...defaults.keys(), ...base.keys()].filter((k) => /^--text-[\w-]+$/.test(k) && !k.includes('--', 2)).map((k) => k.slice(7)));
const fontNames = new Set([...defaults.keys(), ...base.keys()].filter((k) => /^--font-(?!weight|size|feature|variation)[\w-]+$/.test(k) && !k.slice(2).includes('--')).map((k) => k.slice(7)));
const shadowNames = new Set([...defaults.keys(), ...base.keys()].filter((k) => k.startsWith('--shadow-')).map((k) => k.slice(9)));
const FAMILY = /^(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|mauve|olive|mist|taupe)-\d{2,3}$|^(white|black)$/;
const NOT_COLOUR = /^(?:x|y|t|r|b|l|s|e|xs|sm|base|md|lg|xl|\d+xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|solid|dashed|dotted|double|hidden|none|collapse|separate|spacing|inset|offset|cover|contain|auto|fixed|local|scroll|repeat|no-repeat|round|space|gradient|linear|radial|conic|blend|origin|top|bottom|opacity|from-font|wavy|inner|transparent|current|inherit|shadow|size|position|attachment|image|reverse|px|full|screen|width|linecap|linejoin|miterlimit|dasharray|dashoffset|color|radius|align|decoration|indent|transform|rendering|anchor|overflow|style|underline|orientation)(?:-|$)/;

const kinds = { surface: new Map(), text: new Map(), line: new Map(), other: new Map(), dark: new Map() };
const unresolved = new Map();
const colourInfo = new Map(); // key ==> { hex, via }
const KIND = (prefix) => (prefix === 'bg' ? 'surface'
  : ['text', 'placeholder', 'caret', 'decoration'].includes(prefix) ? 'text'
  : /^(border|ring|outline|divide)/.test(prefix) ? 'line' : 'other');
const UTIL = /(?<![\w-])((?:[\w-]+:)*)!?(bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|placeholder|shadow)-(\[[^\]\s"'`]+\]|\(--[\w-]+\)|[a-z][\w-]*?)(?:\/(\d{1,3}|\[[^\]\s]+\]))?!?(?![\w-])/g;

function colourOf(prefix, name) {
  if (name.startsWith('[')) {
    const raw = name.slice(1, -1).replace(/_/g, ' ');
    if (/^var\(/.test(raw) || isColourText(raw)) return { key: `[${raw}]`, hex: hexOf(raw), via: raw.startsWith('var(') ? raw : null };
    return null;
  }
  if (name.startsWith('(')) {
    const v = `var(${name.slice(1, -1)})`;
    return { key: name, hex: hexOf(v), via: v };
  }
  if (prefix === 'text' && textSizes.has(name)) return null;
  if (prefix === 'shadow' && shadowNames.has(name)) return null;
  if (colourNames.has(name) || FAMILY.test(name)) {
    const v = lookup(`--color-${name}`);
    return { key: name, hex: v == null ? null : hexOf(v), via: v && v.includes('var(') ? v : null };
  }
  if (NOT_COLOUR.test(name)) return null;
  return { key: name, unresolved: true };
}

const sizes = new Map(), weights = new Map(), families = new Map(), radii = new Map(), shadows = new Map(), motion = new Map();
const sizeRe = new RegExp(String.raw`(?<![\w-])(?:[\w-]+:)*text-(${[...textSizes].map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || 'xs|sm|base|lg|xl|[2-9]xl'}|\[[\d.]+(?:px|rem|em)\])(?:\/[\w.\[\]-]+)?(?![\w-])`, 'g');
const fontRe = new RegExp(String.raw`(?<![\w-])(?:[\w-]+:)*font-(${[...new Set(['sans', 'serif', 'mono', ...fontNames])].join('|')})(?![\w-])`, 'g');
for (const f of [...code, ...styles]) {
  const t = f.text;
  for (const m of t.matchAll(UTIL)) {
    const [, chain, prefix, name, alpha] = m;
    const c = colourOf(prefix, name);
    if (!c) continue;
    const key = alpha ? `${c.key}/${alpha}` : c.key;
    if (c.unresolved) { bump(unresolved, `${prefix}-${key}`); continue; }
    if (c.via) for (const v of c.via.matchAll(/var\(\s*(--[\w-]+)/g)) bump(varUse, v[1]);
    else bump(varUse, `--color-${c.key}`);
    colourInfo.set(key, { hex: c.hex });
    bump(kinds[/(^|:)dark:/.test(chain) ? 'dark' : KIND(prefix)], key);
  }
  for (const m of t.matchAll(sizeRe)) bump(sizes, m[1]);
  for (const m of t.matchAll(/(?<![\w-])(?:[\w-]+:)*font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![\w-])/g)) bump(weights, m[1]);
  for (const m of t.matchAll(fontRe)) bump(families, `font-${m[1]}`);
  for (const m of t.matchAll(/(?<![\w-])(?:[\w-]+:)*rounded(?:-(?:tl|tr|br|bl|ss|se|es|ee|t|r|b|l|s|e))?(?:-(none|xs|sm|md|lg|xl|[2-4]xl|full|\[[^\]\s]+\]))?(?![\w-])/g)) bump(radii, m[1] ?? '');
  for (const m of t.matchAll(/(?<![\w-])(?:[\w-]+:)*shadow(?:-(2xs|xs|sm|md|lg|xl|2xl|inner|none|\[[^\]\s]+\]))?(?![\w-])/g)) bump(shadows, m[1] ?? '');
  for (const m of t.matchAll(/(?<![\w-])(?:[\w-]+:)*(duration|ease|animate)-([\w.-]+|\[[^\]\s]+\])(?![\w-])/g)) bump(motion, `${m[1]}-${m[2]}`);
}

// Plain CSS: colours, type and shape by property, for products styled without utilities.
const cssKinds = { surface: new Map(), text: new Map(), line: new Map(), other: new Map() };
const fontDecl = new Map(), cssSizes = new Map(), cssWeights = new Map(), cssRadii = new Map(), cssShadows = new Map();
const faces = new Set();
const family = (list) => list.split(',')[0].trim().replace(/["']/g, '');
for (const d of decls) {
  if (d.name.startsWith('--') || /^[$@]/.test(d.name)) continue;
  if (d.name === 'font-family') {
    const first = family(resolveVars(d.value));
    if (/@font-face/.test(d.scope)) faces.add(first);
    else if (!first.startsWith('var(')) bump(fontDecl, first);
    continue;
  }
  if (/@font-face/.test(d.scope)) continue;
  // The shorthand: "600 14px/1.4 var(--font)".
  const font = d.name === 'font' && resolveVars(d.value).match(/^(.*?)(?<![\w.-])((?:[\d.]+(?:px|rem|em|%|vw))|(?:clamp|calc|min|max)\((?:[^()]|\([^()]*\))*\))(?:\s*\/\s*\S+)?\s+(.+)$/);
  if (font) {
    bump(cssSizes, font[2]);
    bump(cssWeights, font[1].match(/\b(\d{3}|bold)\b/)?.[1] ?? '400');
    bump(fontDecl, family(font[3]));
  }
  if (d.name === 'font-size') bump(cssSizes, resolveVars(d.value));
  if (d.name === 'font-weight') bump(cssWeights, resolveVars(d.value));
  if (/^border(-[a-z]+)*-radius$/.test(d.name)) bump(cssRadii, resolveVars(d.value));
  if (d.name === 'box-shadow' && d.value !== 'none') bump(cssShadows, resolveVars(d.value));
  const kind = /^background/.test(d.name) ? 'surface' : d.name === 'color' ? 'text'
    : /^(border|outline)/.test(d.name) ? 'line' : /shadow|fill|stroke|accent|caret|decoration/.test(d.name) ? 'other' : null;
  if (!kind) continue;
  for (const m of d.value.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)|var\(--[\w-]+\)/gi)) {
    const hex = hexOf(m[0]);
    if (hex) bump(cssKinds[kind], m[0].startsWith('var(') ? `${m[0]} ${hex}` : hex);
  }
}
// Literal colours in code: inline styles, CSS-in-JS, constants, canvas drawing.
const literals = new Map();
for (const f of code) {
  for (const m of f.text.matchAll(/(?<=["'`(:,\s])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?=["'`),;\s])|rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+[^)]*\)/g)) {
    const hex = toHex(m[0]);
    if (hex) bump(literals, hex);
  }
}

// ---------- stack ----------
const depNames = Object.keys(deps);
const componentLibs = [
  ['@radix-ui/', 'Radix UI'], ['@headlessui/', 'Headless UI'], ['@mui/material', 'MUI'], ['@chakra-ui/', 'Chakra UI'],
  ['antd', 'Ant Design'], ['@mantine/core', 'Mantine'], ['daisyui', 'daisyUI'], ['flowbite', 'Flowbite'],
  ['@heroui/', 'HeroUI'], ['@nextui-org/', 'NextUI'], ['react-aria-components', 'React Aria'], ['vuetify', 'Vuetify'],
  ['primevue', 'PrimeVue'], ['bits-ui', 'Bits UI'], ['@ark-ui/', 'Ark UI'],
].map(([p, label]) => [label, depNames.filter((d) => d === p || d.startsWith(p)).length]).filter(([, n]) => n)
  .map(([label, n]) => (n > 1 ? `${label} (${n} packages)` : label));
const shadcn = roots.flatMap((r) => upFrom(r, (d) => (existsSync(join(d, 'components.json')) ? join(d, 'components.json') : null)))[0];
if (shadcn) {
  const j = JSON.parse(read(shadcn));
  componentLibs.unshift(`shadcn/ui (${[j.style && `style ${j.style}`, j.tailwind?.baseColor && `base colour ${j.tailwind.baseColor}`].filter(Boolean).join(', ')}; ${show(shadcn)})`);
}
const primitives = new Map();
for (const f of code) {
  const dir = dirname(f.path);
  if (/^(ui|primitives)$/.test(basename(dir))) bump(primitives, dir);
}
const primitiveDirs = [...primitives].filter(([, n]) => n >= 3)
  .map(([dir]) => `${show(dir)}: ${code.filter((f) => dirname(f.path) === dir).map((f) => basename(f.path, f.ext)).sort().join(', ')}`);

const ICON_LIBS = /^(lucide-react|lucide-vue-next|lucide-svelte|@lucide\/[\w-]+|@heroicons\/react\/[\w/]+|react-icons\/\w+|@tabler\/icons-react|@phosphor-icons\/react|phosphor-react|@radix-ui\/react-icons|react-feather|@mui\/icons-material(?:\/\w+)?|@iconify\/react)$/;
const icons = new Map(); // lib ==> { files, names }
for (const f of code) {
  for (const m of f.text.matchAll(/import\s+(?:type\s+)?([\w$]+)?\s*,?\s*(?:\{([^}]*)\})?\s*from\s*["']([^"']+)["']/g)) {
    const [, def, named, from] = m;
    if (!ICON_LIBS.test(from)) continue;
    const lib = from.startsWith('@mui/icons-material') ? '@mui/icons-material' : from;
    if (!icons.has(lib)) icons.set(lib, { files: 0, names: new Map() });
    const entry = icons.get(lib);
    entry.files++;
    const names = named ? named.split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean) : [];
    if (def && from.includes('/') && lib === '@mui/icons-material') names.push(def);
    for (const n of names) bump(entry.names, n.replace(/^type\s+/, ''));
  }
}
const MOTION_LIBS = /^(framer-motion|motion|motion\/react|gsap|@react-spring\/web|lenis|@studio-freight\/lenis|@formkit\/auto-animate(?:\/\w+)?|tailwindcss-animate|tw-animate-css)$/;
const motionLibs = new Map();
for (const f of [...code, ...styles]) {
  for (const m of f.text.matchAll(/(?:from|import|@import|@plugin)\s*["']([^"']+)["']/g)) if (MOTION_LIBS.test(m[1])) bump(motionLibs, m[1]);
}
const fontPackages = depNames.filter((d) => /^@fontsource(-variable)?\/|^geist$|^@next\/font$/.test(d));
const googleFonts = new Set();
for (const f of code) {
  for (const m of f.text.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'`\s>]+)/g)) {
    for (const fam of m[1].matchAll(/family=([^:&]+)/g)) googleFonts.add(decodeURIComponent(fam[1].replace(/\+/g, ' ')));
  }
  for (const m of f.text.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']next\/font\/google["']/g)) {
    for (const n of m[1].split(',')) if (n.trim()) googleFonts.add(n.trim().split(/\s+as\s+/)[0].replace(/_/g, ' '));
  }
}

// Files that define themes or templates a customer can choose.
const themeFiles = files.filter((f) => /theme|template|palette|brand|skin|preset/i.test(relative(roots[0], f.path)))
  .map((f) => [f.path, (f.text.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(|hsla?\(|oklch\(/g) ?? []).length])
  .filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 10);

// ---------- report ----------
const ranked = (map, n = TOP) => [...map].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
const total = (map) => [...map.values()].reduce((s, n) => s + n, 0);
const lines = [];
const out = (s = '') => lines.push(s);
const cell = (s, n) => String(s).padEnd(n);
const table = (title, map, describe) => {
  if (!map.size) return;
  out(`${title}`);
  for (const [k, n] of ranked(map)) out(`  ${cell(n, 6)}${cell(k, 30)}${describe(k)}`);
  if (map.size > TOP) out(`  (${map.size - TOP} more, ${total(map) - ranked(map).reduce((s, [, n]) => s + n, 0)} uses)`);
};
const hexFor = (k) => colourInfo.get(k)?.hex ?? (twDir ? 'not resolved' : 'value needs Tailwind installed');

out(`# Product theme: ${roots.map(show).join(', ')}`);
out();
out(`${files.length} files read. Tailwind: ${twDeclared || twInstalled ? [twDeclared && `${twDeclared} declared`, twInstalled && `defaults read from ${twInstalled} in ${show(twDir)}`].filter(Boolean).join(', ') : 'not used'}.`);
for (const n of notes) out(`Note: ${n}`);
out();
out('## Stack');
if (componentLibs.length) out(`- Components: ${componentLibs.join('; ')}`);
for (const p of primitiveDirs) out(`- Primitives in ${p}`);
for (const [lib, e] of [...icons].sort((a, b) => b[1].files - a[1].files)) {
  out(`- Icons: ${lib} in ${e.files} files: ${ranked(e.names, 12).map(([n, c]) => `${n} ${c}`).join(', ')}`);
}
if (motionLibs.size) out(`- Motion libraries: ${ranked(motionLibs).map(([n, c]) => `${n} (${c} files)`).join(', ')}`);
if (fontPackages.length || googleFonts.size) out(`- Font sources: ${[...fontPackages, ...[...googleFonts].map((g) => `${g} (Google Fonts)`)].join(', ')}`);
out();

out('## Theme variables');
const colourVars = (map) => [...map].filter(([k, v]) => /^(--|\$|@)/.test(k) && (isColourText(v) || (v.includes('var(') && hexOf(v))));
const printScope = (label, entries, scope) => {
  if (!entries.length) return;
  out(label);
  const sorted = entries.sort((a, b) => (varUse.get(b[0]) ?? 0) - (varUse.get(a[0]) ?? 0) || a[0].localeCompare(b[0]));
  for (const [k, v] of sorted.slice(0, TOP * 3)) {
    const hex = hexOf(v, scope);
    const shownValue = v.length > 38 ? v.slice(0, 35) + '...' : v;
    out(`  ${cell(k, 30)}${cell(hex ?? '', 9)}${cell(`used ${varUse.get(k) ?? 0}`, 10)}${hex && shownValue.toLowerCase() === hex ? '' : shownValue}`);
  }
  if (sorted.length > TOP * 3) out(`  (${sorted.length - TOP * 3} more)`);
};
const baseFiles = [...new Set(decls.filter((d) => isBase(d.scope) && d.name.startsWith('--')).map((d) => show(d.path)))];
printScope(`Base (@theme, :root; ${baseFiles.join(', ') || 'none'})`, colourVars(base));
for (const [scope, map] of scoped) {
  const where = [...new Set(decls.filter((d) => d.scope === scope).map((d) => show(d.path)))].join(', ');
  printScope(`${scope} (${where})`, colourVars(map), map);
}
if (!base.size && !scoped.size) out('None found.');
// Radii, fonts, shadows, spacing: what a kit needs beside the colours.
const coloured = new Set(colourVars(base).map(([k]) => k));
const others = [...base].filter(([k, v]) => /^(--|\$|@)/.test(k) && !coloured.has(k) && !/^--(?:color|tw)-/.test(k))
  .sort((a, b) => (varUse.get(b[0]) ?? 0) - (varUse.get(a[0]) ?? 0) || a[0].localeCompare(b[0]));
if (others.length) {
  out('Other base variables');
  for (const [k, v] of others.slice(0, TOP * 3)) out(`  ${cell(k, 30)}${cell(`used ${varUse.get(k) ?? 0}`, 10)}${v.length > 60 ? v.slice(0, 57) + '...' : v}`);
  if (others.length > TOP * 3) out(`  (${others.length - TOP * 3} more)`);
}
out();

out('## Colours in use (count, name, hex)');
table('Surfaces (bg)', kinds.surface, hexFor);
table('Text', kinds.text, hexFor);
table('Lines (border, ring, divide, outline)', kinds.line, hexFor);
table('Other (gradients, fill, stroke, accent, shadow colour)', kinds.other, hexFor);
table('Dark variants (dark:)', kinds.dark, hexFor);
for (const [kind, label] of [['surface', 'background'], ['text', 'color'], ['line', 'border, outline'], ['other', 'shadow, fill, stroke']]) {
  table(`Plain CSS ${label}`, cssKinds[kind], () => '');
}
table('Literal colours in code (inline styles, CSS-in-JS, constants)', literals, () => '');
table('Names not resolved (custom colours from a config this script did not read, or not colours)', unresolved, () => '');
out();

out('## Type');
const familyVars = [...new Map([...defaults, ...base]).entries()].filter(([k]) => /^--font-(?!weight|size|feature|variation)[\w-]+$/.test(k) && !k.slice(2).includes('--'));
const projectFamilies = familyVars.filter(([k]) => base.has(k));
if (projectFamilies.length) out(`Families set by the project: ${projectFamilies.map(([k, v]) => `${k}: ${v.split(',').slice(0, 2).join(',')}`).join('; ')}`);
if (faces.size) out(`@font-face: ${[...faces].join(', ')}`);
const counted = (map, n) => ranked(map, n).map(([k, c]) => `${k} (${c})`).join(', ');
if (fontDecl.size) out(`Families in CSS: ${counted(fontDecl)}`);
if (cssSizes.size) out(`Sizes in CSS: ${counted(cssSizes, 12)}`);
if (cssWeights.size) out(`Weights in CSS: ${counted(cssWeights)}`);
if (families.size) out(`Family utilities: ${ranked(families).map(([k, n]) => `${k} ${n}`).join(', ')}`);
if (sizes.size) out(`Sizes: ${ranked(sizes, 12).map(([k, n]) => `text-${k}${k.startsWith('[') ? '' : ` (${lookup(`--text-${k}`) ?? '?'})`} ${n}`).join(', ')}`);
if (weights.size) out(`Weights: ${ranked(weights).map(([k, n]) => `font-${k} ${n}`).join(', ')}`);
out();

out('## Shape');
if (cssRadii.size) out(`Radius in CSS: ${counted(cssRadii)}`);
for (const [k, n] of ranked(cssShadows, 5)) out(`Shadow in CSS ${n}: ${k}`);
const radiusValue = (k) => (k === 'none' ? '0' : k === 'full' ? '9999px' : k.startsWith('[') ? '' : lookup(k ? `--radius-${k}` : '--radius') ?? '?');
if (radii.size) out(`Radius: ${ranked(radii).map(([k, n]) => `rounded${k ? '-' + k : ''} (${radiusValue(k)}) ${n}`).join(', ')}`);
for (const [k, n] of ranked(shadows, 5)) out(`Shadow: shadow${k ? '-' + k : ''} ${n}: ${k.startsWith('[') ? k : lookup(k ? `--shadow-${k}` : '--shadow') ?? '?'}`);
if (motion.size) out(`Motion utilities: ${ranked(motion, 10).map(([k, n]) => `${k} ${n}`).join(', ')}`);
out();

if (themeFiles.length) {
  out('## Theme and template files (colour values found), read these next');
  for (const [p, n] of themeFiles) out(`- ${show(p)} (${n})`);
  out();
}

const report = lines.join('\n');
const save = (file, text) => { mkdirSync(dirname(resolve(file)), { recursive: true }); writeFileSync(file, text); };
if (flag('json')) {
  const obj = (m) => Object.fromEntries(ranked(m, 1e6));
  save(flag('json'), JSON.stringify({
    roots: roots.map(show), tailwind: { declared: twDeclared, installed: twInstalled, dir: twDir && show(twDir) }, notes,
    variables: { base: Object.fromEntries(base), scoped: Object.fromEntries([...scoped].map(([s, m]) => [s, Object.fromEntries(m)])) },
    colours: Object.fromEntries(Object.entries(kinds).map(([k, m]) => [k, ranked(m, 1e6).map(([key, n]) => ({ key, n, hex: colourInfo.get(key)?.hex ?? null }))])),
    css: Object.fromEntries(Object.entries(cssKinds).map(([k, m]) => [k, obj(m)])), literals: obj(literals), unresolved: obj(unresolved),
    type: { sizes: obj(sizes), weights: obj(weights), families: obj(families), fontDecl: obj(fontDecl), cssSizes: obj(cssSizes), cssWeights: obj(cssWeights), faces: [...faces] },
    shape: { radii: obj(radii), shadows: obj(shadows), cssRadii: obj(cssRadii), cssShadows: obj(cssShadows) }, motion: obj(motion),
    icons: Object.fromEntries([...icons].map(([l, e]) => [l, { files: e.files, names: obj(e.names) }])),
  }, null, 2));
}
if (flag('out')) {
  save(flag('out'), report + '\n');
  // The most used chromatic colours (OKLab chroma 0.06 or more, so tinted neutrals such as slate stay out), by any
  // use: the product's primary is nearly always first.
  const chromatic = new Map();
  for (const m of [kinds.surface, kinds.text, kinds.line, kinds.other]) for (const [k, n] of m) {
    const hex = colourInfo.get(k)?.hex;
    if (hex && chroma(hex) >= 0.06) bump(chromatic, `${k.split('/')[0]} ${hex}`, n);
  }
  const lead = ranked(chromatic, 4);
  console.log(`${flag('out')}: ${files.length} files, ${total(kinds.surface) + total(kinds.text) + total(kinds.line) + total(kinds.other)} colour uses, ${base.size} base variables, ${scoped.size} other scopes.`);
  // Without the package a class name has no value, and what is left would name the wrong colour.
  if (twDeclared && !twDir) console.log('The most used colour is not known: Tailwind is a dependency here but is not installed. Install the project\'s packages, or pass --tailwind <dir>.');
  else if (lead.length) console.log(`Most used chromatic colours: ${lead.map(([k, n]) => `${k} (${n})`).join(', ')}`);
} else console.log(report);
