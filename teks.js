// Kitab teks penuh (kitab/<id>.json): daftar isi, carian dan pembaca fasal.
import { $, el, ikon, ringkas, lembar, tutupLembar, mesej, setTema, gantiLaluan, undur } from './ui.js';
import { ambil, kemas, adaTanda, togolTanda, catat, simpanNota, padamNota, notaUntuk, warnaUntuk, tambahWarna, buangWarna } from './simpan.js';
import { keBerbaris, keGundul } from './baris.js';

const cache = new Map();
// Bidang utama sentiasa berwarna sama dalam semua kitab; bab lain bergilir.
const WARNA_BAB = { 'Kitab Bersuci': 'biru', 'Kitab Solat': 'hijau', 'Kitab Zakat': 'kuning', 'Kitab Puasa': 'ungu', 'Kitab Haji': 'hitam', 'Kitab Jual Beli dan Muamalat': 'oren' };
const GILIR = ['oren', 'biru', 'ungu', 'hijau', 'kuning'];
const warnaBab = b => WARNA_BAB[b.nama] || GILIR[k.bab.indexOf(b) % GILIR.length];
const SAIZ = [14, 16, 18, 22, 26];
const hadSaiz = n => Number.isInteger(n) && n >= 0 && n < SAIZ.length ? n : 1;
let saiz = hadSaiz(+(localStorage.saizTeks ?? 1)), kini = 0, k, f, julat = [], fokusCari = false;

async function muat(id) {
  if (!cache.has(id)) {
    const r = await fetch(`kitab/${id}.json`);
    if (!r.ok) throw new Error(r.status);
    const x = await r.json();
    if (x.baris) {
      // Tanpa fail baris, kitab masih boleh dibaca gundul.
      const b = await fetch(`kitab/${id}.baris.json`).then(r => r.ok ? r.json() : null).catch(() => null);
      x.baris = b;
      if (b) x.bab.forEach((bab, i) => { bab.berbaris = b.bab[i]; bab.fasal.forEach(g => { g.berbaris = b.fasal[g.n]; }); });
    }
    x.fasal = x.bab.flatMap(b => b.fasal.map(g => ({
      ...g, bab: b, cari: ringkas([b.nama, g.tajuk, g.arab, g.terjemahan, g.huraian, g.nota || ''].join(' ')),
    })));
    if (x.baris === null) return x; // cuba lagi pada bukaan seterusnya
    cache.set(id, x);
  }
  return cache.get(id);
}

const pautan = (g, petikan) => el('li', {},
  el('a', { href: `#teks/${k.id}/${g.n}` }, el('span', { textContent: g.tajuk }), petikan && el('small', { textContent: petikan })));

function petik(g, kata) {
  const t = g.terjemahan, i = t.toLowerCase().indexOf(kata[0]);
  if (i < 0) return g.bab.nama;
  const mula = Math.max(0, i - 40);
  return `${g.bab.nama}: ${mula ? '…' : ''}${t.slice(mula, i + 80)}…`;
}

const butangSambung = () => {
  const akhir = k.fasal.find(g => g.n === +localStorage['fasal-' + k.id]);
  return akhir && el('a', { id: 'sambung-isi', className: 'butang utama penuh', href: `#teks/${k.id}/${akhir.n}`, textContent: 'Sambung: ' + akhir.tajuk });
};

let isiKini; // laluan daftar isi yang sedang terlukis
function paparIsi(bab) {
  const kata = ringkas($('cari-teks').value).split(' ').filter(Boolean);
  if (kata.length) {
    const hasil = k.fasal.filter(g => kata.every(w => g.cari.includes(w)));
    $('kiraan-teks').textContent = hasil.length ? `${hasil.length} fasal ditemui` : 'Tiada fasal sepadan. Cuba perkataan lain, contohnya "wuduk" atau "qasar".';
    $('isi').replaceChildren(el('ul', { className: 'isi' }, ...hasil.map(g => pautan(g, petik(g, kata)))));
    return;
  }
  $('kiraan-teks').textContent = `${k.bab.length} bahagian, ${k.fasal.length} fasal`;
  $('isi').replaceChildren(...[
    !bab && butangSambung(),
    ...k.bab.map(b => el('details', { open: b === bab, className: 'w-' + warnaBab(b) },
      el('summary', {}, el('span', { textContent: b.nama }), el('span', { className: 'arab', lang: 'ar', dir: 'rtl', textContent: b.arab })),
      el('ul', { className: 'isi' }, ...b.fasal.map(g => pautan(g))))),
    el('p', { className: 'kecil', textContent: 'Sumber teks: ' + k.sumber }),
  ].filter(Boolean));
  if (bab) $('isi').querySelector('details[open]').scrollIntoView({ block: 'start' });
}

