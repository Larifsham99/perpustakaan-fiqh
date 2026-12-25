// Pembantu antara muka yang dikongsi.
export const $ = id => document.getElementById(id);

export function el(tag, sifat = {}, ...anak) {
  const e = Object.assign(document.createElement(tag), sifat);
  e.append(...anak.filter(Boolean));
  return e;
}

export function ikon(nama, kelas = '') {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="ikon ${kelas}" aria-hidden="true"><use href="#i-${nama}"/></svg>`;
  return t.content.firstChild;
}

// Abaikan tanda baca, harakat dan variasi huruf Arab semasa mencari.
export const ringkas = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

let masaMesej;
export function mesej(t) {
  const m = $('mesej'), tuan = $('lembar').open ? $('lembar') : document.body;
  if (m.parentNode !== tuan) tuan.append(m); // dialog modal menutup kandungan di luarnya
  m.textContent = t;
  m.hidden = false;
  clearTimeout(masaMesej);
  masaMesej = setTimeout(() => { m.hidden = true; }, 5000);
}

export function tutupLembar() {
  document.body.append($('mesej'));
  if ($('lembar').open) $('lembar').close();
}
export function lembar(tajuk, ...isi) {
  tutupLembar();
  $('lembar').replaceChildren(
    el('div', { className: 'lembar-kepala' }, el('h2', { id: 'lembar-tajuk', textContent: tajuk }),
      el('button', { className: 'butang', textContent: 'Tutup', onclick: tutupLembar })),
    ...isi.filter(Boolean));
  $('lembar').showModal();
}
$('lembar').onclick = e => { if (e.target === $('lembar')) tutupLembar(); };
$('lembar').onclose = () => document.body.append($('mesej'));

const FORMAT = new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const tarikh = m => FORMAT.format(m);

// Kedudukan dalam sejarah pelayar, supaya "Kembali" tidak keluar daripada aplikasi.
let dalam = history.state?.d ?? 0, ganti = false;
history.replaceState({ d: dalam }, '');
export function jejak() {
  if (history.state?.d === undefined) history.replaceState({ d: ganti ? dalam : dalam + 1 }, '');
  dalam = history.state.d;
  ganti = false;
}
export const gantiLaluan = h => { if (location.hash === h) return; ganti = true; location.replace(h); };
export const kembali = lalai => { if (dalam > 0) history.back(); else gantiLaluan(lalai); };

export const TEMA = { terang: 'Terang', gelap: 'Gelap', ikut: 'Ikut peranti' };
const gelapPeranti = matchMedia('(prefers-color-scheme:dark)');
export const temaKini = () => TEMA[localStorage.tema] ? localStorage.tema : 'terang';
export function setTema(t = temaKini()) {
  try { localStorage.tema = t; } catch {}
  const g = t === 'gelap' || (t === 'ikut' && gelapPeranti.matches);
  document.documentElement.dataset.tema = g ? 'gelap' : 'terang';
  $('t-gelap').ariaPressed = String(g);
  $('t-terang').ariaPressed = String(!g);
  $('tukar-tema').replaceChildren(ikon(g ? 'matahari' : 'bulan'));
}
gelapPeranti.addEventListener('change', () => setTema());
