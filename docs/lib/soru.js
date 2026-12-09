const harf = /\p{L}/u;
const gurultu = /^(?:diğer sayfaya geçiniz\b|test bitti\b|sayfa\s+\d|\d+\s*\/\s*\d+$)/iu;

export function sorulariOku(metin) {
  const sorular = [];
  const uyarilar = [];
  const numaralar = new Set();
  let soru;
  let secenek;
  let onceki = 0;

  for (const ham of metin.split(/\r\n?|\n/)) {
    if (!harf.test(ham)) continue;
    let satir = ham.trim();
    if (gurultu.test(satir.toLocaleLowerCase('tr'))) continue;
    const baslik = /^(?:soru\s+(\d+)\s*:|(\d+)[.)](?!\d))\s*/i.exec(satir);
    if (baslik) {
      const no = Number(baslik[1] ?? baslik[2]);
      if (!Number.isSafeInteger(no) || no < 1 || numaralar.has(no)) {
        uyarilar.push('Geçersiz veya yinelenen soru numarası atlandı.');
        soru = undefined;
        continue;
      }
      if (no !== onceki + 1) uyarilar.push(`${no}. sorudan önce numara sırası kesiliyor.`);
      onceki = no;
      numaralar.add(no);
      soru = { no, kok: '', secenekler: {} };
      sorular.push(soru);
      satir = satir.slice(baslik[0].length);
      secenek = undefined;
    }
    if (!soru) continue;

    let baslangic = 0;
    const ekle = (parca) => {
      const deger = parca.trim();
      if (!deger) return;
      if (secenek) soru.secenekler[secenek] = [soru.secenekler[secenek], deger].filter(Boolean).join(' ');
      else soru.kok = [soru.kok, deger].filter(Boolean).join(' ');
    };
    const isaretler = [...satir.matchAll(/(?:^|\s)([A-Ea-e])(\)|\.(?=\s|$))/g)];
    const bitisikSiklar = isaretler.some((isaret) => isaret[1].toUpperCase() === 'B');
    for (const eslesme of isaretler) {
      // Kök içindeki “A. Kaya” gibi tek bir baş harfi seçenek sayma.
      if (eslesme[2] === '.' && eslesme.index > 0 && !secenek && !bitisikSiklar) continue;
      ekle(satir.slice(baslangic, eslesme.index));
      secenek = eslesme[1].toUpperCase();
      if (Object.hasOwn(soru.secenekler, secenek)) {
        uyarilar.push(`${soru.no}. soruda ${secenek} seçeneği yineleniyor.`);
      }
      soru.secenekler[secenek] ??= '';
      baslangic = eslesme.index + eslesme[0].length;
    }
    ekle(satir.slice(baslangic));
  }

  for (const { no, kok, secenekler } of sorular) {
    const harfler = Object.keys(secenekler).sort().join('');
    if (!kok) uyarilar.push(`${no}. sorunun kökü boş.`);
    if (!/^AB(?:C(?:DE?)?)?$/.test(harfler) || Object.values(secenekler).some((s) => !s)) {
      uyarilar.push(`${no}. soruda eksik veya boş seçenek var.`);
    }
  }
  if (!sorular.length) uyarilar.push('Numaralı soru bulunamadı.');
  return { sorular, uyarilar };
}

export function anahtariOku(metin, soruSayisi) {
  const anahtar = {};
  const uyarilar = [];
  const temiz = metin.trim();
  const numaralar = Array.isArray(soruSayisi)
    ? soruSayisi : Array.from({ length: soruSayisi }, (_, i) => i + 1);
  const beklenen = new Set(numaralar);
  if (/^[a-ex*\s]+$/i.test(temiz)) {
    const bitisik = temiz.replace(/\s/g, '').toUpperCase();
    if (bitisik.length === numaralar.length) {
      numaralar.forEach((no, i) => { anahtar[no] = /[X*]/.test(bitisik[i]) ? null : bitisik[i]; });
    } else {
      uyarilar.push('Bitişik cevap anahtarının uzunluğu soru sayısıyla eşleşmiyor.');
    }
  } else {
    for (const [, sayi, cevap] of temiz.matchAll(/(?:^|[\s,;])([0-9]+)\s*[-.):]\s*([İiIı]PTAL|[A-EX*])(?=$|[\s,;])/gi)) {
      const no = Number(sayi);
      if (!beklenen.has(no)) {
        uyarilar.push(`${sayi}. soru anahtarda var, soru metninde yok.`);
        continue;
      }
      if (Object.hasOwn(anahtar, no)) uyarilar.push(`${no}. sorunun anahtarı yineleniyor.`);
      const secenek = cevap.toUpperCase();
      anahtar[no] = /^[A-E]$/.test(secenek) ? secenek : null;
    }
  }
  for (const no of numaralar) {
    if (!Object.hasOwn(anahtar, no)) uyarilar.push(`${no}. sorunun anahtarı eksik.`);
  }
  return { anahtar, uyarilar };
}

export function uniteleriOku(metin, soruNumaralari) {
  const uniteler = {};
  const araliklar = [];
  for (const ham of metin.split(/\r\n?|\n/)) {
    if (!harf.test(ham)) continue;
    const eslesme = /^(\d+)(?:\s*[-–]\s*(\d+))?\s*:\s*/.exec(ham.trim());
    if (!eslesme) continue;
    const bas = Number(eslesme[1]);
    const son = Number(eslesme[2] ?? eslesme[1]);
    const ad = ham.trim().slice(eslesme[0].length);
    if (!ad || bas < 1 || son < bas || !Number.isSafeInteger(son)) continue;
    araliklar.push({ bas, son, ad });
  }
  if (soruNumaralari) {
    // Aralıkları yalnızca oturumdaki sorularla kesiştir. Son yazılan eşleme geçerlidir.
    const sirali = [...soruNumaralari].sort((a, b) => a - b);
    const kalan = sirali.map((_, i) => i);
    kalan.push(sirali.length);
    const bul = (indis) => {
      while (kalan[indis] !== indis) {
        kalan[indis] = kalan[kalan[indis]];
        indis = kalan[indis];
      }
      return indis;
    };
    for (const { bas, son, ad } of araliklar.reverse()) {
      let alt = 0;
      let ust = sirali.length;
      while (alt < ust) {
        const orta = Math.floor((alt + ust) / 2);
        if (sirali[orta] < bas) alt = orta + 1;
        else ust = orta;
      }
      for (let i = bul(alt); i < sirali.length && sirali[i] <= son; i = bul(i)) {
        uniteler[sirali[i]] = ad;
        kalan[i] = bul(i + 1);
      }
    }
    for (const no of sirali) uniteler[no] ??= 'Genel';
  } else {
    // Bağımsız kullanımda metinden açılacak eşlemenin boyutunu sınırla.
    let butce = 10000;
    for (const { bas, son, ad } of araliklar) {
      for (let no = bas; no <= son && butce > 0; no++, butce--) uniteler[no] = ad;
      if (!butce) break;
    }
  }
  return uniteler;
}
