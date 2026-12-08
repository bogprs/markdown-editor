// Diagrams, math and code highlighting work when the app reopens straight into Preview on a slow phone.
// (The heavy libraries sit at the end of index.html; the app must not use them before they are parsed.)
const { chromium, devices, FILE_URL, ok } = require('./helpers.cjs');
const DOC = '# Startup\n\nInline $x^2$ math.\n\n```js\nconst a = 1;\n```\n\n```mermaid\ngraph LR; A-->B\n```\n';

(async () => {
  const b = await chromium.launch();
  for (const view of ['preview', 'toc']) {
    for (let run = 1; run <= 3; run++) {
      const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(String(e)));
      const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });   // slow phone
      await p.addInitScript(([doc, view]) => localStorage.setItem('mded.draft.v1', JSON.stringify({ text: doc, name: 'start.md', dirty: true, view, line: 0 })), [DOC, view]);
      await p.goto(FILE_URL);
      if (view === 'toc') await p.click('[data-view=preview]');
      await p.waitForFunction(() => document.querySelector('#pvBody .mmd svg, #pvBody .mmd.err'), null, { timeout: 30000 });
      const r = await p.evaluate(() => ({ katex: document.querySelectorAll('#pvBody .katex').length, hl: document.querySelectorAll('#pvBody .hljs-keyword').length, svg: document.querySelectorAll('#pvBody .mmd svg').length, err: (document.querySelector('#pvBody .mmd.err') || {}).textContent || '' }));
      ok(r.katex === 1 && r.hl >= 1 && r.svg === 1 && !errs.length, `reopen in ${view}, run ${run}: math ${r.katex}, code ${r.hl}, diagram ${r.svg}` + (r.err ? ' – ' + r.err.split('\n')[0] : '') + (errs.length ? ' – ' + errs[0] : ''));
      await ctx.close();
    }
  }
  // if loading ever fails, the diagram box offers a retry that works once the library can load
  {
    const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
    await p.goto(FILE_URL);
    await p.evaluate(() => { const el = document.getElementById('lib-mermaid'); window.__real = el.textContent; el.textContent = 'throw new Error("simulated load failure")'; });
    await p.locator('#ed').fill('```mermaid\ngraph LR; A-->B\n```\n'); await p.click('[data-view=preview]');
    await p.waitForSelector('#pvBody .mmd.retry', { timeout: 10000 });
    ok((await p.textContent('#pvBody .mmd')).includes('tap to try again'), 'failed diagram offers a retry');
    await p.evaluate(() => { document.getElementById('lib-mermaid').textContent = window.__real; });
    await p.locator('#pvBody .mmd').tap();
    await p.waitForSelector('#pvBody .mmd svg', { timeout: 15000 }).catch(() => {});
    ok(await p.$('#pvBody .mmd svg') !== null, 'tapping it renders the diagram');
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
