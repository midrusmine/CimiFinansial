// Ganti dengan URL Web App Anda (berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbzvjrd_u9d7zNvC0pfswWKyEjn8GMbVvvHZ4cGEduzQ4m-JZB_jQZNOEgC3-FYJpltoJQ/exec';

const $ = id => document.getElementById(id);
const rp = n => (n < 0 ? '-Rp' : 'Rp') + Math.round(Math.abs(n)).toLocaleString('id-ID');
const angka = n => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 4 });
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const EMOJI = [[/dapur|pasar/i,'🍚'],[/listrik/i,'💡'],[/air/i,'🚰'],[/internet/i,'📶'],[/transport/i,'🚗'],[/sehat/i,'🏥'],[/cicil|sewa/i,'🏠'],[/keluarga/i,'👨‍👩‍👧'],[/zakat|sedekah/i,'🤲'],[/jajan|makan/i,'🍜'],[/hibur/i,'🎬']];
const emo = n => (EMOJI.find(x => x[0].test(n)) || [0, '🏷️'])[1] + ' ';
const form = document.querySelector('form'), lebar = matchMedia('(min-width:1000px)');
let kunci = '', data, siap = false, timer;
try { kunci = localStorage.getItem('kunci') || ''; } catch (e) {}
$('slot').append($('tRingkas').content);

// Di laptop, Dompet dan Kategori menjadi tombol di panel kanan
let panelKanan = 'isiRingkas';
function susun() {
  if (lebar.matches) $('slot').append($('isiDompet'), $('isiKategori'));
  else { $('dompet').append($('isiDompet')); $('katego').append($('isiKategori')); }
  ['isiRingkas','isiDompet','isiKategori'].forEach(id => $(id).hidden = lebar.matches && id !== panelKanan);
}
function tandai(bar, p) { bar.querySelectorAll('button').forEach(x => x.classList.toggle('aktif', x.dataset.p === p)); }
$('subKanan').onclick = e => {
  const p = e.target.dataset.p;
  if (!p) return;
  panelKanan = p; tandai($('subKanan'), p); susun(); $('ringkas').scrollTop = 0; grafik();
};
$('subGrafik').onclick = e => {
  const p = e.target.dataset.p;
  if (!p) return;
  ['pBulan','pKat','pNW'].forEach(id => $(id).hidden = id !== p);
  tandai($('subGrafik'), p); grafik();
};
lebar.addEventListener('change', () => { susun(); grafik(); });
susun();

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button, section').forEach(x => x.classList.toggle('aktif', x === b || x.id === b.dataset.t));
  grafik();
});
form.onchange = () => {
  const j = form.elements.jenis.value;
  form.elements.tujuan.hidden = j !== 'transfer';
  form.elements.kategori.hidden = j === 'transfer';
  isiPilihanKategori();
};
function info(t) { $('toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => $('toast').textContent = '', 4000); }

const now = new Date();
// Bawaan: tanggal 1 sampai akhir bulan berjalan
const tgl = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
$('dari').value = tgl(new Date(now.getFullYear(), now.getMonth(), 1));
$('sampai').value = tgl(new Date(now.getFullYear(), now.getMonth() + 1, 0));

// Pengganti google.script.run: memanggil Apps Script sebagai API
async function panggil(action, token, args) {
  const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token, args }) });
  const hasil = await res.json();
  if (!hasil.ok) throw new Error(hasil.error);
  return hasil.data;
}
function gagal(e) {
  info(e.message);
  form.querySelector('button').disabled = false;
  if (e.message.includes('Kunci')) { kunci = ''; try { localStorage.removeItem('kunci'); localStorage.removeItem('data'); } catch (x) {} }
}
const server = () => ({ withSuccessHandler: ok => new Proxy({}, {
  get: (_, action) => (token, ...args) => panggil(action, token, args).then(ok).catch(gagal) }) });
