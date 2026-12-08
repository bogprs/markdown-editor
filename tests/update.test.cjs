// The installed app picks up a new release on the next launch, even when the server says files may be cached.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices, ROOT, ok } = require('./helpers.cjs');
let release = 'v1';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let p = q.url.split('?')[0]; if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(f);
  if (p === '/index.html') body = Buffer.from(body.toString().replace('<title>Markdown Editor</title>', `<title>Markdown Editor</title><meta name="release" content="${release}">`));
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain', 'cache-control': 'max-age=600' });   // like GitHub Pages
  r.end(body);
});
(async () => {
  await new Promise(r => srv.listen(0, r)); const BASE = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const rel = () => p.evaluate(() => (document.querySelector('meta[name=release]') || {}).content);
  await p.goto(BASE); await p.evaluate(() => navigator.serviceWorker.ready); await p.goto(BASE); await p.waitForTimeout(500);
  ok(await rel() === 'v1', 'installed and served offline-ready');
  release = 'v2';                                   // a new release is published
  await p.goto('about:blank'); await p.goto(BASE); await p.waitForTimeout(800);    // launch 1: old copy shown, new one fetched in the background
  await p.goto('about:blank'); await p.goto(BASE); await p.waitForTimeout(300);    // launch 2
  ok(await rel() === 'v2', `new release shown on the second launch (got ${await rel()})`);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
