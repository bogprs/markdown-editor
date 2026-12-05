// Runs every tests/*.test.cjs one after another; exits non-zero if any test failed.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.cjs')).sort();
const failed = [];
for (const f of files) {
  console.log(`\n=== ${f}`);
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (r.status !== 0) failed.push(f);
}
console.log(`\n${files.length - failed.length}/${files.length} test files passed` + (failed.length ? ' – failed: ' + failed.join(', ') : ''));
process.exit(failed.length ? 1 : 0);
