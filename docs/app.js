import { sorulariOku, anahtariOku, uniteleriOku } from './lib/soru.js';
import { yaklasanSinavlar, takvimKaynagi } from './lib/takvim.js';
import { puanla, kalibrasyon, uniteOzeti, calismaPlani, guvenAdlari } from './lib/analiz.js';
import { aciklamaIstemi, claudeYanitiOku } from './lib/claude.js';
import { ornek } from './lib/ornek.js';
import { BAGLANTI_SINIRI, denemeKodla, denemeCoz, paylasimAdresi } from './lib/paylas.js';

const $ = (id) => document.getElementById(id);
const anahtarAdi = 'aof-kocu-oturum-v1';
const adimlar = ['yukle', 'coz', 'sonuc'];
const alanlar = ['sorular', 'anahtar', 'uniteler', 'goturu', 'sinavTarihi', 'dakika'];
const yeniOturum = () => ({
  adim: 'yukle', taslak: { goturu: '0', dakika: '30' }, anahtar: {},
  uniteler: {}, cevaplar: {}, aktif: [], konum: 0, tekrar: false,
});
let oturum = yeniOturum();
let depolamaUyarisi = '';
try {
  const kayit = JSON.parse(localStorage.getItem(anahtarAdi));
  if (kayit && adimlar.includes(kayit.adim) && kayit.taslak && Array.isArray(kayit.aktif) &&
      (kayit.adim === 'yukle' || kayit.aktif[kayit.konum])) oturum = kayit;
} catch {
  depolamaUyarisi = 'Kayıtlı oturum okunamadı.';
}
let sonuc;
let seciliIstemdekiSorular = [];
let istem;

function kaydet() {
  try {
    localStorage.setItem(anahtarAdi, JSON.stringify(oturum));
    depolamaUyarisi = '';
  } catch {
    depolamaUyarisi = 'Oturum bu tarayıcıda kaydedilemedi. Sayfayı yenilemeden çalışmaya devam edebilirsin.';
  }
  $('durum').textContent = depolamaUyarisi;
}

function oge(tur, metin) {
  const dugum = document.createElement(tur);
  if (metin !== undefined) dugum.textContent = metin;
  return dugum;
}

function taslagiGoster() {
  for (const id of alanlar) $(id).value = oturum.taslak[id] ?? '';
}

function liste(hedef, satirlar, bosMesaj = '') {
  hedef.replaceChildren(...(satirlar.length ? satirlar : bosMesaj ? [bosMesaj] : [])
    .map((satir) => oge('li', satir)));
}

function ekraniGoster(odakla = false) {
  const konum = adimlar.indexOf(oturum.adim);
  adimlar.forEach((adim, indis) => {
    $(adim).hidden = indis !== konum;
    const isaret = document.querySelectorAll('.adimlar li')[indis];
    if (indis === konum) isaret.setAttribute('aria-current', 'step');
    else isaret.removeAttribute('aria-current');
  });
  if (oturum.adim === 'coz') soruyuGoster();
  if (oturum.adim === 'sonuc') sonucuGoster();
  if (odakla) $(oturum.adim + 'Baslik').focus();
}

