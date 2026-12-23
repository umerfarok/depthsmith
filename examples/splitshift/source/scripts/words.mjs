// After the build: the landing page's words go into sample.html, so they are read without a script.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { words } from '../.words/words.js';
const file = new URL('../../sample.html', import.meta.url), html = readFileSync(file, 'utf8'), empty = '<div id="root" data-at="/"></div>';
if (!html.includes(empty)) throw new Error('sample.html has no empty root to write the words into');
writeFileSync(file, html.replace(empty, () => `<div id="root" data-at="/">${words('/')}</div>`));
rmSync(new URL('../.words', import.meta.url), { recursive: true });
