// Simpanan PDF dalam IndexedDB. Blob diasingkan daripada maklumat supaya senarai kekal ringan.
let janji;
const buka = () => janji ??= new Promise((ok, gagal) => {
  const r = indexedDB.open('perpustakaan-fiqah', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('info', { keyPath: 'id' });
    r.result.createObjectStore('fail');
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { janji = undefined; gagal(r.error); };
});

async function urus(mod, kerja) {
  const db = await buka();
  return new Promise((ok, gagal) => {
    const t = db.transaction(['info', 'fail'], mod);
    const r = kerja(t.objectStore('info'), t.objectStore('fail'));
    t.oncomplete = () => ok(r?.result);
    t.onabort = t.onerror = () => gagal(t.error);
  });
}

export const senaraiPdf = () => urus('readonly', i => i.getAll());
export const ambilInfo = id => urus('readonly', i => i.get(id));
export const ambilFail = id => urus('readonly', (i, f) => f.get(id));
export const tambahPdf = (info, blob) => urus('readwrite', (i, f) => { i.put(info); f.put(blob, info.id); });
export const padamPdf = id => urus('readwrite', (i, f) => { i.delete(id); f.delete(id); });
export const kemasInfo = (id, ubah) => urus('readwrite', i => {
  const r = i.get(id);
  r.onsuccess = () => { if (r.result) i.put({ ...r.result, ...ubah }); };
});