function metniIncele() {
  const { sorular, uyarilar } = sorulariOku($('sorular').value);
  const numaralar = sorular.map((soru) => soru.no);
  const { anahtar, uyarilar: anahtarUyarilari } = anahtariOku($('anahtar').value, numaralar);
  let uygun = sorular.length > 0;
  for (const { no, kok, secenekler } of sorular) {
    const cevap = anahtar[no];
    const secenekSayisi = Object.values(secenekler).filter(Boolean).length;
    if (!kok || secenekSayisi < 2 || cevap === undefined) uygun = false;
    if (cevap && !secenekler[cevap]) {
      uygun = false;
      anahtarUyarilari.push(`${no}. sorunun anahtarındaki ${cevap} seçeneği metinde bulunamadı.`);
    }
  }
  const uniteler = uniteleriOku($('uniteler').value, numaralar);
  const tumUyarilar = [...uyarilar, ...anahtarUyarilari];
  const ozet = oge('p', `${sorular.length} soru · ${Object.keys(anahtar).length} anahtar kaydı · ${new Set(Object.values(uniteler)).size} ünite`);
  $('ayristirma').replaceChildren(ozet);
  if (tumUyarilar.length) {
    const uyariListesi = oge('ul');
    liste(uyariListesi, tumUyarilar.slice(0, 30));
    if (tumUyarilar.length > 30) uyariListesi.append(oge('li', `${tumUyarilar.length - 30} uyarı daha var.`));
    $('ayristirma').append(uyariListesi);
  }
  if (!uygun) $('ayristirma').append(oge('p', 'Başlamak için her sorunun kökünü, en az iki dolu seçeneğini ve anahtar kaydını kontrol et.'));
  return { sorular, anahtar, uniteler, uygun };
}

for (const id of alanlar) {
  $(id).addEventListener('input', () => {
    oturum.taslak[id] = $(id).value;
    kaydet();
    if (id === 'sinavTarihi' || id === 'dakika') planiGoster();
    else $('ayristirma').replaceChildren();
  });
}

$('ornek').addEventListener('click', () => {
  Object.assign(oturum.taslak, ornek);
  $('dosya').value = '';
  taslagiGoster();
  kaydet();
  metniIncele();
});
$('dosya').addEventListener('change', async () => {
  const dosya = $('dosya').files[0];
  if (!dosya) return;
  const mevcut = oturum;
  try {
    const metin = await dosya.text();
    if (oturum !== mevcut || oturum.adim !== 'yukle' || $('dosya').files[0] !== dosya) return;
    $('sorular').value = metin;
    $('sorular').dispatchEvent(new Event('input'));
    metniIncele();
  } catch {
    $('ayristirma').textContent = 'Dosya okunamadı. Metni doğrudan yapıştırabilirsin.';
  }
});
$('incele').addEventListener('click', metniIncele);
$('paylas').addEventListener('click', async () => {
  const sorular = $('sorular').value;
  if (!sorular.trim()) {
    $('durum').textContent = 'Paylaşmak için önce soru metnini gir.';
    return;
  }
  const mevcut = oturum;
  $('paylas').disabled = true;
  $('paylasKopyaAlan').hidden = true;
  $('paylasKopyaMetni').value = '';
  try {
    const kod = await denemeKodla({
      sorular, anahtar: $('anahtar').value, uniteler: $('uniteler').value, goturu: $('goturu').value,
    });
    if (oturum !== mevcut || oturum.adim !== 'yukle') return;
    const adres = paylasimAdresi(location.href, kod);
    const uyari = adres.length > BAGLANTI_SINIRI
      ? ' Bağlantı uzun; bazı mesajlaşma uygulamaları kesebilir, gerekirse soru metnini .txt olarak gönder.'
      : '';
    if (!uyari && navigator.share) {
      try {
        await navigator.share({ title: 'AÖF Çalışma Koçu', url: adres });
        return;
      } catch (hata) {
        if (hata.name === 'AbortError' || oturum !== mevcut || oturum.adim !== 'yukle') return;
      }
    }
    await kopyala(adres, $('durum'), { paylasim: true, uyari });
  } catch (hata) {
    if (oturum === mevcut && oturum.adim === 'yukle') {
      $('durum').textContent = hata instanceof RangeError
        ? 'Deneme metni paylaşım sınırını aşıyor. Soru metnini .txt olarak gönderebilirsin.'
        : 'Deneme bağlantısı oluşturulamadı.';
    }
  } finally {
    $('paylas').disabled = false;
  }
});
$('yukleme').addEventListener('submit', (olay) => {
  olay.preventDefault();
  const { uygun, sorular, anahtar, uniteler } = metniIncele();
  if (!uygun) return;
  oturumuBaslat(sorular, false, { anahtar, uniteler });
});

