import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = new URL('../docs/', import.meta.url);
const oku = (yol) => readFileSync(new URL(yol, kok));
const manifest = JSON.parse(oku('manifest.webmanifest'));
const sw = oku('sw.js').toString();

test('önbellek listesi, manifest ve ikon boyutları yayın dosyalarıyla tutarlı', () => {
  const { surum, dosyalar: onbellek } = vm.runInNewContext(
    sw + '\n({ surum: ONBELLEK, dosyalar: Array.from(DOSYALAR) });', {
      URL, self: { registration: { scope: 'https://example.test/alt/' }, addEventListener() {} },
    });
  assert.equal(surum, 'aof-kocu-https://example.test/alt/v4');
  assert.ok(onbellek.includes('./lib/paylas.js'));
  const dosyalar = readdirSync(kok, { recursive: true, withFileTypes: true })
    .filter((girdi) => girdi.isFile())
    .map((girdi) => './' + relative(fileURLToPath(kok), resolve(girdi.parentPath, girdi.name)))
    .filter((girdi) => girdi !== './sw.js');
  assert.deepEqual([...onbellek].sort(), dosyalar.sort());
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const { src, type, sizes } of manifest.icons) {
    assert.ok(onbellek.includes(src));
    const icerik = oku(src);
    if (type === 'image/png') {
      assert.equal(icerik.subarray(1, 4).toString(), 'PNG');
      assert.equal(`${icerik.readUInt32BE(16)}x${icerik.readUInt32BE(20)}`, sizes);
    }
  }
});

test('çevrimdışı alt dizin girişi ve site dışı isteklerin kapsamı', async () => {
  const olaylar = new Map();
  const scope = 'https://example.test/alt/';
  vm.runInNewContext(sw, {
    URL,
    self: { registration: { scope }, addEventListener: (ad, dinle) => olaylar.set(ad, dinle) },
    caches: { open: async () => ({ match: async (yol) => yol === scope + 'index.html' ? 'çevrimdışı sayfa' : undefined }) },
  });
  let yanit;
  const dene = (url, mode) => olaylar.get('fetch')({
    request: { method: 'GET', url, mode }, respondWith: (sonuc) => { yanit = sonuc; },
  });
  dene(scope + '?a=1', 'navigate');
  assert.equal(await yanit, 'çevrimdışı sayfa');
  yanit = undefined;
  dene('https://claude.ai/new', 'navigate');
  dene('https://example.test/baska/', 'navigate');
  assert.equal(yanit, undefined);
});
