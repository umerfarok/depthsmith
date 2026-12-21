// The story's facts. One example person, one kitchen: every chart, label and sum on the page reads from here.

// ---------- the chart (British Society of Audiology, 2018): 20 dB is as long as one octave ----------
export const PITCHES = [125, 250, 500, 1000, 2000, 4000, 8000];
export const TESTED = [250, 500, 1000, 2000, 4000, 8000];
// The order a tone test is really done in.
export const ORDER = [1000, 2000, 4000, 8000, 500, 250];
export const xOf = (hz) => Math.log2(hz / 125);
export const zOf = (db) => db / 20;

// Thresholds in dB HL, in steps of 5 as they are measured. An example, not a customer.
export const EXAMPLE = {
  right: { 250: 20, 500: 25, 1000: 30, 2000: 45, 4000: 60, 8000: 70 },
  left: { 250: 25, 500: 25, 1000: 35, 2000: 50, 4000: 65, 8000: 75 },
};
// The other example: one of the 3 in 10 who need no aid.
export const FINE = {
  right: { 250: 10, 500: 10, 1000: 10, 2000: 15, 4000: 20, 8000: 25 },
  left: { 250: 10, 500: 15, 1000: 10, 2000: 15, 4000: 25, 8000: 30 },
};
// The quietest level heard at any pitch, on the straight line between two marks.
export function threshold(ear, hz) {
  const x = xOf(hz), t = TESTED;
  if (x <= xOf(t[0])) return ear[t[0]];
  for (let i = 1; i < t.length; i++) {
    const a = xOf(t[i - 1]), b = xOf(t[i]);
    if (x <= b) return ear[t[i - 1]] + ((x - a) / (b - a)) * (ear[t[i]] - ear[t[i - 1]]);
  }
  return ear[t.at(-1)];
}
// A sound is heard when it is louder than the better ear's line.
export const heard = (person, hz, db) => db >= Math.min(threshold(person.right, hz), threshold(person.left, hz));

// ---------- the kitchen: about where each sound falls ----------
// Speech, birds and the drip follow the published "familiar sounds" chart (JTC, 2019); the rest are our own rough placing.
export const THINGS = [
  { id: 'bird', name: 'The sparrow at the window', hz: 6000, db: 10 },
  { id: 'timer', name: 'The egg timer', hz: 2300, db: 15 },
  { id: 'cup', name: 'A spoon on a cup', hz: 6800, db: 48 },
  { id: 'banana', name: 'Voices across the table', hz: 580, db: 47 },
  { id: 'kettle', name: 'The kettle', hz: 400, db: 75 },
  { id: 'remote', name: 'The telly', hz: 1200, db: 72 },
  { id: 'phone', name: 'The phone', hz: 2600, db: 84 },
];
export const LETTERS = [
  { id: 'v', hz: 180, db: 28 }, { id: 'm', hz: 260, db: 42 }, { id: 'p', hz: 1250, db: 22 }, { id: 'ch', hz: 1650, db: 33 },
  { id: 'sh', hz: 2200, db: 40 }, { id: 'k', hz: 3300, db: 27 }, { id: 'f', hz: 4300, db: 24 }, { id: 's', hz: 5300, db: 28 }, { id: 'th', hz: 6500, db: 22 },
];
