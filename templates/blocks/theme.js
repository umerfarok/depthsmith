// depthsmith theme: the page's colour roles, read from its CSS, for everything that is not CSS. The palette lives once, in
// :root (palette.css); the 3D takes its colours from here, so a new palette recolours the whole page, scene included.
// The board (templates/directions.html) uses that to show every direction in every palette, live.
//
//   const theme = createTheme();
//   theme.bind(material, 'object');                         // material.color follows --object
//   theme.bind(rim, 'action', 'emissive');                  // any THREE.Color property
//   theme.mix(shelf, 'paper', 'ink', 0.4);                  // 40% of the way from --paper to --ink: matter in the family
//   theme.shade(floor.material, 'paper');                    // a ShadowMaterial leaves --paper with less light on it,
//                                                           // whatever its opacity: about 0.4 lets words under it through
//   const stage = createStage(el, { environment: (renderer) => studioEnvironment(renderer, { ambient: theme.get('ground') }) });
//   theme.onChange(() => { stage.relight(); engine.wake(); });   // its light too; the loop may be at rest (engine.js)
//
// A role with no variable is an error, never a silent black. onChange(fn) runs fn now, then on every change.
// onChange(fn, { text: true }) marks one that draws words into a texture: retype() runs those alone. Call it when the web
// font arrives, and they are drawn again in the right face while the lights and the colours stay as they are.
// A same-origin parent can send { depthsmith: 'palette', roles } with postMessage. Roles are named as in
// references/palette.md. Drop accept: true from the shipped page: a visitor's page has one palette.
// A shadow is its ground with less light on it, not black laid over it: black over yellow turns olive, over pink turns grey.
// Shade keeps the ground's hue, and its strength for the light that is left (OKLCH). A dark yellow is itself olive, so
// yellows lean to ochre as they darken.
function shaded(colour, depth) {
  const { r, g, b } = colour;                                                            // a THREE.Color holds linear light
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const L = (0.2105 * l + 0.7936 * m - 0.0041 * s) * depth, A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.0259 * l + 0.7828 * m - 0.8087 * s;
  const hue = Math.atan2(B, A), strong = Math.min(1, Math.hypot(A, B) / 0.1), yellow = strong * Math.max(0, 1 - Math.abs(hue * 180 / Math.PI - 102) / 35);
  const turned = hue - yellow * 0.32, C = Math.hypot(A, B) * depth, a = C * Math.cos(turned), c = C * Math.sin(turned);
  const x = (L + 0.3963 * a + 0.2158 * c) ** 3, y = (L - 0.1056 * a - 0.0639 * c) ** 3, z = (L - 0.0895 * a - 1.2915 * c) ** 3, hold = (v) => Math.min(1, Math.max(0, v));
  return colour.setRGB(hold(4.0767 * x - 3.3077 * y + 0.231 * z), hold(-1.2685 * x + 2.6098 * y - 0.3413 * z), hold(-0.0042 * x - 0.7034 * y + 1.7076 * z));
}

// The colour that, laid over the ground at this opacity, leaves the shade: ground x (1 - opacity) + colour x opacity.
function under(ground, opacity, shade) {
  const from = ground.getRGB({}, 'srgb'), to = shade.getRGB({}, 'srgb');
  const [r, g, b] = ['r', 'g', 'b'].map((k) => Math.max(0, (to[k] - from[k] * (1 - opacity)) / opacity));
  ground.setRGB(r, g, b, 'srgb');
}

export function createTheme({ root = document.documentElement, accept = false } = {}) {
  const bound = [];
  const listeners = [];
  const texts = new Set();
  const get = (role) => {
    const value = getComputedStyle(root).getPropertyValue(`--${role}`).trim();
    if (!value) throw new Error(`theme: no --${role} on :root`);
    return value;
  };
  const paint = ({ target, property, role, other, amount, depth }) => {
    const colour = target[property].set(get(role));
    if (depth) under(colour, target.opacity ?? 1, shaded(colour.clone(), depth));
    if (other) colour.lerp(colour.clone().set(get(other)), amount);
  };
  const follow = (entry) => {
    if (!entry.target[entry.property]?.isColor) throw new Error(`theme: ${entry.property} is not a THREE.Color on this object`);
    bound.push(entry);
    paint(entry);
    return entry.target;
  };
  const refresh = () => {
    bound.forEach(paint);
    for (const fn of listeners) fn();
  };
  let last = {};
  const set = (roles) => {
    for (const role of Object.keys(last)) root.style.removeProperty(`--${role}`);
    // The variants belong to one palette. The one in palette.css may have some that this one lacks: they count as not given.
    for (const role of ['action-dark', 'action-ink-dark', 'action-border', 'object-dark']) root.style.setProperty(`--${role}`, 'initial');
    for (const [role, hex] of Object.entries(roles)) root.style.setProperty(`--${role}`, hex);
    last = roles;
    refresh();
  };
  if (accept) {
    addEventListener('message', (e) => {
      if (e.origin === location.origin && e.data?.depthsmith === 'palette') set(e.data.roles);
    });
  }
  return {
    get,
    set,
    retype() { for (const fn of texts) fn(); },
    bind: (target, role, property = 'color') => follow({ target, property, role }),
    mix: (target, role, other, amount, property = 'color') => follow({ target, property, role, other, amount }),
    shade: (target, role, depth = 0.8, property = 'color') => follow({ target, property, role, depth }),
    onChange(fn, { text = false } = {}) { listeners.push(fn); if (text) texts.add(fn); fn(); },
  };
}