// "2026-12-01" menjadi "01 Des 2026"
const tglTampil = v => v ? v.slice(8) + ' ' + ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][Number(v.slice(5, 7)) - 1] + ' ' + v.slice(0, 4) : 'Pilih tanggal';
function muat() {
  $('teksDari').textContent = tglTampil($('dari').value);
  $('teksSampai').textContent = tglTampil($('sampai').value);
  const dari = $('dari').value, sampai = $('sampai').value;
  if (!dari || !sampai || dari > sampai) return info('Periksa rentang tanggal.');
  if (!kunci) kunci = prompt('Kunci akses') || '';
  const periode = dari + '|' + sampai;
  try {
    const c = JSON.parse(localStorage.getItem('data'));
    if (kunci && c && c.periode === periode) { data = c.d; tampil(); }
  } catch (e) {}
  server().withSuccessHandler(d => {
    if (periode !== $('dari').value + '|' + $('sampai').value) return;  // jawaban periode lama
    data = d;
    try { localStorage.setItem('data', JSON.stringify({ periode, d })); } catch (e) {}
    try { localStorage.setItem('kunci', kunci); } catch (e) {}
    tampil();
  }).getData(kunci, dari, sampai);
}
const baris = (a, b, k) => '<div class="baris"><span>' + esc(a) + '</span><span class="' + (k || '') + '">' + esc(b) + '</span></div>';
const kemajuan = (nama, ada, target) => '<p>' + esc(nama) + ': ' + rp(ada) + ' dari ' + rp(target) + (ada >= .8 * target ? ' (' + Math.round(ada / target * 100) + '%)' : '') + '<progress max="' + target + '" value="' + ada + '"></progress></p>';

// Judul di kiri, jumlah di kanan
const judulJumlah = (el, judul, jumlah) => el.innerHTML = '<span>' + esc(judul) + '</span><span>' + jumlah + '</span>';

// Tahap 1: kartu per platform. Tahap 2: rincian investasinya.
let platformDipilih = null;
function investasi() {
  const list = data.investasi, nama = i => i.bank || 'Belum diisi';
  const nilai = a => a.reduce((s, i) => s + i.nilai, 0);
  const hasil = a => { const u = a.reduce((s, i) => s + i.untung, 0); return '<span class="' + (u < 0 ? 'rugi' : 'laba') + '">' + (u < 0 ? 'Rugi ' : 'Untung ') + rp(Math.abs(u)) + '</span>'; };
  const isi = list.filter(i => nama(i) === platformDipilih);
  if (!isi.length) platformDipilih = null;
  judulJumlah($('judulInvestasi'), platformDipilih ? 'Investasi di ' + platformDipilih : 'Investasi per bank/platform', rp(nilai(platformDipilih ? isi : list)));
  if (!list.length) { $('investasi').innerHTML = 'Isi tab Investasi di Sheets.'; return; }
  if (!platformDipilih) {
    $('investasi').innerHTML = '<div class="kartu">' + [...new Set(list.map(nama))].map(p => [p, list.filter(i => nama(i) === p)])
      .sort((a, b) => nilai(b[1]) - nilai(a[1]))
      .map(([p, a]) => '<button type="button" data-p="' + esc(p) + '">' + esc(p) + '<strong>' + rp(nilai(a)) + '</strong>' + hasil(a) + '</button>').join('') + '</div>';
  } else {
    $('investasi').innerHTML = '<div class="kartu">' + isi.map(i =>
      '<div>' + esc(i.jenis + ', ' + i.nama) + '<strong>' + rp(i.nilai) + '</strong>' + hasil([i]) +
      '<br><small>Modal ' + rp(i.nilai - i.untung) + '<br>' + angka(i.unit) + ' unit<br>Rata-rata ' + angka(i.rata) + '<br>Harga terbaru ' + angka(i.harga) + ' (' + esc(i.update) + ')</small></div>').join('') + '</div><button type="button" class="kembali" data-p="">Kembali ke daftar platform</button>';
  }
}
$('investasi').onclick = e => {
  const b = e.target.closest('[data-p]');
  if (b) { platformDipilih = b.dataset.p || null; investasi(); }
};

