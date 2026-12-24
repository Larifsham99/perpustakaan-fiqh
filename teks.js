// Kitab teks penuh (kitab/<id>.json): daftar isi, carian dan bacaan fasal.
const $ = id => document.getElementById(id);
const cache = new Map();
const SAIZ = [0.85, 1, 1.15, 1.35, 1.6];
let saiz = +(localStorage.saizTeks ?? 1), kini = 0;

export function el(tag, sifat = {}, ...anak) {
  const e = Object.assign(document.createElement(tag), sifat);
  e.append(...anak.filter(Boolean));
  return e;
}

// Abaikan tanda baca, harakat dan variasi huruf Arab semasa mencari.
export const ringkas = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

async function muat(id) {
  if (!cache.has(id)) {
    const r = await fetch(`kitab/${id}.json`);
    if (!r.ok) throw new Error(r.status);
    const k = await r.json();
    k.fasal = k.bab.flatMap(b => b.fasal.map(f => ({
      ...f, bab: b, cari: ringkas([b.nama, f.tajuk, f.arab, f.terjemahan, f.huraian, f.nota || ''].join(' ')),
    })));
    cache.set(id, k);
  }
  return cache.get(id);
}

const pautan = (k, f, petikan) => el('li', {},
  el('a', { href: `#teks/${k.id}/${f.n}` }, el('span', { textContent: f.tajuk }), petikan && el('small', { textContent: petikan })));

function petik(f, kata) {
  const t = f.terjemahan, i = t.toLowerCase().indexOf(kata[0]);
  if (i < 0) return f.bab.nama;
  const mula = Math.max(0, i - 40);
  return `${f.bab.nama}: ${mula ? '…' : ''}${t.slice(mula, i + 80)}…`;
}

function paparIsi(k) {
  const kata = ringkas($('cari-teks').value).split(' ').filter(Boolean);
  if (kata.length) {
    const hasil = k.fasal.filter(f => kata.every(w => f.cari.includes(w)));
    $('kiraan-teks').textContent = hasil.length ? `${hasil.length} fasal ditemui` : 'Tiada fasal sepadan. Cuba perkataan lain, contohnya "wuduk" atau "qasar".';
    $('isi').replaceChildren(el('ul', { className: 'isi' }, ...hasil.map(f => pautan(k, f, petik(f, kata)))));
    return;
  }
  const akhir = k.fasal.find(f => f.n === +localStorage['fasal-' + k.id]);
  $('kiraan-teks').textContent = `${k.bab.length} bahagian, ${k.fasal.length} fasal`;
  $('isi').replaceChildren(...[
    akhir && el('a', { className: 'butang utama', href: `#teks/${k.id}/${akhir.n}`, textContent: 'Sambung: ' + akhir.tajuk }),
    ...k.bab.map(b => el('details', {},
      el('summary', {}, el('span', { textContent: b.nama }), el('span', { className: 'arab', lang: 'ar', dir: 'rtl', textContent: b.arab })),
      el('ul', { className: 'isi' }, ...b.fasal.map(f => pautan(k, f))))),
    el('p', { className: 'kecil', textContent: 'Sumber teks: ' + k.sumber }),
  ].filter(Boolean));
}

function paparFasal(k, f) {
  const i = k.fasal.indexOf(f), lepas = k.fasal[i - 1], depan = k.fasal[i + 1];
  localStorage['fasal-' + k.id] = f.n;
  const nav = (g, teks) => g && el('a', { className: 'butang', href: `#teks/${k.id}/${g.n}`, textContent: teks, title: g.tajuk });
  $('fasal').replaceChildren(
    el('p', { className: 'alat' },
      el('a', { className: 'butang', href: '#teks/' + k.id, textContent: 'Daftar isi' }),
      el('span', { className: 'ruang' }),
      el('button', { textContent: 'A−', ariaLabel: 'Kecilkan tulisan', onclick: () => ubahSaiz(-1) }),
      el('button', { textContent: 'A+', ariaLabel: 'Besarkan tulisan', onclick: () => ubahSaiz(1) })),
    el('p', { className: 'kecil', textContent: `${k.nama} › ${f.bab.nama}` }),
    el('h2', { textContent: f.tajuk }),
    el('div', { id: 'badan' },
      el('p', { className: 'matan', lang: 'ar', dir: 'rtl', textContent: f.arab }),
      el('h3', { textContent: 'Terjemahan' }), el('p', { textContent: f.terjemahan }),
      el('h3', { textContent: 'Huraian' }), el('p', { textContent: f.huraian }),
      f.nota && el('div', { className: 'nota' }, el('h3', { textContent: 'Pendapat lain dalam mazhab' }), el('p', { textContent: f.nota }))),
    el('p', { className: 'alat' }, nav(lepas, '‹ Sebelum'), el('span', { className: 'ruang' }), nav(depan, 'Seterusnya ›')));
  ubahSaiz(0);
  scrollTo(0, 0);
}

function ubahSaiz(d) {
  saiz = localStorage.saizTeks = Math.min(SAIZ.length - 1, Math.max(0, saiz + d));
  $('badan').style.fontSize = SAIZ[saiz] + 'rem';
}

export async function bukaTeks(id, n) {
  const g = ++kini;
  const k = await muat(id);
  if (g !== kini) return;
  const f = n && k.fasal.find(x => x.n === +n);
  $('daftar').hidden = !!f;
  $('fasal').hidden = !f;
  $('tajuk-teks').textContent = k.nama;
  $('arab-teks').textContent = k.arab;
  $('amaran').hidden = k.disemak;
  $('cari-teks').oninput = () => paparIsi(k);
  if (f) paparFasal(k, f); else paparIsi(k);
}