function oturumuBaslat(sorular, tekrar, veri = {}) {
  $('yanitlar').replaceChildren();
  $('aciklamalar').replaceChildren();
  $('claudeYanit').value = '';
  $('tekrar').onclick = null;
  istemiTemizle();
  sonuc = undefined;
  Object.assign(oturum, veri, { aktif: sorular, cevaplar: {}, konum: 0, adim: 'coz', tekrar });
  kaydet();
  ekraniGoster(true);
}

function mevcutSoru() {
  return oturum.aktif[oturum.konum];
}

function soruyuGoster() {
  const soru = mevcutSoru();
  const cevap = oturum.cevaplar[soru.no] ?? {};
  const cevaplanan = Object.values(oturum.cevaplar).filter((c) => c.secenek && c.guven).length;
  $('ilerleme').textContent = `${oturum.konum + 1} / ${oturum.aktif.length} · ${cevaplanan} yanıtlandı`;
  $('kok').textContent = `${soru.no}. ${soru.kok}`;
  $('secenekler').replaceChildren();
  for (const [harf, metin] of Object.entries(soru.secenekler).sort()) {
    if (!metin) continue;
    const etiket = oge('label');
    const radio = oge('input');
    Object.assign(radio, { type: 'radio', name: 'secenek', value: harf, checked: cevap.secenek === harf });
    etiket.append(radio, oge('span', `${harf}) ${metin}`));
    $('secenekler').append(etiket);
  }
  for (const radio of $('guvenGrubu').querySelectorAll('input')) radio.checked = cevap.guven === radio.value;
  $('onceki').disabled = oturum.konum === 0;
  $('sonraki').textContent = oturum.konum === oturum.aktif.length - 1 ? 'Çözümü bitir' : 'Sonraki';
  $('cozDurum').textContent = cevap.bos ? 'Bu soruyu boş bıraktın.' : '';
}

$('soruFormu').addEventListener('change', ({ target }) => {
  const { no } = mevcutSoru();
  const cevap = oturum.cevaplar[no] ?? {};
  oturum.cevaplar[no] = { ...cevap, [target.name]: target.value, bos: false };
  kaydet();
  $('cozDurum').textContent = '';
  const cevaplanan = Object.values(oturum.cevaplar).filter((c) => c.secenek && c.guven).length;
  $('ilerleme').textContent = `${oturum.konum + 1} / ${oturum.aktif.length} · ${cevaplanan} yanıtlandı`;
});

function konumaGit(konum) {
  oturum.konum = konum;
  kaydet();
  soruyuGoster();
  $('cozBaslik').focus();
}

$('onceki').addEventListener('click', () => konumaGit(oturum.konum - 1));
$('bos').addEventListener('click', () => {
  oturum.cevaplar[mevcutSoru().no] = { bos: true };
  ilerle();
});
$('soruFormu').addEventListener('submit', (olay) => {
  olay.preventDefault();
  ilerle();
});

function ilerle() {
  const yanit = oturum.cevaplar[mevcutSoru().no];
  if (!yanit?.bos && (!yanit?.secenek || !yanit?.guven)) {
    $('cozDurum').textContent = 'Bir seçenek ve güven düzeyi işaretle veya Boş bırak düğmesini kullan.';
    return;
  }
  if (oturum.konum < oturum.aktif.length - 1) {
    konumaGit(oturum.konum + 1);
    return;
  }
  const eksik = oturum.aktif.findIndex(({ no }) => {
    const cevap = oturum.cevaplar[no];
    return !cevap?.bos && !(cevap?.secenek && cevap?.guven);
  });
  if (eksik !== -1) {
    konumaGit(eksik);
    $('cozDurum').textContent = 'Sonuca geçmeden önce bu soruyu yanıtla veya boş bırak.';
    return;
  }
  oturum.adim = 'sonuc';
  kaydet();
  ekraniGoster(true);
}

function duzenle() {
  oturum.adim = 'yukle';
  kaydet();
  ekraniGoster(true);
}
$('duzenle').addEventListener('click', duzenle);
$('yeni').addEventListener('click', duzenle);