// Riwayat: 10 baris dulu, sisanya lewat tombol
let semuaRiwayat = false;
function riwayat() {
  const list = data.riwayat;
  $('riwayat').innerHTML = (list.slice(0, semuaRiwayat ? list.length : 10).map(r => baris(r.tanggal + ' ' + r.ket, rp(r.nominal), r.jenis === 'masuk' ? 'in' : r.jenis === 'keluar' ? 'out' : '')).join('') || 'Belum ada transaksi.') +
    (list.length > 10 ? '<button type="button" class="penuh">' + (semuaRiwayat ? 'Tampilkan 10 saja' : 'Lihat semua (' + list.length + ')') + '</button>' : '');
}
$('riwayat').onclick = e => {
  if (e.target.closest('.penuh')) { semuaRiwayat = !semuaRiwayat; riwayat(); }
};

// Tahap 1: daftar bank. Tahap 2: dompet. Tahap 3: saldo dan riwayat dompet.
let bankDipilih = null, dompetDipilih = null;
function dompet() {
  const uang = data.saldo.filter(x => x.jenis !== 'investasi'), nama = x => x.bank || 'Belum diisi';
  const jumlah = a => a.reduce((s, x) => s + x.saldo, 0);
  if (dompetDipilih) return riwayatDompet();
  const isi = uang.filter(x => nama(x) === bankDipilih);
  if (!isi.length) bankDipilih = null;
  judulJumlah($('judulDompet'), bankDipilih ? 'Dompet di ' + bankDipilih : 'Bank dan e-wallet', rp(jumlah(bankDipilih ? isi : uang)));
  if (!bankDipilih) {
    const bank = [...new Set(uang.map(nama))].map(b => [b, uang.filter(x => nama(x) === b)]).sort((a, b) => jumlah(b[1]) - jumlah(a[1]));
    $('saldo').innerHTML = !bank.length ? 'Isi tab Dompet.' : '<div class="kartu">' + bank.map(([b, a]) =>
      '<button type="button" data-bank="' + esc(b) + '">' + esc(b) + '<strong>' + rp(jumlah(a)) + '</strong>' + a.length + ' dompet</button>').join('') + '</div>';
  } else {
    $('saldo').innerHTML = '<div class="kartu">' + isi.map(x => '<div role="button" tabindex="0" data-dompet="' + esc(x.nama) + '">' + esc(x.nama + ' (' + x.pemilik + ')') +
      '<strong>' + rp(x.saldo) + '</strong>' +
      (x.rekening ? '<details><summary>•••• ' + esc(x.rekening.slice(-4)) + '</summary>' + esc(x.rekening) + '</details>' : '') + '</div>').join('') + '</div><button type="button" class="kembali" data-bank="">Kembali ke daftar bank</button>';
  }
}
function riwayatDompet() {
  const diminta = dompetDipilih;
  const kepala = '<button type="button" class="kembali" data-dompet="">Kembali ke dompet</button>';
  $('judulDompet').textContent = 'Riwayat ' + diminta;
  $('saldo').innerHTML = '<p>Memuat riwayat</p>' + kepala;
  server().withSuccessHandler(m => {
    if (dompetDipilih !== diminta) return;
    $('saldo').innerHTML = '<div class="kartu"><div>Saldo saat ini<strong>' + rp(m.saldo) + '</strong></div></div>' +
      (m.riwayat.map(r => '<div class="baris"><span>' + esc(r.jenis) + '<br><small>' + r.waktu + '</small></span>' +
        '<span style="text-align:right"><span class="' + (r.masuk ? 'in' : 'out') + '">' + (r.masuk ? '+' : '-') + rp(r.nominal) + '</span>' +
        '<br><small>Sisa ' + rp(r.sisa) + '</small></span></div>').join('') || '<p>Belum ada transaksi pada rentang ini.</p>') + kepala;
  }).getMutasi(kunci, diminta, $('dari').value, $('sampai').value);
}
function pilihDompet(e) {
  if (e.target.closest('details')) return;  // membuka nomor rekening
  const w = e.target.closest('[data-dompet]'), b = e.target.closest('[data-bank]');
  if (w) dompetDipilih = w.dataset.dompet || null;
  else if (b) { bankDipilih = b.dataset.bank || null; dompetDipilih = null; }
  else return;
  dompet();
}
$('saldo').onclick = pilihDompet;
$('saldo').onkeydown = e => { if (e.key === 'Enter') pilihDompet(e); };

