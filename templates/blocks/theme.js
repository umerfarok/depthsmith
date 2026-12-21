// depthsmith theme: the page's colour roles, read from its CSS, for everything that is not CSS. The palette lives once, in
// :root (palette.css); the 3D takes its colours from here, so a new palette recolours the whole page, scene included.
// The board (templates/directions.html) uses that to show every direction in every palette, live.
//
//   const theme = createTheme();
//   theme.bind(material, 'object');                         // material.color follows --object
//   theme.bind(rim, 'action', 'emissive');                  // any THREE.Color property
//   theme.onChange(() => {
//     scene.environment?.dispose();
//     scene.environment = studioEnvironment(renderer, { ambient: theme.get('ground') });
//     engine.wake();                                        // the loop may be at rest (engine.js)
//   });
//
// A role with no variable is an error, never a silent black. onChange(fn) runs fn now, then on every change.
// onChange(fn, { text: true }) marks one that draws words into a texture: retype() runs those alone. Call it when the web
// font arrives, and they are drawn again in the right face while the lights and the colours stay as they are.
// A same-origin parent can send { depthsmith: 'palette', roles } with postMessage. Roles are named as in
// references/palette.md. Drop accept: true from the shipped page: a visitor's page has one palette.
export function createTheme({ root = document.documentElement, accept = false } = {}) {
  const bound = [];
  const listeners = [];
  const texts = new Set();
  const get = (role) => {
    const value = getComputedStyle(root).getPropertyValue(`--${role}`).trim();
    if (!value) throw new Error(`theme: no --${role} on :root`);
    return value;
  };
  const refresh = () => {
    for (const { target, role, property } of bound) target[property].set(get(role));
    for (const fn of listeners) fn();
  };
  const set = (roles) => {
    // The variants belong to one palette: clear the last one's before setting the next.
    for (const role of ['action-dark', 'action-ink-dark', 'action-border', 'object-dark']) root.style.removeProperty(`--${role}`);
    for (const [role, hex] of Object.entries(roles)) root.style.setProperty(`--${role}`, hex);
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
    bind(target, role, property = 'color') {
      if (!target[property]?.isColor) throw new Error(`theme.bind: ${property} is not a THREE.Color on this object`);
      bound.push({ target, role, property });
      target[property].set(get(role));
      return target;
    },
    onChange(fn, { text = false } = {}) { listeners.push(fn); if (text) texts.add(fn); fn(); },
  };
}
