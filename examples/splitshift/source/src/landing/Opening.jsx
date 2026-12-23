import { count, days, gap, time, shifts, claimed } from './story.js';

const Still = ({ name, ...rest }) => <picture><source media="(max-width: 767px), (max-aspect-ratio: 1/1)" srcSet={`rail/tall/${name}.webp`} /><img src={`rail/wide/${name}.webp`} alt="" {...rest} /></picture>;
const Cell = ({ from, to, role, now }) => <div className={`shift ${role}${now ? ' now' : ''}`}>{time(from)} to {time(to)}<small>{role}</small></div>;

// One wall, four places on it. The words stand on the plaster; the film (public/rail, made by art/rail/rail.py) walks along it.
export default () => <section id="opening" className="opening" aria-label="The week, on one rail">
  <div className="stage">
    <div className="film" role="img" aria-label="A peg rail on a dark green wall. An apron hangs from every peg, in the colours of kitchen, floor and bar, with the day over each stretch of rail. One peg, on Saturday, is bare.">
      <Still name="000" width="1600" height="900" fetchPriority="high" /></div>
    <div className="tagbox" aria-hidden="true"><i className="lead-line" /><div className="tag"><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d="M50 0 L18 60 M50 0 L82 60" /></svg><div className="shift open">{time(gap.from)} to {time(gap.to)}<small>{gap.role}. {gap.reason}</small></div></div></div>
    <div className="beat first on">
      <h1>Next week’s rota, done in nine&nbsp;minutes.</h1>
      <p className="lead">Splitshift is the staff rota for UK cafés and restaurants. Build the week, let staff swap shifts themselves, and see the wage bill before you publish.</p>
      <p className="acts"><a className="go big" href="#start" data-cta="opening">Start free for 30 days</a><a className="quiet" href="#start">Book a demo</a></p>
      <p className="small">No card needed. Set up in one afternoon.</p>
    </div>
    <div className="beat whole"><div className="still"><Still name="sharp-0.50" loading="lazy" /></div><h2><span>{count} shifts.</span> <span className="one">One bare peg.</span></h2>
      <p>An apron up means a shift is covered. <span className="key"><i className="k" />Apricot is kitchen,</span> <span className="key"><i className="f" />green is floor,</span> <span className="key"><i className="b" />lilac is bar.</span></p></div>
    <div className="beat bare"><div className="still"><Still name="sharp-0.80" loading="lazy" /></div><h2>Callum is ill. Who’s on Saturday&nbsp;night?</h2><p>Post the open shift, and everyone who can work it hears at once.</p></div>
    <div className="beat taken"><div className="still"><Still name="sharp-1.00" loading="lazy" /></div><h2>Nell’s got it.</h2><p>The average gap is filled in <b>14&nbsp;minutes</b>. You didn’t ring anyone.</p>
      <div className="ui-strip" aria-hidden="true"><div className="rota"><div className="day">The Copper Pot</div>{[4, 5, 6].map((d) => <div className="day" key={d}>{days[d]}</div>)}<div className="who"><b>Nell</b><small>Floor</small></div>
        {[4, 5, 6].map((d) => <div key={d}>{d === claimed.d ? <Cell {...claimed} now /> : shifts.Nell.filter(([on]) => on === d).map(([, from, to]) => <Cell key={from} from={from} to={to} role="Floor" />)}</div>)}</div></div></div>
  </div>
</section>;
