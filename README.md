# Maktabah Kitab Pondok

PWA senarai kitab fiqah mazhab Syafie dengan pembaca PDF luar talian. HTML/CSS/JS biasa, tanpa langkah binaan.

- Cuba setempat: `python3 -m http.server`, kemudian buka `http://localhost:8000`.
- Data: `books.json`. `hak`: `L` cetakan lama, `?` semak edisi, `C` hak cipta (tiada pautan archive.org). `archive`: ID archive.org atau `null`. `semakId`: pautan perlu disahkan.
- Hanya kitab yang boleh dibaca dipaparkan: yang ada `"teks": true`, atau yang pengguna sudah simpan PDF untuknya. Kitab lain kekal dalam `books.json` dan muncul sendiri apabila teksnya ditambah.
- Bookmark, nota, highlight, sejarah dan profil disimpan dalam `localStorage` peranti (`simpan.js`). Tiada akaun atau pelayan.
- Gambar `pemandangan.webp` dan `b-*.webp` dalam `imej/` dipotong daripada mockup pemilik repo; ilustrasi lain dilukis untuk aplikasi ini. Fon Amiri, Noto dan Kaushan Script (OFL-1.1) dalam `vendor/fonts`.
- Teks penuh: `kitab/<id>.json`, diaktifkan dengan `"teks": true` dalam `books.json` dan disenaraikan dalam `FAIL` di `sw.js`. Tukar `disemak` kepada `true` selepas guru menyemaknya.
- Teks berbaris: `kitab/<id>.baris.json`, diaktifkan dengan `"baris": true` dalam `kitab/<id>.json`. Hurufnya mesti sama tepat dengan teks gundul; semak dengan `node --test uji/*.mjs`. Tempat yang perlu dirujuk kepada guru ada dalam `docs/semakan-baris.md`; tukar `disemak` kepada `true` selepas guru mengesahkannya.
- Pengajian talaqqi (`#talaqqi`): rakam kelas, transkrip dan dhobit, dalam folder `talaqqi/`. Berasal daripada repo `talaqqipro`; rekod penuh ada dalam `docs/REKOD-PENUH.md` repo itu. Audio dihantar kepada Gemini dengan kunci pengguna, yang disimpan dalam peranti. **Jangan letak kunci dalam repo ini.** Kelas disimpan dalam IndexedDB `talaqqipro`, dikongsi dengan app TalaqqiPro pada domain yang sama.
- Kitab Saya (`#talaqqi/kitab`): gambar muka kitab yang kurang masyhur disalin menjadi teks untuk dibaca, dicari dan dirujuk ketika transkrip. Disimpan dalam IndexedDB `talaqqipro-kitab`. Jangan naikkan versi `talaqqipro`; app TalaqqiPro yang berasingan akan gagal membukanya.
- `talaqqi/vendor`: teks Al-Quran daripada quranenc.com melalui quran-json 3.1.2 (CC BY 4.0, tidak diubah) dan `@breezystack/lamejs` (LGPL 3.0).
- Repo ini tidak mengandungi PDF. PDF pengguna kekal dalam IndexedDB peranti.
- pdf.js 4.10.38 (Apache-2.0) disimpan dalam `vendor/pdfjs`.

## Deploy

Setiap terbitan mendapat cache sendiri: workflow menggantikan `fiqah-dev` dalam `sw.js` dengan ID commit. Aplikasi dibuka terus daripada cache; versi baharu dimuat turun di belakang dan muncul pada bukaan seterusnya. Fail baharu mesti disenaraikan dalam `FAIL` di `sw.js` (disemak oleh `uji/sw.test.mjs`).

Settings → Pages → Source: **GitHub Actions**. Setiap push ke cawangan utama akan diterbitkan.
