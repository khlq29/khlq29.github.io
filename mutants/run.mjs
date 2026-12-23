// Tests the tests: makes one mistake from list.mjs at a time, and each time the right test has to fail.
// usage: npm run mutants                all of them
//        npm run mutants -- "red box"   only those with these words in them
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mutants } from './list.mjs';

const root = new URL('../', import.meta.url);
const playwright = fileURLToPath(new URL('node_modules/@playwright/test/cli.js', root));
const words = process.argv.slice(2).join(' ').toLowerCase();
const chosen = Object.entries(mutants)
  .flatMap(([test, mistakes]) => mistakes.map((mistake) => [test, ...mistake]))
  .filter(([test, mistake]) => `${test} ${mistake}`.toLowerCase().includes(words));

/** Runs the tests with these words in their name. */
function passes(test, stdio = 'ignore') {
  const quick = ['--project=Chromium', '--reporter=dot', '--trace=off', '--pass-with-no-tests'];
  const { status } = spawnSync(process.execPath, [playwright, 'test', ...quick, '-g', test], {
    cwd: root,
    stdio,
  });
  if (status !== 0 && status !== 1) throw new Error('Stopped');
  return status === 0;
}

process.on('SIGINT', () => {}); // Ctrl+C stops the test, and then "finally" puts the page back
const server = spawn(process.execPath, ['serve.mjs'], { cwd: root, stdio: 'ignore' }); // one for all tests
const missed = [];
try {
  const tests = [...new Set(chosen.map(([test]) => test))];
  if (!passes(tests.join('|'), 'inherit')) throw new Error('First make the tests pass without a mistake');

  for (const [test, mistake, file, right, wrong] of chosen) {
    const path = new URL(`site/${file}`, root);
    const page = readFileSync(path, 'utf8');
    if (page.split(right).length !== 2) throw new Error(`Not exactly once in ${file}: ${right}`);
    try {
      writeFileSync(
        path,
        page.replace(right, () => wrong),
      );
      const isCaught = !passes(test);
      console.log(isCaught ? '✓ caught' : '✗ MISSED', mistake);
      if (!isCaught) missed.push(mistake);
    } finally {
      writeFileSync(path, page);
    }
  }
} finally {
  server.kill();
}
console.log(`\n${chosen.length - missed.length} of ${chosen.length} mistakes caught`);
if (missed.length) process.exitCode = 1;
