import { senaraiPdf, tambahPdf, padamPdf } from './db.js';
import { bukaPembaca, tutupPembaca } from './reader.js';
import { bukaTeks, tutupTeks, borangNota, tetapanBaca } from './teks.js';
import { $, el, ikon, ringkas, mesej, lembar, tutupLembar, tarikh, jejak, pulihTatal, kembali, undur, setTema, temaKini, TEMA } from './ui.js';
import { ambil, kemas, catat, togolTanda, pautanRujukan, lupakanPdf } from './simpan.js';

const TAHAP = ['Semua', 'Asas', 'Pertengahan', 'Lanjutan', 'Rujukan', 'Moden'];
const HAK = { L: 'Cetakan lama', '?': 'Semak edisi', C: 'Hak cipta' };
// Bahagian dalam kitab/matan-abi-syuja.json: [gambar, nama, indeks, warna]
const MATAN = 'matan-abi-syuja';
const BIDANG = [['bersuci', 'Bersuci', 1, 'biru'], ['solat', 'Solat', 2, 'hijau'], ['zakat', 'Zakat', 3, 'kuning'], ['puasa', 'Puasa', 4, 'ungu'], ['haji', 'Haji', 5, 'hitam'], ['muamalat', 'Muamalat', 6, 'oren']];
const GAMBAR = new Set(BIDANG.map(b => b[0])); // imej/b-<nama>.webp
const WARNA_TAHAP = { Asas: 'hijau', Pertengahan: 'biru', Lanjutan: 'oren', Rujukan: 'ungu', Moden: 'kuning' };
const KATEGORI = [['buku', 'Asas'], ['timbunan', 'Pertengahan'], ['pena', 'Lanjutan'], ['rak', 'Rujukan'], ['moden', 'Moden']];
let kitab = [], pdfs = [], tahap = 'Semua', untukKitab = null, laluanKini = '';

// Hanya kitab yang boleh dibaca dipaparkan: ada teks penuh, atau pengguna sudah menyimpan PDF untuknya.
const bolehBaca = () => kitab.filter(b => b.teks || pdfs.some(p => p.kitab === b.id));
const cariKitab = id => kitab.find(b => b.id === id);
const pengarang = b => b.pengarang === 'Perlu semak' ? 'Pengarang perlu semak' : b.pengarang;

function kulit(b, pautan, nama) {
  const e = el(pautan ? 'a' : 'span', { className: `kulit w-${WARNA_TAHAP[b?.tahap] || 'hitam'}${b && b.arab.length > 20 ? ' panjang' : ''}${nama ? ' bernama' : ''}` },
    el('span', {}, el('span', { className: 'arab', lang: 'ar', dir: 'rtl', textContent: b?.arab || 'كتاب' }),
      nama && el('b', { textContent: b.nama }), nama && el('small', { textContent: pengarang(b) })));
  if (pautan) e.href = pautan; else e.ariaHidden = 'true';
  return e;
}
const petak = (i, nama, href, warna) => el('a', { href, className: 'w-' + warna }, GAMBAR.has(i) ? el('img', { src: `imej/b-${i}.webp`, alt: '', width: 80, height: 80 }) : ikon(i), el('span', { textContent: nama }), ikon('kanan', 'anak'));
const kosong = (teks, ...anak) => el('li', { className: 'kosong' }, teks, el('br'), ...anak);

/* Utama dan Maktabah */
function paparUtama() {
  $('pil-nama').textContent = ambil().profil.nama.split(' ')[0] || 'Profil';
  const r = ambil().sejarah[0], b = cariKitab(r ? r.kitab || r.id : MATAN);
  const peratus = r ? Math.round(r.n / r.jumlah * 100) : 0;
  $('sambung').replaceChildren(el('a', { className: 'sambung', href: r ? pautanRujukan(r) : `#teks/${MATAN}/1` },
    kulit(b),
    el('div', {},
      el('h2', { textContent: r ? 'Sambung Bacaan' : 'Mula Membaca' }),
      el('p', { className: 'judul', textContent: r?.nama || b?.nama || '' }),
      el('p', { textContent: r?.tajuk || 'Teks Arab, terjemahan dan huraian' }),
      r && el('div', { className: 'maju' }, el('progress', { max: 100, value: peratus, ariaLabel: 'Kemajuan bacaan' }), el('span', { className: 'peratus', textContent: `${peratus}%` }))),
    el('span', { className: 'pergi' }, ikon('kanan'))));
}

