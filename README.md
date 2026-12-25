# Maktabah Kitab Pondok

PWA senarai kitab fiqah mazhab Syafie dengan pembaca PDF luar talian. HTML/CSS/JS biasa, tanpa langkah binaan.

- Cuba setempat: `python3 -m http.server`, kemudian buka `http://localhost:8000`.
- Data: `books.json`. `hak`: `L` cetakan lama, `?` semak edisi, `C` hak cipta (tiada pautan archive.org). `archive`: ID archive.org atau `null`. `semakId`: pautan perlu disahkan.
- Hanya kitab yang boleh dibaca dipaparkan: yang ada `"teks": true`, atau yang pengguna sudah simpan PDF untuknya. Kitab lain kekal dalam `books.json` dan muncul sendiri apabila teksnya ditambah.
- Bookmark, nota, highlight, sejarah dan profil disimpan dalam `localStorage` peranti (`simpan.js`). Tiada akaun atau pelayan.
- Gambar `pemandangan.webp` dan `b-*.webp` dalam `imej/` dipotong daripada mockup pemilik repo, kecuali `b-bersuci.webp` dan `b-zakat.webp`; ilustrasi lain dilukis untuk aplikasi ini. Fon Amiri, Noto dan Kaushan Script (OFL-1.1) dalam `vendor/fonts`.
- Teks penuh: `kitab/<id>.json`, diaktifkan dengan `"teks": true` dalam `books.json` dan disenaraikan dalam `FAIL` di `sw.js`. Tukar `disemak` kepada `true` selepas guru menyemaknya.
- Teks berbaris: `kitab/<id>.baris.json`, diaktifkan dengan `"baris": true` dalam `kitab/<id>.json`. Hurufnya mesti sama tepat dengan teks gundul; semak dengan `node --test uji/*.mjs`. Tempat yang perlu dirujuk kepada guru ada dalam `docs/semakan-baris.md`; tukar `disemak` kepada `true` selepas guru mengesahkannya.
- Repo ini tidak mengandungi PDF. PDF pengguna kekal dalam IndexedDB peranti.
- pdf.js 4.10.38 (Apache-2.0) disimpan dalam `vendor/pdfjs`. Naikkan `VERSI` dalam `sw.js` jika ia dikemas kini.

## Deploy

Settings → Pages → Source: **GitHub Actions**. Setiap push ke cawangan utama akan diterbitkan.
