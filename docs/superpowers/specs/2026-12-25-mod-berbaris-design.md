# Mod berbaris: reka bentuk dan pelan

**Tujuan:** satu butang dalam pembaca fasal menukar matan Arab antara gundul dan berbaris penuh, supaya pelajar boleh membaca dengan betul dan menguji diri.

**Bukan tujuan:** membariskan PDF, menerangkan i'rab setiap kata, atau menggantikan semakan guru.

## Pendekatan

- **Baris ditulis siap mengikut i'rab, disimpan dalam data (dipilih).** Paling tepat, luar talian, boleh disemak guru.
- Alat baris automatik: kerap silap pada i'rab akhir kata.
- Imbasan (OCR) kitab cetak berbaris: baris selalunya rosak.

## Kekangan

- Data: `kitab/<id>.baris.json`, `{"disemak": false, "bab": [...], "fasal": {"1": "..."}}`. Teks gundul dalam `kitab/<id>.json` tidak diubah.
- Buang semua harakat (U+064B-U+0652) daripada teks berbaris: hasilnya mesti sama tepat dengan teks gundul.
- Highlight terus disimpan sebagai kedudukan dalam teks gundul, dan dipetakan ke teks berbaris semasa dipapar.
- Pilihan disimpan dalam `papar.baris`; lalai gundul.
- Makluman "Baris belum disemak oleh guru." selagi `disemak` ialah `false`.
- Mana-mana kitab tanpa data baris tidak memaparkan butang.

## Pelan

1. `baris.js`: `buangBaris(s)`, `keBerbaris(s, i)`, `keGundul(s, i)`; ujian `uji/baris.test.mjs`.
2. Data berbaris 145 fasal dan tajuk bab; ujian kesamaan huruf dan struktur baris.
3. Butang `#f-baris`, tetapan, salin/kongsi, `sw.js`; uji dalam Chromium termasuk highlight dalam kedua-dua mod dan luar talian.
4. Senarai semakan guru: `docs/semakan-baris.md`.