function paparTetap() {
  $('bidang').replaceChildren(...BIDANG.map(([i, nama, n, w]) => petak(i, nama, `#teks/${MATAN}/b${n}`, w)));
  paparRak();
}

// Bahagian yang bergantung pada kitab yang ada; dilukis semula hanya apabila senarainya berubah.
let rakKini;
function paparRak() {
  const ada = bolehBaca(), kunci = ada.map(b => b.id).join();
  if (kunci === rakKini) return;
  rakKini = kunci;
  const adaTahap = t => ada.some(b => b.tahap === t), rak = b => kulit(b, '#kitab/' + b.id, true);
  $('kategori').replaceChildren(...KATEGORI.filter(([, t]) => adaTahap(t)).map(([i, t]) => petak(i, t, '#senarai/' + t, WARNA_TAHAP[t])), petak('pdf', 'PDF Saya', '#pdf', 'hitam'), petak('pena', 'Kitab Saya', '#talaqqi/kitab', 'hitam'));
  $('rak-asas').replaceChildren(...ada.filter(b => b.tahap === 'Asas').map(rak));
  $('rak-pilihan').replaceChildren(...ada.map(rak));
  if (ada.length) $('bil-kitab').textContent = `${ada.length} Kitab`;
  const cip = TAHAP.filter(t => t === 'Semua' || adaTahap(t));
  if (!cip.includes(tahap)) tahap = 'Semua';
  $('tapis').replaceChildren(...cip.map(t => el('button', { textContent: t, onclick: () => { tahap = t; paparSenarai(); } })));
  $('tapis').hidden = cip.length < 3; // satu tahap sahaja: tiada apa untuk ditapis
}

/* Senarai dan maklumat kitab */
function paparSenarai() {
  const kata = ringkas($('cari').value).split(' ');
  const hasil = bolehBaca().filter(b => (tahap === 'Semua' || b.tahap === tahap) && kata.every(k => b.cari.includes(k)));
  $('senarai').replaceChildren(...hasil.map(b => el('li', {},
    el('a', { href: '#kitab/' + b.id }, kulit(b),
      el('div', { className: 'teks' },
        el('h2', { textContent: b.nama }),
        el('p', { textContent: pengarang(b) }),
        el('p', { className: 'pudar', textContent: [b.tahap, b.teks && 'ada teks penuh', pdfs.some(p => p.kitab === b.id) && 'PDF disimpan'].filter(Boolean).join(', ') })),
      ikon('lagi', 'hujung')))));
  $('kiraan').textContent = hasil.length ? `${hasil.length} kitab` : 'Tiada kitab sepadan. Cuba ejaan lain' + ($('tapis').hidden ? '.' : ' atau pilih "Semua".');
  for (const b of $('tapis').children) b.ariaPressed = String(b.textContent === tahap);
}

