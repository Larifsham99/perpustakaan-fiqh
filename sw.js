// Semasa deploy, VERSI di bawah diganti dengan ID commit (lihat .github/workflows), jadi setiap terbitan mempunyai
// cache lengkapnya sendiri dan fail boleh dihidang terus dari peranti tanpa menunggu rangkaian.
const VERSI = 'fiqah-dev';
const DITERBIT = VERSI !== 'fiqah-' + 'dev';
const FONT = ['FoxitDingbats.pfb', 'FoxitFixed.pfb', 'FoxitFixedBold.pfb', 'FoxitFixedBoldItalic.pfb', 'FoxitFixedItalic.pfb', 'FoxitSerif.pfb', 'FoxitSerifBold.pfb', 'FoxitSerifBoldItalic.pfb', 'FoxitSerifItalic.pfb', 'FoxitSymbol.pfb', 'LiberationSans-Bold.ttf', 'LiberationSans-BoldItalic.ttf', 'LiberationSans-Italic.ttf', 'LiberationSans-Regular.ttf'];
const FAIL = ['./', 'index.html', 'style.css', 'app.js', 'db.js', 'reader.js', 'teks.js', 'baris.js', 'ui.js', 'simpan.js', 'books.json', 'kitab/safinah-al-naja.json', 'kitab/safinah-al-naja.baris.json', 'kitab/al-muqaddimah-al-hadramiyyah.json', 'kitab/matan-abi-syuja.json', 'kitab/matan-abi-syuja.baris.json', 'manifest.webmanifest',
  ...['gaya.css', 'js/app.js', 'js/db.js', 'js/gambar.js', 'js/gemini.js', 'js/halaman-kitab.js', 'js/istilah.js', 'js/kitab.js', 'js/loghat.js', 'js/mp3.js', 'js/otak.js', 'js/pekerja-audio.js', 'js/pemotong.js', 'js/quran.js', 'js/rakam.js', 'js/teks.js', 'js/ui.js', 'vendor/lamejs.js', 'vendor/quran.json'].map(f => 'talaqqi/' + f),
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'imej/logo.svg', 'imej/logo-biru.svg', 'imej/bandar.svg', 'imej/pemandangan.webp', 'imej/b-bersuci.webp', 'imej/b-solat.webp', 'imej/b-zakat.webp', 'imej/b-puasa.webp', 'imej/b-haji.webp', 'imej/b-muamalat.webp', 'imej/pustaka.svg', 'imej/bingkai.svg',
  'vendor/fonts/amiri-arabic-400-normal.woff2', 'vendor/fonts/amiri-arabic-700-normal.woff2', 'vendor/fonts/kaushan-script-latin-400-normal.woff2', 'vendor/fonts/noto-sans-latin-wght-normal.woff2', 'vendor/fonts/noto-serif-latin-700-normal.woff2',
  'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js', ...FONT.map(f => 'vendor/pdfjs/standard_fonts/' + f)];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSI).then(c => c.addAll(FAIL.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('fiqah-') && n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(jawab(e, url));
});

async function jawab(e, url) {
  const c = await caches.open(VERSI);
  const ada = await c.match(e.request, { ignoreSearch: true });
  if (ada && (DITERBIT || /\/(vendor|icons)\//.test(url.pathname))) return ada;
  const rangkaian = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok && ada) await c.put(e.request, r.clone());
    return r;
  });
  if (!ada) return rangkaian;
  e.waitUntil(rangkaian.catch(() => {}));
  // Pembangunan setempat: rangkaian dahulu, tetapi jangan tunggu lama pada talian perlahan.
  return Promise.race([
    rangkaian.then(r => r.ok ? r : ada, () => ada),
    new Promise(ok => setTimeout(ok, 2500, ada)),
  ]);
}
