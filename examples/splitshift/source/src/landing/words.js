// The page's words that come in lists. Plans and questions say what the old page said, to the figure.
export const plans = [
  { name: 'Corner', price: '£19', per: 'a month', who: 'One venue, up to 12 staff', rails: [12], has: ['Rota builder', 'Shift swaps', 'Staff app for iPhone and Android', 'Email support'] },
  { name: 'House', price: '£39', per: 'a month', who: 'One venue, up to 40 staff', rails: [40], has: ['Everything in Corner', 'Wage forecast against sales', 'Payroll export for Sage, Xero and BrightPay', 'Rest and hours checks', 'Phone support, 8:00 to midnight'] },
  { name: 'Group', price: '£32', per: 'a venue a month', who: 'From 3 venues, any number of staff', rails: [20, 20, 20], has: ['Everything in House', 'Lend staff between venues', 'One wage bill for all venues', 'Named account manager'] },
];

export const faqs = [
  ['Do my staff need to pay?', 'No. The staff app is free, on iPhone and Android, and works on phones from 2018 on.'],
  ['Can staff swap without asking me?', 'They agree it between themselves, Splitshift checks role, rest and hours, and you approve with one tap. On House and Group you can let safe swaps go through by themselves.'],
  ['Does it know the law on breaks?', 'It checks 11 hours of rest between shifts, the 48 hour week and the 20 minute break, and warns you before you publish.'],
  ['How does holiday work?', 'Holiday builds up at 12.07% of hours worked for irregular staff, and shows beside their hours.'],
  ['Can I bring my old rota?', 'Yes. Upload the spreadsheet you use now and we set up your first week for you, usually within one working day.'],
  ['Is there a contract?', 'No. Pay by the month, stop when you like, and take your data with you as CSV.'],
  ['Do you work with my till?', 'Sales come in from Square, Lightspeed and Zettle, so the wage forecast uses your own numbers.'],
];

// Forty messages, the example team's. The third value marks the owner's own.
export const messages = [
  ['Callum', 'anyone want my Thursday'], ['Nell', 'what time'], ['Callum', '9 to 5'], ['Nell', 'I’m on at 5 already'], ['Tomasz', 'can do bar not floor'], ['You', 'It has to be floor', 1], ['Priya', 'which Thursday'], ['Callum', 'this one'],
  ['Priya', 'maybe'], ['Joe', 'wrong group mate'], ['Callum', 'sorry'], ['Amara', 'who has the walk-in key'], ['Joe', 'on the hook'], ['Priya', 'what day again'], ['Callum', 'Thursday!!'], ['You', 'Priya can you do it or not', 1],
  ['Priya', 'let me check'], ['Nell', 'I could do till 2'], ['You', 'No, need someone to 5', 1], ['Tomasz', 'is Friday still 5pm'], ['You', 'Yes. See the rota', 1], ['Tomasz', 'which rota'], ['You', 'The one I sent Sunday', 1], ['Nell', 'there’s two'],
  ['You', 'The second one', 1], ['Joe', 'I’ve got the first one'], ['Amara', 'same'], ['You', 'Sending it again now', 1], ['Priya', 'ok so Thursday'], ['Callum', 'yes'], ['Priya', 'can do it'], ['Callum', 'legend'],
  ['You', 'Is that a yes', 1], ['Priya', 'yes'], ['Nell', 'so am I in Thursday or not'], ['You', 'Yes, 5 to 10', 1], ['Nell', 'ok'], ['Joe', 'what did I miss'], ['Callum', 'nothing'], ['You', 'Right. Goodnight', 1],
];