// Tahap 1: jenis kebutuhan. Tahap 2: nama kategori pada jenis yang diklik.
let jenisDipilih = null;
function kategori() {
  const pakai = Object.fromEntries(data.perKategori), jenis = ['primer','sekunder','tersier'];
  const list = data.jenisKategori.map(k => ({ ...k, jenis: jenis.includes(k.jenis) ? k.jenis : 'belum diatur' }));
  Object.keys(pakai).filter(n => !list.some(k => k.nama === n)).forEach(n => list.push({ nama: n, jenis: 'belum diatur', batas: 0 }));
  if (list.some(k => k.jenis === 'belum diatur')) jenis.push('belum diatur');
  const jumlah = a => a.reduce((s, k) => s + (pakai[k.nama] || 0), 0);
  const di = j => list.filter(k => k.jenis === j);
  // Batas bulanan dikalikan jumlah bulan dalam rentang
  const kali = data.jumlahBulan;
  const lewat = k => k.batas > 0 && (pakai[k.nama] || 0) > k.batas * kali;
  const judul = j => j === 'belum diatur' ? 'Belum diatur' : 'Kebutuhan ' + j;
  const periode = tglTampil($('dari').value) + ' s/d ' + tglTampil($('sampai').value);
  $('judulKategori').textContent = (jenisDipilih ? judul(jenisDipilih) : 'Jenis kebutuhan') + ', ' + periode;
  $('daftarKategori').innerHTML = !jenisDipilih
    ? '<div class="kartu">' + jenis.map(j => '<button type="button" data-jenis="' + j + '"' + (di(j).some(lewat) ? ' class="lewat"' : '') + '>' + judul(j) + '<strong>' + rp(jumlah(di(j))) + '</strong>' + di(j).length + ' kategori' + (di(j).some(lewat) ? ', ' + di(j).filter(lewat).length + ' melebihi batas' : '') + '</button>').join('') + '</div>'
    : baris('Total', rp(jumlah(di(jenisDipilih)))) +
      '<div class="kartu">' + di(jenisDipilih).map(k => (lewat(k) ? '<div class="lewat">' : '<div>') + emo(k.nama) + esc(k.nama) + '<strong>' + rp(pakai[k.nama] || 0) + '</strong>' +
      (k.batas ? 'batas ' + rp(k.batas) + ' per bulan' : '') + (lewat(k) ? '<br>Lebih ' + rp((pakai[k.nama] || 0) - k.batas * kali) : '') + '</div>').join('') + '</div><button type="button" class="kembali" data-jenis="">Kembali ke daftar jenis</button>';
}
$('daftarKategori').onclick = e => {
  const b = e.target.closest('[data-jenis]');
  if (b) { jenisDipilih = b.dataset.jenis || null; kategori(); }
};

// Daftar kategori mengikuti jenis transaksi
function isiPilihanKategori() {
  if (!data) return;
  const lama = $('kategori').value;
  const list = form.elements.jenis.value === 'masuk' ? data.kategoriMasuk : data.kategori;
  $('kategori').innerHTML = list.map(x => '<option>' + esc(x) + '</option>').join('');
  if (list.includes(lama)) $('kategori').value = lama;
}

function tampil() {
  const d = data, uang = d.saldo.filter(x => x.jenis !== 'investasi');
  $('total').textContent = rp(uang.filter(x => x.jenis === 'uang').reduce((s, x) => s + x.saldo, 0) + d.totalTabungan);
  $('masuk').textContent = rp(d.masuk); $('keluar').textContent = rp(d.keluar);
  const opsi = '<option value="">Pilih bank/e-wallet dan pemilik</option>' + d.saldo.filter(x => x.bank && x.pemilik)
    .map(x => '<option value="' + esc(x.nama) + '">' + esc(x.bank + ' ' + x.nama + ' (' + x.pemilik + ')') + '</option>').join('');
  document.querySelectorAll('.pilih').forEach(s => { const v = s.value; s.innerHTML = opsi; s.value = v; });
  isiPilihanKategori();
  dompet();
  kategori();
  investasi();
  $('tujuan').innerHTML = d.tujuan.map(t => kemajuan(t.nama, t.ada, t.target)).join('') || 'Isi tab Tujuan.';
  riwayat();
  grafik();
}

