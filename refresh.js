// Tombol muat ulang data, plus muat otomatis saat aplikasi dibuka kembali
const segar = document.createElement('button');
segar.type = 'button';
segar.textContent = '🔄';
segar.setAttribute('aria-label', 'Muat ulang data');
segar.style.cssText = 'position:fixed;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));width:48px;height:48px;padding:0;border:0;border-radius:50%;background:#e4ddf4;box-shadow:0 4px 12px #0003;font-size:22px;z-index:20';
let terakhir = Date.now();
function segarkanData() {
  terakhir = Date.now();
  info('Memuat data terbaru…');
  muat();
}
segar.onclick = segarkanData;
document.body.append(segar);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - terakhir > 15000) segarkanData();
});
