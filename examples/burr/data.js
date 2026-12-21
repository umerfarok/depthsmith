// The story's data and the only arithmetic on the page. Prices are the README's, to the pound.
export const PRICE = { knife: 6, five: 22, bread: 9, chip: 4, most: 5 };
export const PHONE = { shown: '07700 900321', sms: '07700900321' };
export const NIGHTS = ['Tuesday', 'Thursday'];
export const CODE = [2, 8, 1, 5];

const s = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function quote({ knives = 0, bread = 0, chips = 0 }) {
  const each = knives * PRICE.knife, capped = Math.min(each, knives ? PRICE.five : 0);
  const total = capped + bread * PRICE.bread + chips * PRICE.chip;
  const parts = [];
  if (knives) parts.push(each > PRICE.five ? `${s(knives, 'knife', 'knives')} at the £${PRICE.five} price for up to five` : `${s(knives, 'knife', 'knives')} at £${PRICE.knife}`);
  if (bread) parts.push(`${s(bread, 'bread knife', 'bread knives')} at £${PRICE.bread}`);
  if (chips) parts.push(`${s(chips, 'chip')} repaired at £${PRICE.chip}`);
  return { total, parts, saved: each - capped };
}
export function message({ name, address, knives, bread, chips, night }) {
  const what = [knives && s(knives, 'knife', 'knives'), bread && s(bread, 'bread knife', 'bread knives'), chips && `${s(chips, 'chip')} to repair`].filter(Boolean).join(', ');
  return `Hello Burr, this is ${name}. ${what} for ${night} night, please. ${address}.`;
}
