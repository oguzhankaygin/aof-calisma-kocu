import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { BAGLANTI_SINIRI, denemeKodla, denemeCoz, paylasimAdresi } from '../docs/lib/paylas.js';
import { ornek } from '../docs/lib/ornek.js';
import { sorulariOku, anahtariOku, uniteleriOku } from '../docs/lib/soru.js';

const ornekDeneme = { ...ornek, goturu: '4' };
const hamKod = (metin) => '1.' + deflateRawSync(metin).toString('base64url');
const nesneKod = (nesne) => hamKod(JSON.stringify(nesne));

test('Türkçe, emoji ve uzun metin gidiş dönüşte korunur, oturum bilgileri ayıklanır', async () => {
  const deneme = {
    sorular: 'İçiçe değil, iç içe: ığüşöç İĞÜŞÖÇ 📚\n'.repeat(2000),
    anahtar: '1-İPTAL', uniteler: '1: Ölçme ve değerlendirme', goturu: '3',
  };
  const kod = await denemeKodla({ ...deneme, cevaplar: { 1: { secenek: 'A', guven: 'emin' } }, puan: 90 });
  assert.match(kod, /^1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await denemeCoz(kod), deneme);
});

test('örnek deneme kısa bir bağlantıya sığar ve açıldıktan sonra çözüme hazırdır', async () => {
  const adres = paylasimAdresi('https://ornek.test/koc/', await denemeKodla(ornekDeneme));
  assert.ok(adres.length < BAGLANTI_SINIRI);
  const deneme = await denemeCoz(new URL(adres).hash.slice('#deneme='.length));
  assert.deepEqual(deneme, ornekDeneme);
  const { sorular, uyarilar } = sorulariOku(deneme.sorular);
  const numaralar = sorular.map(({ no }) => no);
  const sonuc = anahtariOku(deneme.anahtar, numaralar);
  assert.deepEqual([...uyarilar, ...sonuc.uyarilar], []);
  assert.equal(sorular.length, 10);
  assert.equal(Object.keys(sonuc.anahtar).length, 10);
  assert.equal(Object.keys(uniteleriOku(deneme.uniteler, numaralar)).length, 10);
});

test('bozuk kod, yanlış sürüm ve geçersiz JSON null döndürür', async () => {
  for (const kod of [null, '1.', '1.a', '1.%%%', '1.YQ==', '1.YQ', '1.YQ\n', '2.' + nesneKod(ornekDeneme).slice(2),
    hamKod('{'), hamKod('null'), hamKod(Buffer.from([0xff]))]) {
    assert.equal(await denemeCoz(kod), null);
  }
});

test('alanlar string olmalıdır ve bilinmeyen yanlış kuralı sıfıra döner', async () => {
  for (const alan of Object.keys(ornekDeneme)) {
    assert.equal(await denemeCoz(nesneKod({ ...ornekDeneme, [alan]: undefined })), null);
    assert.equal(await denemeCoz(nesneKod({ ...ornekDeneme, [alan]: 3 })), null);
  }
  assert.deepEqual(await denemeCoz(nesneKod({ ...ornekDeneme, goturu: '5' })), { ...ornekDeneme, goturu: '0' });
});

test('büyük sıkıştırılmış girdi ve açılım sınırını aşan deneme reddedilir', async () => {
  const deneme = { ...ornekDeneme, sorular: 'ş'.repeat(110 * 1024) };
  assert.equal(await denemeCoz(nesneKod(deneme)), null);
  assert.equal(await denemeCoz('1.' + 'A'.repeat(400 * 1024)), null);
  await assert.rejects(denemeKodla(deneme), RangeError);
});

test('100 KB boşluksuz metni kabul eden uzun bağlantı kodu 200 ms içinde çözülür', async () => {
  const deneme = { ...ornekDeneme, sorular: randomBytes(75_000).toString('base64url') };
  const kod = await denemeKodla(deneme);
  assert.ok(kod.length > BAGLANTI_SINIRI);
  await denemeCoz(kod);
  const baslangic = performance.now();
  assert.deepEqual(await denemeCoz(kod), deneme);
  const sure = performance.now() - baslangic;
  assert.ok(sure < 200, `Çözme süresi ${sure.toFixed(1)} ms`);
});

test('paylaşım adresi eski query ve hash yerine deneme hashini kullanır', () => {
  assert.equal(paylasimAdresi('https://ornek.test/koc/index.html?a=1#uyum', '1.Ab-_'),
    'https://ornek.test/koc/index.html#deneme=1.Ab-_');
});
