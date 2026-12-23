// Demo venue: The Copper Pot, 34 covers. Wages in pounds an hour.
export const people = [
  { name: 'Amara', role: 'Kitchen', rate: 14.5 }, { name: 'Joe', role: 'Kitchen', rate: 13.2 }, { name: 'Priya', role: 'Floor', rate: 12.6 },
  { name: 'Callum', role: 'Floor', rate: 12.21 }, { name: 'Nell', role: 'Floor', rate: 12.21 }, { name: 'Tomasz', role: 'Bar', rate: 12.9 } ];
export const days = ['Mon 2', 'Tue 3', 'Wed 4', 'Thu 5', 'Fri 6', 'Sat 7', 'Sun 8'];
// person: [day, from, to]; a split shift has two on one day
export const shifts = {
  Amara: [[1, 8, 16], [2, 8, 16], [3, 8, 16], [4, 10, 15], [4, 17, 22], [5, 10, 15], [5, 17, 22]],
  Joe: [[0, 8, 16], [4, 16, 23], [5, 16, 23], [6, 9, 17]],
  Priya: [[1, 9, 17], [2, 9, 17], [4, 12, 15], [4, 18, 23], [5, 12, 15], [5, 18, 23]],
  Callum: [[0, 9, 17], [3, 9, 17], [5, 17, 23], [6, 10, 16]],
  Nell: [[2, 12, 18], [3, 17, 22], [4, 17, 23], [6, 10, 16]],
  Tomasz: [[3, 17, 23], [4, 17, 24], [5, 17, 24]] };
export const open = [{ day: 5, role: 'Floor', from: 17, to: 23, reason: 'Callum is ill' }];
export const swaps = [
  { from: 'Nell', to: 'Priya', shift: 'Fri 6, 17:00 to 23:00, Floor', status: 'Waiting for you', note: 'Same role, both inside 48 hours' },
  { from: 'Joe', to: 'Amara', shift: 'Sun 8, 09:00 to 17:00, Kitchen', status: 'Blocked', note: 'Amara would have 9 h 0 min between shifts. The law asks for 11.' },
  { from: 'Callum', to: 'Nell', shift: 'Mon 2, 09:00 to 17:00, Floor', status: 'Approved', note: 'Approved by Dana, Thu 21:14' } ];
export const forecast = { sales: 11800, target: 28 };
export const hours = (name) => shifts[name].reduce((n, [, a, b]) => n + b - a, 0);
export const cost = () => people.reduce((n, p) => n + hours(p.name) * p.rate, 0);