const kunci = () => `${k.id}/${f.n}`;
const rujukan = () => ({ jenis: 'teks', id: k.id, n: f.n, nama: k.nama, tajuk: f.tajuk, jumlah: k.fasal.length });

const berbaris = () => !!k.baris && !!ambil().papar.baris;
const arab = () => berbaris() ? f.berbaris : f.arab;

function perenggan(bhg, teks, sifat = {}) {
  const p = el('p', sifat);
  p.dataset.bhg = bhg;
  let x = 0;
  warnaUntuk(kunci()).forEach(([b, mula, tamat], i) => {
    if (b !== bhg) return;
    if (b === 'arab' && berbaris()) [mula, tamat] = [mula, tamat].map(n => keBerbaris(teks, n));
    p.append(teks.slice(x, mula), el('mark', { textContent: teks.slice(mula, tamat), title: 'Tekan untuk buang highlight', onclick: () => {
      if (!getSelection().isCollapsed) return;
      buangWarna(kunci(), i); paparBadan(); mesej('Highlight dibuang.');
    } }));
    x = tamat;
  });
  p.append(teks.slice(x));
  return p;
}

function paparBadan() {
  const { papar } = ambil(), nota = notaUntuk(rujukan());
  const hias = document.createElement('template');
  hias.innerHTML = '<svg class="pemisah" viewBox="0 0 190 22" aria-hidden="true"><path fill="none" stroke-width="1.5" d="M4 11h68M118 11h68M95 2l9 9-9 9-9-9zM80 11l5-4M80 11l5 4M110 11l-5-4M110 11l-5 4"/><path stroke="none" d="M95 7l4 4-4 4-4-4z"/></svg>';
  $('badan').replaceChildren(...[
    el('p', { className: 'bingkai', lang: 'ar', dir: 'rtl', textContent: berbaris() ? f.bab.berbaris : f.bab.arab }),
    el('h2', { textContent: f.tajuk }),
    perenggan('arab', arab(), { className: 'matan', lang: 'ar', dir: 'rtl' }),
    berbaris() && !k.baris.disemak && el('p', { className: 'kecil amaran-baris', textContent: 'Baris belum disemak oleh guru.' }),
    (papar.terjemahan || papar.huraian || f.nota || nota.length) && hias.content.firstChild,
    papar.terjemahan && el('h3', { textContent: 'Terjemahan' }), papar.terjemahan && perenggan('terjemahan', f.terjemahan),
    papar.huraian && el('h3', { textContent: 'Huraian' }), papar.huraian && perenggan('huraian', f.huraian),
    f.nota && el('div', { className: 'nota' }, el('h3', { textContent: 'Pendapat lain dalam mazhab' }), perenggan('nota', f.nota)),
    ...nota.map(n => el('div', { className: 'nota' }, el('h3', { textContent: 'Nota saya' }), el('p', { textContent: n.teks, style: 'white-space:pre-wrap' }),
      el('button', { className: 'butang', textContent: 'Ubah nota', onclick: () => borangNota({ nota: n, siap: paparBadan }) }))),
    (papar.terjemahan || papar.huraian) && !k.disemak && el('p', { className: 'kecil', textContent: 'Terjemahan dan huraian belum disemak oleh guru agama. Guna sebagai bantuan belajar, bukan fatwa.' }),
  ].filter(Boolean));
  $('f-baris').hidden = !k.baris;
  $('f-baris').ariaPressed = String(berbaris());
  julat = [];
}