const sayi = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const yuzde = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });
const durumAdlari = { dogru: 'Doğru', yanlis: 'Yanlış', bos: 'Boş', iptal: 'İptal', eksik: 'Anahtar eksik' };
const guvenBasliklari = ['Güven', 'Doğru / toplam', 'Doğruluk'];
const uniteBasliklari = ['Ünite', 'Doğru / toplam', 'Emin yanlış'];
const soruSatiri = ({ no, kok }) => `${no}. ${kok}`;

function tablo(hedef, basliklar, satirlar) {
  const tablo = oge('table');
  const bas = tablo.createTHead().insertRow();
  for (const baslik of basliklar) {
    const hucre = oge('th', baslik);
    hucre.scope = 'col';
    bas.append(hucre);
  }
  const govde = tablo.createTBody();
  for (const satir of satirlar) {
    const sira = govde.insertRow();
    satir.forEach((deger, indis) => {
      const hucre = oge(indis ? 'td' : 'th', deger);
      if (!indis) hucre.scope = 'row';
      sira.append(hucre);
    });
  }
  hedef.replaceChildren(tablo);
}

function sonucuGoster() {
  const puan = puanla(oturum.aktif, oturum.anahtar, oturum.cevaplar, {
    yanlisGoturur: Number(oturum.taslak.goturu),
  });
  const { duzeyler, eminYanlis, tahminDogru } = kalibrasyon(puan.ayrinti);
  const uniteler = uniteOzeti(puan.ayrinti, oturum.uniteler);
  const olculer = [
    ['Puan / 100', sayi.format(puan.puan)], ['Net', sayi.format(puan.net)],
    ['Doğru', puan.dogru], ['Yanlış', puan.yanlis], ['Boş', puan.bos], ['İptal', puan.iptal],
  ];
  const guvenSatirlari = Object.entries(duzeyler).map(([duzey, { dogru, toplam, oran }]) => [
    guvenAdlari[duzey], `${dogru} / ${toplam}`, oran === null ? '—' : yuzde.format(oran),
  ]);
  const uniteSatirlari = uniteler.map(({ unite, dogru, toplam, eminYanlis }) => [
    unite, `${dogru} / ${toplam}`, eminYanlis,
  ]);
  sonuc = { puan, olculer, guvenSatirlari, uniteSatirlari, uniteler, eminYanlis, tahminDogru };
  $('denemeTuru').textContent = oturum.tekrar ? 'Tekrar oturumu' : 'İlk çözüm';
  $('puanlar').replaceChildren(...olculer.map(([ad, deger]) => {
    const grup = oge('div');
    grup.append(oge('dt', ad), oge('dd', deger));
    return grup;
  }));
  tablo($('guvenTablo'), guvenBasliklari, guvenSatirlari);
  tablo($('uniteTablo'), uniteBasliklari, uniteSatirlari);
  liste($('eminYanlis'), eminYanlis.map(soruSatiri), 'Bu oturumda emin olup yanlış yaptığın soru yok.');
  liste($('tahminDogru'), tahminDogru.map(soruSatiri), 'Bu oturumda tahminle doğru yaptığın soru yok.');
  const tekrarSorulari = puan.ayrinti.filter(({ durum, guven }) =>
    durum === 'yanlis' || durum === 'bos' || (durum === 'dogru' && guven === 'tahmin'));
  $('tekrar').disabled = !tekrarSorulari.length;
  $('tekrar').onclick = () => oturumuBaslat(tekrarSorulari.map(({ no, kok, secenekler }) => ({ no, kok, secenekler })), true);
  $('yanitlar').replaceChildren();
  $('yanitlar').append(...puan.ayrinti.map(yanitiGoster));
  $('claudeHazirla').disabled = !puan.yanlis;
  $('claudeYanit').value = '';
  $('yanitDurum').textContent = '';
  $('aciklamalar').replaceChildren();
  istemiTemizle();
  planiGoster();
}

