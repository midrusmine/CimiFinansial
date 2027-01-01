// Grafik harian dan penanda batas. script.js tidak perlu diubah.
$('subGrafik').onclick = e => {
  const p = e.target.dataset.p;
  if (!p) return;
  ['pBulan', 'pHari', 'pKat', 'pNW'].forEach(id => $(id).hidden = id !== p);
  tandai($('subGrafik'), p);
  grafik();
};

function grafikHarian() {
  const el = $('gHari');
  if (!siap || !data || !el.offsetWidth) return;
  const h = data.harian || [];
  if (!h.length) { el.textContent = 'Belum ada data. Muat ulang setelah Code.gs diperbarui.'; return; }
  const total = h.reduce((s, x) => s + x[1], 0), tgl = s => s.split('-').reverse().join('/');
  const puncak = h.reduce((a, b) => b[1] > a[1] ? b : a);
  $('infoHari').innerHTML = 'Rata-rata <strong>' + rp(Math.round(total / h.length)) + '</strong> per hari. Tertinggi ' + rp(puncak[1]) + ' pada ' + tgl(puncak[0]) + '.';
  const teks = { textStyle: { color: getComputedStyle(document.body).color } };
  const tabel = google.visualization.arrayToDataTable([['Tanggal', 'Pengeluaran'],
    ...h.map(x => [{ v: new Date(x[0] + 'T00:00:00'), f: tgl(x[0]) }, { v: x[1], f: rp(x[1]) }])]);
  new google.visualization.LineChart(el).draw(tabel, { height: 280, legend: 'none', backgroundColor: 'transparent', colors: ['#9d8cd6'],
    pointSize: h.length > 62 ? 3 : 6, lineWidth: 3, focusTarget: 'category', hAxis: { ...teks, format: 'd/M' }, vAxis: { ...teks, minValue: 0 },
    explorer: { actions: ['dragToZoom', 'rightClickToReset'], axis: 'horizontal', keepInBounds: true },
    chartArea: { left: 70, right: 10, top: 15, bottom: 35 } });
}
const grafikLama = grafik;
grafik = () => { grafikLama(); grafikHarian(); };
addEventListener('resize', grafikHarian);

// Total terpakai dan batas per jenis, serta kategori yang belum punya batas
const kategoriLama = kategori;
kategori = () => {
  kategoriLama();
  const pakai = Object.fromEntries(data.perKategori), sah = ['primer', 'sekunder', 'tersier'];
  const jenis = k => sah.includes(k.jenis) ? k.jenis : 'belum diatur';
  if (jenisDipilih) {
    const isi = data.jenisKategori.filter(k => jenis(k) === jenisDipilih);
    $('daftarKategori').querySelectorAll('.kartu > div').forEach((el, i) => {
      if (isi[i] && !isi[i].batas) el.insertAdjacentHTML('beforeend', '<small>Belum ada batas</small>');
    });
    return;
  }
  $('daftarKategori').querySelectorAll('button[data-jenis]').forEach(b => {
    const isi = data.jenisKategori.filter(k => jenis(k) === b.dataset.jenis && k.batas);
    const batas = isi.reduce((s, k) => s + k.batas * data.jumlahBulan, 0), terpakai = isi.reduce((s, k) => s + (pakai[k.nama] || 0), 0);
    b.insertAdjacentHTML('beforeend', '<br><small>' + (batas ? Math.round(terpakai / batas * 100) + '% dari batas ' + rp(batas) : 'Batas belum diisi') + '</small>');
    if (batas && terpakai > batas) b.classList.add('lewat');
  });
};
if (data) tampil();
