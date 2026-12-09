import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aofSinavlari, yaklasanSinavlar } from '../docs/lib/takvim.js';

test('yaklaşan AÖF sınavları yerel güne göre süzülür', () => {
  assert.deepEqual(yaklasanSinavlar(new Date(2026, 11, 9)).map(s => s.tarih), ['2027-01-16', '2027-04-10']);
  assert.deepEqual(yaklasanSinavlar(new Date(2027, 0, 16, 23, 30)).map(s => s.tarih), ['2027-04-10', '2027-05-29']);
  assert.deepEqual(yaklasanSinavlar(new Date(2027, 4, 29)), []);
});

test('takvim tarihleri sıralı ve geçerli', () => {
  const tarihler = aofSinavlari.map(s => s.tarih);
  assert.deepEqual([...tarihler].sort(), tarihler);
  for (const t of tarihler) assert.equal(new Date(`${t}T00:00:00Z`).toISOString().slice(0, 10), t);
});
