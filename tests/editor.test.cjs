const { chromium, devices, ROOT, FILE_URL, ok, shot } = require('./helpers.cjs');
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
let sec = []; for (let i = 1; i <= 12; i++) { sec.push(`${i % 3 == 1 ? '#' : i % 3 == 2 ? '##' : '###'} Section ${i} title`, '', `Paragraph for section ${i} with enough words to wrap across the narrow phone screen several times so mapping is exercised properly here.`, '', '- item a', '- item b', '', `More text in section ${i}.`, ''); }
const DOC = ['# Top *Title*', '', 'Intro $E=mc^2$ and price $5 and $10.', '', '- [ ] task one', '- [x] task two', '', '```js', 'const a = 1; // c', '# not a heading', '```', '', '$$', '\\int_0^1 x^2 dx', '$$', '', '```mermaid', 'graph TD; A-->B;', '```', '', '| a | b |', '|---|---|', '| 1 | 2 |', '', 'Setext Head', '-----------', '', ...sec].join('\n');
(async () => {
  await new Promise(r => srv.listen(0, r)); const BASE = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE);
  await page.locator('#ed').fill(DOC);
  const lineOf = s => DOC.split('\n').indexOf(s);
  const lineY = line => page.evaluate(line => { const ta = document.getElementById('ed'), m = document.getElementById('mirror'); m.style.width = ta.clientWidth + 'px'; m.innerHTML = ''; for (const l of ta.value.split('\n')) { const d = document.createElement('div'); d.textContent = l || '​'; m.appendChild(d); } const y = m.children[line].offsetTop; m.innerHTML = ''; return y; }, line);
  const dtap = async (x, y) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(90); await page.touchscreen.tap(x, y); await page.waitForTimeout(550); };
  const view = () => page.evaluate(() => document.querySelector('.seg [aria-selected=true]').dataset.view);
  const pvTop = () => page.evaluate(() => { const pv = document.getElementById('pv'); for (const b of pv.firstElementChild.children) if (b.offsetTop + b.offsetHeight > pv.scrollTop + 10) return { line: b._line, text: b.textContent.slice(0, 30), delta: b.offsetTop - pv.scrollTop }; });

  // preview rendering
  await page.click('[data-view=preview]'); await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ h: document.querySelectorAll('#pvBody h1,#pvBody h2,#pvBody h3').length, katex: document.querySelectorAll('#pvBody .katex').length, hl: document.querySelectorAll('#pvBody .hljs-keyword').length, svg: document.querySelectorAll('#pvBody .mmd svg').length, boxes: [...document.querySelectorAll('#pvBody input')].map(i => !i.disabled + ':' + i.checked), table: !!document.querySelector('#pvBody table'), txt: document.querySelector('#pvBody p').textContent }));
  ok(r.h === 14 && r.katex === 2 && r.hl >= 1 && r.svg === 1 && r.table, 'rich preview (headings, math, code, mermaid, table)');
  ok(r.txt.includes('price $5 and $10'), 'currency not treated as math');
  await page.screenshot({ path: shot('preview.png') });
  // checkbox
  await page.locator('#pvBody input').first().tap();
  ok((await page.inputValue('#ed')).includes('- [x] task one'), 'checkbox toggles source');
  // TOC
  await page.click('[data-view=toc]');
  const toc = await page.$$eval('#toc button', bs => bs.map(b => b.className + '|' + b.textContent));
  ok(toc.length === 14 && toc[0].includes('Top Title'), 'toc entries');
  await page.screenshot({ path: shot('toc.png') });
  // toc single tap -> preview at heading
  await page.locator('#toc button', { hasText: 'Section 5 title' }).tap(); await page.waitForTimeout(500);
  let t = await pvTop(); ok(await view() === 'preview' && t.line === lineOf('## Section 5 title') && Math.abs(t.delta - 8) < 2, 'toc tap -> preview at header');
  await page.screenshot({ path: shot('preview5.png') });
  // preview double tap header -> edit
  const hb = await page.locator('#pvBody h3', { hasText: 'Section 6 title' }).boundingBox();
  await dtap(hb.x + 40, hb.y + 10);
  let y6 = await lineY(lineOf('### Section 6 title')), stp = await page.evaluate(() => document.getElementById('ed').scrollTop);
  ok(await view() === 'edit' && Math.abs(y6 - 8 - stp) < 2, `preview dbl-tap -> edit at header (line y ${y6}, scrollTop ${stp})`);
  await page.screenshot({ path: shot('edit6.png') });
  // edit double tap header -> preview. Section 7 header is below in view
  const y7 = await lineY(lineOf('# Section 7 title')); const tb = await page.locator('#ed').boundingBox();
  await dtap(tb.x + 60, tb.y + (y7 - stp) + 12);
  t = await pvTop(); ok(await view() === 'preview' && t.line === lineOf('# Section 7 title'), 'edit dbl-tap -> preview at header');
  // double tap on non-header in preview does nothing
  const pb = await page.locator('#pvBody p', { hasText: 'Paragraph for section 7' }).boundingBox(); await dtap(pb.x + 30, pb.y + 10);
  ok(await view() === 'preview', 'dbl-tap non-header ignored');
  // toc double tap -> edit
  await page.click('[data-view=toc]');
  ok((await page.$eval('#toc .cur', e => e.textContent)) === 'Section 7 title', 'toc highlights current');
  const bb = await page.locator('#toc button', { hasText: 'Section 9 title' }).boundingBox(); await dtap(bb.x + 50, bb.y + 15); await page.waitForTimeout(400);
  const y9 = await lineY(lineOf('### Section 9 title')); stp = await page.evaluate(() => document.getElementById('ed').scrollTop);
  ok(await view() === 'edit' && Math.abs(y9 - 8 - stp) < 2, 'toc dbl-tap -> edit at header');
  // button round trip keeps position
  await page.click('[data-view=preview]'); t = await pvTop(); 
  ok(t.line === lineOf('### Section 9 title'), 'edit->preview via button keeps top line');
  await page.click('[data-view=edit]'); const stp2 = await page.evaluate(() => document.getElementById('ed').scrollTop);
  ok(Math.abs(stp2 - stp) < 30, `preview->edit round trip (${stp} vs ${stp2})`);
  // mid-paragraph position
  await page.evaluate(() => document.getElementById('ed').scrollTop += 130); await page.click('[data-view=preview]'); 
  // last heading can reach top
  await page.click('[data-view=toc]'); await page.locator('#toc button', { hasText: 'Section 12 title' }).tap(); await page.waitForTimeout(500);
  t = await pvTop(); ok(t.line === lineOf('### Section 12 title') && Math.abs(t.delta - 8) < 2, 'last header reaches top in preview');
  const h12 = await page.locator('#pvBody h3', { hasText: 'Section 12' }).boundingBox(); await dtap(h12.x + 30, h12.y + 8);
  const y12 = await lineY(lineOf('### Section 12 title')); stp = await page.evaluate(() => document.getElementById('ed').scrollTop);
  ok(await view() === 'edit' && Math.abs(y12 - 8 - stp) < 2, `last header reaches top in edit (${y12} ${stp})`);
  // menu + file ops with mocked pickers
  await page.addInitScript(() => { window.__w = []; const mk = name => ({ name, kind: 'file', queryPermission: async () => 'granted', getFile: async () => new File(['# Opened\r\n\r\ntext'], name), createWritable: async () => ({ write: async d => window.__w.push([name, d.length]), close: async () => {} }) }); window.showSaveFilePicker = async o => { window.__sug = o.suggestedName; return mk('notes.md'); }; window.showOpenFilePicker = async () => [mk('opened.md')]; });
  await page.evaluate(() => { window.__w = []; const mk = name => ({ name, kind: 'file', queryPermission: async () => 'granted', getFile: async () => new File(['# Opened\r\n\r\ntext'], name), createWritable: async () => ({ write: async d => window.__w.push([name, d.length]), close: async () => {} }) }); window.showSaveFilePicker = async o => { window.__sug = o.suggestedName; return mk('notes.md'); }; window.showOpenFilePicker = async () => [mk('opened.md')]; });
  await page.tap('#menuBtn'); await page.screenshot({ path: shot('menu.png') });
  ok(await page.isVisible('#dirtyDot'), 'dirty dot shown');
  await page.tap('[data-act=save]'); await page.waitForTimeout(200);
  await page.tap('#menuBtn'); await page.tap('[data-act=save]'); await page.waitForTimeout(200);
  const w = await page.evaluate(() => [window.__w, window.__sug, document.title]); 
  ok(w[0].length === 2 && w[0][1][0] === 'notes.md' && w[1] === 'Top-Title.md' && w[2].startsWith('notes.md'), 'save as then save to same handle');
  // draft persists
  await page.locator('#ed').pressSequentially('X'); await page.waitForTimeout(600); await page.reload();
  ok((await page.inputValue('#ed')).length === DOC.length + 1 && (await page.title()).startsWith('• notes.md'), 'draft restored after reload');
  // open
  await page.tap('#menuBtn'); await page.tap('[data-act=open]'); await page.waitForTimeout(200);
  ok(await page.isVisible('#dlg'), 'discard confirmation'); await page.screenshot({ path: shot('dlg.png') }); await page.tap('#dlgOk'); await page.waitForTimeout(300);
  ok((await page.inputValue('#ed')) === '# Opened\n\ntext', 'open file'); 
  ok(await view() === 'toc', 'opened file starts on TOC');
  await page.tap('#menuBtn'); await page.waitForTimeout(100); await page.screenshot({ path: shot('menu2.png') });
  const rec = await page.$$eval('#recent button', bs => bs.map(b => b.textContent)); 
  ok(rec.length === 1 && rec[0] === 'notes.md', 'recent list shows previous file, not current');
  await page.tap('#recent button'); await page.waitForTimeout(300);
  ok((await page.inputValue('#ed')).startsWith('# Top *Title*') && (await page.title()).startsWith('notes.md'), 'recent file reopens');
  ok(await page.$('[data-act=share]') === null, 'no Share item in the menu');
  await page.tap('#menuBtn'); await page.tap('[data-act=new]'); await page.waitForTimeout(200);
  ok((await page.inputValue('#ed')) === '' && (await page.title()).startsWith('untitled.md') && await view() === 'edit', 'new file');
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }); ok(sw, 'service worker active');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join('; ') : ''));
  // file:// mode
  const p2 = await ctx.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(String(e)));
  await p2.goto(FILE_URL); await p2.locator('#ed').fill('# A\n\n$x^2$\n\n```mermaid\ngraph LR; A-->B\n```'); await p2.click('[data-view=preview]'); await p2.waitForTimeout(1500);
  ok(await p2.evaluate(() => !!document.querySelector('.katex') && !!document.querySelector('.mmd svg')), 'works from file://'); await p2.screenshot({ path: shot('file.png') }); ok(e2.length === 0, 'no page errors' + (e2.length ? ': ' + e2.join('; ') : ''));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
