// Anadolu Üniversitesi Açıköğretim 2026-2027 Türkiye programları akademik takvimi (kontrol: 2026-11-28).
export const takvimKaynagi = {
  url: 'https://www.anadolu.edu.tr/acikogretim/acikogretim-akademik-takvim/turkiye-programlari-2026-2027-ogretim-yili-akademik-takvim',
  kontrol: '2026-11-28',
};

export const aofSinavlari = [
  { ad: 'Güz dönem sonu', tarih: '2027-01-16' },
  { ad: 'Bahar ara sınavı', tarih: '2027-04-10' },
  { ad: 'Bahar dönem sonu', tarih: '2027-05-29' },
];

function yerelGun(tarih) {
  const yil = tarih.getFullYear();
  const ay = String(tarih.getMonth() + 1).padStart(2, '0');
  const gun = String(tarih.getDate()).padStart(2, '0');
  return `${yil}-${ay}-${gun}`;
}

export function yaklasanSinavlar(bugun = new Date(), adet = 2) {
  const bugunIso = yerelGun(bugun);
  return aofSinavlari.filter(({ tarih }) => tarih > bugunIso).slice(0, adet);
}