// Anggaran bulan berjalan per jenis: terpakai, sisa, dan kelebihan ditumpuk
function grafikAnggaran() {
  const el = $('gAnggaran');
  if (!el.offsetWidth) return;
  if (!data.anggaran.length) { el.textContent = 'Isi batasBulanan di tab Kategori.'; $('rinciAnggaran').innerHTML = ''; return; }
  const jenisDari = Object.fromEntries(data.jenisKategori.map(k => [k.nama, k.jenis]));
  const grup = ['primer','sekunder','tersier','belum diatur'].map(j => {
    const isi = data.anggaran.filter(a => (['primer','sekunder','tersier'].includes(jenisDari[a.nama]) ? jenisDari[a.nama] : 'belum diatur') === j);
    return { nama: j[0].toUpperCase() + j.slice(1), isi, batas: isi.reduce((s, a) => s + a.batas, 0), pakai: isi.reduce((s, a) => s + a.pakai, 0) };
  }).filter(g => g.isi.length);
  const teks = { textStyle: { color: getComputedStyle(document.body).color } };
  new google.visualization.ColumnChart(el).draw(google.visualization.arrayToDataTable([
    ['Jenis','Terpakai','Sisa','Lewat batas'],
    ...grup.map(g => [g.nama, Math.min(g.pakai, g.batas), Math.max(g.batas - g.pakai, 0), Math.max(g.pakai - g.batas, 0)])
  ]), { isStacked: true, height: 220, backgroundColor: 'transparent', colors: ['#9d8cd6','#d8d3e6','#ee9a9f'],
    legend: { position: 'top', ...teks }, hAxis: teks, vAxis: teks, chartArea: { left: 70, width: '78%' } });
  $('rinciAnggaran').innerHTML = grup.map(g => '<details><summary class="baris"><span>' + g.nama + '</span><strong class="' + (g.pakai >= .8 * g.batas ? 'out' : '') + '">' +
    Math.round(g.pakai / g.batas * 100) + '% dari ' + rp(g.batas) + '</strong></summary>' +
    g.isi.map(a => baris(a.nama, rp(a.pakai) + ' / ' + rp(a.batas), a.pakai >= .8 * a.batas ? 'out' : '')).join('') + '</details>').join('');
}

function grafikNetWorth() {
  const el = $('gNW');
  if (!el.offsetWidth) return;
  const nm = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  let baris_ = data.netWorth.filter(r => r[0] <= data.periodeNW);
  if ($('modeNW').value === 'tahun') baris_ = Object.entries(Object.fromEntries(baris_.map(r => [r[0].slice(0, 4), r[1]])));
  else {
    // Rentang satu bulan menampilkan 12 periode terakhir agar kenaikannya terlihat
    baris_ = data.jumlahBulan > 1 ? baris_.filter(r => r[0] >= $('dari').value.slice(0, 7)) : baris_.slice(-12);
    baris_ = baris_.map(r => [nm[Number(r[0].slice(5)) - 1] + ' ' + r[0].slice(0, 4), r[1]]);
  }
  if (!baris_.length) { el.textContent = 'Belum ada data pada rentang ini.'; $('infoNW').textContent = ''; return; }
  const akhir = baris_[baris_.length - 1][1], beda = baris_.length > 1 ? akhir - baris_[baris_.length - 2][1] : null;
  $('infoNW').innerHTML = 'Terakhir: <strong>' + rp(akhir) + '</strong>' + (beda === null ? '' :
    ' <span class="' + (beda < 0 ? 'out' : 'in') + '">' + (beda < 0 ? 'turun ' : 'naik ') + rp(Math.abs(beda)) + '</span> dari periode sebelumnya');
  const teks = { textStyle: { color: getComputedStyle(document.body).color } };
  new google.visualization.ColumnChart(el).draw(google.visualization.arrayToDataTable([['Periode','Net Worth'], ...baris_]),
    { height: 280, legend: 'none', backgroundColor: 'transparent', colors: ['#7cc6a8'], hAxis: teks, vAxis: teks,
      chartArea: { left: 90, right: 10, top: 20, bottom: 40 } });
}