function paparFasal() {
  const i = k.fasal.indexOf(f);
  try { localStorage['fasal-' + k.id] = f.n; } catch {}
  $('fasal').className = 'pembaca w-' + warnaBab(f.bab);
  $('tajuk-fasal').textContent = k.nama;
  $('daftar-fasal').href = '#teks/' + k.id;
  $('f-kira').textContent = `${i + 1} / ${k.fasal.length}`;
  $('f-sebelum').disabled = i === 0;
  $('f-selepas').disabled = i === k.fasal.length - 1;
  $('f-tanda').ariaPressed = String(adaTanda(rujukan()));
  paparBadan();
  ubahSaiz(0);
  $('badan').scrollTop = 0;
  catat(rujukan());
}

function ubahSaiz(d) {
  saiz = Math.min(SAIZ.length - 1, Math.max(0, saiz + d));
  try { localStorage.saizTeks = saiz; } catch {}
  $('badan').style.fontSize = SAIZ[saiz] / 16 + 'rem';
  $('saiz-kini').textContent = SAIZ[saiz];
  $('saiz-kurang').disabled = saiz === 0;
  $('saiz-tambah').disabled = saiz === SAIZ.length - 1;
}

export function borangNota({ nota, rujukan, siap }) {
  const r = nota?.rujukan || rujukan;
  const kotak = el('textarea', { className: 'medan', value: nota?.teks || '', placeholder: 'Tulis faedah, soalan atau syarahan guru', ariaLabel: 'Isi nota' });
  lembar(nota ? 'Ubah nota' : 'Nota baru',
    r && el('p', { className: 'kecil', textContent: `${r.nama}: ${r.tajuk}` }), kotak,
    el('div', { className: 'dua' },
      nota && el('button', { className: 'butang bahaya', textContent: 'Padam nota', onclick: () => {
        if (!confirm('Padam nota ini?')) return;
        padamNota(nota.id); tutupLembar(); siap(); mesej('Nota dipadam.');
      } }),
      el('button', { className: 'butang utama', textContent: 'Simpan nota', onclick: () => {
        if (!kotak.value.trim()) { mesej('Tulis sesuatu dahulu sebelum menyimpan.'); kotak.focus(); return; }
        if (!simpanNota(nota?.id, kotak.value.trim(), r)) return;
        tutupLembar(); siap(); mesej('Nota disimpan.');
      } })));
  kotak.focus();
}

export function tetapanBaca() {
  const pilih = (nama, label) => {
    const c = el('input', { type: 'checkbox', checked: ambil().papar[nama], onchange: () => {
      kemas({ papar: { ...ambil().papar, [nama]: c.checked } });
      if (!$('fasal').hidden) paparBadan();
    } });
    return el('label', { className: 'pilih' }, label, c);
  };
  const contoh = el('p', { className: 'matan', lang: 'ar', dir: 'rtl', textContent: 'كتاب الطهارة' });
  const segar = d => { ubahSaiz(d); contoh.style.fontSize = SAIZ[saiz] * 1.6 / 16 + 'rem'; };
  lembar('Tetapan pembacaan', pilih('baris', 'Papar baris (harakat) pada teks Arab'), pilih('terjemahan', 'Papar terjemahan'), pilih('huraian', 'Papar huraian'), contoh,
    el('div', { className: 'dua' },
      el('button', { className: 'butang', textContent: 'Kecilkan tulisan', onclick: () => segar(-1) }),
      el('button', { className: 'butang', textContent: 'Besarkan tulisan', onclick: () => segar(1) })));
  segar(0);
}

