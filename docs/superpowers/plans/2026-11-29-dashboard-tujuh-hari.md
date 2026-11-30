# Dashboard 7 Hari Terakhir

**Tujuan.** Pengguna dapat meninjau catatan seminggu, membuka detail tanggal, dan langsung melihat hasil pencatatan dari dashboard Today.

**Pendekatan.** Gunakan data akun yang sudah dimuat serta pola tanggal, penanda, dan detail dari Insights. Simpan pilihan tanggal sebagai state UI di sesi aktif. Implementasi memakai JavaScript ES modules, CSS, dan suite Node yang sudah ada.

**Acuan visual.** Lihat dashboard Today, kalender wellness di Insights, dan panel pencatatan gejala di preview lokal dengan akun sintetis.

## Keputusan desain

- Tampilkan strip **Last 7 days** di bawah **Daily check-in**. Salinan UI mengikuti bahasa Inggris dashboard saat ini. Pada desktop, strip mengikuti panel check-in. Pada ponsel, strip menjadi satu baris berisi tujuh tanggal.
- Mulai dari tanggal lokal hari ini, tampilkan hari ini sebagai tanggal terakhir, dan pilih hari ini secara default. Gunakan tanggal kalender, bukan pengurangan jam.
- Satu kartu menggantikan **Today’s notes**. Tampilkan mood, energi dan stres jika ada, seluruh gejala beserta intensitas, serta durasi dan kualitas tidur. Hari kosong menampilkan **No records for this day**.
- Ukuran penanda kecil, kontras jelas, dan status pemilihan terlihat lewat garis tepi. Gunakan kembali ikon atau ilustrasi mood, gejala, dan tidur yang sudah ada. Satu aksen botani gading bisa dieksplorasi setelah versi inti lolos QA.
- Data berasal dari catatan yang tersimpan. Pertahankan akses baca selama consent dijeda, serta ikuti kontrol penulisan dan berbagi konteks yang sudah ada. Perubahan memakai API dan skema sekarang.

## Task 1 · Strip tanggal dan detail

**File.** `src/screens.js`, `src/app.js`, `src/styles.css`, `test/screens.test.js`.

- [x] Tambahkan uji render dengan tanggal 3 Januari 2026. Harapannya tujuh tanggal unik dari 28 Desember 2025 sampai 3 Januari 2026, urut lama ke baru, hari ini terpilih, dan hari kosong punya label. Sertakan hari dengan dua gejala dan tidur 0 menit. Kedua gejala dan nilai nol harus terlihat.
- [x] Gunakan ulang pengelompokan dari `insightDays` sebagai `wellnessDays({ from, through }, records)`, dengan hasil `Map` per tanggal berisi `date`, `weekday`, `mood`, `symptoms`, dan `sleep`. Teruskan tujuh tanggal dari Today dan rentang yang sekarang dari Insights. Pertahankan penanda dan navigasi Insights melalui tes yang ada.
- [x] Buat `renderTodayWeek(image, state, today)`. Baca `state.todayWeekDay` jika tanggalnya masih ada di rentang. Gunakan `data-today-week-day` untuk tombol tanggal, `aria-pressed` untuk pilihan, dan nama aksesibel yang menyebut tanggal dan jenis catatan yang ada.
- [x] Sambungkan klik atau sentuh dan navigasi panah kiri atau kanan. Jaga fokus pada tanggal aktif saat detail berubah. Reset pilihan saat berganti akun, dan pilih hari ini kembali jika pilihan sudah di luar rentang.
- [x] Tambahkan tata letak responsif dengan detail langsung di bawah tujuh tanggal. Cek 320 px, 390 px, dan desktop. Pada lebar sempit, gunakan area sentuh dengan tinggi minimal 44 px dan kontras yang cukup untuk penanda.
- [x] Jalankan `node --test test/screens.test.js`. Seluruh uji render Today dan Insights harus lulus.

## Task 2 · Menambah catatan dan melihat hasil simpan

**File.** `src/app.js`, `src/screens.js`, `src/styles.css`.

- [x] Pada tanggal kosong, tampilkan aksi **Log symptom** dan **Log sleep**. Gunakan dialog yang ada dengan tanggal terpilih sebagai nilai awal. Aksi cepat pada bagian Daily logs tetap membuka hari ini. Jika consent dijeda, kartu tetap bisa dibaca dan aksi tulis disembunyikan.
- [x] Setelah gejala, tidur, atau mood berhasil disimpan dari Today, perbarui penanda dari snapshot akun terbaru dan buka detail tanggal yang benar-benar disimpan jika masih dalam tujuh hari. Pertahankan pilihan saat penyimpanan gagal dan gunakan umpan balik yang sudah ada.
- [x] Pindahkan fokus kembali ke pemicu setelah dialog ditutup. Jika aksi pada hari kosong sudah hilang setelah catatan tersimpan, kembalikan fokus ke tombol tanggal aktif. Gunakan `reveal` dan cek pengaturan reduced motion dari sistem maupun aplikasi.
- [x] Uji di browser dengan akun sintetis. Pilih hari kosong, buka dialog, ganti tanggal, simpan, dan pastikan tanggal hasil simpan mendapatkan penanda. Ulangi untuk tidur dan mood. Uji juga kegagalan simpan dan kondisi consent dijeda.

## Task 3 · Kartu Lumi dan verifikasi akhir

**File.** `src/screens.js`, `src/styles.css`, `test/screens.test.js`, `docs/QA_REPORT.md`.

- [ ] Gunakan satu kartu **Ask Lumi** yang sudah ada. Untuk tanggal terpilih yang memiliki catatan, pilih topik edukasi dari urutan gejala, tidur, lalu mood. Pada tanggal kosong, tampilkan pertanyaan umum. Saat consent dijeda, tampilkan akses **AI Care history**.
- [ ] Uji tanggal dengan tiap jenis catatan dan tanggal kosong. Tautan hanya membawa topik, tanpa tanggal, isi catatan, atau pengiriman otomatis. Draf tetap dapat diedit dan opsi berbagi riwayat tetap tidak dicentang.
- [ ] Jalankan `npm test`. Jalankan browser QA dengan port dan `LUNARA_DB` terpisah. Periksa akun kosong, data parsial, data lengkap, consent dijeda, fokus keyboard, sentuh, dan reduced motion. Catat hasil yang benar-benar diverifikasi di `docs/QA_REPORT.md`.

## Cakupan rilis

Task 1 dan 2 membentuk iterasi pertama. Task 3 memperluas pintasan Lumi setelah interaksi inti lolos QA. Untuk iterasi ini, gunakan aset yang sudah ada. Aksen botani baru adalah opsi setelah hierarki dan keterbacaan diperiksa.
