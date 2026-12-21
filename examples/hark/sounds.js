// Five kitchen sounds, made in the browser when their button is pressed. An impression of a loss, never a test.
let ctx = null;
const LENGTH = 1.35;

function noise(seconds) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return Object.assign(ctx.createBufferSource(), { buffer: b });
}
const filter = (type, frequency, Q = 1) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; return f; };
const envelope = (t, steps) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); for (const [at, v] of steps) g.gain.linearRampToValueAtTime(v, t + at); return g; };
const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b));
function tone(t, hz, length, level, out, type = 'sine') {
  const o = Object.assign(ctx.createOscillator(), { type }); o.frequency.setValueAtTime(hz, t);
  const g = ctx.createGain(); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chain(o, g, out); o.start(t); o.stop(t + length); return o;
}

const MAKE = {
  // Clockwork, then the bell.
  timer(t, out) {
    for (let i = 0; i < 4; i++) { const n = noise(0.02); chain(n, filter('bandpass', 3200, 5), envelope(t + i * 0.16, [[0.001, 0.8], [0.018, 0]]), out); n.start(t + i * 0.16); }
    for (let i = 0; i < 15; i++) for (const [hz, v] of [[2300, 0.12], [3650, 0.05], [5900, 0.025]]) tone(t + 0.68 + i * 0.042, hz, 0.2, v, out);
  },
  // Steel on china, twice.
  cup(t, out) { for (const [at, v] of [[0, 1], [0.26, 0.6], [0.6, 0.85]]) for (const [hz, a, l] of [[6800, 0.24, 0.5], [3900, 0.11, 0.3], [5200, 0.1, 0.4], [9100, 0.05, 0.2]]) tone(t + at, hz * (1 + at * 0.01), l, a * v, out); },
  bird(t, out) {
    for (const at of [0, 0.3, 0.52, 0.92]) { const o = tone(t + at, 5200, 0.15, 0.24, out); o.frequency.linearRampToValueAtTime(6900, t + at + 0.035); o.frequency.linearRampToValueAtTime(4300, t + at + 0.13); }
  },
  s(t, out) { const n = noise(LENGTH); chain(n, filter('highpass', 4300), filter('peaking', 6200, 1.2), envelope(t, [[0.09, 0.2], [0.75, 0.2], [0.95, 0]]), out); n.start(t); },
  // Water coming up to the boil: low, and full of bubbles.
  kettle(t, out) {
    const n = noise(LENGTH); chain(n, filter('lowpass', 520), envelope(t, [[0.2, 0.75], [1, 0.95], [LENGTH, 0]]), out); n.start(t);
    for (let i = 0; i < 26; i++) tone(t + 0.05 + (i * 0.047) % 1.1, 230 + ((i * 97) % 340), 0.07, 0.12, out);
  },
};

// Plays one sound, softer by `loss` decibels (Infinity: it plays below the line, so nothing is heard), and resolves at its end.
export async function play(id, loss) {
  ctx ??= new AudioContext();
  ctx.resume();   // its clock stands still until the browser lets it start, so what is written ahead is not lost
  const out = ctx.createGain(); out.gain.value = loss === Infinity ? 0 : 0.7 * 10 ** (-loss / 20); out.connect(ctx.destination);
  MAKE[id](ctx.currentTime + 0.03, out);
  await new Promise((done) => setTimeout(done, LENGTH * 1000 + 250));
  out.disconnect();
}