function paparKitab(id) {
  const b = cariKitab(id);
  if (!b) {
    $('butiran').replaceChildren(el('p', { textContent: 'Kitab ini tiada dalam senarai.' }), el('a', { className: 'butang', href: '#senarai', textContent: 'Lihat semua kitab' }));
    return;
  }
  const ada = pdfs.filter(p => p.kitab === b.id), sumber = b.archive && b.hak !== 'C', luar = { target: '_blank', rel: 'noopener noreferrer' };
  const baris = (t, d) => d && el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d }));
  $('butiran').replaceChildren(
    el('div', { className: 'muka-kitab' }, kulit(b),
      el('div', {}, el('p', { className: 'arab', lang: 'ar', dir: 'rtl', style: 'text-align:left', textContent: b.arab }),
        el('h2', { textContent: b.nama }), el('p', { textContent: pengarang(b) }))),
    el('div', { className: 'tindakan' },
      b.teks && el('a', { className: 'butang utama', href: '#teks/' + b.id, textContent: 'Baca teks' }),
      ...ada.map(p => el('a', { className: 'butang utama', href: '#baca/' + p.id, textContent: ada.length > 1 ? 'Baca PDF: ' + p.nama : 'Baca PDF' })),
      sumber && el('a', { className: 'butang' + (ada.length || b.teks ? '' : ' utama'), href: 'https://archive.org/details/' + encodeURIComponent(b.archive), ...luar, textContent: 'Buka sumber di archive.org' }),
      b.beli && el('a', { className: 'butang utama', href: b.beli, ...luar, textContent: 'Beli' }),
      el('button', { className: 'butang', textContent: 'Import PDF', onclick: () => pilihFail(b.id) })),
    el('dl', {}, ...[
      baris('Tahap', b.tahap), baris('Edisi', HAK[b.hak]), baris('Catatan', b.nota),
      baris('Pautan', sumber && b.semakId ? 'Perlu semak' : !b.archive && b.hak !== 'C' ? 'Tiada, perlu semak' : ''),
    ].filter(Boolean)));
}

/* PDF */
const saiz = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toFixed(1) + ' MB';

function paparPdf() {
  $('senarai-pdf').replaceChildren(...pdfs.map(p => {
    const b = cariKitab(p.kitab);
    return el('li', {},
      el('a', { href: '#baca/' + p.id }, kulit(b),
        el('div', { className: 'teks' }, el('h2', { textContent: p.nama }), b && el('p', { textContent: b.nama }),
          el('p', { className: 'pudar', textContent: `${saiz(p.saiz)}, ${p.jumlah ? `muka surat ${p.halaman || 1} / ${p.jumlah}` : 'belum dibaca'}` }))),
      el('button', { className: 'butang bahaya', textContent: 'Padam', ariaLabel: 'Padam ' + p.nama, onclick: async () => {
        if (!confirm(`Padam "${p.nama}" daripada peranti ini?`)) return;
        try { await padamPdf(p.id); lupakanPdf(p.id); await segar(); } catch { mesej('PDF tidak dapat dipadam. Cuba lagi.'); }
      } }));
  }));
  if (!pdfs.length) $('senarai-pdf').append(kosong('Belum ada PDF. Muat turun melalui "Buka sumber" pada halaman kitab, kemudian tekan "Simpan PDF saya".'));
}

let pdfsKini; // senarai PDF yang terakhir dilukis
async function segar() {
  try { pdfs = (await senaraiPdf()).sort((a, b) => b.masa - a.masa); }
  catch { mesej('Simpanan peranti tidak dapat dibuka. Elakkan mod peribadi pelayar.'); }
  // Halaman sudah dilukis oleh laluan(); lukis semula hanya jika PDF berubah.
  const kunci = JSON.stringify(pdfs);
  if (kunci === pdfsKini) return;
  pdfsKini = kunci;
  paparRak();
  const [v, id] = laluanKini.split('/');
  if (v === 'senarai') paparSenarai();
  if (v === 'pdf') paparPdf();
  if (v === 'kitab') paparKitab(id);
  if (v === 'profil') paparProfil();
}

function pilihFail(id) {
  untukKitab = id;
  $('fail').multiple = !id;
  $('fail').value = '';
  $('fail').click();
}

$('fail').onchange = async e => {
  const fail = [...e.target.files], sasaran = untukKitab;
  if (!fail.length) return;
  mesej('Menyimpan PDF…');
  navigator.storage?.persist?.().catch(() => {});
  let siap = 0;
  const ralat = [];
  for (const f of fail) {
    try {
      if (!(await f.slice(0, 1024).text()).includes('%PDF-')) { ralat.push(`"${f.name}" bukan fail PDF.`); continue; }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await tambahPdf({ id, nama: f.name.replace(/\.pdf$/i, ''), saiz: f.size, kitab: sasaran, masa: Date.now() }, new Blob([f], { type: 'application/pdf' }));
      siap++;
    } catch (x) {
      ralat.push(x?.name === 'QuotaExceededError' ? `Ruang peranti tidak cukup untuk "${f.name}".` : `"${f.name}" tidak dapat disimpan.`);
    }
  }
  await segar();
  mesej([siap && `${siap} PDF disimpan.`, ...ralat].filter(Boolean).join(' '));
};

