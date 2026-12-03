# Rencana Implementasi Upgrade Agen Lumi

> Gunakan skill superpowers:executing-plans ketika plan ini dieksekusi. Kotak centang menandai pekerjaan yang perlu diverifikasi.

**Tujuan.** Perbaiki kegagalan jalur keselamatan dan routing di Bahasa Indonesia, lalu tambahkan jawaban berbasis catatan serta draf kontekstual.

**Arsitektur.** Pertahankan pemeriksaan keselamatan sebelum routing. Ollama lokal mengusulkan topik, server memvalidasi keputusan dan memilih jawaban dari pustaka yang sudah ada. Jawaban berdasarkan catatan dihitung di server setelah persetujuan per pesan.

**Teknologi.** Node.js, SQLite, Ollama Qwen 2.5 1.5B, JavaScript ES modules, dan suite `node --test` yang sudah ada.

**Acuan.** [Baseline stress test](../../QA_REPORT.md#ai-care-50-query-routing-and-concurrency-test) · [Kontrak AI Care](../../AI_CARE.md) · [Dialog kontekstual Flo](https://help.flo.health/hc/en-us/articles/360052676191-How-do-I-chat-with-Flo-Health-Assistant) · [Chat berbasis catatan Clue](https://support.helloclue.com/hc/en-us/articles/37684709652637-How-does-the-chat-work).

## Urutan dan batas perubahan

- **P0 sebelum rilis publik.** Task 1 memperbaiki dan menguji jalur keselamatan. Task 2 memperbaiki klasifikasi, klarifikasi, dan fallback saat ramai.
- **P1 setelah P0 lolos QA.** Task 3 menambahkan hitungan kram dari catatan. Task 4 menghubungkan Lumi dengan catatan yang baru disimpan atau tanggal yang dipilih.
- Model hanya menerima pertanyaan saat ini dan instruksi routing. Riwayat, catatan, ID akun, dan hasil hitungan tetap di server. Izin berbagi ringkasan tetap tidak dicentang secara default dan berlaku per pesan.
- Pertahankan kompatibilitas balasan yang sudah tersimpan. Perubahan kontrak bersifat tambahan. Gunakan database uji terpisah dan akun sintetis.

## Task 1 · P0 Jalur keselamatan Bahasa Indonesia

**File.** `backend/companion.mjs`, `backend/care-library.mjs` bila naskah perlu disesuaikan, `test/companion.test.js`, dan `test/core.test.js`.

- [x] Tambahkan regresi untuk kasus #48 dari stress test: perdarahan banyak dengan ungkapan “pandangan gelap” dan “rasanya mau ambruk”. Harapkan `kind=urgent`, `provider=safety`, `context=null`, dan nol panggilan model.
- [x] Tambahkan variasi Indonesia informal, kapitalisasi dan tanda baca. Sertakan kontrol negatif seperti “tadi hampir jatuh karena kesandung” dan pertanyaan edukasi dengan ungkapan yang mirip agar kecocokan frasa tetap mempertimbangkan konteks.
- [x] Perbarui `careSafetyReply(question, language)` menggunakan aturan kombinasi sinyal. Pertahankan pemisahan jalur urgensi dari batasan diagnosis atau obat. Gunakan balasan dan sumber keselamatan yang sudah ada untuk regresi yang kategorinya sama.
- [x] Uji melalui API dengan Ollama aktif, tidak tersedia, dan kuota chat biasa sudah habis. Untuk kasus mendesak, respons tetap muncul tanpa model atau riwayat. Verifikasi respons saat kuota habis tetap tidak menambah turn tersimpan, sesuai perilaku sekarang.
- [x] Jalankan `node --test test/companion.test.js test/core.test.js`. Catat naskah eskalasi dan cakupan bahasa yang perlu review klinis sebelum rilis publik.

## Task 2 · P0 Klarifikasi, di luar cakupan, dan saat ramai

**File.** `backend/companion.mjs`, `backend/care-library.mjs`, `src/screens.js`, `src/i18n.js`, `test/companion.test.js`, `test/screens.test.js`, dan `docs/QA_REPORT.md`. Simpan fixture stress test yang dapat dijalankan ulang dengan pertanyaan sintetis dan ekspektasi tetap, tanpa data akun atau kredensial.

- [x] Tambahkan regresi untuk slang yang meleset, memakai #21 (pegal), #30 (baper/sensi), dan #35 (jam merem) dari stress test. Tetapkan hasil sebelum menjalankan tes. Tambahkan empat kasus negatif dari laporan untuk menguji keluaran `other`.
- [x] Perluas normalisasi dan aturan topik yang terbukti perlu. Saat sinyal bahasa kuat, pilih satu topik yang didukung. Saat dua topik masuk akal, tampilkan satu pertanyaan klarifikasi dengan maksimal dua pilihan. Saat di luar cakupan, jawab singkat dan tampilkan contoh topik yang tersedia.
- [x] Pertahankan bentuk balasan dan nilai `kind` yang lama. Klarifikasi menggunakan balasan edukasi dengan `topic=other` dan opsi tambahan `clarificationTopics` berisi satu atau dua ID topik yang sudah dikenal. Tampilan lama tetap menampilkan paragraf dan sumber seperti biasa. Opsi klarifikasi hanya mengisi draf, dengan konfirmasi kirim dan izin riwayat tetap di tangan pengguna.
- [x] Tolak usulan model bertopik kesehatan yang tidak didukung sinyal pertanyaan. Gunakan keputusan cadangan yang sama saat model timeout, sibuk, atau mengembalikan JSON yang tidak valid. Pertahankan satu panggilan Ollama aktif selama evaluasi awal, sehingga perubahan kualitas bisa diukur tanpa mengubah kapasitas model.
- [x] Jalankan ulang 50 pertanyaan berurutan dan lima gelombang berisi sepuluh pengguna. Catat HTTP, p50/p95/maks, hasil yang sesuai, jumlah panggilan Ollama, dan jalur balasan. Bandingkan dengan baseline 43/50 dan 41/50. Target awal yang diusulkan adalah minimal 45/50 di tiap pola, seluruh fixture keselamatan dan batasan medis sesuai, serta semua kasus di luar cakupan mendapat `other`. Gunakan fixture baru terpisah agar perbaikan tidak hanya cocok dengan contoh lama.

## Task 3 · P1 Hitung kram dari catatan akun

**File.** `backend/api.mjs`, `backend/companion.mjs`, `src/screens.js`, `src/i18n.js`, dan `test/core.test.js`.

- [x] Tambahkan satu pertanyaan yang didukung dalam ID dan EN, “Berapa kali aku mencatat kram dalam 30 hari?”. Arahkan ke `history` dan gunakan label **Entri kram** agar jelas bahwa dua entri di hari yang sama dihitung dua, bukan satu hari.
- [x] Hitung dari entri `Cramps` akun aktif selama 30 tanggal kalender inklusif hingga hari ini. Gunakan kategori yang sudah disimpan. Tampilkan jumlah, rentang tanggal, dan tautan **Buka Insights** sesuai batas akses. Pada hari tanpa data atau saat tidak ada entri kram dalam rentang, tampilkan pesan yang dapat dibedakan dari kondisi tanpa izin.
- [x] Uji dengan dua akun. Akun A punya dua entri kram pada tanggal yang sama, satu pada batas awal, serta satu di luar rentang. Akun B punya data sendiri. Harapkan hasil A tiga entri, akun B terisolasi, dan data kosong tidak menghasilkan klaim pola. Izin kosong atau dijeda tidak boleh memberi hitungan.

## Task 4 · P1 Draf Lumi dari catatan yang relevan

**File.** `src/screens.js`, `src/app.js`, `src/i18n.js`, dan `test/screens.test.js`.

- [x] Gunakan ulang `careDraft(prompt, state)` dan kartu **Ask Lumi** yang sudah ada. Setelah simpan, pilih topik edukasi sesuai kategori yang berhasil disimpan. Untuk tanggal terpilih, gunakan urutan gejala, tidur, lalu mood. Pada tanggal tanpa catatan, tampilkan pertanyaan umum.
- [x] Tautan hanya membawa ID topik yang diizinkan. Pengguna masih bisa mengedit draf. Membuka tautan tidak mengirim pertanyaan atau mencentang opsi berbagi riwayat. Saat tracking dijeda, tampilkan tautan riwayat AI Care yang sudah ada.
- [x] Uji alur Today dan Insights untuk gejala, tidur, mood, tanggal kosong, dan fokus keyboard. Jalankan `npm test` dan browser QA dengan `PORT` serta `LUNARA_DB` terpisah. Catat hasil yang terverifikasi di laporan QA.

## Bukti yang diperlukan sebelum P0 dianggap selesai

- Kasus regresi mendesak lolos melalui jalur keselamatan, termasuk ketika model sibuk atau kuota terlampaui.
- Pertanyaan di luar cakupan dan ambigu menghasilkan respons sesuai fixture. Penerimaan konteks selalu mengikuti pilihan per pesan.
- Hasil stress test baru dan contoh kegagalan tersisa tersedia untuk ditinjau. Persetujuan klinis untuk rilis publik dicatat secara terpisah.