function yanitiGoster(soru) {
  const { no, kok, secenekler, secenek, dogruSecenek, guven, durum } = soru;
  const detay = oge('details');
  detay.append(oge('summary', `${no}. soru · ${durumAdlari[durum]}`),
    oge('p', kok), oge('p', `Yanıtın: ${secenek ?? 'Boş'} · Güven: ${guvenAdlari[guven] ?? '—'} · Anahtar: ${dogruSecenek ?? '—'}`));
  const siklar = oge('ul');
  liste(siklar, Object.entries(secenekler).sort().filter(([, metin]) => metin).map(([harf, metin]) => `${harf}) ${metin}`));
  detay.append(siklar);
  const grup = oge('div');
  grup.append(detay);
  if (durum === 'yanlis') {
    const etiket = oge('label', `${no}. soruyu Claude için seç`);
    etiket.className = 'yanitSec';
    const sec = oge('input');
    Object.assign(sec, { type: 'checkbox', name: 'claudeSec', value: no });
    sec.addEventListener('change', istemiTemizle);
    etiket.prepend(sec);
    grup.append(etiket);
  }
  return grup;
}

function planHesapla() {
  return calismaPlani(sonuc.uniteler, $('sinavTarihi').value, new Date(), { gunlukDakika: $('dakika').value });
}

function tarihYaz(tarih) {
  return tarih.split('-').reverse().join('.');
}

function planiGoster() {
  if (oturum.adim !== 'sonuc' || !sonuc) return;
  const hedef = $('plan');
  hedef.replaceChildren();
  const { kalanGun, plan, uyari } = planHesapla();
  if (uyari) {
    const mesaj = oge('p', $('sinavTarihi').value ? uyari : 'Planı görmek için sınav tarihini gir.');
    mesaj.className = 'planUyari';
    hedef.append(mesaj);
    return;
  }
  hedef.append(oge('p', kalanGun ? `Sınava ${kalanGun} gün kaldı.` : 'Sınav bugün.'));
  const gunler = oge('ol');
  gunler.className = 'plan-list';
  liste(gunler, plan.map(({ tarih, dakika, konu }) => `${tarihYaz(tarih)} · ${dakika} dk · ${konu}`));
  hedef.append(gunler);
}

function istemiTemizle() {
  istem = undefined;
  seciliIstemdekiSorular = [];
  $('claudeAc').hidden = true;
  $('claudeAc').removeAttribute('href');
  $('istemKopyala').hidden = true;
  $('istemDurum').textContent = '';
  $('kopyaAlan').hidden = true;
  $('kopyaMetni').value = '';
}

$('claudeHazirla').addEventListener('click', () => {
  istemiTemizle();
  const secili = new Set([...document.querySelectorAll('[name=claudeSec]:checked')].map((girdi) => Number(girdi.value)));
  const sorular = sonuc.puan.ayrinti.filter(({ no, durum }) => durum === 'yanlis' && secili.has(no));
  if (!sorular.length) {
    $('istemDurum').textContent = 'Önce en az bir yanlış soru seç.';
    return;
  }
  const hazir = aciklamaIstemi(sorular, { uniteler: oturum.uniteler });
  seciliIstemdekiSorular = sorular.slice(0, hazir.dahilEdilen);
  if (hazir.dahilEdilen) {
    istem = hazir.istem;
    $('istemKopyala').hidden = false;
  }
  if (hazir.url) {
    $('claudeAc').href = hazir.url;
    $('claudeAc').hidden = false;
  }
  const mesaj = hazir.url ? 'İstem hazır.' : istem ? 'Bağlantı çok uzun. İstemi kopyalayıp Claude’a yapıştır.' : 'İsteme sığan soru bulunamadı.';
  $('istemDurum').textContent = [hazir.uyari, mesaj].filter(Boolean).join(' ');
});

