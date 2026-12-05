// Shared helpers for the browser tests (Playwright + Chromium, emulated Pixel 7).
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FILE_URL = 'file://' + path.join(ROOT, 'index.html');
const OUT = path.join(__dirname, 'output');          // screenshots for a human to look at; not committed
fs.mkdirSync(OUT, { recursive: true });

let playwright;
try { playwright = require('playwright'); }
catch (e) { console.error('Playwright is not installed. Install it with: npm i -g playwright && npx playwright install chromium'); process.exit(2); }

const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; };
const shot = name => path.join(OUT, name);

module.exports = { ...playwright, ROOT, FILE_URL, ok, shot };
