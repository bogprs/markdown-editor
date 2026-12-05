const { chromium, devices, ROOT, FILE_URL, ok, shot } = require('./helpers.cjs');
const filler = n => Array.from({ length: n }, (_, i) => `Filler paragraph ${i} with enough words to wrap across the narrow phone screen a couple of times here.\n`).join('\n');
const DOC = ['# Contents', '', '* [SYS](#01-sys)', '* [SW](#02-sw)', '* [Heading link](#plain-heading)', '* [Missing](#nope)', '', 'Inline [jump to SW](#02-sw) and an external [SYS](https:\\\\www.sample.com) link.', '', filler(12),
  '<a name="01-sys">', '</a>', '', '## System', '', filler(10), '<a name="02-sw">', '</a>', '', '## Software', '', filler(10), '## Plain heading', '', filler(10)].join('\n');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); await ctx.route(/^https:\/\/www\.sample\.com\//, r => r.fulfill({ body: 'external page', contentType: 'text/plain' })); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE_URL);
  await page.locator('#ed').fill(DOC);
  const lines = DOC.split('\n'), L = s => lines.indexOf(s);
  const topOf = sel => page.evaluate(sel => { const el = document.querySelector(sel), pv = document.getElementById('pv'); return Math.round(el.getBoundingClientRect().top - pv.getBoundingClientRect().top); }, sel);
  const view2 = (hSel, hText, elSel, elText) => page.evaluate(([hSel, hText, elSel, elText]) => { const pv = document.getElementById('pv').getBoundingClientRect(); const h = [...document.querySelectorAll(hSel)].find(e => e.textContent.trim() === hText).getBoundingClientRect(); const el = [...document.querySelectorAll(elSel)].find(e => !elText || e.textContent === elText).getBoundingClientRect(); return [Math.round(h.top - pv.top), el.top >= pv.top && el.bottom <= pv.bottom]; }, [hSel, hText, elSel, elText]);
  const dtap = async (x, y) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(90); await page.touchscreen.tap(x, y); await page.waitForTimeout(550); };
  const edLine = () => page.evaluate(() => { const ta = document.getElementById('ed'); return ta.value.slice(0, ta.selectionStart).split('\n').length - 1; });
  const lineY = line => page.evaluate(line => { const ta = document.getElementById('ed'), m = document.getElementById('mirror'); m.style.width = ta.clientWidth + 'px'; m.innerHTML = ''; for (const l of ta.value.split('\n')) { const d = document.createElement('div'); d.textContent = l || '​'; m.appendChild(d); } const y = m.children[line].offsetTop; m.innerHTML = ''; return y - ta.scrollTop; }, line);
  // a line counts as "at the top" when it sits at the jump offset, or the editor cannot scroll any higher
  const edAtTop = async line => { const y = await lineY(line), st = await page.evaluate(() => document.getElementById('ed').scrollTop); return Math.abs(y - 8) < 3 || (st === 0 && y <= 14); };
  const tapLine = async (line, xOff = 40) => { const bb = await page.locator('#ed').boundingBox(); await dtap(bb.x + xOff, bb.y + await lineY(line) + 12); };

  // ---------- preview
  await page.click('[data-view=preview]'); await page.waitForTimeout(300);
  const marks = await page.$$eval('#pvBody .anchor-mark', a => a.map(x => x.textContent));
  ok(JSON.stringify(marks) === '["01-sys","02-sw"]', 'labels are visible in preview ' + JSON.stringify(marks));
  await page.screenshot({ path: shot('links-top.png') });
  await page.locator('#pvBody a', { hasText: 'SYS' }).first().tap(); await page.waitForTimeout(300);
  ok(Math.abs(await topOf('a[name="01-sys"]') - 8) < 3, 'tap link -> label at top');
  await page.screenshot({ path: shot('links-label.png') });
  await page.locator('a[name="01-sys"]').tap(); await page.waitForTimeout(300);
  { const v = await view2('#pvBody h1', 'Contents', '#pvBody a[href="#01-sys"]'); ok(Math.abs(v[0] - 8) < 3 && v[1], 'tap label -> back: "Contents" header at top, link visible ' + v); }
  // label with two links: comes back to the one used
  await page.locator('#pvBody a', { hasText: 'jump to SW' }).tap(); await page.waitForTimeout(300);
  ok(Math.abs(await topOf('a[name="02-sw"]') - 8) < 3, 'inline link -> label');
  await page.locator('a[name="02-sw"]').tap(); await page.waitForTimeout(300);
  { const v = await view2('#pvBody h1', 'Contents', '#pvBody a', 'jump to SW'); ok(Math.abs(v[0] - 8) < 3 && v[1], 'label -> back to the link that was used: "Contents" header at top, that link visible ' + v); }
  await page.locator('#pvBody a', { hasText: 'Heading link' }).tap(); await page.waitForTimeout(300);
  ok((await page.evaluate(() => [...document.querySelectorAll('#pvBody h2')].some(h => Math.abs(h.getBoundingClientRect().top - document.getElementById('pv').getBoundingClientRect().top) < 40 && h.textContent === 'Plain heading'))), 'link to a header slug');
  await page.evaluate(() => document.getElementById('pv').scrollTop = 0);
  await page.locator('#pvBody a', { hasText: 'Missing' }).tap(); await page.waitForTimeout(200);
  ok((await page.textContent('#toast')).includes('not found'), 'missing label reported');
  const ext = await page.$eval('#pvBody a[target=_blank]', a => [a.href, a.target, a.rel]);
  ok(ext[0] === 'https://www.sample.com/' && ext[1] === '_blank', 'external link opens new tab: ' + ext.join(' '));
  const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null), page.locator('#pvBody a[target=_blank]').tap()]);
  ok(!!popup, 'external link tap opens a new tab'); if (popup) { ok(popup.url() === 'https://www.sample.com/', 'new tab shows the web address ' + popup.url()); await popup.close(); }

  // ---------- edit
  await page.click('[data-view=edit]'); await page.evaluate(() => document.getElementById('ed').scrollTop = 0); await page.waitForTimeout(100);
  await tapLine(L('* [SYS](#01-sys)'), 70);
  ok(await edLine() === L('<a name="01-sys">') && Math.abs(await lineY(L('<a name="01-sys">')) - 8) < 3, 'edit: double-tap link -> label line at top');
  await page.screenshot({ path: shot('links-edit.png') });
  await tapLine(L('<a name="01-sys">'), 80);
  ok(await edLine() === L('* [SYS](#01-sys)') && await edAtTop(L('# Contents')), 'edit: double-tap label -> caret on link, "Contents" header at top');
  await page.evaluate(() => document.getElementById('ed').scrollTop = 0);
  await tapLine(L('Inline [jump to SW](#02-sw) and an external [SYS](https:\\\\www.sample.com) link.'), 120);
  ok(await edLine() === L('<a name="02-sw">'), 'edit: inline link -> label');
  await tapLine(L('</a>') === L('<a name="02-sw">') + 1 ? L('<a name="02-sw">') + 1 : L('<a name="02-sw">'), 30);
  ok(await edAtTop(L('# Contents')) && await edLine() === L('Inline [jump to SW](#02-sw) and an external [SYS](https:\\\\www.sample.com) link.'), 'edit: label (closing line) -> caret on the link used, "Contents" header at top');
  await page.evaluate(() => document.getElementById('ed').scrollTop = 0);
  await tapLine(L('* [Heading link](#plain-heading)'), 80);
  ok(await edLine() === L('## Plain heading') && await page.evaluate(() => document.querySelector('.seg [aria-selected=true]').dataset.view) === 'edit', 'edit: link to header slug');
  await tapLine(L('## Plain heading'), 60);
  ok(await page.evaluate(() => document.querySelector('.seg [aria-selected=true]').dataset.view) === 'preview', 'edit: header double-tap still opens preview');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join('; ') : '')); await b.close();
})();