$('yanitOku').addEventListener('click', () => {
  const kaynak = seciliIstemdekiSorular.length ? seciliIstemdekiSorular : sonuc.puan.ayrinti.filter((s) => s.durum === 'yanlis');
  const { sorular, atlanan, uyari } = claudeYanitiOku($('claudeYanit').value, kaynak);
  $('yanitDurum').textContent = uyari || `${sorular.length} soru okundu. ${atlanan} öğe atlandı.`;
  $('aciklamalar').replaceChildren();
  for (const { no, akilYurutmeSorusu, aciklama, bakilacakKonu, yanlisSiklar, alintilar } of sorular) {
    const detay = oge('details');
    detay.open = true;
    detay.append(oge('summary', `${no}. soru`));
    for (const metin of [akilYurutmeSorusu, aciklama, bakilacakKonu && `Bakılacak konu: ${bakilacakKonu}`]) {
      if (metin) detay.append(oge('p', metin));
    }
    const maddeler = [...yanlisSiklar.map(({ secenek, neden }) => `${secenek}) ${neden}`), ...alintilar];
    if (maddeler.length) {
      const listeOgesi = oge('ul');
      liste(listeOgesi, maddeler);
      detay.append(listeOgesi);
    }
    $('aciklamalar').append(detay);
  }
});

async function kopyala(metin, durum, { paylasim = false, uyari = '' } = {}) {
  const mevcut = oturum;
  const adim = paylasim ? 'yukle' : 'sonuc';
  try {
    await navigator.clipboard.writeText(metin);
    if (oturum === mevcut && (!paylasim || oturum.adim === adim)) {
      durum.textContent = (paylasim ? 'Bağlantı kopyalandı. Çalışma arkadaşına gönderebilirsin.' : 'Panoya kopyalandı.') + uyari;
    }
  } catch {
    if (oturum !== mevcut || oturum.adim !== adim) return;
    $(paylasim ? 'paylasKopyaAlan' : 'kopyaAlan').hidden = false;
    const alan = $(paylasim ? 'paylasKopyaMetni' : 'kopyaMetni');
    alan.value = metin;
    alan.focus();
    alan.select();
    durum.textContent = 'Otomatik kopyalama kullanılamadı. Seçili metni elle kopyalayabilirsin.' + uyari;
  }
}
$('istemKopyala').addEventListener('click', () => { if (istem) kopyala(istem, $('istemDurum')); });

