import test from 'node:test';
import assert from 'node:assert/strict';
import { ornek } from '../docs/lib/ornek.js';
import { sorulariOku, anahtariOku, uniteleriOku } from '../docs/lib/soru.js';
import { puanla, kalibrasyon, uniteOzeti, calismaPlani } from '../docs/lib/analiz.js';
import { aciklamaIstemi } from '../docs/lib/claude.js';

test('özgün deneme metni, puan, tekrar adayları, plan ve Claude istemi birlikte çalışır', () => {
  const { sorular, uyarilar } = sorulariOku(ornek.sorular);
  const numaralar = sorular.map((s) => s.no);
  const { anahtar, uyarilar: anahtarUyarilari } = anahtariOku(ornek.anahtar, numaralar);
  const uniteler = uniteleriOku(ornek.uniteler, numaralar);
  assert.deepEqual([...uyarilar, ...anahtarUyarilari], []);
  assert.equal(sorular.length, 10);
  assert.ok(sorular.every(({ secenekler }) => Object.keys(secenekler).length === 5));
  assert.equal(new Set(Object.values(uniteler)).size, 3);

  const cevaplar = Object.fromEntries(sorular.map(({ no }) => [no, { secenek: anahtar[no], guven: 'emin' }]));
  cevaplar[1] = { secenek: 'B', guven: 'emin' };
  cevaplar[2].guven = 'tahmin';
  cevaplar[3] = { bos: true };
  const puan = puanla(sorular, anahtar, cevaplar, { yanlisGoturur: 4 });
  assert.equal(puan.puan, 77.5);
  assert.deepEqual(puan.ayrinti.filter((s) => s.durum !== 'dogru' || s.guven === 'tahmin').map((s) => s.no), [1, 2, 3]);

  const { eminYanlis, tahminDogru } = kalibrasyon(puan.ayrinti);
  assert.deepEqual(eminYanlis.map((s) => s.no), [1]);
  assert.deepEqual(tahminDogru.map((s) => s.no), [2]);
  const { plan } = calismaPlani(uniteOzeti(puan.ayrinti, uniteler), '2026-12-12', '2026-12-09');
  assert.equal(plan[0].konu, 'Temel bilimler');
  const { istem } = aciklamaIstemi(eminYanlis, { uniteler });
  assert.match(istem, /"no":1/);
  assert.match(istem, /"unite":"Temel bilimler"/);
});
