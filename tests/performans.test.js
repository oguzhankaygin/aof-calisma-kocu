import test from 'node:test';
import assert from 'node:assert/strict';
import { sorulariOku, anahtariOku, uniteleriOku } from '../docs/lib/soru.js';
import { claudeYanitiOku, aciklamaIstemi } from '../docs/lib/claude.js';

const girdiler = [
  'x'.repeat(100000),
  '{'.repeat(100000),
  '-\n'.repeat(50000),
  ' '.repeat(49992) + '1) Soru\n' + ' '.repeat(49994) + 'A) Evet',
  '{"x" '.repeat(200) + '{'.repeat(99000),
];
const islemler = [
  sorulariOku,
  (s) => anahtariOku(s, 10),
  (s) => uniteleriOku(s, [1, 2, 3]),
  claudeYanitiOku,
  (s) => aciklamaIstemi([{ no: 1, kok: s }]),
];

test('100 KB kötü niyetli metin her ayrıştırıcıda 200 ms altında kalır', () => {
  for (const [islemNo, islem] of islemler.entries()) {
    for (const [girdiNo, girdi] of girdiler.entries()) {
      islem(girdi);
      const bas = performance.now();
      islem(girdi);
      const sure = performance.now() - bas;
      assert.ok(sure < 200, `İşlem ${islemNo}, girdi ${girdiNo}: ${sure.toFixed(1)} ms`);
    }
  }
});
