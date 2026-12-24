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

  // Many pages set their copy in plain divs and spans. What is left is read line by line: the words of one box with the
  // inline elements among them ("$29<span>/month</span>" is one line), and each box inside it for itself.
  const lines = [];
  const read = (box) => {
    const link = box.matches('a[href]');
    let text = '', linked = true; // every word is a link's: links are listed below
    const end = () => { if (clean(text)) lines.push({ text: clean(text), linked }); text = ''; linked = true; };
    for (const n of box.childNodes) {
      if (n.nodeType === 3) { text += n.nodeValue; if (n.nodeValue.trim() && !link) linked = false; continue; }
      if (n.nodeType !== 1 || skip(n) || n.matches('select, textarea, video, audio, canvas, object')) continue;
      if (n.tagName === 'BR') { text += ' '; continue; }
      const inside = n.querySelector(blockSel), d = getComputedStyle(n).display;
      const counted = n.matches('h1,h2,h3,h4,h5,h6') || (n.matches(blockSel) && !inside);
      if (counted) end();
      else if (inside || !(d.startsWith('inline') || d === 'contents')) { end(); read(n); }
      else {
        const t = words(n);
        text += d === 'inline' || d === 'contents' ? t : ` ${t} `;
        if (t.trim() && !link && !n.matches('a[href]')) linked = false;
      }
    }
    end();
  };
  read(document.body);
  for (const { text, linked } of lines) {
    if (linked || text.split(' ').length < 2 || seen.has(text)) continue;
    seen.add(text);
    blocks.push(text);
  }

  // Whose figure it is: every short line with a number in it, and the heading or the table row and column it stands under. Two
  // plans that swap their limits still say the same words and the same numbers.
  const heads = 'h1,h2,h3,h4,h5,h6';
  const under = (el) => {
    const cell = el.closest('td'), row = cell?.closest('tr'), top = cell?.closest('table').rows[0];
    if (cell && row !== top && row.cells[0] !== cell) return [row.cells[0], top.cells[cell.cellIndex]].filter(Boolean).map(textOf).join(' / ');
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      const all = [...box.querySelectorAll(heads)].filter((h) => h !== el && !skip(h));
      const before = all.filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      // A card with one heading is that heading's, though the price stands above the name.
      if (before.length || all.length === 1) return textOf(before.at(-1) ?? all[0]);
    }
    return '';
  };
  const places = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (skip(el) || el.matches(`${heads},script,style,option`) || el.closest('nav,header,footer')) continue;
    const text = textOf(el);
    // The smallest box that holds the whole line, with the inline parts of it: "$29" and "/month" are one line.
    if (!/\d/.test(text) || text.length > 90 || [...el.children].some((c) => /\d/.test(textOf(c)) && !getComputedStyle(c).display.startsWith('inline'))) continue;
    if (getComputedStyle(el).display.startsWith('inline') && textOf(el.parentElement).length <= 90) continue; // its parent is the line
    places.push({ text, under: under(el) });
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
  // Matched inside one element's text or one line at a time, so words from neighbouring boxes never join a number.
  const leaves = [...document.body.querySelectorAll('*')]
    .filter((el) => !el.children.length && !skip(el)).map(textOf).filter(Boolean);
  const glue = new Set('a an and as at by for from in into of on or per than the to with'.split(' '));
  const numbers = new Set();
  for (const t of [...headings.map((h) => h.text), ...blocks, ...lines.map((l) => l.text), ...leaves]) {
    for (const m of t.match(/(?:Rs\.?|PKR|USD|EUR|GBP|[$€£₹])\s?\d(?:[\d,]*\d)?(?:\.\d+)?(?:\s?[kKmM]\b)?/g) || []) numbers.add(clean(m));
    for (const m of t.match(/\d(?:[\d,]*\d)?(?:\.\d+)?\s?%/g) || []) numbers.add(clean(m));
    // A number ends in a digit: the comma after "148, walnut" is the sentence's. A count takes a lowercase unit word ("20 templates", "30-day", "250+ tools"), never a capitalised
    // next sentence or a joining word.
    for (const m of t.matchAll(/\b(\d(?:[\d,]*\d)?(?:\.\d+)?\+?)[\s-]([a-z]+)\b/g)) if (!glue.has(m[2])) numbers.add(`${m[1]} ${m[2]}`);
  }

  // The places a link on this page can lead to.
  const anchors = [...document.querySelectorAll('[id]')].filter((el) => !skip(el)).map((el) => el.id);

  const meta = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) ?? null;
  return {
    url: location.href,
    title: document.title,
    description: meta('meta[name="description"]'),
    headings,
    blocks,
    places,
    links,
    anchors,
    numbers: [...numbers],
    words: textOf(document.body).split(' ').length,
  };
})();
