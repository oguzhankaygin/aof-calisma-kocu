export const guvenAdlari = { emin: 'Eminim', kararsiz: 'Kararsızım', tahmin: 'Tahmin' };

export function puanla(sorular, anahtar, cevaplar, { yanlisGoturur = 0 } = {}) {
  const sayac = { dogru: 0, yanlis: 0, bos: 0, iptal: 0, eksik: 0 };
  const ayrinti = sorular.map((soru) => {
    const dogruSecenek = anahtar[soru.no];
    const { secenek, guven } = cevaplar[soru.no] ?? {};
    let durum;
    if (dogruSecenek === null) durum = 'iptal';
    else if (!dogruSecenek) durum = 'eksik';
    else if (!secenek) durum = 'bos';
    else durum = secenek === dogruSecenek ? 'dogru' : 'yanlis';
    sayac[durum]++;
    return { ...soru, secenek, guven, dogruSecenek, durum };
  });
  const gecerli = sorular.length - sayac.iptal - sayac.eksik;
  const bolen = yanlisGoturur || 1;
  const netPay = sayac.dogru * bolen - (yanlisGoturur ? sayac.yanlis : 0);
  const oran = (pay, payda) => Math.sign(pay) * Math.floor((Math.abs(pay) + payda / 2) / payda) / 100 || 0;
  return {
    ...sayac, gecerli, net: oran(netPay * 100, bolen),
    puan: gecerli ? oran(netPay * 10000, bolen * gecerli) : 0, ayrinti,
  };
}

export function kalibrasyon(cevaplar) {
  const duzeyler = Object.fromEntries(Object.keys(guvenAdlari)
    .map((duzey) => [duzey, { dogru: 0, toplam: 0, oran: null }]));
  const eminYanlis = [];
  const tahminDogru = [];
  for (const cevap of cevaplar) {
    const { guven, durum } = cevap;
    if (!Object.hasOwn(duzeyler, guven) || !['dogru', 'yanlis'].includes(durum)) continue;
    duzeyler[guven].toplam++;
    if (durum === 'dogru') duzeyler[guven].dogru++;
    if (guven === 'emin' && durum === 'yanlis') eminYanlis.push(cevap);
    if (guven === 'tahmin' && durum === 'dogru') tahminDogru.push(cevap);
  }
  for (const duzey of Object.values(duzeyler)) {
    if (duzey.toplam) duzey.oran = duzey.dogru / duzey.toplam;
  }
  return { duzeyler, eminYanlis, tahminDogru };
}

export function uniteOzeti(cevaplar, uniteler = {}) {
  const ozet = new Map();
  for (const { no, durum, guven } of cevaplar) {
    if (durum === 'iptal' || durum === 'eksik') continue;
    const ad = uniteler[no] ?? 'Genel';
    if (!ozet.has(ad)) ozet.set(ad, { unite: ad, dogru: 0, toplam: 0, eminYanlis: 0 });
    const kayit = ozet.get(ad);
    kayit.toplam++;
    if (durum === 'dogru') kayit.dogru++;
    if (durum === 'yanlis' && guven === 'emin') kayit.eminYanlis++;
  }
  return [...ozet.values()].map((kayit) => ({
    ...kayit, oran: kayit.dogru / kayit.toplam,
    oncelik: (kayit.toplam - kayit.dogru + kayit.eminYanlis) / kayit.toplam,
  })).sort((a, b) => b.oncelik - a.oncelik || a.oran - b.oran);
}

const GUN = 86400000;
function takvimGunu(deger) {
  if (deger instanceof Date) {
    if (!Number.isFinite(deger.getTime())) return NaN;
    const yil = String(deger.getFullYear()).padStart(4, '0');
    const ay = String(deger.getMonth() + 1).padStart(2, '0');
    const gun = String(deger.getDate()).padStart(2, '0');
    deger = `${yil}-${ay}-${gun}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deger)) return NaN;
  const tarih = new Date(deger + 'T00:00:00Z');
  return Number.isFinite(+tarih) && tarih.toISOString().slice(0, 10) === deger ? +tarih / GUN : NaN;
}

export function calismaPlani(ozet, sinavTarihi, bugun = new Date(), { gunlukDakika = 30 } = {}) {
  const ilk = takvimGunu(bugun);
  const kalanGun = takvimGunu(sinavTarihi) - ilk;
  if (!Number.isFinite(kalanGun) || kalanGun < 0) {
    return { kalanGun, plan: [], uyari: kalanGun < 0 ? 'Sınav tarihi geçmiş.' : 'Geçerli bir sınav tarihi girin.' };
  }
  const zayif = ozet.filter((u) => u.dogru < u.toplam);
  const sure = Math.max(1, Math.min(1440, Math.round(Number(gunlukDakika) || 30)));
  const gunSayisi = Math.max(1, Math.min(kalanGun, 14));
  const plan = Array.from({ length: gunSayisi }, (_, indis) => ({
    tarih: new Date((ilk + Math.round(indis * (Math.max(1, kalanGun) - 1) /
      Math.max(1, gunSayisi - 1))) * GUN).toISOString().slice(0, 10),
    dakika: sure,
    konu: indis === gunSayisi - 1 ? 'Genel tekrar + yanlışları yeniden çöz'
      : zayif[indis % zayif.length]?.unite ?? 'Genel tekrar',
  }));
  return { kalanGun, plan, uyari: '' };
}
