// depthsmith in-page audit. Paste into the browser console, or run through your browser tool's
// "evaluate JavaScript" call. The last expression is a Promise of the report: tools that await results show
// the report; in a console, expand the resolved Promise. scripts/shoot.mjs --audit runs it for you.
// Speed is scripts/perf.mjs.
(async () => {
  // The width the phone or window has. innerWidth is no measure of it: a page that is too wide makes it grow on a phone.
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const label = (el) => `${el.tagName.toLowerCase()} "${(el.innerText || el.getAttribute('aria-label') || el.labels?.[0]?.innerText || el.getAttribute('href') || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`;

  const small = [];
  for (const el of document.querySelectorAll('a[href], button, [role="button"], summary, input, select, textarea')) {
    if (!visible(el) || el.closest('[inert]')) continue;
    // A control is pressed through its label too: a radio button in a tall row is as tall as the row.
    const r = el.getBoundingClientRect(), height = Math.max(r.height, ...[...el.labels ?? []].map((l) => l.getBoundingClientRect().height));
    // One pixel large, or beside the page until it has the focus: a link for the keyboard, which no finger looks for.
    if (height <= 1 || r.right <= 0 || r.bottom + scrollY <= 0) continue;
    if (height < 44) small.push(`${label(el)} ${Math.round(height)}px`);
  }

  const imagesNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.currentSrc || i.src);
  // One file counts once, at the largest size it is shown. A phone's screen has three dots to the pixel, a desktop's one or two.
  const dots = Math.max(vw < 768 ? 3 : 2, devicePixelRatio);
  const shown = new Map();
  // Under a srcset an image gives its width divided by the density the browser chose it for. The file on its own gives its own.
  const pixels = async (i) => {
    if (!i.srcset && !i.closest('picture')) return i.naturalWidth;
    const file = Object.assign(new Image(), { src: i.currentSrc });
    await file.decode();
    return file.naturalWidth;
  };
  for (const i of document.images) {
    // A vector costs the same at any size. The laid out width, not the box on screen, which a rotation narrows.
    if (!i.complete || !i.naturalWidth || !i.offsetWidth || !visible(i) || /\.svg([?#]|$)|^data:image\/svg/.test(i.currentSrc || i.src)) continue;
    const src = i.currentSrc || i.src;
    shown.set(src, { has: await pixels(i), at: Math.max(shown.get(src)?.at ?? 0, i.offsetWidth) });
  }
  const oversized = [...shown].filter(([, { has, at }]) => has > at * dots * 1.25)
    .map(([src, { has, at }]) => `${src.startsWith('data:') ? 'inline image' : src} ${has}px shown at ${at}px`);

  const decorativeExposed = [...document.querySelectorAll('canvas, svg')]
    .filter((el) => !el.closest('[aria-hidden="true"]') && !el.getAttribute('role') && !el.querySelector?.('title'))
    .filter((el) => el.tagName === 'CANVAS' || el.getBoundingClientRect().width > 120)
    .map((el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}`);

  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
    // A heading whose lines are placed absolutely has no height of its own.
    .filter((h) => [h, ...h.querySelectorAll('*')].some(visible)).map((h) => +h.tagName[1]);
  const skips = headings.filter((n, i) => i > 0 && n > headings[i - 1] + 1).length;

  const meta = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) ?? null;
  const title = document.title;
  const description = meta('meta[name="description"]');
  const jsonld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
    try { const d = JSON.parse(s.textContent); return [].concat(d['@graph'] || d).map((x) => x['@type']).join(','); } catch { return 'INVALID JSON'; }
  });

  const noopener = [...document.querySelectorAll('a[target="_blank"]')]
    .filter((a) => !/noopener|noreferrer/.test(a.rel)).map((a) => a.href);

  // Layout shift and LCP entries are only delivered to a PerformanceObserver; `buffered: true` replays the
  // ones recorded since the page loaded. null means this browser does not report that entry type.
  const observed = (type) => new Promise((done) => {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) { done(null); return; }
    const list = [];
    const observer = new PerformanceObserver((entries) => list.push(...entries.getEntries()));
    observer.observe({ type, buffered: true });
    setTimeout(() => { list.push(...observer.takeRecords()); observer.disconnect(); done(list); }, 300);
  });
  const [shifts, paints] = await Promise.all([observed('layout-shift'), observed('largest-contentful-paint')]);
  const counted = shifts && shifts.filter((e) => !e.hadRecentInput);
  const cls = counted && counted.reduce((sum, e) => sum + e.value, 0);
  // What moved: a score alone does not say where to look. The largest shifts first, with the elements that moved.
  const shifted = counted && counted.filter((e) => e.value >= 0.005).sort((x, y) => y.value - x.value).slice(0, 5)
    .map((e) => ({ value: +e.value.toFixed(3), ms: Math.round(e.startTime),
      moved: [...new Set(e.sources.map((s) => (s.node?.nodeType === 1 ? s.node : s.node?.parentElement)).filter(Boolean).map(label))].slice(0, 3) }));
  const l = paints?.at(-1);
  const lcp = paints && (l ? { ms: Math.round(l.startTime), element: l.element ? label(l.element) : null } : 'none yet');

  const ogImage = meta('meta[property="og:image"]');
  const twitterCard = meta('meta[name="twitter:card"]');
  const canonical = meta('link[rel="canonical"]', 'href');
  const h1 = headings.filter((n) => n === 1).length;
  // A page served from this computer has no address of its own yet: the port adds the canonical link (references/seo.md).
  const local = /^(localhost|127\.0\.0\.1|\[::1\]|)$|\.localhost$/.test(location.hostname);
  // Written into the HTML by a development build, or left over from one: nobody else can open it.
  const mine = /^(localhost|127\.0\.0\.1|\[::1\])$/;
  const toHere = [...document.links].filter((a) => mine.test(a.hostname) && a.host !== location.host).map((a) => a.href);
  const overflow = document.documentElement.scrollWidth > vw + 1;
  // Limits from references/seo.md: a title over about 60 characters and a description over about 155 are cut off
  // in results; one under about 70 says too little.
  const seoProblems = [
    !title && 'no <title>',
    title.length > 60 && `title is ${title.length} characters (about 60 at most)`,
    !description && 'no meta description',
    description && description.length > 155 && `description is ${description.length} characters (about 155 at most)`,
    description && description.length < 70 && `description is ${description.length} characters (say more, 70 or more)`,
    !ogImage && 'no og:image (a 1200 by 630 still of the scene, references/seo.md)',
    twitterCard !== 'summary_large_image' && `twitter:card is ${twitterCard ? `"${twitterCard}"` : 'missing'}; use summary_large_image`,
    !canonical && !local && 'no canonical link',
    !document.documentElement.lang && 'no lang on <html>',
    !document.querySelector('link[rel~="icon"]') && 'no favicon (link rel="icon")',
    !jsonld.length && 'no JSON-LD',
    jsonld.includes('INVALID JSON') && 'a JSON-LD block does not parse',
  ].filter(Boolean);
  // Everything that needs fixing, in one list, so a reader can stop here. Targets count at phone widths only
  // (references/phones-a11y.md); the full lists stay below.
  const problems = [
    vw < 768 && small.length && `${small.length} target(s) under 44px tall: ${small.slice(0, 3).join('; ')}`,
    overflow && `horizontal overflow: the page is ${document.documentElement.scrollWidth}px wide at ${vw}px`,
    imagesNoAlt.length && `${imagesNoAlt.length} image(s) without alt`,
    oversized.length && `${oversized.length} oversized image(s)`,
    decorativeExposed.length && `not hidden from assistive tech: ${decorativeExposed.slice(0, 4).join(', ')}`,
    h1 !== 1 && `${h1} h1 elements; one is right`,
    skips && `${skips} skipped heading level(s)`,
    ...seoProblems,
    toHere.length && `${toHere.length} link(s) to this computer: ${[...new Set(toHere)].slice(0, 3).join(', ')}. In a development server that may be its own app; in the built page it is a mistake`,
    noopener.length && `${noopener.length} external link(s) without rel="noopener"`,
    cls !== null && cls >= 0.01 && `layout shift ${cls.toFixed(3)}; the target is 0 (see shifts for what moved)`,
  ].filter(Boolean);

  return {
    problems,
    viewport: `${vw}x${innerHeight}`,
    smallTargets: { count: small.length, samples: small.slice(0, 12) },
    horizontalOverflow: overflow,
    imagesWithoutAlt: imagesNoAlt,
    oversizedImages: oversized,
    decorativeNotHidden: decorativeExposed,
    headings: { h1, skips },
    seo: {
      title, titleLength: title.length,
      description, descriptionLength: description?.length ?? 0,
      problems: seoProblems,
      canonical,
      lang: document.documentElement.lang || null,
      ogImage,
      twitterCard,
      jsonld,
    },
    externalLinksWithoutNoopener: noopener,
    cls: cls === null ? null : +cls.toFixed(3),
    shifts: shifted ?? null,
    lcp,
  };
})();
