// The story's data. One lorry runs through the whole page: T-048213, from the product's own ticket screen, with the stored
// tare from its bridge screen. Gross is their sum. The other two loads take lorry, customer, product and net from the same
// ticket screen; their gross and tare are examples. Every weight is a step of 20 kg, as a 60 t bridge reads.
export const LOADS = {
  stone: { ticket: 'T-048213', at: '07:04', reg: '191-D-40217', customer: 'Killaveen Aggregates', product: '20 mm clean stone', zone: 'C, 18 to 25 km',
    gross: 43620, tare: 14980, net: 28640, grossAt: 'Second weight, 07:04', tareAt: 'First weight, 06:52', headline: 'You sell the stone,', what: 'Lorry and stone', left: 'The stone', emptied: 'Empty, before it loaded.' },
  concrete: { ticket: 'T-048212', at: '06:58', reg: 'LX19 KHO', customer: 'Derrow Recycling', product: '17 01 01 concrete', zone: 'B, 8 to 18 km',
    gross: 32340, tare: 15120, net: 17220, grossAt: 'First weight, 06:47', tareAt: 'Second weight, 06:58', headline: 'You take the concrete,', what: 'Lorry and concrete', left: 'The concrete', emptied: 'Empty, after it tipped.' },
  barley: { ticket: 'T-048214', at: '07:15', reg: '172-KE-1180', customer: 'Ardkeel Grain', product: 'Feed barley', zone: 'D, 25 to 40 km',
    gross: 40940, tare: 14860, net: 26080, grossAt: 'First weight, 06:29', tareAt: 'Second weight, 06:41', headline: 'You buy the barley,', what: 'Lorry and barley', left: 'The barley', emptied: 'Empty, after it tipped.' },
};
export const kg = (n) => Math.round(n).toLocaleString('en-IE');

// The queue: eleven lorries, one bridge, the two averages measured at 9 sites.
export const QUEUE = { lorries: 11, before: 130, after: 38 };
export const clock = (seconds, from = 7 * 3600) => { const t = from + Math.round(seconds); return [t / 3600, (t / 60) % 60, t % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };

// One example day at one bridge, 96 tickets: 2.1 million a year over 74 sites is about that many for each site and working day.
// The first rows are the product's own ticket screen.
const random = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const DAY = (() => {
  const rnd = random(48213), list = [];
  const regs = ['191-D-40217', '172-KE-1180', 'LX19 KHO', '201-WH-2264', '182-MH-9031', 'KN68 VDC', '212-D-10877', '171-KK-3305', 'BT20 ZWP'];
  const kinds = [['stone', 'Killaveen Aggregates', '20 mm clean stone', 27400, 1500], ['stone', 'Killaveen Aggregates', '804 crushed stone', 28100, 1100], ['concrete', 'Derrow Recycling', '17 01 01 concrete', 16800, 2600], ['barley', 'Ardkeel Grain', 'Feed barley', 25600, 1200]];
  const gate = [[352, 401, 8], [435, 560, 27], [566, 676, 17], [682, 724, 9], [730, 1070, 25], [1105, 1308, 7]];   // minutes of the day, how many
  const fixed = [
    { min: 401, reg: '172-KE-1180', customer: 'Ardkeel Grain', product: 'Feed barley', kind: 'barley', net: 26080, status: 'Void', reason: 'Wrong customer picked. Weights kept, issued again as T-048214.' },
    { min: 418, reg: 'LX19 KHO', customer: 'Derrow Recycling', product: '17 01 01 concrete', kind: 'concrete', net: 17220, status: 'Awaiting signature' },
    { min: 424, reg: '191-D-40217', customer: 'Killaveen Aggregates', product: '20 mm clean stone', kind: 'stone', net: 28640, status: 'Signed' },
    { min: 435, reg: '172-KE-1180', customer: 'Ardkeel Grain', product: 'Feed barley', kind: 'barley', net: 26080, status: 'Signed' },
  ];
  gate.forEach(([a, b, n], g) => { for (let i = 0; i < n; i++) {
    if (g === 1 && i === 0) { list.push(...fixed); continue; }
    const [kind, customer, product, base, spread] = kinds[Math.floor(rnd() * kinds.length)];
    list.push({ min: a + ((i + rnd() * 0.7) / n) * (b - a), reg: regs[Math.floor(rnd() * regs.length)], customer, product, kind, net: Math.round((base + (rnd() * 2 - 1) * spread) / 20) * 20, status: 'Signed' });
  } });
  Object.assign(list.at(-1), { min: 1362, reg: '191-D-40217', customer: 'Killaveen Aggregates', product: '20 mm clean stone', kind: 'stone', net: 28220 });
  return list.map((t, i) => ({ ...t, no: `T-0${48203 + i}`, time: `${String(Math.floor(t.min / 60)).padStart(2, '0')}:${String(Math.floor(t.min % 60)).padStart(2, '0')}`, offline: t.min > 681 && t.min < 725, kiosk: t.min > 1100 }));
})();

export const PRICE = { first: 189, further: 95, kiosk: 60, once: 650 };
