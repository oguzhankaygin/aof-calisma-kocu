import test from 'node:test';
import assert from 'node:assert/strict';
import { puanla, kalibrasyon, uniteOzeti, calismaPlani } from '../docs/lib/analiz.js';

const sorular = [1, 2, 3, 4, 5].map((no) => ({ no }));
const anahtar = { 1: 'A', 2: 'B', 3: null, 4: 'C', 5: 'D' };
const cevaplar = {
  1: { secenek: 'A', guven: 'tahmin' },
  2: { secenek: 'A', guven: 'emin' },
  3: { secenek: 'C', guven: 'emin' },
  4: { secenek: 'C', guven: 'kararsiz' },
};

test('iptal puan dışı kalır ve yanlış götürme ham netle hesaplanır', () => {
  const kural = (yanlisGoturur) => puanla(sorular, anahtar, cevaplar, { yanlisGoturur });
  const { ayrinti, ...ozet } = kural(4);
  assert.deepEqual(ozet, { dogru: 2, yanlis: 1, bos: 1, iptal: 1, eksik: 0, gecerli: 4, net: 1.75, puan: 43.75 });
  assert.equal(kural(0).puan, 50);
  assert.equal(kural(3).puan, 41.67);
  assert.equal(ayrinti[2].durum, 'iptal');
  assert.equal(puanla([{ no: 2 }], anahtar, cevaplar, { yanlisGoturur: 4 }).puan, -25);
  assert.equal(puanla([{ no: 3 }], anahtar, cevaplar).puan, 0);
});

test('kalibrasyon listeleri ve ünite önceliği', () => {
  const { ayrinti } = puanla(sorular, anahtar, cevaplar);
  const { duzeyler, eminYanlis, tahminDogru } = kalibrasyon(ayrinti);
  assert.deepEqual(eminYanlis.map((s) => s.no), [2]);
  assert.deepEqual(tahminDogru.map((s) => s.no), [1]);
  assert.deepEqual(duzeyler.emin, { dogru: 0, toplam: 1, oran: 0 });
  assert.deepEqual(duzeyler.tahmin, { dogru: 1, toplam: 1, oran: 1 });
  const uniteler = uniteOzeti(ayrinti, { 1: 'Konu', 2: 'Konu' });
  assert.deepEqual(uniteler.map((u) => [u.unite, u.toplam, u.oncelik]), [['Konu', 2, 1], ['Genel', 2, 0.5]]);
});

test('günlük plan ay sonu ve yerel gece yarısını doğru işler', () => {
  const ozet = [{ unite: 'Ölçme', dogru: 0, toplam: 2 }];
  const { kalanGun, plan } = calismaPlani(ozet, '2024-03-02', new Date(2024, 1, 28, 23, 59), { gunlukDakika: 40 });
  assert.equal(kalanGun, 3);
  assert.deepEqual(plan.map((g) => g.tarih), ['2024-02-28', '2024-02-29', '2024-03-01']);
  assert.equal(plan[0].konu, 'Ölçme');
  assert.equal(plan[0].dakika, 40);
  assert.match(plan.at(-1).konu, /Genel tekrar/);
  assert.equal(calismaPlani(ozet, '2024-02-29', '2024-02-29').plan.length, 1);
  assert.match(calismaPlani(ozet, '2024-02-27', '2024-02-28').uyari, /geçmiş/);
  assert.match(calismaPlani(ozet, '2024-02-31', '2024-02-28').uyari, /Geçerli/);
  const ileri = calismaPlani(ozet, '2024-04-01', '2024-02-28').plan;
  assert.equal(ileri.length, 14);
  assert.equal(ileri.at(-1).tarih, '2024-03-31');
});
