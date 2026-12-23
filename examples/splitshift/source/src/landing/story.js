// The page's example week: the demo venue of the app, counted. Nothing here is typed that data.js can say.
import { people, days, shifts, open, forecast, hours, cost } from '../data.js';

export const time = (h) => `${String(h % 24).padStart(2, '0')}:00`;
export const pounds = (n) => `£${n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const role = Object.fromEntries(people.map((p) => [p.name, p]));

// Every shift of the week, in the order it hangs on the rail: by day, then by person.
export const rail = days.map((day, d) => ({
  day, d,
  shifts: people.flatMap((p) => shifts[p.name].filter(([on]) => on === d).map(([, from, to]) => ({ who: p.name, role: p.role, rate: p.rate, d, from, to }))),
}));
export const count = rail.reduce((n, day) => n + day.shifts.length, 0);
export const gap = open[0];
export const week = { wages: cost(), hours: people.reduce((n, p) => n + hours(p.name), 0), sales: forecast.sales, target: forecast.target };
export const share = (wages) => (wages / forecast.sales) * 100;
export { people, days, shifts, open, hours };

// The open shift goes to Nell in the page's story: same role, 18 hours since her Friday, 11 before her Sunday, 29 in the week.
const every = rail.flatMap((day) => day.shifts);
const i = every.findIndex((s) => s.who === 'Callum' && s.d === gap.day && s.from === gap.from);
export const claimed = { ...every[i], i, who: 'Nell' };
export const wagesOf = (list) => list.reduce((n, s) => n + (s.to - s.from) * s.rate, 0);
