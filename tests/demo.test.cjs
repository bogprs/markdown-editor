// demo.md renders every feature it demonstrates, and every in-document link in it resolves.
const fs = require('fs'), path = require('path');
const { chromium, devices, ROOT, FILE_URL, ok, shot } = require('./helpers.cjs');
const DEMO = fs.readFileSync(path.join(ROOT, 'demo.md'), 'utf8');

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(FILE_URL); await p.locator('#ed').fill(DEMO);
  await p.click('[data-view=preview]'); await p.waitForFunction(() => document.querySelector('#pvBody .mmd svg, #pvBody .mmd.err'), null, { timeout: 15000 });
  const r = await p.evaluate(() => {
    const q = s => document.querySelectorAll('#pvBody ' + s);
    return {
      headers: q('h1, h2, h3').length, h4: q('h4').length, labels: q('.anchor-mark').length,
      bold: q('strong').length, italic: q('em').length, strike: q('del').length,
      tasks: [...q('input[type=checkbox]')].filter(x => !x.disabled).length,
      table: q('table').length, highlighted: q('pre code.hljs .hljs-keyword').length,
      math: q('.katex').length, mathDisplay: q('.math-d .katex-display, .math-d .katex').length,
      diagram: q('.mmd svg').length, diagramError: q('.mmd.err').length, quote: q('blockquote').length,
      rule: q('hr').length, kbd: q('kbd').length, img: [...q('img')].filter(i => i.complete && i.naturalWidth > 0).length,
      prices: [...q('p')].some(x => x.textContent.includes('such as $5 and $10')),
      web: [...q('a[target=_blank]')].map(a => a.href),
    };
  });
  ok(r.headers >= 15 && r.h4 === 1, `headers rendered (${r.headers} in levels 1–3, ${r.h4} level 4)`);
  ok(r.bold && r.italic && r.strike, 'bold, italic and strikethrough');
  ok(r.tasks === 3, `3 tappable task boxes (${r.tasks})`);
  ok(r.table === 1 && r.quote === 1 && r.rule >= 1 && r.kbd === 2, 'table, quote, rule and <kbd>');
  ok(r.highlighted >= 2, 'code blocks are highlighted');
  ok(r.math === 3 && r.mathDisplay >= 1 && r.prices, `math renders (${r.math} formulas), prices left alone`);
  ok(r.diagram === 2 && r.diagramError === 0, `mermaid diagrams render, including <br/> labels (${r.diagram})`);
  ok(r.img === 1, 'inline image loads');
  ok(r.web.includes('https://commonmark.org/') && r.web.includes('https://www.example.com/'), 'web links open in a new tab, backslash address fixed');
  ok(r.labels === 10, `labels shown as tags (${r.labels})`);
  await p.screenshot({ path: shot('demo-top.png') });

  // every in-document link resolves, except the deliberately missing one
  const links = await p.$$eval('#pvBody a[href^="#"]', as => as.map(a => a.getAttribute('href')));
  const unresolved = [];
  for (const href of new Set(links)) {
    await p.evaluate(() => { document.getElementById('pv').scrollTop = 0; document.getElementById('toast').textContent = ''; });
    await p.locator(`#pvBody a[href="${href}"]`).first().evaluate(a => a.click());
    await p.waitForTimeout(80);
    if ((await p.textContent('#toast')).includes('not found')) unresolved.push(href);
  }
  ok(JSON.stringify(unresolved) === '["#no-such-label"]', `all ${new Set(links).size} in-document links resolve except the demo's missing one ${JSON.stringify(unresolved)}`);

  await p.click('[data-view=toc]');
  const toc = await p.$$eval('#toc button', bs => bs.map(b => b.textContent));
  ok(toc.length === r.headers && !toc.includes('A fourth-level header'), `TOC lists ${toc.length} headers, level 4 left out`);
  await p.screenshot({ path: shot('demo-toc.png') });
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join('; ') : ''));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
