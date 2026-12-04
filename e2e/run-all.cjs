// Runs every browser suite against one running app.
// Usage: npm run test:e2e -- http://127.0.0.1:5173   (or the `npm run preview` URL)
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const base = process.argv[2] || 'http://127.0.0.1:5173';
const suites = ['browser-checks', 'regression-checks', 'navigation-checks', 'walkthrough-checks', 'search-checks'];
let failed = 0;
for (const suite of suites) {
  console.log(`\n=== ${suite} (${base})`);
  const r = spawnSync(process.execPath, [path.join(__dirname, `${suite}.cjs`), base], { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} suite(s) failed` : '\nAll browser suites passed');
process.exit(failed ? 1 : 0);
