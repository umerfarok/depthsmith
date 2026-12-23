import { useState } from 'react';
import { people, days, hours, open, rail, count, week, claimed, wagesOf, share, time, pounds } from './story.js';
import { plans, faqs, messages } from './words.js';

const Go = ({ place, children = 'Start free for 30 days' }) => <a className="go big" href="#start" data-cta={place}>{children}</a>;

/* The app's own screens: the class names are theme.css, the words are src/app/*.jsx. */
const Window = ({ at, children, label }) => <div className="ui-frame"><div className="ui-bar"><img src="logo.svg" width="18" height="18" alt="" /><b>Splitshift</b><span>{at}</span></div><div className="ui-screen" role="img" aria-label={label}><div aria-hidden="true">{children}</div></div></div>;

/* Rota.jsx, with the open shift given to Nell once the visitor has come this far. */
const Rota = () => <Window at="/app/rota" label={`The rota for 2 to 8 March: six people down, seven days across, ${count} shifts in the colours of kitchen, floor and bar. Wages ${pounds(week.wages)}, ${share(week.wages).toFixed(1)}% of forecast sales.`}>
  <div className="head"><b className="ui-h1">Rota, 2 to 8 March</b><span className="badge">Wages {pounds(week.wages)}</span><span className="badge">{share(week.wages).toFixed(1)}% of forecast sales</span><span className="btn">Copy last week</span><span className="btn primary">Publish and tell the team</span></div>
  <div className="rota"><div className="day">The Copper Pot</div>{days.map((d, i) => <div className={`day c${i}`} key={d}>{d}</div>)}
    {people.map((p) => [<div className="who" key={p.name}><b>{p.name}</b><small>{p.role}</small></div>, ...days.map((d, i) => <div key={p.name + d} className={`c${i}`}>
      {rail[i].shifts.filter((s) => s.who === p.name).map((s) => { const ill = s.d === open[0].day && s.from === open[0].from && s.who === 'Callum'; const late = s.who === 'Joe' && (s.d === 5 || s.d === 6); return <div className={`shift ${p.role} d${i} ${ill ? 'was' : ''}${late ? 'late' : ''}`} key={s.from}>{time(s.from)} to {time(s.to)}<small>{p.role}</small></div>; })}
      {p.name === claimed.who && i === claimed.d && <div className={`shift ${p.role} now`}>{time(claimed.from)} to {time(claimed.to)}<small>{p.role}</small></div>}</div>)])}
    <div className="who"><b>Open shifts</b><small>Anyone can claim</small></div>{days.map((d, i) => <div key={'o' + d} className={`c${i}`}>{open.filter((o) => o.day === i).map((o) => <div className="shift open was" key={o.from}>{time(o.from)} to {time(o.to)}<small>{o.role}. {o.reason}</small></div>)}</div>)}
  </div></Window>;

export const Build = () => <section id="features" className="build" data-part>
  <div className="build-words"><h2>The same week, on your laptop.</h2><p className="lead">Copy last week and drag what changed. A split shift keeps its gap in the middle. There are templates for a quiet Tuesday and a bank holiday Saturday.</p></div>
  <ul className="proof"><li><b>9 minutes</b> to build an average week</li><li><b>1,140</b> cafés and restaurants</li><li><b>4.8</b> on the App Store, 612 ratings</li></ul>
  <Rota />
  <p className="flag"><i aria-hidden="true" /><span>Joe closes on Saturday at 23:00 and is back on Sunday at 09:00. You are warned about that before you publish.</span><span className="three">Friday to Sunday shown.</span></p>
</section>;

/* Swaps.jsx, one card. The swap is the page's example; the button does here what it does there. */
export function Swaps() {
  const [done, setDone] = useState('');
  return <section id="swaps" className="swaps" data-part data-ground="dark">
    <div className="swaps-pin">
      <div className="swaps-words"><h2>Forty messages, or one&nbsp;tap.</h2><p className="lead">Staff agree the swap between themselves in the app. Role, rest and hours are checked before you see it.</p><p className="aside">On House and Group you can let safe swaps go through by themselves.</p>{done && <button type="button" className="again" onClick={() => setDone('')}>Do it again</button>}</div>
      <div className="swaps-side"><ol className="chat" aria-hidden="true">{messages.map((m, i) => <li key={i} className={m[2] ? 'mine' : ''}><small>{m[0]}</small>{m[1]}</li>)}</ol>
        <div className="ui-card card"><b>Callum gives Priya a shift</b><div>Thu 5, 09:00 to 17:00, Floor</div><small>{done ? `${done} by you, just now` : 'Same role, both inside 48 hours'}</small>
          <div className="row"><span className={done ? 'badge' : 'badge open'} role="status">{done || 'Waiting for you'}</span><span className="grow" />{!done && <><button className="btn" type="button" onClick={() => setDone('Declined')}>Decline</button><button className="btn primary" type="button" onClick={() => setDone('Approved')}>Approve swap</button></>}</div></div></div>
    </div>
  </section>;
}

