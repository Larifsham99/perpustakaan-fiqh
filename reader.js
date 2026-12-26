import { ambilFail, ambilInfo, kemasInfo } from './db.js';
import { $, ikon, mesej, kembali } from './ui.js';
import { adaTanda, togolTanda, catat } from './simpan.js';

const PIKSEL_MAKS = 16_000_000; // had kanvas Safari iOS
let pdfjs, tugas, pdf, info, halaman = 1, zum = 1, lukisan, sesi = 0, giliran = 0;

async function muatPdfjs() {
  if (!pdfjs) {
    pdfjs = await import('./vendor/pdfjs/pdf.min.js');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', document.baseURI).href;
  }
  return pdfjs;
}

// Baca Blob sekeping demi sekeping; kitab imbasan boleh mencecah ratusan MB.
function sumberBlob(lib, blob, gagal) {
  const t = new lib.PDFDataRangeTransport(blob.size, null);
  t.requestDataRange = (mula, tamat) => blob.slice(mula, tamat).arrayBuffer()
    .then(b => t.onDataRange(mula, new Uint8Array(b)), gagal);
  return t;
}

export async function bukaPembaca(id, n) {
  tutupPembaca();
  const s = sesi;
  $('pembaca').hidden = false;
  $('utama').hidden = true;
  $('kanvas').hidden = true;
  $('tajuk').textContent = '';
  $('jumlah').textContent = '–';
  $('status-pdf').textContent = 'Membuka PDF…';
  kawalan(false);
  try {
    const [i, blob, lib] = await Promise.all([ambilInfo(id), ambilFail(id), muatPdfjs()]);
    if (s !== sesi) return;
    if (!i || !blob) throw new Error('tiada');
    info = i;
    $('tajuk').textContent = i.nama;
    const t = tugas = lib.getDocument({
      range: sumberBlob(lib, blob, () => { if (s === sesi) $('status-pdf').textContent = 'Fail tidak dapat dibaca. Cuba import semula.'; }),
      disableAutoFetch: true, disableStream: true, isEvalSupported: false,
      standardFontDataUrl: new URL('vendor/pdfjs/standard_fonts/', document.baseURI).href,
    });
    t.onPassword = (hantar, sebab) => {
      const k = prompt(sebab === lib.PasswordResponses.INCORRECT_PASSWORD ? 'Kata laluan salah. Cuba lagi:' : 'PDF ini berkunci. Kata laluan:');
      if (k === null) location.hash = '#pdf'; else hantar(k);
    };
    const d = await t.promise;
    if (s !== sesi) return;
    pdf = d;
    zum = i.zum || 1;
    halaman = Math.min(+n >= 1 ? Math.round(n) : i.halaman || 1, d.numPages);
    $('jumlah').textContent = $('ms').max = d.numPages;
    $('status-pdf').textContent = '';
    $('kanvas').hidden = false;
    kawalan(true);
    kemasInfo(id, { jumlah: d.numPages, halaman }).catch(() => {});
    rekod();
    await lukis();
  } catch (e) {
    if (s !== sesi) return;
    console.error(e);
    $('status-pdf').textContent = e.message === 'tiada'
      ? 'PDF ini tiada dalam peranti. Import semula fail itu.'
      : 'PDF tidak dapat dibuka. Fail mungkin rosak; muat turun dan import semula.';
  }
}

export function tutupPembaca() {
  sesi++; giliran++;
  lukisan?.cancel();
  tugas?.destroy();
  tugas = pdf = info = lukisan = undefined;
  $('kanvas').width = $('kanvas').height = 0;
  $('pembaca').hidden = true;
}

const rujukan = () => ({ jenis: 'pdf', id: info.id, n: halaman, nama: info.nama, tajuk: 'Muka surat ' + halaman, jumlah: pdf.numPages, kitab: info.kitab });
function rekod() {
  history.replaceState(history.state, '', `#baca/${info.id}/${halaman}`);
  catat(rujukan());
}

function kawalan(aktif) {
  for (const id of ['sebelum', 'ms', 'selepas', 'zum-kurang', 'zum-asal', 'zum-tambah', 'p-tanda']) $(id).disabled = !aktif;
  const ada = aktif && adaTanda(rujukan());
  $('p-tanda').ariaPressed = String(ada);
  $('p-tanda').replaceChildren(ikon(ada ? 'tanda' : 'tanda-kosong'));
  if (!aktif) { $('ms').value = ''; return; }
  $('ms').value = halaman;
  $('sebelum').disabled = halaman <= 1;
  $('selepas').disabled = halaman >= pdf.numPages;
  $('zum-kurang').disabled = zum <= .5;
  $('zum-tambah').disabled = zum >= 4;
  $('zum-asal').textContent = Math.round(zum * 100) + '%';
}