function md(metin) {
  return String(metin).replace(/[\r\n]+/g, ' ').replace(/[\\<>&!#*+|_[\]()`]/g, '\\$&');
}
function mdTablo(basliklar, satirlar) {
  return [basliklar, basliklar.map(() => '---'), ...satirlar]
    .map((s) => '| ' + s.map(md).join(' | ') + ' |').join('\n');
}

$('markdown').addEventListener('click', () => {
  const { olculer, guvenSatirlari, uniteSatirlari, eminYanlis, tahminDogru } = sonuc;
  const { plan } = planHesapla();
  const maddeler = (metinler) => metinler.length ? metinler.map((m) => '- ' + md(m)).join('\n') : '- Yok';
  const bolumler = [
    '# AÖF Çalışma Koçu · ' + $('denemeTuru').textContent,
    maddeler(olculer.map(([ad, deger]) => `${ad}: ${deger}`)),
    '## Güven ve doğruluk\n\n' + mdTablo(guvenBasliklari, guvenSatirlari),
    '## Ünite öncelikleri\n\n' + mdTablo(uniteBasliklari, uniteSatirlari),
    '## Tehlikeli yanılgılar\n\n' + maddeler(eminYanlis.map(soruSatiri)),
    '## Şanslı doğrular\n\n' + maddeler(tahminDogru.map(soruSatiri)),
  ];
  if (plan.length) bolumler.push('## Çalışma planı\n\n' + maddeler(plan.map(({ tarih, dakika, konu }) =>
    `${tarihYaz(tarih)} · ${dakika} dk · ${konu}`)));
  kopyala(bolumler.join('\n\n'), $('durum'));
});
$('yazdir').addEventListener('click', () => window.print());
let yazdirmaDetaylari = [];
window.addEventListener('beforeprint', () => {
  if (oturum.adim !== 'sonuc') return;
  yazdirmaDetaylari = [...$('yanitlar').querySelectorAll('details:not([open])')];
  for (const detay of yazdirmaDetaylari) detay.open = true;
});
window.addEventListener('afterprint', () => {
  for (const detay of yazdirmaDetaylari) detay.open = false;
  yazdirmaDetaylari = [];
});

$('sil').addEventListener('click', () => {
  $('silOnay').returnValue = '';
  $('silOnay').showModal();
});
$('silOnay').addEventListener('close', () => {
  if ($('silOnay').returnValue !== 'sil') return;
  let mesaj = 'Bu tarayıcıdaki oturum silindi.';
  try { localStorage.removeItem(anahtarAdi); } catch { mesaj = 'Tarayıcı kaydı silinemedi. Ekrandaki oturum temizlendi.'; }
  oturum = yeniOturum();
  sonuc = undefined;
  istemiTemizle();
  for (const id of ['ayristirma', 'secenekler', 'kok', 'ilerleme', 'cozDurum', 'puanlar',
    'guvenTablo', 'uniteTablo', 'eminYanlis', 'tahminDogru', 'yanitlar', 'plan', 'aciklamalar', 'yanitDurum']) {
    $(id).replaceChildren();
  }
  $('tekrar').onclick = null;
  $('claudeYanit').value = '';
  $('dosya').value = '';
  $('paylasKopyaAlan').hidden = true;
  $('paylasKopyaMetni').value = '';
  taslagiGoster();
  ekraniGoster(true);
  $('durum').textContent = mesaj;
});

async function paylasilanDenemeyiYukle() {
  if (!location.hash.startsWith('#deneme=')) return '';
  const deneme = await denemeCoz(location.hash.slice('#deneme='.length));
  if (!deneme) return 'Deneme bağlantısı okunamadı. Bağlantının tamamını aldığını kontrol et.';
  const bos = oturum.adim === 'yukle' && !oturum.taslak.sorular?.trim();
  const kabul = bos || confirm(oturum.adim === 'yukle'
    ? 'Paylaşılan deneme yazdığın soru metninin yerine yüklensin mi?'
    : 'Paylaşılan deneme mevcut çözümünün yerine yüklensin mi?');
  history.replaceState(history.state, '', location.pathname + location.search);
  if (!kabul) return '';
  oturum = yeniOturum();
  Object.assign(oturum.taslak, deneme);
  kaydet();
  return "Paylaşılan deneme yüklendi. Kontrol edip Çözmeye başla'ya bas.";
}

const paylasimDurumu = await paylasilanDenemeyiYukle();
taslagiGoster();
ekraniGoster();
$('durum').textContent = [paylasimDurumu, depolamaUyarisi].filter(Boolean).join(' ');
// Uygulama açıkken aynı sekmede yeni bir deneme bağlantısı açılırsa sayfa yenilenmez.
window.addEventListener('hashchange', async () => {
  const mesaj = await paylasilanDenemeyiYukle();
  if (!mesaj) return;
  sonuc = undefined;
  taslagiGoster();
  ekraniGoster(true);
  $('durum').textContent = mesaj;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

function sinavOnerileriniGoster() {
  const sinavlar = yaklasanSinavlar();
  $('sinavOnerileri').hidden = !sinavlar.length;
  $('takvimKaynak').href = takvimKaynagi.url;
  $('sinavDugmeleri').replaceChildren(...sinavlar.map(({ ad, tarih }) => {
    const dugme = oge('button', `${ad} · ${tarihYaz(tarih)}`);
    dugme.type = 'button';
    dugme.addEventListener('click', () => {
      $('sinavTarihi').value = tarih;
      $('sinavTarihi').dispatchEvent(new Event('input'));
    });
    return dugme;
  }));
}
sinavOnerileriniGoster();