const HALF = Array.from({ length: 13 }, (_, i) => 6 + i / 2);
const clock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
export function Rest() {
  const [from, setFrom] = useState(9);
  const gap = from + 1, short = gap < 11;
  return <section id="rest" className="rest" data-part data-ground="dark">
    <div className="rest-film" data-hour={from}><picture><source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet="rail/rest-small/006.webp" /><img src="rail/rest/006.webp" alt="" width="1600" height="900" loading="lazy" /></picture></div>
    <div className="rest-words"><h2>Joe closes on Saturday. When can he open on Sunday?</h2>
      <p className="lead">The rota above has him in at 09:00. The law asks for 11 hours of rest between one day’s work and the next. Splitshift counts them, with the 48 hour week and the 20 minute break, and warns you before you publish, not after.</p><p className="plan">On House and Group</p></div>
    <div className="rest-set">
      <p className={short ? 'span short' : 'span'}><b>{Math.floor(gap)} h {gap % 1 ? 30 : 0} min</b><span className={short ? 'ui-badge badge warn' : 'ui-badge badge'}>{short ? 'Too short. The law asks for 11' : gap === 11 ? 'Enough. No earlier than this' : 'Enough rest'}</span></p>
      <label htmlFor="opens">Saturday 23:00 to Sunday <output htmlFor="opens">{clock(from)}</output></label>
      <input id="opens" type="range" min="6" max="12" step="0.5" value={from} onChange={(e) => setFrom(Number(e.target.value))} aria-valuetext={`Opens at ${clock(from)}, ${gap} hours of rest`} list="hours" />
      <div className="ticks" aria-hidden="true">{[6, 8, 10, 12].map((h) => <span key={h}>{clock(h)}</span>)}</div>
      <datalist id="hours">{HALF.map((h) => <option key={h} value={h} />)}</datalist>
    </div>
  </section>;
}

// Where each peg is on the picture of the rail, in per cent of its width: the measures of rail.py (0.18 m a peg, 0.15 m between days).
const pegAt = (i, d) => ((-2.88 + i * 0.18 + d * 0.15) / 6.5 + 0.5) * 100;
export function Wages() {
  const [off, setOff] = useState(() => new Set());
  const [last, setLast] = useState(null);
  const all = rail.flatMap((d) => d.shifts);
  const wages = wagesOf(all.filter((_, i) => !off.has(i)));
  const flip = (i) => { const next = new Set(off); next.has(i) ? next.delete(i) : next.add(i); setOff(next); setLast(i); };
  let n = 0;
  const say = last === null ? null : all[last];
  return <section id="wages" className="wages" data-part>
    <div className="wages-words"><h2>Take one off. See what it&nbsp;saves.</h2>
      <p className="bill" aria-live="polite"><b>{pounds(wages)}</b><span>wages this week, <strong>{share(wages).toFixed(1)}%</strong> of {pounds(week.sales).replace('.00', '')} forecast sales</span></p>
      <p className="lead">The bill moves with every shift you move, before you publish. Sales come in from Square, Lightspeed and Zettle, so the forecast uses your own numbers. Wages here are hours times rate, before employer’s costs.</p><p className="plan">On House and Group</p></div>
    <div className="line"><div className="line-in">
      {rail.map((d) => <div className="stretch" key={d.day} role="group" aria-label={d.day}><b className="plate" style={{ left: `${pegAt(n + (d.shifts.length - 1) / 2, d.d)}%` }}>{d.day}</b>{d.shifts.map((raw) => { const i = n++, s = raw, who = i === claimed.i ? claimed.who : s.who, pay = (s.to - s.from) * s.rate; return <button type="button" key={i} style={{ left: `${pegAt(i, d.d) - 3.846}%` }} className={off.has(i) ? 'peg off' : 'peg'} aria-pressed={!off.has(i)} aria-label={`${who}, ${d.day}, ${time(s.from)} to ${time(s.to)}, ${pounds(pay)}`} onClick={() => flip(i)}><img src={`rail/one/${String(i).padStart(3, '0')}.webp`} width="260" height="728" alt="" loading="lazy" /></button>; })}</div>)}
    </div></div>
    <p className="told" aria-hidden="true">{say ? <>{last === claimed.i ? claimed.who : say.who}, {days[say.d]}, {time(say.from)} to {time(say.to)}: <b>{pounds((say.to - say.from) * say.rate)}</b> {off.has(last) ? 'off the bill' : 'back on the bill'}</> : <><span className="swipe">Swipe along the week. </span>Tap an apron. Each one is a shift.</>}</p>
    {off.size > 0 && <button type="button" className="back" onClick={() => { setOff(new Set()); setLast(null); }}>Hang them all back up</button>}
  </section>;
}

