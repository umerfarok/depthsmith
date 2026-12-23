import { useState } from 'react';
import { people, days, shifts, open, cost, forecast } from '../data.js';
const t = (h) => `${String(h % 24).padStart(2, '0')}:00`;
export default function Rota() {
  const [published, setPublished] = useState(false);
  const share = (cost() / forecast.sales) * 100;
  return <><div className="head"><h1>Rota, 2 to 8 March</h1><span className="badge">Wages £{cost().toFixed(2)}</span><span className={share > forecast.target ? 'badge warn' : 'badge'}>{share.toFixed(1)}% of forecast sales</span><button className="btn">Copy last week</button><button className="btn primary" onClick={() => setPublished(true)}>{published ? 'Published' : 'Publish and tell the team'}</button></div>
    <div className="rota"><div className="day">The Copper Pot</div>{days.map((d) => <div className="day" key={d}>{d}</div>)}
      {people.map((p) => [<div className="who" key={p.name}><b>{p.name}</b><small>{p.role}</small></div>, ...days.map((d, i) => <div key={p.name + d}>{shifts[p.name].filter(([day]) => day === i).map(([, a, b]) => <div className={`shift ${p.role}`} key={a} style={{ marginBottom: 4 }}>{t(a)} to {t(b)}<small>{p.role}</small></div>)}</div>)])}
      <div className="who"><b>Open shifts</b><small>Anyone can claim</small></div>{days.map((d, i) => <div key={'o' + d}>{open.filter((o) => o.day === i).map((o) => <div className="shift open" key={o.from}>{t(o.from)} to {t(o.to)}<small>{o.role}. {o.reason}</small></div>)}</div>)}
    </div></>;
}