function grafik() {
  if (!siap || !data) return;
  grafikAnggaran();
  grafikNetWorth();
  const warna = getComputedStyle(document.body).color, teks = { textStyle: { color: warna } };
  const opsi = { legend: 'none', backgroundColor: 'transparent', colors: ['#9d8cd6'], hAxis: teks, vAxis: teks };
  if ($('gBulan').offsetWidth) new google.visualization.ColumnChart($('gBulan')).draw(google.visualization.arrayToDataTable(
    [['Bulan','Rupiah'], ...data.perBulan]), { ...opsi, height: 280, chartArea: { left: 80, right: 10, top: 20, bottom: 40 } });
  if (!$('pKat').offsetWidth) return;
  gambarPie();
}

// Yang disimpan adalah kategori yang disembunyikan, jadi bawaannya semua tampil
const disembunyikan = new Set();
function gambarPie() {
  const semua = data.perKategori, tampil = semua.filter(k => !disembunyikan.has(k[0]));
  const palet = ['#9d8cd6','#f3c969','#7cc6a8','#ee9a9f','#8fbfe6','#f4ae8b','#c9a0dc','#e59ac0','#b5cc7a','#c7ab8c','#9aa5c4','#79cfc6'];
  const warna = k => palet[semua.indexOf(k) % palet.length];  // warna tetap walau ada yang disembunyikan
  const total = tampil.reduce((t, k) => t + k[1], 0);
  // Semua kategori tetap ada di legend; yang disembunyikan tampil pudar
  $('legendKategori').innerHTML = !semua.length ? '' : semua.map(k => {
    const aktif = !disembunyikan.has(k[0]);
    return '<div class="baris pilih-k' + (aktif ? '' : ' pudar') + '" role="button" tabindex="0" aria-pressed="' + aktif + '" data-k="' + esc(k[0]) + '">' +
      '<span><span class="titik" style="background:' + warna(k) + '"></span>' + esc(k[0]) + '</span><span>' + rp(k[1]) +
      (aktif ? ' (' + Math.round(k[1] / total * 100) + '%)' : '') + '</span></div>';
  }).join('') + baris('Total yang ditampilkan', rp(total));
  if (!tampil.length) { $('gKategori').textContent = semua.length ? 'Semua kategori disembunyikan.' : 'Belum ada pengeluaran.'; return; }
  new google.visualization.PieChart($('gKategori')).draw(google.visualization.arrayToDataTable(
    [['Kategori','Rupiah'], ...tampil]), { height: 260, backgroundColor: 'transparent', colors: tampil.map(warna),
    sliceVisibilityThreshold: 0, pieSliceText: 'percentage', legend: { position: 'none' },
    chartArea: { left: 10, right: 10, top: 10, bottom: 10 } });
}
function gantiKategori(e) {
  const k = e.target.closest('[data-k]');
  if (!k) return;
  if (disembunyikan.has(k.dataset.k)) disembunyikan.delete(k.dataset.k); else disembunyikan.add(k.dataset.k);
  gambarPie();
}
$('legendKategori').onclick = gantiKategori;
$('legendKategori').onkeydown = e => { if (e.key === 'Enter') gantiKategori(e); };

addEventListener('resize', grafik);

function simpan(ev) {
  ev.preventDefault();
  const t = Object.fromEntries(new FormData(form)), tombol = form.querySelector('button');
  if (!(t.nominal > 0)) return info('Isi nominal transaksi.');
  if (!t.dompet || (t.jenis === 'transfer' && !t.tujuan)) return info('Pilih nama bank/e-wallet dan pemiliknya.');
  tombol.disabled = true;
  server().withSuccessHandler(() => {
    tombol.disabled = false; form.elements.nominal.value = form.elements.catatan.value = '';
    info('Transaksi tersimpan'); muat();
  }).simpanWeb(kunci, t);
}

google.charts.load('current', { packages: ['corechart'] });
google.charts.setOnLoadCallback(() => { siap = true; grafik(); });
muat();
