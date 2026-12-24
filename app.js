import { senaraiPdf, tambahPdf, padamPdf } from './db.js';
import { bukaPembaca, tutupPembaca } from './reader.js';

const $ = id => document.getElementById(id);
const TAHAP = ['Semua', 'Asas', 'Pertengahan', 'Lanjutan', 'Rujukan', 'Moden'];
const HAK = { L: 'Cetakan lama', '?': 'Semak edisi', C: 'Hak cipta' };
let kitab = [], pdfs = [], tahap = 'Semua', untukKitab = null;

function el(tag, sifat = {}, ...anak) {
  const e = Object.assign(document.createElement(tag), sifat);
  e.append(...anak.filter(Boolean));
  return e;
}

// Abaikan tanda baca, harakat dan variasi huruf Arab semasa mencari.
const ringkas = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function kadKitab(b) {
  const ada = pdfs.find(p => p.kitab === b.id);
  const sumber = b.archive && b.hak !== 'C';
  const tanda = (sumber && b.semakId) ? 'Pautan perlu semak'
    : (!b.archive && b.hak !== 'C') ? 'Tiada pautan, perlu semak' : '';
  return el('li', { className: 'kad' },
    el('p', { className: 'arab', lang: 'ar', dir: 'rtl', textContent: b.arab }),
    el('h2', { textContent: b.nama }),
    el('p', { className: 'pengarang', textContent: b.pengarang === 'Perlu semak' ? 'Pengarang: perlu semak' : b.pengarang }),
    el('p', { className: 'label' },
      el('span', { className: 'hak', textContent: HAK[b.hak] }),
      el('span', { textContent: b.tahap }),
      tanda && el('span', { textContent: tanda }),
      b.nota && el('span', { textContent: b.nota })),
    el('div', { className: 'tindakan' },
      ada && el('a', { className: 'butang utama', href: '#baca/' + ada.id, textContent: 'Baca' }),
      sumber && el('a', { className: 'butang' + (ada ? '' : ' utama'), href: 'https://archive.org/details/' + encodeURIComponent(b.archive), target: '_blank', rel: 'noopener noreferrer', textContent: 'Buka sumber' }),
      b.beli && el('a', { className: 'butang utama', href: b.beli, target: '_blank', rel: 'noopener noreferrer', textContent: 'Beli' }),
      !ada && el('button', { textContent: 'Import PDF', ariaLabel: 'Import PDF untuk ' + b.nama, onclick: () => pilihFail(b.id) })));
}

function paparKatalog() {
  const kata = ringkas($('cari').value).split(' ');
  const hasil = kitab.filter(b => (tahap === 'Semua' || b.tahap === tahap) && kata.every(k => b.cari.includes(k)));
  $('senarai').replaceChildren(...hasil.map(kadKitab));
  $('kiraan').textContent = hasil.length ? `${hasil.length} kitab` : 'Tiada kitab sepadan. Cuba ejaan lain atau pilih "Semua".';
}

const saiz = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toFixed(1) + ' MB';

function paparPdf() {
  $('bil-pdf').textContent = pdfs.length ? `(${pdfs.length})` : '';
  $('senarai-pdf').replaceChildren(...pdfs.map(p => {
    const b = kitab.find(k => k.id === p.kitab);
    return el('li', { className: 'kad' },
      el('h2', { textContent: p.nama }),
      el('p', { className: 'pengarang', textContent: [b?.nama, saiz(p.saiz), p.jumlah ? `muka surat ${p.halaman || 1} / ${p.jumlah}` : 'belum dibaca'].filter(Boolean).join(' · ') }),
      el('div', { className: 'tindakan', style: 'margin-top:.8rem' },
        el('a', { className: 'butang utama', href: '#baca/' + p.id, textContent: p.jumlah ? 'Sambung baca' : 'Baca' }),
        el('button', { textContent: 'Padam', ariaLabel: 'Padam ' + p.nama, onclick: async () => {
          if (!confirm(`Padam "${p.nama}" daripada peranti ini?`)) return;
          try { await padamPdf(p.id); await segar(); } catch { mesej('PDF tidak dapat dipadam. Cuba lagi.'); }
        } })));
  }));
  if (!pdfs.length) $('senarai-pdf').append(el('li', { textContent: 'Belum ada PDF. Muat turun melalui "Buka sumber", kemudian tekan "Simpan PDF saya".' }));
}

async function segar() {
  try { pdfs = (await senaraiPdf()).sort((a, b) => b.masa - a.masa); }
  catch { mesej('Simpanan peranti tidak dapat dibuka. Elakkan mod peribadi pelayar.'); }
  paparKatalog();
  paparPdf();
}

let masaMesej;
function mesej(t) {
  $('mesej').textContent = t;
  $('mesej').hidden = false;
  clearTimeout(masaMesej);
  masaMesej = setTimeout(() => { $('mesej').hidden = true; }, 6000);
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

function laluan() {
  const [v, id] = location.hash.slice(1).split('/');
  if (v === 'baca' && id) return bukaPembaca(id);
  tutupPembaca();
  const pdf = v === 'pdf';
  $('v-pdf').hidden = !pdf;
  $('v-katalog').hidden = pdf;
  for (const a of document.querySelectorAll('nav a'))
    a.hash === (pdf ? '#pdf' : '#katalog') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  segar();
}

$('tapis').append(...TAHAP.map(t => el('button', { textContent: t, ariaPressed: String(t === tahap), onclick: e => {
  tahap = t;
  for (const b of $('tapis').children) b.ariaPressed = String(b === e.currentTarget);
  paparKatalog();
} })));
$('cari').oninput = paparKatalog;
$('import').onclick = () => pilihFail(null);

try {
  const r = await fetch('books.json');
  if (!r.ok) throw new Error(r.status);
  kitab = (await r.json()).map(b => ({ ...b, cari: ringkas([b.nama, b.pengarang, b.arab].join(' ')) }));
} catch { mesej('Senarai kitab gagal dimuatkan. Semak sambungan dan buka semula.'); }
addEventListener('hashchange', laluan);
laluan();
navigator.serviceWorker?.register('sw.js').catch(console.error);
