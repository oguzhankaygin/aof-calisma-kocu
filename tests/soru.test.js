import test from 'node:test';
import assert from 'node:assert/strict';
import { sorulariOku, anahtariOku, uniteleriOku } from '../docs/lib/soru.js';

test('PDF metninde satır devamları, sayfa numaraları ve yan yana seçenekler', () => {
  const { sorular, uyarilar } = sorulariOku(`
2023-2024 Güz Dönemi
1. Yılmaz vd. (2019) ve A. Kaya ve Akın (2021) hangi
   kavrama işaret eder?
A) Gözlem    b) Deney C) Çıkarım
42
DİĞER SAYFAYA GEÇİNİZ
Soru 2: Bir ölçümün birimi hangisidir?
A. Saniye B. Metre
2 / 4
3) Sonuç 3.14 olarak verilmiştir. Bu hangi sayıdır?
A) Pi B) Altın oran
`);
  assert.deepEqual(uyarilar, []);
  assert.equal(sorular[0].kok, 'Yılmaz vd. (2019) ve A. Kaya ve Akın (2021) hangi kavrama işaret eder?');
  assert.deepEqual(sorular[0].secenekler, { A: 'Gözlem', B: 'Deney', C: 'Çıkarım' });
  assert.deepEqual(sorular.map(({ no }) => no), [1, 2, 3]);
  assert.equal(sorular[2].kok, 'Sonuç 3.14 olarak verilmiştir. Bu hangi sayıdır?');
});

test('numara sırası, boş ve kesintili seçenekler için uyarı', () => {
  const { sorular, uyarilar } = sorulariOku('1) İlk soru A) C) Dolu\n3. Son soru A) Dolu B) Dolu');
  assert.equal(sorular.length, 2);
  assert.equal(uyarilar.length, 2);
});

test('numaralı anahtarda farklı ayraçlar ve iptal işaretleri', () => {
  assert.deepEqual(anahtariOku('1-C 2.A\n3) İPTAL\n4: X\n5-*\n6) iptal', 6), {
    anahtar: { 1: 'C', 2: 'A', 3: null, 4: null, 5: null, 6: null }, uyarilar: [],
  });
});

test('bitişik anahtar uzunluğu ve kesintili numaralara eşleme', () => {
  assert.deepEqual(anahtariOku('CaX*', [1, 3, 7, 8]), {
    anahtar: { 1: 'C', 3: 'A', 7: null, 8: null }, uyarilar: [],
  });
  assert.ok(anahtariOku('CA', 3).uyarilar.length);
  assert.ok(anahtariOku('1-A 3-B', 2).uyarilar.length);
});

test('ünite aralıkları, son eşlemenin önceliği ve Genel varsayılanı', () => {
  assert.deepEqual(uniteleriOku('1-3: Temel\n2: Başka\n4–6: Ölçme', [1, 2, 4, 9]), {
    1: 'Temel', 2: 'Başka', 4: 'Ölçme', 9: 'Genel',
  });
  assert.deepEqual(uniteleriOku('1-2: Temel'), { 1: 'Temel', 2: 'Temel' });
  assert.deepEqual(uniteleriOku('100-9007199254740991: Büyük', [1, 500]), { 1: 'Genel', 500: 'Büyük' });
});
