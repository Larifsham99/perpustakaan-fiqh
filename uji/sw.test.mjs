// Satu fail hilang dalam FAIL menggagalkan pemasangan cache, dan pengguna akan kekal pada versi lama.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, globSync } from 'node:fs';

const akar = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', akar), 'utf8');
const { FAIL, DITERBIT } = new Function('self', sw + ';return { FAIL, DITERBIT }')({ addEventListener() {} });

test('semua fail dalam FAIL wujud', () => {
  for (const f of FAIL) assert.ok(existsSync(new URL(f, akar)), f);
});

test('semua fail aplikasi disenaraikan dalam FAIL', () => {
  const ada = globSync(['*.{js,css,json}', 'kitab/*.json', 'talaqqi/*.css', 'talaqqi/{js,vendor}/*.{js,json}', 'imej/*', 'vendor/fonts/*.woff2'], { cwd: akar.pathname });
  assert.ok(ada.length > 20);
  for (const f of ada) if (f !== 'sw.js') assert.ok(FAIL.includes(f), f);
});

test('tanda versi boleh diganti semasa deploy', () => {
  assert.equal(DITERBIT, false);
  assert.equal(sw.split("'fiqah-dev'").length, 2);
});