/* Simpanan, nota dan sejarah */
function paparSimpanan(tab) {
  const d = ambil();
  for (const a of $('tab-simpanan').children)
    a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const mula = el('a', { className: 'butang utama', href: `#teks/${MATAN}`, textContent: "Buka Matan Abi Syuja'" });
  const rujuk = (r, ...hujung) => el('li', {},
    el('a', { href: pautanRujukan(r) }, kulit(cariKitab(r.kitab || r.id)),
      el('div', { className: 'teks' }, el('h2', { textContent: r.nama }), el('p', { textContent: r.tajuk }), el('p', { className: 'pudar', textContent: tarikh(r.masa) }))),
    ...hujung);
  const isi = {
    simpanan: () => d.tanda.length ? d.tanda.map(r => rujuk(r, el('button', { className: 'bulat', ariaLabel: `Buang bookmark ${r.tajuk}`, onclick: () => { togolTanda(r); paparSimpanan(tab); mesej('Bookmark dibuang.'); } }, ikon('tanda')), ikon('lagi', 'hujung')))
      : [kosong('Belum ada bookmark. Tekan Bookmark semasa membaca untuk menandakan tempat.', mula)],
    nota: () => d.nota.length ? d.nota.map(n => el('li', {},
      el('button', { className: 'buka', onclick: () => borangNota({ nota: n, siap: () => paparSimpanan(tab) }) },
        el('div', { className: 'teks' }, el('p', { className: 'petikan', textContent: n.teks }),
          el('p', { className: 'pudar', textContent: tarikh(n.masa) }))),
      n.rujukan && el('a', { href: pautanRujukan(n.rujukan), className: 'butang', style: 'flex:0 1 40%;padding:.5rem .7rem;font-size:.85rem', textContent: n.rujukan.tajuk })))
      : [kosong('Belum ada nota. Tulis nota sendiri di sini, atau tekan Nota semasa membaca.')],
    sejarah: () => d.sejarah.length ? d.sejarah.map(r => rujuk(r, ikon('lagi', 'hujung'))) : [kosong('Belum ada bacaan. Fasal dan PDF yang dibuka akan disenaraikan di sini.', mula)],
  }[tab]();
  $('isi-simpanan').replaceChildren(...isi);
  $('tambah-nota').hidden = tab === 'sejarah';
}
$('tambah-nota').onclick = () => borangNota({ siap: () => { if (laluanKini === 'nota') paparSimpanan('nota'); else location.hash = '#nota'; } });

