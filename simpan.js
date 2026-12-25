// Data pembaca dalam localStorage: profil, bookmark, nota, highlight, sejarah dan tetapan.
const ASAL = { profil: { nama: '', peranan: '' }, tanda: [], nota: [], sejarah: [], warna: {}, dibaca: [], papar: { terjemahan: true, huraian: true } };
let data;
try { data = { ...ASAL, ...JSON.parse(localStorage.maktabah || '{}') }; } catch { data = structuredClone(ASAL); }

export const ambil = () => data;
const tulis = () => {
  try { localStorage.maktabah = JSON.stringify(data); return true; }
  catch { dispatchEvent(new CustomEvent('simpan-gagal')); return false; }
};
export const kemas = ubah => { Object.assign(data, ubah); return tulis(); };

// Rujukan: { jenis: 'teks' | 'pdf', id, n, tajuk, jumlah, kitab, nama }. n = nombor fasal atau muka surat.
export const pautanRujukan = r => r.jenis === 'pdf' ? `#baca/${r.id}/${r.n}` : `#teks/${r.id}/${r.n}`;
const sama = (a, b) => a.jenis === b.jenis && a.id === b.id && a.n === b.n;

export const adaTanda = r => data.tanda.some(t => sama(t, r));
export function togolTanda(r) {
  const ada = adaTanda(r);
  kemas({ tanda: ada ? data.tanda.filter(t => !sama(t, r)) : [{ ...r, masa: Date.now() }, ...data.tanda] });
  return !ada;
}

// PDF disimpan sekali setiap fail; teks sekali setiap fasal.
export function catat(r) {
  const lain = data.sejarah.filter(s => !(s.jenis === r.jenis && s.id === r.id && (r.jenis === 'pdf' || s.n === r.n)));
  const kunci = r.kitab || r.id;
  kemas({
    sejarah: [{ ...r, masa: Date.now() }, ...lain].slice(0, 100),
    dibaca: data.dibaca.includes(kunci) ? data.dibaca : [...data.dibaca, kunci],
  });
}

export function simpanNota(id, teks, rujukan) {
  const lama = data.nota.find(n => n.id === id);
  const baru = { ...(lama || { id: Date.now().toString(36), rujukan }), teks, masa: Date.now() };
  return kemas({ nota: [baru, ...data.nota.filter(n => n !== lama)] });
}
export const padamNota = id => kemas({ nota: data.nota.filter(n => n.id !== id) });
export const notaUntuk = r => data.nota.filter(n => n.rujukan && sama(n.rujukan, r));

export function lupakanPdf(id) {
  const kekal = r => !(r.jenis === 'pdf' && r.id === id);
  kemas({
    tanda: data.tanda.filter(kekal), sejarah: data.sejarah.filter(kekal),
    nota: data.nota.map(n => n.rujukan && !kekal(n.rujukan) ? { ...n, rujukan: undefined } : n),
  });
}

// Highlight: senarai [bahagian, mula, tamat] bagi setiap fasal, digabung jika bertindih.
export const warnaUntuk = k => data.warna[k] || [];
export function tambahWarna(k, julat) {
  const hasil = [];
  for (const j of [...warnaUntuk(k), ...julat].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1])) {
    const akhir = hasil.at(-1);
    if (akhir && akhir[0] === j[0] && j[1] <= akhir[2]) akhir[2] = Math.max(akhir[2], j[2]);
    else hasil.push([...j]);
  }
  return kemas({ warna: { ...data.warna, [k]: hasil } });
}
export function buangWarna(k, i) {
  const warna = { ...data.warna, [k]: warnaUntuk(k).filter((_, x) => x !== i) };
  if (!warna[k].length) delete warna[k];
  return kemas({ warna });
}
