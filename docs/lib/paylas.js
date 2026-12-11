export const BAGLANTI_SINIRI = 8000;
const METIN_SINIRI = 200 * 1024;
// Sıkıştırılamayan metin için DEFLATE blok başlıklarına da yer bırak.
const KOD_SINIRI = Math.ceil((METIN_SINIRI + 1024) * 4 / 3);
const goturuDegeri = (goturu) => ['0', '3', '4'].includes(goturu) ? goturu : '0';

export async function denemeKodla({ sorular, anahtar, uniteler, goturu }) {
  const metin = JSON.stringify({ sorular, anahtar, uniteler, goturu: goturuDegeri(goturu) });
  const baytlar = new TextEncoder().encode(metin);
  if (baytlar.length > METIN_SINIRI) throw new RangeError('Deneme metni çok büyük.');
  const akis = new Blob([baytlar]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const sikisik = new Uint8Array(await new Response(akis).arrayBuffer());
  let ikili = '';
  for (const bayt of sikisik) ikili += String.fromCharCode(bayt);
  return '1.' + btoa(ikili).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function denemeCoz(kod) {
  try {
    if (typeof kod !== 'string' || !kod.startsWith('1.') || kod.length > KOD_SINIRI + 2) return null;
    const govde = kod.slice(2);
    if (!govde || /[^A-Za-z0-9_-]/.test(govde)) return null;
    const ikili = atob(govde.replaceAll('-', '+').replaceAll('_', '/'));
    const baytlar = Uint8Array.from(ikili, (karakter) => karakter.charCodeAt(0));
    let konum = 0;
    // Tek yazmada açıcıya verilen sıkıştırılmış veriyi de sınırla.
    const girdi = new ReadableStream({
      pull(denetleyici) {
        const son = Math.min(konum + 1024, baytlar.length);
        denetleyici.enqueue(baytlar.subarray(konum, son));
        konum = son;
        if (konum === baytlar.length) denetleyici.close();
      },
    });
    const akis = girdi.pipeThrough(new DecompressionStream('deflate-raw'));
    const okuyucu = akis.getReader();
    const cozucu = new TextDecoder('utf-8', { fatal: true });
    let boyut = 0;
    let metin = '';
    try {
      while (true) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        boyut += value.length;
        if (boyut > METIN_SINIRI) return null;
        metin += cozucu.decode(value, { stream: true });
      }
    } finally {
      await okuyucu.cancel();
    }
    const { sorular, anahtar, uniteler, goturu } = JSON.parse(metin + cozucu.decode());
    if (![sorular, anahtar, uniteler, goturu].every((deger) => typeof deger === 'string')) return null;
    return { sorular, anahtar, uniteler, goturu: goturuDegeri(goturu) };
  } catch {
    return null;
  }
}

export function paylasimAdresi(adres, kod) {
  const url = new URL(adres);
  url.search = '';
  // Hash HTTP isteğine eklenmez, böylece deneme içeriği sunucuya ve sunucu loglarına gitmez.
  url.hash = 'deneme=' + kod;
  return url.href;
}