/* Profil */
function paparProfil() {
  const d = ambil();
  $('nama-profil').textContent = d.profil.nama || 'Nama anda';
  $('peranan-profil').textContent = d.profil.peranan || 'Pelajar Pondok';
  const angka = (i, n, t, href) => el('a', { href }, ikon(i), el('b', { textContent: n }), t);
  $('angka').replaceChildren(angka('buku', d.dibaca.length, 'Kitab dibaca', '#sejarah'), angka('tanda', d.tanda.length, 'Bookmark', '#simpanan'), angka('nota', d.nota.length, 'Nota', '#nota'));
  const item = (i, t, buka, kanan) => el('li', {}, el(typeof buka === 'string' ? 'a' : 'button', typeof buka === 'string' ? { href: buka } : { onclick: buka },
    ikon(i), el('span', { textContent: t }), kanan && el('small', { textContent: kanan }), ikon('lagi')));
  $('menu-profil').replaceChildren(
    item('jam', 'Riwayat bacaan', '#sejarah'),
    item('pdf', 'PDF saya', '#pdf', pdfs.length ? String(pdfs.length) : ''),
    item('gear', 'Tetapan pembacaan', tetapanBaca),
    item('bulan', 'Tema aplikasi', pilihTema, TEMA[temaKini()]),
    item('info', 'Maklumat aplikasi', () => lembar('Maklumat aplikasi',
      el('p', { textContent: 'Maktabah Kitab Pondok ialah senarai kitab fiqah mazhab Syafie dengan pembaca teks dan PDF yang berfungsi tanpa Internet.' }),
      el('p', { textContent: "Terjemahan dan huraian kitab teks penuh belum disemak oleh guru agama. Guna sebagai bantuan belajar, bukan fatwa. Untuk masalah sebenar, rujuk ustaz atau pejabat mufti." }),
      el('p', { textContent: 'Profil, bookmark, nota, PDF, gambar kitab dan rakaman talaqqi disimpan dalam peranti ini. Semuanya hilang jika data pelayar dipadam.' }),
      el('p', { textContent: 'Pengajian talaqqi memerlukan Internet dan kunci Gemini anda sendiri untuk transkrip dan dhobit. Kitab Saya juga memerlukannya untuk membaca gambar muka kitab. Audio kelas dan gambar itu dihantar kepada Google, dan Google boleh menggunakan data tier percuma untuk menambah baik produknya. Jangan rakam atau ambil gambar perkara sulit.' }))),
    item('bantuan', 'Bantuan', () => lembar('Bantuan',
      el('h3', { textContent: 'Highlight ayat' }), el('p', { textContent: 'Tekan lama pada ayat untuk memilihnya, kemudian tekan Highlight. Tekan ayat yang berwarna untuk membuangnya.' }),
      el('h3', { textContent: 'Baca PDF tanpa Internet' }), el('p', { textContent: 'Buka halaman kitab, tekan "Buka sumber di archive.org" dan muat turun PDF. Kemudian tekan "Import PDF" pada halaman kitab yang sama.' }),
      el('h3', { textContent: 'Pasang pada telefon' }), el('p', { textContent: 'Dalam menu pelayar, pilih "Tambah ke skrin utama".' }))));
}

function pilihTema() {
  lembar('Tema aplikasi', ...Object.entries(TEMA).map(([k, t]) => el('label', { className: 'pilih' }, t,
    el('input', { type: 'radio', name: 'tema', checked: temaKini() === k, onchange: () => { setTema(k); paparProfil(); } }))));
}

$('ubah-profil').onclick = () => {
  const { profil } = ambil();
  const nama = el('input', { className: 'medan', value: profil.nama, maxLength: 60, autocomplete: 'name' });
  const peranan = el('input', { className: 'medan', value: profil.peranan, maxLength: 40, placeholder: 'Pelajar Pondok' });
  lembar('Ubah profil', el('form', { onsubmit: e => {
    e.preventDefault();
    if (!kemas({ profil: { nama: nama.value.trim(), peranan: peranan.value.trim() } })) return;
    tutupLembar(); paparProfil(); mesej('Profil disimpan.');
  } }, el('label', {}, 'Nama', nama), el('label', {}, 'Peranan', peranan), el('button', { className: 'butang utama penuh', textContent: 'Simpan profil' })));
};

/* Laluan */
const SEKSYEN = { utama: 'utama', maktabah: 'maktabah', senarai: 'senarai', kitab: 'kitab', teks: 'teks', pdf: 'pdf', simpanan: 'simpanan', nota: 'simpanan', sejarah: 'simpanan', profil: 'profil', talaqqi: 'talaqqi' };
const NAV = { senarai: 'maktabah', kitab: 'maktabah', teks: 'maktabah', pdf: 'maktabah', nota: 'simpanan', sejarah: 'simpanan' };
const INDUK = { senarai: '#maktabah', kitab: '#senarai', pdf: '#maktabah', baca: '#pdf' };
let talaqqi; // modul dimuat hanya apabila dibuka

