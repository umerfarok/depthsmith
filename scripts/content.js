// depthsmith content inventory: everything a rendered page says, as JSON.
// Paste into a browser console or let shoot.mjs run it (--content). Compare two inventories with
// content-diff.mjs, so a redesign never silently drops a claim, a number, a link or a question.
// It reads the rendered DOM, so pages built by JavaScript work. Collapsed answers (details, accordions
// that keep their text in the DOM) are included; content behind aria-hidden is decoration and is not.
(() => {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const skip = (el) => el.closest('script,style,noscript,template,svg,[aria-hidden="true"]');
  // An element's words as a reader sees them: separate boxes (flex items, blocks, a <br>) are separate words,
  // where textContent would glue "Tee", "$240" and "Bestseller" into one. Decoration inside is left out.
  const words = (node) => {
    let out = '';
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { out += n.nodeValue; continue; }
      if (n.nodeType !== 1 || n.matches('script,style,noscript,template,svg,[aria-hidden="true"]')) continue;
      if (n.tagName === 'BR') { out += ' '; continue; }
      const d = getComputedStyle(n).display;
      out += d === 'inline' || d === 'contents' ? words(n) : ` ${words(n)} `;
    }
    return out;
  };
  const textOf = (el) => clean(words(el));

  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
    .filter((el) => !skip(el) && textOf(el))
    .map((el) => ({ level: Number(el.tagName[1]), text: textOf(el) }));

  // Leaf-level text blocks: the smallest elements that carry a sentence, a list item, a cell or a label.
  const blockSel = 'p,li,dt,dd,td,th,summary,blockquote,figcaption,caption,label,button,[role="button"]';
  const seen = new Set();
  const blocks = [];
  for (const el of document.querySelectorAll(blockSel)) {
    if (skip(el)) continue;
    // A list item that only wraps a paragraph is counted once, at the paragraph.
    if (el.querySelector(blockSel)) continue;
    const t = textOf(el);
    if (t.split(' ').length < 2 || seen.has(t)) continue;
    seen.add(t);
    blocks.push(t);
  }

  const links = [];
  const seenLinks = new Set();
  for (const a of document.querySelectorAll('a[href]')) {
    if (skip(a)) continue;
    const href = a.href.split('#')[0] + (a.hash && a.pathname === location.pathname ? a.hash : '');
    const key = `${href} ${textOf(a)}`;
    if (seenLinks.has(key) || /^javascript:/.test(href)) continue;
    seenLinks.add(key);
    links.push({ text: textOf(a) || a.getAttribute('aria-label') || '', href });
  }

  // Facts a visitor acts on: prices, percentages, and counts with their unit ("20 templates", "30-day").
  // Matched inside one element's text at a time, so words from neighbouring elements never join a number.
  const leaves = [...document.body.querySelectorAll('*')]
    .filter((el) => !el.children.length && !skip(el)).map(textOf).filter(Boolean);
  const body = leaves.join(' ');
  const glue = new Set('a an and as at by for from in into of on or per than the to with'.split(' '));
  const numbers = new Set();
  for (const t of [...headings.map((h) => h.text), ...blocks, ...leaves]) {
    for (const m of t.match(/(?:Rs\.?|PKR|USD|EUR|GBP|[$€£₹])\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmM]\b)?/g) || []) numbers.add(clean(m));
    for (const m of t.match(/\d[\d,]*(?:\.\d+)?\s?%/g) || []) numbers.add(clean(m));
    // A count takes a lowercase unit word ("20 templates", "30-day", "250+ tools"), never a capitalised
    // next sentence or a joining word.
    for (const m of t.matchAll(/\b(\d[\d,]*(?:\.\d+)?\+?)[\s-]([a-z]+)\b/g)) if (!glue.has(m[2])) numbers.add(`${m[1]} ${m[2]}`);
  }

  const meta = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) ?? null;
  return {
    url: location.href,
    title: document.title,
    description: meta('meta[name="description"]'),
    headings,
    blocks,
    links,
    numbers: [...numbers],
    words: body.split(' ').length,
  };
})();
