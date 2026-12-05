// The recent-files list shows as many entries as fit without pushing the file operations off screen.
const { chromium, devices, FILE_URL, ok, shot } = require('./helpers.cjs');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp] of [['tall', null], ['short', { width: 412, height: 420 }], ['tiny', { width: 412, height: 300 }]]) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], ...(vp ? { viewport: vp } : {}) }); const p = await ctx.newPage();
    await p.addInitScript(() => { if (!localStorage.getItem('mded.recent.v1')) localStorage.setItem('mded.recent.v1', JSON.stringify(Array.from({ length: 20 }, (_, i) => ({ name: 'file-' + (i + 1) + '.md', ts: 1, text: '# f' + i })))); });
    await p.goto(FILE_URL); await p.waitForTimeout(300); await p.tap('#menuBtn'); await p.waitForTimeout(100);
    const r = await p.evaluate(() => { const m = document.getElementById('menu'), s = document.querySelector('[data-act=saveas]').getBoundingClientRect(); return { n: document.querySelectorAll('#recent button').length, overflow: m.scrollHeight - m.clientHeight, saveAsVisible: s.bottom <= innerHeight, color: getComputedStyle(document.getElementById('fileName')).color }; });
    if (name === 'tall') {
      ok(r.n >= 5 && r.overflow <= 1 && r.saveAsVisible, `tall screen: ${r.n} recent files, file operations visible`);
      ok(r.color === 'rgb(168, 26, 50)', 'current file name in theme red');
      await p.screenshot({ path: shot('recent.png') });
    } else if (name === 'short') ok(r.n >= 1 && r.overflow <= 1, `short screen: list shrinks to ${r.n}, no overflow`);
    else ok(r.n === 0, 'tiny screen: recent list hidden');
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