function laluan() {
  jejak();
  tutupLembar();
  let [v, id, n] = location.hash.slice(1).split('/');
  if (v === 'katalog') v = 'senarai'; // pautan versi lama
  if (v !== 'baca' && !Object.hasOwn(SEKSYEN, v)) v = 'utama';
  const dulu = laluanKini;
  laluanKini = [v, id, n].filter(Boolean).join('/');
  tutupPembaca();
  if (v !== 'teks') tutupTeks();
  if (v !== 'talaqqi') talaqqi?.tutup();
  if (v === 'baca') { $('utama').hidden = true; return bukaPembaca(id, n); }
  if (v === 'teks') {
    const sah = kitab.find(b => b.teks && b.id === id) || kitab.find(b => b.teks);
    laluanKini = `teks/${sah?.id}/${n || ''}`;
    if (sah) bukaTeks(sah.id, sah.id === id ? n : '').then(() => { if (undur) pulihTatal(); }).catch(() => {
      tutupTeks(); $('utama').hidden = false;
      mesej('Teks kitab gagal dimuatkan. Semak sambungan dan cuba lagi.');
    });
  } else $('utama').hidden = false;
  for (const s of new Set(Object.values(SEKSYEN))) $('v-' + s).hidden = s !== SEKSYEN[v];
  for (const a of $('nav').querySelectorAll('a'))
    a.hash === '#' + (NAV[v] || v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (dulu !== laluanKini) scrollTo(0, 0);
  if (v === 'utama') paparUtama();
  if (v === 'senarai') {
    if (TAHAP.includes(id) && bolehBaca().some(b => b.tahap === id)) { tahap = id; if (dulu.split('/')[0] !== 'kitab') $('cari').value = ''; }
    else if (dulu.split('/')[0] !== 'kitab') tahap = 'Semua';
    paparSenarai();
    if (id === 'cari') $('cari').focus();
  }
  if (v === 'kitab') paparKitab(id);
  if (SEKSYEN[v] === 'simpanan') paparSimpanan(v);
  if (v === 'profil') paparProfil();
  if (v === 'talaqqi') import('./talaqqi/js/app.js').then(m => { talaqqi = m; if (laluanKini.split('/')[0] === 'talaqqi') return m.buka(); })
    .catch(() => mesej('Talaqqi gagal dimuatkan. Semak sambungan dan cuba lagi.'));
  if (v === 'pdf' && pdfsKini !== undefined) paparPdf();
  if (undur && dulu !== laluanKini) pulihTatal(); // selepas kandungan dilukis
  segar();
}

$('cari').oninput = paparSenarai;
$('borang-cari').onsubmit = e => {
  e.preventDefault();
  $('cari').value = $('cari-utama').value;
  tahap = 'Semua';
  $('cari-utama').blur();
  location.hash = '#senarai';
};
$('import').onclick = () => pilihFail(null);
$('tukar-tema').onclick = () => setTema(document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap');
for (const b of document.querySelectorAll('.balik')) b.onclick = () => {
  const [v, id, n] = laluanKini.split('/');
  kembali(v === 'teks' ? (n ? '#teks/' + id : '#utama') : v === 'talaqqi' && id ? '#talaqqi' : INDUK[v] || '#utama');
};
addEventListener('simpan-gagal', () => mesej('Tidak dapat disimpan. Ruang peranti penuh atau pelayar dalam mod peribadi.'));

setTema();
try {
  const r = await fetch('books.json');
  if (!r.ok) throw new Error(r.status);
  kitab = (await r.json()).map(b => ({ ...b, cari: ringkas([b.nama, b.pengarang, b.arab].join(' ')) }));
} catch { mesej('Senarai kitab gagal dimuatkan. Semak sambungan dan buka semula.'); }
paparTetap();
addEventListener('hashchange', laluan);
laluan();
navigator.serviceWorker?.register('sw.js').catch(console.error);

// Pengguna versi lama: bawa fasal terakhir ke "Sambung Bacaan".
const lama = +localStorage['fasal-' + MATAN];
if (lama && !ambil().sejarah.length) {
  const r = await fetch(`kitab/${MATAN}.json`).then(x => x.json()).catch(() => null);
  const semua = r?.bab.flatMap(b => b.fasal), f = semua?.find(x => x.n === lama);
  if (f && !ambil().sejarah.length) { catat({ jenis: 'teks', id: MATAN, n: f.n, nama: r.nama, tajuk: f.tajuk, jumlah: semua.length }); paparUtama(); }
}