// Pilihan teks hilang apabila butang disentuh pada sesetengah telefon, jadi simpan julat terakhir.
document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if ($('fasal').hidden || !s.rangeCount || s.isCollapsed) return;
  const r = s.getRangeAt(0);
  if (!$('badan').contains(r.commonAncestorContainer)) return;
  julat = [...$('badan').querySelectorAll('[data-bhg]')].filter(p => r.intersectsNode(p)).map(p => {
    const jarak = (nod, o) => { const q = document.createRange(); q.selectNodeContents(p); q.setEnd(nod, o); return q.toString().length; };
    return [p.dataset.bhg, p.contains(r.startContainer) ? jarak(r.startContainer, r.startOffset) : 0,
      p.contains(r.endContainer) ? jarak(r.endContainer, r.endOffset) : p.textContent.length];
  }).map(([b, x, y]) => b === 'arab' && berbaris() ? [b, keGundul(f.berbaris, x), keGundul(f.berbaris, y)] : [b, x, y])
    .filter(([, a, b]) => b > a);
});
$('badan').addEventListener('pointerdown', () => { julat = []; });
$('f-warna').onpointerdown = e => e.preventDefault();
$('f-warna').onclick = () => {
  if (!julat.length) return mesej('Tekan lama untuk pilih ayat, kemudian tekan Highlight.');
  tambahWarna(kunci(), julat);
  getSelection().removeAllRanges();
  paparBadan();
};
$('f-tanda').onclick = () => {
  const ada = togolTanda(rujukan());
  $('f-tanda').ariaPressed = String(ada);
  mesej(ada ? 'Bookmark disimpan.' : 'Bookmark dibuang.');
};
$('f-baris').onclick = () => {
  kemas({ papar: { ...ambil().papar, baris: !ambil().papar.baris } });
  paparBadan();
};
$('f-nota').onclick = () => borangNota({ rujukan: rujukan(), siap: paparBadan });
$('f-lagi').onclick = () => {
  const teks = () => `${arab()}\n\n${f.terjemahan}\n\n${k.nama}, ${f.bab.nama}: ${f.tajuk}`;
  lembar(f.tajuk,
    el('ul', { className: 'menu' },
      el('li', {}, el('button', { onclick: async () => {
        try { await navigator.clipboard.writeText(teks()); tutupLembar(); mesej('Matan dan terjemahan disalin.'); }
        catch { mesej('Tidak dapat menyalin. Pilih teks dan salin sendiri.'); }
      } }, ikon('nota'), el('span', { textContent: 'Salin matan dan terjemahan' }))),
      navigator.share && el('li', {}, el('button', { onclick: () => navigator.share({ title: f.tajuk, text: teks(), url: location.href }).then(tutupLembar, () => {}) }, ikon('lagi'), el('span', { textContent: 'Kongsi fasal ini' }))),
      el('li', {}, el('a', { href: '#kitab/' + k.id }, ikon('info'), el('span', { textContent: 'Maklumat kitab' })))),
    el('p', { className: 'kecil', textContent: 'Sumber teks: ' + k.sumber }));
};
const alih = d => { const g = k.fasal[k.fasal.indexOf(f) + d]; if (g) gantiLaluan(`#teks/${k.id}/${g.n}`); };
$('f-sebelum').onclick = () => alih(-1);
$('f-selepas').onclick = () => alih(1);
$('saiz-kurang').onclick = () => ubahSaiz(-1);
$('saiz-tambah').onclick = () => ubahSaiz(1);
$('t-gelap').onclick = () => setTema('gelap');
$('t-terang').onclick = () => setTema('terang');
$('tetapan-fasal').onclick = tetapanBaca;
$('cari-fasal').onclick = () => { fokusCari = true; location.hash = '#teks/' + k.id; };

export function tutupTeks() {
  kini++;
  $('fasal').hidden = true;
}

// n: nombor fasal, atau "b2" untuk membuka bahagian ketiga dalam daftar isi.
export async function bukaTeks(id, n = '') {
  const g = ++kini;
  const x = await muat(id);
  if (g !== kini) return;
  k = x;
  f = k.fasal.find(y => y.n === +n);
  $('fasal').hidden = !f;
  $('utama').hidden = !!f;
  if (f) return paparFasal();
  const bab = /^b\d+$/.test(n) && k.bab[n.slice(1)];
  $('tajuk-teks').textContent = k.nama;
  $('arab-teks').textContent = k.arab;
  $('amaran').hidden = k.disemak;
  $('cari-teks').oninput = () => paparIsi();
  // Kembali dari fasal: kekalkan bab yang terbuka dan hasil carian supaya tempat tatal tidak hilang.
  if (undur && isiKini === `${id}/${n}`) $('sambung-isi')?.replaceWith(butangSambung());
  else { if (bab) $('cari-teks').value = ''; paparIsi(bab); }
  isiKini = `${id}/${n}`;
  if (fokusCari) { fokusCari = false; $('cari-teks').focus(); }
}