// Muka baharu dilukis pada kanvas berasingan; muka lama kekal kelihatan sehingga ia siap.
async function lukis(keAtas = false) {
  if (!pdf) return;
  const g = ++giliran, kotak = $('kanvas-kotak'), lama = $('kanvas'), kanvas = document.createElement('canvas');
  kawalan(true);
  if (lukisan) { lukisan.cancel(); await lukisan.promise.catch(() => {}); }
  if (g !== giliran) return;
  lama.className = 'menunggu';
  try {
    const m = await pdf.getPage(halaman);
    if (g !== giliran) return;
    const asas = m.getViewport({ scale: 1 });
    // 100% = muat lebar skrin
    const skala = Math.min(kotak.clientWidth, 1000) / asas.width * zum;
    const paparan = m.getViewport({ scale: skala });
    const nisbah = Math.min(devicePixelRatio || 1, Math.sqrt(PIKSEL_MAKS / (paparan.width * paparan.height)));
    const vp = m.getViewport({ scale: skala * nisbah });
    kanvas.width = Math.floor(vp.width);
    kanvas.height = Math.floor(vp.height);
    kanvas.style.width = Math.floor(paparan.width) + 'px';
    kanvas.style.height = Math.floor(paparan.height) + 'px';
    lukisan = m.render({ canvasContext: kanvas.getContext('2d'), viewport: vp });
    await lukisan.promise;
    if (g !== giliran) { kanvas.width = 0; return; }
    kanvas.id = 'kanvas';
    lama.replaceWith(kanvas);
    lama.width = lama.height = 0; // lepaskan memori segera (Safari iOS)
    if (keAtas) kotak.scrollTop = 0;
    $('status-pdf').textContent = '';
  } catch (e) {
    kanvas.width = 0;
    if (g !== giliran || e.name === 'RenderingCancelledException') return;
    console.error(e);
    lama.width = lama.height = 0;
    $('status-pdf').textContent = 'Muka surat ini tidak dapat dipaparkan.';
  }
}

function pergi(n) {
  if (!pdf) return;
  n = Math.round(n);
  if (!(n >= 1)) { $('ms').value = halaman; return; }
  halaman = Math.min(n, pdf.numPages);
  kemasInfo(info.id, { halaman }).catch(() => {});
  rekod();
  lukis(true);
}

function setZum(z) {
  if (!pdf) return;
  const k = $('kanvas-kotak'), dulu = zum;
  const x = (k.scrollLeft + k.clientWidth / 2) / dulu, y = (k.scrollTop + k.clientHeight / 2) / dulu;
  zum = Math.min(4, Math.max(.5, z));
  kemasInfo(info.id, { zum }).catch(() => {});
  lukis().then(() => k.scrollTo(x * zum - k.clientWidth / 2, y * zum - k.clientHeight / 2));
}

$('sebelum').onclick = () => pergi(halaman - 1);
$('selepas').onclick = () => pergi(halaman + 1);
$('ms').onchange = e => pergi(+e.target.value);
$('zum-kurang').onclick = () => setZum(zum - .25);
$('zum-tambah').onclick = () => setZum(zum + .25);
$('zum-asal').onclick = () => setZum(1);
$('p-tanda').onclick = () => {
  mesej(togolTanda(rujukan()) ? 'Bookmark disimpan.' : 'Bookmark dibuang.');
  kawalan(true);
};
addEventListener('keydown', e => {
  if ($('pembaca').hidden || e.target.id === 'ms') return;
  if (e.key === 'Escape') kembali('#pdf');
  if (e.key === 'PageDown') { e.preventDefault(); pergi(halaman + 1); }
  if (e.key === 'PageUp' && halaman > 1) { e.preventDefault(); pergi(halaman - 1); }
});
let tangguh, lebar = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lebar) return; // papan kekunci telefon hanya mengubah tinggi
  lebar = innerWidth;
  clearTimeout(tangguh);
  tangguh = setTimeout(() => lukis(), 200);
});
