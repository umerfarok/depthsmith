import { useEffect, useRef } from 'react';
import './landing/palette.css';
import './landing/landing.css';
import { mount } from './landing/page.js';
import Opening from './landing/Opening.jsx';
import { Build, Swaps, Rest, Wages, Payroll, Quote, Pricing, Questions, Close, Foot } from './landing/Sections.jsx';
import { plans, faqs } from './landing/words.js';

// What the page shows, said again for search engines, from the same lists.
const facts = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', name: 'Splitshift', legalName: 'Splitshift Ltd', email: 'hello@splitshift.example', address: { '@type': 'PostalAddress', streetAddress: '14 Granary Row', addressLocality: 'Leeds', addressCountry: 'GB' } },
  { '@type': 'SoftwareApplication', name: 'Splitshift', applicationCategory: 'BusinessApplication', operatingSystem: 'Web, iOS, Android', description: 'Staff rotas for cafés and restaurants in the UK.',
    offers: plans.map((p) => ({ '@type': 'Offer', name: p.name, price: p.price.slice(1), priceCurrency: 'GBP', description: `${p.price} ${p.per}. ${p.who}. Without VAT.` })) },
  { '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } ] });

const LINKS = [['#features', 'Features'], ['#pricing', 'Pricing'], ['#faq', 'FAQ'], ['app.html', 'Log in']];

export default function Landing() {
  const root = useRef(null);
  useEffect(() => mount(root.current), []);
  return <div className="lp" ref={root}>
    <a className="skip" href="#features">Skip to what it does</a>
    <header className="top"><a href="#opening" className="logo"><img src="logo.svg" alt="" width="30" height="30" />Splitshift</a>
      <nav aria-label="Main">{LINKS.map(([to, name]) => <a href={to} key={to}>{name}</a>)}<details className="links"><summary>Menu</summary><div>{LINKS.map(([to, name]) => <a href={to} key={to}>{name}</a>)}</div></details><a className="go" href="#start" data-cta="header">Start free<span>&nbsp;for 30 days</span></a></nav></header>
    <main><Opening /><Build /><Swaps /><Rest /><Wages /><Payroll /><Quote /><Pricing /><Questions /><Close /></main>
    <Foot />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: facts }} />
  </div>;
}
