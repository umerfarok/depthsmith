// depthsmith print: the page prints on a filmed thing. A label that fills in line by line, a price that changes, the product's real
// screen on a filmed phone: the film stays a photograph, and what is written on it is drawn by the page, at any angle, in the light
// that falls on it (references/three.md, "Words on a filmed thing").
//
// In the build script the surface is left blank and named: label('tag', wide, high, paper, r=radius, live=True). model.mjs --film then
// writes track.json beside the frames: the camera and the surface of every frame. Here one ray for each pixel is sent through that
// camera and met with that surface, so nothing is matched by eye.
//
// const printer = createPrinter({ track: await (await fetch('film/track.json')).json(), prints: { tag: { source: canvas } } });
// const film = createSequence(slot, { count, src, painter: canPrint() ? printer : undefined });
// createPrinter({ track, prints, ground })
//   prints: by the name of the surface: { source, how, ink }
//     source: a canvas (or an image) with the proportions of the surface, about 60 px to a millimetre where the camera comes close.
//       Give several drawings at once as { source: [form, values] }: see done.
//     how: 'ink' (the default) prints on paper: white stays the paper as it was filmed, dark is ink. 'light' is a screen: what is drawn
//       shines, and the film's own reflections stay on it. Film the screen as black glass.
//   ground: the plain colour the film stands on, '#dfe6dc'. A packed picture leaves small squares on a plain ground; what is a hair off
//     that colour becomes it, and the film has no edge on the page. Leave it out where the film shows a place.
//   set(name, source): another drawing, when the words change. Draw it after document.fonts.load(...): a canvas does not wait for a font.
//   done(name, lines): how far each line of the second drawing is printed: [{ top, bottom, to }], in shares of the surface, to from 0 to
//     1. A line that is written as the scroll goes on costs one number, and no new drawing.
// Nothing may stand before the surface in the film: the page would print on that too. Say the words in the HTML as well.
const vertex = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, 1. - corner.y); gl_Position = vec4(corner * 2. - 1., 0., 1.); }`;
const fragment = `#version 300 es
precision highp float;
in vec2 at; out vec4 colour;
uniform sampler2D film, first, second;
uniform vec2 slot, held, plate;        // how the frame lies in its box, and its size
uniform mat4 eye, onto;                // the camera, and the way from the scene to the surface
uniform vec2 lens;                     // focal length against the sensor, and whether it is a screen
uniform vec3 size;                     // radius (0 is flat), width, height
uniform vec4 lines[12];                // top, bottom, how far
uniform float alpha; uniform int pass;
uniform vec4 ground;                   // the plain colour behind the thing, and whether there is one
const float PI = 3.14159265;
void main() {
  vec2 uv = (at - held) * slot + held;
  if (uv != clamp(uv, 0., 1.)) discard;
  if (pass == 0) {
    vec3 c = texture(film, uv).rgb, off = abs(c - ground.rgb);
    if (ground.a > 0.) c = mix(ground.rgb, c, smoothstep(.010, .030, max(max(off.r, off.g), off.b)));
    colour = vec4(c, alpha); return;
  }
  vec2 off = (uv - .5) * plate / max(plate.x, plate.y);
  vec3 from = (onto * eye * vec4(0., 0., 0., 1.)).xyz, ray = (onto * eye * vec4(off.x, -off.y, -lens.x, 0.)).xyz;
  vec2 place; float far; bool seen;
  if (size.x > 0.) {
    float a = dot(ray.xy, ray.xy), b = dot(from.xy, ray.xy), c = dot(from.xy, from.xy) - size.x * size.x, inside = b * b - a * c;
    far = (-b - sqrt(max(inside, 0.))) / a;
    vec3 hit = from + ray * far;
    place = vec2(atan(hit.x, -hit.y) * size.x, hit.z); seen = inside > 0. && far > 0.;
  } else {
    far = -from.y / ray.y;
    vec3 hit = from + ray * far; place = hit.xz; seen = far > 0. && ray.y > 0.;
  }
  place = vec2(place.x / size.y + .5, .5 - place.y / size.z);
  vec2 across = dFdx(place), down = dFdy(place);
  // Where it goes round behind, the angle jumps, and so would the size of the picture that is read there.
  if (abs(across.x) > .5) across.x = 0.; if (abs(down.x) > .5) down.x = 0.;
  if (!seen || place != clamp(place, 0., 1.)) discard;
  vec4 a = textureGrad(first, place, across, down), b = textureGrad(second, place, across, down);
  float to = 0.;
  for (int i = 0; i < 12; i++) if (place.y >= lines[i].x && place.y < lines[i].y) to = 1. - smoothstep(lines[i].z * 1.03 - .03, lines[i].z * 1.03, place.x);
  vec3 page = lens.y > .5 ? max(a.rgb, b.rgb * to) : min(a.rgb, mix(vec3(1.), b.rgb, to));
  colour = vec4(page, 1.);              // blended by the pass: times the film for ink, on top of it for light
}`;

// Whether this browser can print. Where it cannot, leave the painter out: createSequence() shows the film with its blank label.
export function canPrint() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}

export function createPrinter({ track, prints, ground } = {}) {
  if (!track?.frames?.length) throw new Error('createPrinter: give it the track.json that model.mjs --film wrote beside the frames');
  const names = Object.keys(prints ?? {});
  for (const name of names) {
    if (!track.surfaces[name]) throw new Error(`createPrinter: the film has no surface "${name}". It has ${Object.keys(track.surfaces).join(', ') || 'none'}: label(..., live=True) makes one`);
    if (!['ink', 'light', undefined].includes(prints[name].how)) throw new Error(`createPrinter: how is 'ink' or 'light', not "${prints[name].how}"`);
  }
  if (ground && !/^#[\da-f]{6}$/i.test(ground)) throw new Error(`createPrinter: ground is a colour like '#dfe6dc', not "${ground}"`);
  let gl, at = {}, film, sharp, again = () => {}, last = null, begun = false, gone = false;
  const unwritten = () => new Float32Array(48).fill(-1);
  const papers = Object.fromEntries(names.map((name) => [name, { lines: unwritten() }]));
  const four = (m) => new Float32Array([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, m[3], m[7], m[11], 1]); // three rows, as columns
  const texture = (fine) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fine ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    const more = fine && gl.getExtension('EXT_texture_filter_anisotropic');
    if (more) gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const load = (t, source, fine) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (fine) gl.generateMipmap(gl.TEXTURE_2D);
  };
  const blank = (light) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = light ? '#000' : '#fff'; x.fillRect(0, 0, 1, 1); return c; };
  const press = (name) => {
    const light = prints[name].how === 'light', [a, b] = [prints[name].source].flat();
    papers[name] = { first: texture(true), second: texture(true), lines: papers[name]?.lines ?? unwritten() };
    load(papers[name].first, a ?? blank(light), true); load(papers[name].second, b ?? blank(light), true);
  };

  const make = () => {
    const program = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([kind, code]) => {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    // The driver compiles on a thread of its own. Asked before it is done, it holds the whole page up.
    const later = gl.getExtension('KHR_parallel_shader_compile');
    const look = () => {
      if (gone || gl.isContextLost()) return;
      if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { setTimeout(look, 16); return; }
      for (const shader of shaders) if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`createPrinter: ${gl.getShaderInfoLog(shader)}`);
      ready(program);
    };
    setTimeout(look);
  };
  const ready = (program) => {
    gl.useProgram(program);
    at = Object.fromEntries(['film', 'first', 'second', 'slot', 'held', 'plate', 'eye', 'onto', 'lens', 'size', 'lines', 'alpha', 'pass', 'ground'].map((k) => [k, gl.getUniformLocation(program, k)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    [at.film, at.first, at.second].forEach((place, i) => gl.uniform1i(place, i));
    gl.enable(gl.BLEND);
    gl.uniform4f(at.ground, ...(ground ? [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16) / 255) : [0, 0, 0]), Number(Boolean(ground)));
    [film, sharp] = [0, 1].map(() => ({ texture: texture(false), shown: null }));
    for (const name of names) press(name);
    begun = true; again();
  };

  return {
    begin(canvas, redraw) {
      again = redraw;
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('createPrinter: this browser gives no WebGL 2. Ask canPrint() first');
      make();
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); begun = false; });
      canvas.addEventListener('webglcontextrestored', make);
    },
    // over: a sharper picture of the same frame that is fading in, and how far. The print lies on both.
    draw(img, i, { fit, at: held, over, alpha }) {
      if (!begun) return;                       // drawn again as soon as it can
      const { width, height } = gl.canvas, now = track.frames[i];
      if (!now) throw new Error(`createPrinter: track.json has ${track.frames.length} frames, and the page shows frame ${i}`);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(at.pass, 0); gl.uniform2f(at.held, held[0], held[1]);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      for (const [picture, k, layer] of over ? [[img, 1, film], [over, alpha, sharp]] : [[img, 1, film]]) {
        const w = picture.naturalWidth ?? picture.width, h = picture.naturalHeight ?? picture.height, scale = (fit === 'contain' ? Math.min : Math.max)(width / w, height / h);
        gl.bindTexture(gl.TEXTURE_2D, layer.texture);
        if (layer.shown !== picture) { load(layer.texture, picture); layer.shown = picture; }
        gl.uniform2f(at.slot, width / (w * scale), height / (h * scale)); gl.uniform2f(at.plate, w, h); gl.uniform1f(at.alpha, k);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.uniformMatrix4fv(at.eye, false, four(now.eye));
      gl.uniform1i(at.pass, 1);
      for (const name of names) {
        if (!now.prints[name]) continue;
        const [r, wide, high] = track.surfaces[name], light = prints[name].how === 'light', paper = papers[name];
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paper.first);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, paper.second);
        gl.uniformMatrix4fv(at.onto, false, four(now.prints[name]));
        gl.uniform2f(at.lens, now.lens, Number(light)); gl.uniform3f(at.size, r, wide, high); gl.uniform4fv(at.lines, paper.lines);
        if (light) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE); else gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      last = now;
    },
    set(name, source) {
      prints[name].source = source;
      if (!begun) return;
      gl.deleteTexture(papers[name].first); gl.deleteTexture(papers[name].second);
      gl.activeTexture(gl.TEXTURE1); press(name); again();
    },
    done(name, lines) {
      if (lines.length > 12) throw new Error('createPrinter: twelve lines at most on one surface');
      if (!papers[name]) throw new Error(`createPrinter: no print "${name}"`);
      const held = papers[name].lines, now = new Float32Array(48).fill(-1);
      lines.forEach(({ top, bottom, to }, i) => now.set([top, bottom, to, 0], i * 4));
      if (now.every((v, i) => v === held[i])) return;
      held.set(now); if (last) again();
    },
    dispose() { gone = true; begun = false; gl?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