export const Payroll = () => { const rows = people.map((p) => ({ ...p, h: hours(p.name) + (p.name === claimed.who ? 6 : p.name === 'Callum' ? -6 : 0) }));
  return <section id="payroll" className="payroll" data-part>
    <div className="payroll-words"><h2>Payday is one&nbsp;file.</h2><p className="lead">Hours, rates and holiday go to Sage, Xero or BrightPay as one CSV. Holiday builds up at 12.07% of hours worked for irregular staff, and shows beside their hours.</p><p className="plan">On House and Group</p></div>
    <Window at="/app/hours" label="Hours and wages: every person with hours, rate, holiday owed and wages for the week."><div className="head"><b className="ui-h1">Hours and wages</b><span className="btn">Export for payroll (CSV)</span></div>
      <table><thead><tr><th>Name</th><th>Role</th><th className="num">Hours</th><th className="num">Rate</th><th className="num">Holiday owed</th><th className="num">Wages</th></tr></thead><tbody>{rows.map((p) => <tr key={p.name}><td>{p.name}</td><td>{p.role}</td><td className="num">{p.h.toFixed(1)}</td><td className="num">£{p.rate.toFixed(2)}</td><td className="num">{(p.h * 0.1207).toFixed(1)} h</td><td className="num">£{(p.h * p.rate).toFixed(2)}</td></tr>)}<tr><td><b>Week</b></td><td /><td /><td /><td /><td className="num"><b>{pounds(week.wages)}</b></td></tr></tbody></table></Window>
    <pre className="csv" aria-hidden="true"><b>CSV</b>{['Name,Role,Hours,Rate,Holiday owed,Wages', ...rows.map((p) => `${p.name},${p.role},${p.h.toFixed(1)},${p.rate.toFixed(2)},${(p.h * 0.1207).toFixed(1)},${(p.h * p.rate).toFixed(2)}`)].map((l, i) => <span key={l} style={{ '--i': i }}>{l}</span>)}</pre>
  </section>; };

export const Quote = () => <section className="quote" data-part data-ground="dark"><img src="rail/wine.webp" width="1920" height="1080" alt="A glass of red wine on the shelf under the peg rail, late in the evening." loading="lazy" />
  <figure><blockquote>“Sunday nights used to be me, a spreadsheet and forty messages. Now it is nine minutes and a glass of&nbsp;wine.”</blockquote><figcaption>Dana Whitlock, owner, The Copper Pot, Leeds</figcaption></figure></section>;

// A long rail folds in two on a phone: forty pegs stay forty.
const Rails = ({ of, how = '' }) => <div className={`rails ${how}`} aria-hidden="true">{of.map((n, i) => <span className={`rail of${n}`} key={i} />)}</div>;
export const Pricing = () => <section id="pricing" className="pricing" data-part>
  <div className="pricing-words"><h2>How long is your&nbsp;rail?</h2><p className="lead">In the price list a peg is a person. Prices without VAT. Pay by the year and two months are free. No contract: pay by the month, stop when you like.</p></div>
  <ul className="menu">{plans.map((p) => <li key={p.name}>{p.rails[0] === 40 ? <><Rails of={[40]} how="long" /><Rails of={[20, 20]} how="folded" /></> : <Rails of={p.rails} />}
    <h3>{p.name}</h3><p className="who">{p.who}</p><p className="price"><b>{p.price}</b> {p.per}</p><ul>{p.has.map((x) => <li key={x}>{x}</li>)}</ul><a className="quiet" href="#start" data-cta={`plan-${p.name.toLowerCase()}`}>Start with {p.name}</a></li>)}</ul>
</section>;

export const Questions = () => <section id="faq" className="faq" data-part>
  <div className="faq-door"><img src="rail/pocket.webp" width="960" height="1280" alt="The pocket of an apron on its peg, with an order pad and a pen in it." loading="lazy" /></div>
  <div className="faq-list"><h2>Before your first&nbsp;Monday</h2>{faqs.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
</section>;

export const Close = () => <section id="start" className="close" data-part data-ground="dark">
  <div className="close-film"><picture><source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet="rail/night-small/014.webp" /><img src="rail/night/014.webp" alt="" width="1600" height="900" loading="lazy" /></picture></div>
  <div className="close-words"><h2>Every peg has an apron on it. Go&nbsp;home.</h2><p className="acts"><Go place="close" /><a className="quiet" href="#start">Book a demo</a></p><p className="small">No card needed. Set up in one afternoon. Bring the spreadsheet you use now, and we set up your first week for you.</p></div>
</section>;

export const Foot = () => <footer className="foot"><nav aria-label="Footer"><a href="#faq">Help</a><a href="#faq">Status</a><a href="#faq">Security</a><a href="#faq">Privacy</a><a href="#faq">Terms</a><a href="mailto:hello@splitshift.example">hello@splitshift.example</a></nav><p>Splitshift Ltd, 14 Granary Row, Leeds. Company number 00000000. The rota on this page, with its names and wages, is an example week.</p></footer>;
