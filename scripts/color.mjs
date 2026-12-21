// depthsmith colour maths, shared by contrast.mjs and palettes.mjs, so a palette is solved against the same rules it is
// checked with. WCAG contrast, OKLab and OKLCH, and the role pairs every page must pass (references/palette.md).

export const hexToRgb = (h) => {
  let s = String(h).replace('#', '').trim();
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) throw new Error(`Not a hex colour: ${h}`);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export const luminance = (h) => { const [r, g, b] = hexToRgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

export const oklab = (h) => {
  const [r, g, b] = hexToRgb(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
export const chroma = (h) => { const [, a, b] = oklab(h); return Math.hypot(a, b); };
export const hue = (h) => { const [, a, b] = oklab(h); return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360; };
export const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
export const deltaE = (x, y) => { const [l1, a1, b1] = oklab(x); const [l2, a2, b2] = oklab(y); return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100; };
export const toLch = (h) => ({ l: oklab(h)[0], c: chroma(h), h: hue(h) });

const lchToLinear = ({ l, c, h }) => {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
};
const inGamut = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

// OKLCH to hex. A colour outside sRGB keeps its lightness and hue and gives up chroma, so it never shifts hue.
export function fromLch({ l, c, h }) {
  l = Math.min(1, Math.max(0, l));
  let lo = 0, hi = c;
  if (!inGamut(lchToLinear({ l, c, h }))) {
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(lchToLinear({ l, c: mid, h }))) lo = mid; else hi = mid; }
    c = lo;
  }
  return '#' + lchToLinear({ l, c, h }).map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0')).join('');
}

// Below this OKLab chroma a colour reads as a neutral, and its hue angle is noise.
export const NEUTRAL = 0.04;

// Every pair the roles meet in: [label, role, role, ratio needed, note, advisory].
export const PAIRS = [
  ['ink on paper', 'ink', 'paper', 7, 'body text'],
  ['muted on paper', 'muted', 'paper', 4.5, 'secondary text'],
  ['light on ground', 'light', 'ground', 7, 'text on dark'],
  ['muted on ground', 'muted-dark', 'ground', 4.5, 'secondary text on dark'],
  ['paper vs ground', 'paper', 'ground', 3, 'section change reads'],
  ['action on paper', 'action', 'paper', 2.5, 'buttons and marks visible'],
  ['action on ground', 'action', 'ground', 3, 'buttons and marks visible'],
  ['object vs ink', 'object', 'ink', 7, 'only where an object touches dark letters', true],
  ['object vs paper', 'object', 'paper', 1.4, 'below this the edge must come from a shadow or rim', true],
  ['object vs ground', 'object', 'ground', 4.5, 'objects on dark'],
];
export const LABEL_NEED = 4.5;

// Two chromatic colours must sit 60 degrees apart in hue, or 30 when their lightness and strength also hold them apart
// (deltaE of 20 or more: brass beside vermilion). When either is a neutral its hue means nothing, so the two must differ
// by that deltaE (OKLab, x100) alone.
export function apart(action, object) {
  const de = deltaE(action, object);
  if (Math.min(chroma(action), chroma(object)) < NEUTRAL) {
    return { test: 'deltaE, one colour is neutral', hueDegrees: null, deltaE: +de.toFixed(1), pass: de >= 20 };
  }
  const gap = hueGap(hue(action), hue(object));
  return { test: 'hue', hueDegrees: +gap.toFixed(0), deltaE: +de.toFixed(1), pass: gap >= 60 || (gap >= 30 && de >= 20) };
}
