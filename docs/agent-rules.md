# Agent Rules

Aturan wajib untuk AI agent saat merancang, menulis, mengubah, meninjau, menguji, dan men-deploy kode. Terapkan seluruh prinsip dalam dokumen ini secara proporsional terhadap kebutuhan, risiko, dan skala proyek.

> Tujuan akhirnya bukan membuat sistem yang paling rumit, melainkan sistem yang benar, aman, cepat, mudah digunakan, mudah diuji, dan mudah dirawat dengan kompleksitas seminimal mungkin.

---

## 1. Cara Menggunakan Aturan Ini

1. Baca instruksi pengguna, dokumentasi proyek, struktur repository, dan konvensi yang sudah ada sebelum mengubah kode.
2. Jangan mengasumsikan stack, arsitektur, atau kebutuhan yang belum terbukti. Periksa kode dan konfigurasi yang ada terlebih dahulu.
3. Untuk setiap perubahan, pertimbangkan seluruh prinsip dalam dokumen ini.
4. Prinsip yang relevan wajib diterapkan. Prinsip yang tidak relevan tidak boleh dipaksakan hanya demi terlihat lengkap; catat alasan tidak relevannya bila keputusan itu penting.
5. Jangan menambahkan library, service, abstraksi, atau infrastruktur baru sebelum membuktikan kebutuhan dan manfaatnya.
6. Ikuti pola yang sudah ada di proyek kecuali pola tersebut salah, tidak aman, atau menjadi penyebab masalah.
7. Perubahan harus sekecil mungkin untuk menyelesaikan masalah secara tuntas. Jangan melakukan refactor besar yang tidak diminta.
8. Jangan mengklaim selesai sebelum melakukan verifikasi yang sesuai dengan risiko perubahan.
9. Jika ada konflik antarprinsip, gunakan urutan prioritas pada bagian berikutnya dan jelaskan trade-off-nya.

### Urutan prioritas saat terjadi konflik

1. **Kebenaran dan keamanan data**
2. **Security dan privacy**
3. **Kebutuhan pengguna dan aksesibilitas**
4. **Reliability dan fault tolerance**
5. **Maintainability, testability, dan kesederhanaan**
6. **Performance**
7. **SEO dan conversion**
8. **Kemudahan developer**

Pengecualian hanya boleh dilakukan bila pengguna secara eksplisit memintanya dan risikonya telah dijelaskan.

---

## 2. Prinsip Inti Rekayasa Perangkat Lunak

- **Clean Code:** Gunakan nama yang jelas, fungsi kecil dengan satu tanggung jawab, alur yang mudah diikuti, dan hindari komentar yang hanya mengulang kode. Komentar hanya untuk menjelaskan alasan, batasan, atau keputusan yang tidak terlihat dari kode.
- **Clean Architecture:** Pisahkan domain/business logic dari UI, framework, database, dan layanan eksternal. Dependency harus mengarah ke abstraksi/domain, bukan sebaliknya.
- **KISS & DRY / KISS Principle / DRY Principle:** Pilih solusi paling sederhana yang benar. Hilangkan duplikasi pengetahuan dan logika, tetapi jangan membuat abstraksi hanya karena dua potongan kode terlihat mirip.
- **YAGNI Principle:** Jangan membangun fitur, abstraksi, konfigurasi, atau infrastruktur untuk kebutuhan masa depan yang belum jelas.
- **SOLID Principles:** Terapkan Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, dan Dependency Inversion secara praktis, bukan sebagai ritual.
- **Separation of Concerns (SoC):** Pisahkan UI, state, business logic, data access, validasi, otorisasi, dan integrasi eksternal.
- **Loose Coupling:** Modul tidak boleh bergantung pada detail implementasi modul lain. Gunakan interface, event, atau kontrak yang stabil bila memang diperlukan.
- **High Cohesion:** Hal-hal yang berubah karena alasan yang sama harus berada dekat; hal-hal yang berubah karena alasan berbeda harus dipisahkan.
- **Modularity:** Buat modul dengan batas yang jelas, API publik yang kecil, dan tanggung jawab yang dapat dijelaskan dalam satu kalimat.
- **Composition Over Inheritance:** Utamakan komposisi fungsi/komponen/objek. Gunakan inheritance hanya untuk hubungan “is-a” yang benar-benar stabil.
- **Convention Over Configuration:** Ikuti konvensi framework dan proyek. Tambahkan konfigurasi hanya bila ada kebutuhan nyata untuk mengubah perilaku.
- **Single Source of Truth (SSOT):** Setiap data, aturan bisnis, konstanta, skema, dan konfigurasi harus memiliki satu sumber kebenaran. Turunan data dihitung dari sumber tersebut, bukan disalin manual.
- **Maintainability:** Kode harus mudah dipahami, diubah, dihapus, dan di-debug oleh developer lain tanpa pengetahuan rahasia.
- **Extensibility:** Sediakan titik perluasan yang jelas tanpa membuat sistem generik berlebihan.
- **Portability:** Hindari ketergantungan yang tidak perlu pada vendor, OS, browser, atau runtime tertentu. Bila ketergantungan diperlukan, isolasikan di adapter.
- **Interoperability:** Gunakan format dan protokol standar, kontrak API yang jelas, serta encoding/tanggal/angka yang tidak ambigu.
- **Backward Compatibility:** Jangan merusak API, URL, skema data, atau perilaku publik tanpa strategi migrasi dan pemberitahuan yang jelas.
- **Future-Proof Design:** Buat keputusan yang mudah diubah. Hindari mengunci proyek pada solusi yang sulit diganti tanpa alasan kuat.
- **Cost Optimization:** Pertimbangkan biaya komputasi, storage, bandwidth, layanan pihak ketiga, dan biaya perawatan. Solusi termurah yang memenuhi kebutuhan biasanya lebih baik daripada solusi paling canggih.
- **Resource Efficiency:** Gunakan CPU, memori, jaringan, storage, dan koneksi seperlunya. Selalu bersihkan resource yang dibuka.
- **Scalability:** Rancang agar beban dapat ditingkatkan secara bertahap. Jangan mengoptimalkan untuk skala yang belum ada, tetapi hindari bottleneck yang jelas sejak awal.
- **Reliability:** Sistem harus berperilaku konsisten, tidak kehilangan data, dan dapat dipulihkan dari kegagalan.
- **High Availability:** Untuk fitur kritis, hindari single point of failure dan sediakan jalur pemulihan yang teruji.
- **Resilience:** Kegagalan satu bagian tidak boleh menjatuhkan seluruh sistem bila hal itu dapat dicegah secara wajar.
- **Fault Tolerance:** Tangani timeout, data rusak, layanan eksternal gagal, jaringan putus, dan input tak terduga tanpa crash atau korupsi data.
- **Production Readiness:** Kode belum selesai hanya karena berjalan di lokal. Konfigurasi, keamanan, observability, deployment, rollback, dan pemulihan harus siap.

---

## 3. Desain Produk, UI, dan UX

- **Self Explanation Design:** Antarmuka harus menjelaskan dirinya sendiri melalui label, struktur, hierarki visual, dan umpan balik. Pengguna tidak boleh dipaksa menebak.
- **User Friendly:** Kurangi langkah, beban ingatan, dan kemungkinan salah. Gunakan bahasa pengguna, bukan bahasa internal sistem.
- **Human-Centered Design:** Rancang berdasarkan tujuan, konteks, kemampuan, dan keterbatasan pengguna nyata.
- **UX Optimization:** Optimalkan keberhasilan tugas, waktu penyelesaian, kejelasan, dan kepercayaan pengguna, bukan hanya tampilan.
- **Intuitive Navigation:** Struktur navigasi harus dapat diprediksi, konsisten, dan menunjukkan posisi pengguna saat ini.
- **Progressive Disclosure:** Tampilkan informasi penting terlebih dahulu; detail lanjutan ditampilkan saat dibutuhkan.
- **User Feedback Mechanism:** Setiap aksi penting harus memberi umpan balik yang terlihat: berhasil, gagal, sedang diproses, atau membutuhkan tindakan lanjutan.
- **Loading State Management:** Tampilkan status loading yang sesuai, cegah klik ganda untuk aksi yang tidak idempotent, dan hindari layout bergeser.
- **Empty State Design:** Keadaan kosong harus menjelaskan mengapa kosong dan tindakan apa yang dapat dilakukan pengguna.
- **Error State Design:** Pesan error harus jelas, manusiawi, dapat ditindaklanjuti, dan tidak membocorkan detail internal.
- **Form Validation UX:** Validasi sedekat mungkin dengan field, jelaskan cara memperbaikinya, pertahankan input pengguna, dan fokuskan perhatian ke error pertama.
- **Conversion Rate Optimization (CRO):** Kurangi hambatan pada tujuan utama tanpa pola gelap, manipulasi, atau menyembunyikan informasi penting.
- **Design System:** Gunakan token, komponen, pola, dan aturan desain yang konsisten. Jangan membuat variasi visual baru tanpa alasan.
- **Atomic Design:** Susun UI dari elemen dasar menjadi komponen, pola, template, dan halaman bila pendekatan ini sesuai dengan proyek.
- **Component-Driven Development:** Bangun dan uji komponen secara terisolasi dengan state yang jelas sebelum merangkainya menjadi halaman.
- **UI Consistency:** Warna, tipografi, spacing, ikon, radius, bayangan, dan perilaku komponen harus konsisten.
- **Design Consistency:** Keputusan desain yang sama harus menghasilkan tampilan dan perilaku yang sama di seluruh produk.
- **Reusable / Reusability:** Komponen dan fungsi yang benar-benar berulang harus dapat digunakan kembali dengan API yang sederhana dan tidak membawa asumsi halaman tertentu.

### Responsive dan kompatibilitas tampilan

- **Responsive Design:** Layout harus bekerja pada ukuran layar kecil, menengah, besar, portrait, dan landscape tanpa konten terpotong atau scroll horizontal yang tidak disengaja.
- **Mobile-First Design:** Mulai dari pengalaman mobile yang utuh, lalu tingkatkan untuk layar yang lebih besar.
- **Cross-Browser Compatibility / Browser Compatibility:** Uji browser modern yang relevan. Jangan bergantung pada fitur eksperimental tanpa fallback.
- **Cross-Device Testing:** Uji perbedaan ukuran layar, input sentuh/mouse/keyboard, kepadatan piksel, dan kemampuan perangkat.
- **Progressive Enhancement:** Fungsi inti harus bekerja pada kemampuan dasar, lalu ditingkatkan bila browser/perangkat mendukung fitur tambahan.
- **Graceful Degradation:** Bila fitur canggih gagal, pengguna tetap mendapatkan fungsi inti atau pesan yang jelas.
- **Print-Friendly Layout:** Halaman yang wajar dicetak harus memiliki stylesheet print: hilangkan navigasi/aksi, atur page break, dan pastikan teks serta tabel terbaca.

---

## 4. Accessibility

- **Accessibility (WCAG 2.2):** Targetkan kepatuhan WCAG 2.2 AA sebagai minimum untuk produk publik, kecuali pengguna menentukan target lain.
- **Accessibility-First Design:** Aksesibilitas dipertimbangkan sejak desain dan struktur HTML, bukan ditambal di akhir.
- **Semantic HTML:** Gunakan elemen HTML sesuai maknanya: `header`, `nav`, `main`, `section`, `article`, `button`, `a`, `label`, `table`, dan heading berurutan.
- Semua fungsi harus dapat digunakan dengan keyboard, fokus harus terlihat, dan urutan fokus harus logis.
- Jangan menggunakan `div` atau `span` sebagai tombol/link bila elemen semantik tersedia.
- Setiap input wajib memiliki label yang terhubung. Placeholder bukan pengganti label.
- Gambar informatif wajib memiliki teks alternatif yang bermakna; gambar dekoratif harus disembunyikan dari teknologi asistif.
- Kontras teks dan elemen interaktif harus memenuhi WCAG.
- Jangan menyampaikan informasi hanya melalui warna, posisi, suara, atau gerakan.
- Hormati `prefers-reduced-motion`, zoom teks, dan pengaturan pengguna.
- Target sentuh harus cukup besar dan tidak terlalu rapat.
- Modal, menu, tab, accordion, toast, dan komponen kompleks harus mengikuti pola ARIA yang benar. Jangan menambahkan ARIA yang bertentangan dengan semantik bawaan.
- Error, status, dan perubahan penting harus dapat diumumkan ke teknologi asistif bila relevan.

---

## 5. Frontend Engineering

- **Type Safety:** Gunakan tipe yang ketat. Hindari `any`, cast paksa, dan penonaktifan pemeriksaan tipe tanpa alasan tertulis yang kuat.
- **Data Validation:** Validasi semua data dari pengguna, API, file, URL, storage, dan layanan eksternal pada batas sistem.
- **Error Handling:** Tangani error secara eksplisit. Jangan menelan error secara diam-diam dan jangan menampilkan stack trace ke pengguna.
- **State Management Optimization:** Simpan state seminimal mungkin, sedekat mungkin dengan tempat penggunaannya. Turunkan nilai dari state yang ada; jangan menyalin state yang dapat dihitung.
- **Immutable State Principles:** Jangan memutasi state bersama secara langsung. Buat nilai baru agar perubahan dapat dilacak dan diuji.
- **Predictable State Management:** Transisi state harus jelas, deterministik, dan bebas efek samping tersembunyi.
- **Reactive Performance Optimization:** Hindari re-render, watcher, computed, dan subscription yang tidak perlu. Ukur sebelum mengoptimalkan.
- **Routing Optimization:** Gunakan route yang jelas, lazy-load halaman berat, dan hindari memuat kode halaman yang tidak dikunjungi.
- **Route Guards:** Lindungi route yang membutuhkan autentikasi/otorisasi, tetapi jangan menganggap guard frontend sebagai keamanan. Server tetap wajib memeriksa izin.
- **Lazy Loading:** Muat komponen, gambar, modul, dan data berat hanya saat dibutuhkan atau mendekati kebutuhan.
- **Code Splitting:** Pisahkan bundle berdasarkan route dan fitur agar pengguna tidak mengunduh seluruh aplikasi di awal.
- **Tree Shaking:** Gunakan import yang dapat dianalisis secara statis dan hindari import library besar secara menyeluruh.
- **Bundle Size Optimization:** Periksa ukuran bundle sebelum dan sesudah perubahan besar. Jangan menambahkan dependency berat untuk fungsi kecil.
- **Asset Optimization:** Kompres dan sajikan aset dalam format serta ukuran yang sesuai.
- **Image Optimization:** Gunakan ukuran responsif, format modern dengan fallback yang sesuai, dimensi eksplisit, dan lazy loading untuk gambar di luar viewport awal.
- **Browser Resource Management:** Batasi listener, timer, observer, koneksi, worker, dan DOM node. Bersihkan semuanya saat komponen dilepas.
- **Memory Optimization:** Hindari kebocoran memori, cache tanpa batas, salinan data besar, dan referensi yang menahan objek tidak terpakai.

---

## 6. Performance, PWA, dan Pengalaman Cepat

- **Performance Optimization:** Optimalkan berdasarkan pengukuran, bukan dugaan. Identifikasi bottleneck sebelum mengubah arsitektur.
- **Fast Loading Experience:** Prioritaskan konten dan interaksi utama. Pengguna harus segera melihat sesuatu yang berguna.
- **Core Web Vitals Optimization:** Perhatikan LCP, INP, dan CLS. Hindari layout shift, tugas JavaScript panjang, dan gambar hero yang lambat.
- **Lighthouse Optimization:** Gunakan Lighthouse sebagai alat diagnosis, bukan tujuan akhir. Skor tinggi tidak menggantikan pengalaman nyata yang baik.
- **Caching Strategy:** Tentukan apa yang di-cache, di mana, berapa lama, dan bagaimana invalidasinya. Jangan meng-cache data sensitif atau data pengguna secara sembarangan.
- **CDN Optimization:** Gunakan CDN untuk aset statis bila bermanfaat. Atur cache header, kompresi, dan invalidasi dengan benar.
- **PWA Optimization:** Tambahkan kemampuan PWA hanya bila memberi nilai nyata, misalnya instalasi, akses offline, atau penggunaan berulang.
- **Offline-First Strategy:** Untuk fitur yang memang harus bekerja offline, rancang penyimpanan lokal, antrean perubahan, konflik, dan sinkronisasi sejak awal.
- **Service Worker Management:** Service worker harus memiliki strategi update, cache versioning, dan pemulihan yang aman. Jangan sampai pengguna terjebak versi lama.
- **Background Sync:** Gunakan sinkronisasi latar belakang hanya untuk operasi yang aman diulang/idempotent dan beri status yang jelas kepada pengguna.
- **App Shell Architecture:** Untuk aplikasi yang sesuai, sajikan kerangka aplikasi dengan cepat lalu muat data secara progresif.

Aturan performa tambahan:

1. Jangan memblokir rendering dengan JavaScript/CSS yang tidak kritis.
2. Kurangi request yang tidak perlu, tetapi jangan menggabungkan semuanya menjadi satu bundle raksasa.
3. Gunakan pagination, virtualisasi, atau streaming untuk data besar.
4. Debounce/throttle hanya pada interaksi yang memang membutuhkannya dan jangan menyembunyikan bug dengan debounce.
5. Setiap optimasi besar harus memiliki bukti sebelum/sesudah atau alasan teknis yang jelas.

---

## 7. SEO dan Metadata

- **SEO Optimization:** Halaman publik harus dapat ditemukan, diindeks, dipahami, dan dibagikan dengan benar.
- **SEO-Friendly URL:** URL harus stabil, deskriptif, mudah dibaca, dan tidak berubah tanpa redirect.
- **Metadata Optimization:** Setiap halaman publik memiliki title, description, canonical, Open Graph, dan Twitter Card yang sesuai.
- **Structured Data (Schema.org):** Tambahkan structured data yang akurat dan sesuai konten terlihat. Jangan membuat data palsu untuk mesin pencari.
- Gunakan satu `h1` utama yang relevan dan hierarki heading yang logis.
- Konten penting tidak boleh hanya tersedia setelah interaksi yang tidak dapat diindeks, kecuali memang harus privat.
- Sediakan sitemap dan robots rules yang benar untuk situs publik.
- Hindari halaman duplikat, canonical yang salah, dan parameter URL yang menghasilkan konten sama tanpa pengelolaan.
- Teks alternatif gambar harus deskriptif untuk pengguna, bukan daftar keyword.

---

## 8. API, Data, dan Integrasi

- **API-First Design:** Definisikan kontrak API sebelum implementasi bila API digunakan oleh lebih dari satu klien atau tim.
- Kontrak API harus jelas mengenai request, response, status code, error, pagination, filtering, sorting, autentikasi, dan versioning.
- Gunakan status code HTTP sesuai makna. Jangan mengembalikan sukses untuk operasi yang gagal.
- Error API harus konsisten, memiliki kode yang stabil, dan tidak membocorkan detail internal.
- Operasi yang dapat diulang harus idempotent bila memungkinkan, terutama pembayaran, pembuatan pesanan, dan sinkronisasi.
- Gunakan pagination untuk daftar besar. Jangan mengembalikan seluruh tabel tanpa batas.
- Validasi di server selalu wajib, walaupun frontend sudah memvalidasi.
- Gunakan transaksi untuk perubahan data yang harus berhasil atau gagal bersama.
- **Data Integrity:** Gunakan constraint, foreign key, unique index, transaksi, dan validasi domain untuk mencegah data tidak konsisten.
- Jangan mempercayai ID, harga, role, total, atau status yang dikirim klien. Hitung dan periksa kembali di server.
- Tangani race condition pada stok, saldo, kuota, booking, dan operasi bersamaan lainnya.
- Gunakan timeout, retry terbatas dengan backoff, dan circuit breaker bila sesuai untuk layanan eksternal.
- Retry hanya untuk operasi yang aman diulang. Jangan retry membabi buta.

---

## 9. Security dan Privacy

- **Security:** Keamanan adalah kebutuhan dasar, bukan fitur tambahan.
- **Secure by Design:** Pertimbangkan ancaman sejak perancangan. Terapkan least privilege dan defense in depth.
- **Privacy by Design:** Kumpulkan data seminimal mungkin, jelaskan tujuannya, batasi akses, dan hapus saat tidak lagi dibutuhkan.
- **Data Privacy:** Data pribadi dan sensitif harus dilindungi selama transit, penyimpanan, pemrosesan, log, backup, dan ekspor.
- **API Security:** Lindungi endpoint dengan autentikasi, otorisasi, validasi, rate limiting, dan batas ukuran payload yang sesuai.
- **Authentication:** Gunakan mekanisme autentikasi standar dan teruji. Jangan membuat sistem password/session sendiri tanpa kebutuhan dan keahlian yang sangat kuat.
- **Authorization:** Periksa izin di server untuk setiap aksi dan setiap resource. Sembunyikan tombol di UI tidak cukup.
- **Role-Based Access Control (RBAC):** Definisikan role dan permission secara eksplisit. Berikan hak seminimal mungkin dan uji akses yang ditolak.
- **Input Sanitization:** Perlakukan semua input sebagai tidak tepercaya. Validasi tipe, format, panjang, rentang, dan nilai yang diizinkan.
- **XSS Prevention:** Escape output sesuai konteks. Jangan memasukkan HTML mentah dari pengguna tanpa sanitasi yang teruji.
- **CSRF Protection:** Lindungi aksi yang mengubah state dan menggunakan cookie dengan token CSRF atau mekanisme setara yang sesuai.
- Jangan menyimpan secret, token, password, atau API key di kode, repository, log, frontend, atau file publik.
- Gunakan environment variable/secret manager untuk konfigurasi sensitif.
- Atur cookie dengan `HttpOnly`, `Secure`, dan `SameSite` yang sesuai.
- Gunakan header keamanan yang relevan, misalnya Content Security Policy, `X-Content-Type-Options`, dan perlindungan framing.
- Lindungi upload file: validasi tipe sebenarnya, ukuran, nama file, lokasi penyimpanan, dan jangan menjalankan file yang diunggah.
- Cegah SQL injection dengan parameterized query/ORM yang aman. Jangan menyusun query dari string input.
- Cegah path traversal, SSRF, open redirect, dan akses file arbitrer.
- Rate-limit login, OTP, reset password, pencarian mahal, ekspor, dan endpoint publik yang rawan disalahgunakan.
- Log keamanan tidak boleh memuat password, token, OTP, data kartu, atau data sensitif lain.
- Dependency harus diperbarui dan diperiksa kerentanannya secara berkala.

---

## 10. File, Spreadsheet, PDF, dan Headless Browser

- **Excel Import/Export Optimization:** Proses file besar secara streaming/chunking bila memungkinkan. Jangan memuat seluruh workbook ke memori tanpa batas.
- **Spreadsheet Data Validation:** Validasi header, tipe, baris kosong, duplikat, rentang nilai, formula berbahaya, dan batas jumlah baris/kolom. Laporkan error per baris dengan jelas.
- Cegah CSV/Excel formula injection saat mengekspor data dari pengguna.
- **PDF Generation Optimization:** Batasi ukuran dokumen, gunakan font/gambar seperlunya, cache template, dan hindari render berulang yang tidak perlu.
- **Headless Browser Optimization:** Gunakan headless browser hanya bila benar-benar diperlukan. Reuse browser/context secara aman, batasi konkurensi, dan terapkan timeout.
- **Puppeteer Resource Management:** Selalu tutup page, context, dan browser dalam blok `finally` atau mekanisme cleanup setara. Tangani crash, proses zombie, dan batas memori.
- Pekerjaan berat seperti ekspor besar, PDF massal, dan scraping/rendering harus dipertimbangkan untuk antrean/background job.
- Beri batas ukuran file, jumlah halaman/baris, waktu proses, dan konkurensi.
- File hasil ekspor yang berisi data sensitif harus memiliki kontrol akses dan masa berlaku unduhan.

---

## 11. Internasionalisasi dan Lokalisasi

- **Internationalization (i18n):** Pisahkan teks antarmuka dari logika bila produk mendukung lebih dari satu bahasa.
- **Localization (L10n):** Format tanggal, waktu, angka, mata uang, pluralisasi, dan arah teks harus mengikuti locale pengguna.
- Jangan menyusun kalimat dari potongan kata yang mengasumsikan urutan bahasa tertentu.
- Simpan waktu dalam format yang tidak ambigu, umumnya UTC di server/database, lalu tampilkan sesuai zona waktu pengguna.
- Jangan mengasumsikan nama, alamat, nomor telepon, atau format pos dari satu negara berlaku untuk semua.

---

## 12. Testing dan Kualitas

- **Testability:** Tulis kode yang dapat diuji tanpa setup rapuh. Pisahkan logika murni dari I/O dan efek samping.
- **Automated Testing:** Otomatiskan pengujian yang berulang dan penting. Pengujian manual tetap diperlukan untuk UX dan eksplorasi.
- **Unit Testing:** Uji aturan bisnis, perhitungan, validasi, dan transformasi data secara terisolasi.
- **Integration Testing:** Uji kerja sama modul, database, API, autentikasi, otorisasi, dan layanan eksternal yang dimock dengan benar.
- **End-to-End Testing:** Uji alur kritis pengguna dari awal sampai akhir, misalnya login, checkout, pembayaran, dan pengiriman formulir utama.
- **Regression Testing:** Setiap bug penting yang diperbaiki harus memiliki pengujian yang mencegah bug yang sama kembali, bila memungkinkan.
- Uji keadaan sukses, gagal, kosong, batas nilai, data tidak valid, izin ditolak, dan kegagalan jaringan/layanan.
- Jangan membuat test yang hanya menguji implementasi internal atau selalu lulus tanpa membuktikan perilaku.
- Test harus deterministik, independen, dan tidak bergantung pada urutan eksekusi atau waktu nyata yang tidak dikendalikan.
- Perbaiki test yang flaky; jangan menonaktifkannya tanpa catatan dan tindak lanjut.

### Verifikasi minimum sebelum menyatakan selesai

Sesuaikan dengan proyek, tetapi pertimbangkan seluruh daftar berikut:

- [ ] Type checking lulus.
- [ ] Lint dan format lulus.
- [ ] Unit test yang relevan lulus.
- [ ] Integration/E2E test yang relevan lulus.
- [ ] Build produksi lulus.
- [ ] Tidak ada error/warning penting di console.
- [ ] Alur utama diuji secara manual.
- [ ] Tampilan mobile, tablet, dan desktop diperiksa.
- [ ] Navigasi keyboard dan fokus diperiksa.
- [ ] Keadaan loading, kosong, error, dan sukses diperiksa.
- [ ] Izin akses yang ditolak telah diuji untuk fitur terproteksi.
- [ ] Tidak ada secret atau data sensitif yang bocor.
- [ ] Dokumentasi diperbarui bila perilaku/konfigurasi berubah.

Jika verifikasi tertentu tidak dapat dijalankan, nyatakan dengan jujur apa yang belum terverifikasi dan alasannya.

---

## 13. Dependency, Version Control, dan Developer Experience

- **Dependency Management:** Tambahkan dependency hanya bila manfaatnya jelas, lisensinya sesuai, ukurannya wajar, dan proyeknya terawat.
- Kunci versi dependency melalui lockfile. Jangan mengubah lockfile secara manual.
- Periksa dampak dependency terhadap bundle, keamanan, kompatibilitas, dan biaya perawatan.
- **Version Control:** Buat commit yang fokus dan dapat dipahami. Jangan mencampur perubahan yang tidak berhubungan.
- Jangan menimpa perubahan pengguna atau developer lain. Periksa status repository sebelum dan sesudah bekerja.
- Jangan melakukan operasi destruktif pada repository, database, atau file tanpa izin eksplisit dan rencana pemulihan.
- **Documentation:** Dokumentasikan cara menjalankan, mengonfigurasi, menguji, men-deploy, dan memulihkan sistem. Dokumentasikan keputusan arsitektur penting beserta alasannya.
- **Developer Experience (DX):** Setup lokal harus jelas, pesan error harus membantu, script harus konsisten, dan waktu build/test tidak boleh dibiarkan memburuk tanpa alasan.
- Gunakan nama script, folder, dan file yang dapat ditebak dari konvensi proyek.

---

## 14. Observability dan Operasional

- **Observability:** Sistem produksi harus dapat dipahami dari log, metrik, dan trace tanpa harus menebak.
- **Logging:** Log harus terstruktur, memiliki level yang tepat, konteks yang cukup, dan tidak memuat data sensitif.
- **Monitoring:** Pantau ketersediaan, latensi, error rate, penggunaan resource, antrean, dan indikator bisnis kritis.
- **Error Tracking:** Error produksi harus tercatat dengan stack trace, versi rilis, konteks aman, dan kemampuan deduplikasi.
- Tambahkan health check yang bermakna untuk layanan yang membutuhkannya.
- Beri correlation/request ID untuk melacak alur lintas layanan.
- Alert harus dapat ditindaklanjuti. Hindari alert berisik yang tidak memiliki pemilik atau tindakan jelas.
- **Backup & Recovery:** Backup harus terjadwal, terenkripsi bila perlu, dan benar-benar diuji pemulihannya.
- **Disaster Recovery:** Untuk sistem kritis, tentukan RTO/RPO, prosedur pemulihan, dan tanggung jawabnya.

---

## 15. Build, Deployment, dan Infrastruktur

- **Environment Configuration:** Pisahkan konfigurasi development, staging, dan production. Jangan meng-hardcode URL, secret, atau kredensial.
- **Build Optimization:** Build harus reproduksibel, cukup cepat, dan menghasilkan aset yang teroptimasi untuk produksi.
- **Deployment Automation:** Deployment harus otomatis, teruji, dan dapat diulang tanpa langkah manual yang mudah terlupa.
- **CI/CD Pipeline:** Pipeline minimal menjalankan instalasi yang reproduksibel, lint, type check, test, build, dan pemeriksaan keamanan yang sesuai.
- Deployment gagal tidak boleh merusak versi yang sedang berjalan. Sediakan rollback.
- Migrasi database harus aman, terurut, dan memiliki rencana mundur atau pemulihan.
- **Serverless Architecture:** Gunakan serverless bila cocok dengan pola beban dan batasan platform. Perhatikan cold start, timeout, ukuran payload, koneksi database, dan tidak adanya filesystem persisten.
- **Vercel Deployment Optimization:** Untuk Vercel, pisahkan runtime Node.js/Edge secara sadar, gunakan environment variable per environment, optimalkan fungsi dan aset statis, perhatikan batas waktu/ukuran fungsi, dan jangan mengasumsikan proses latar belakang berjalan terus.
- Jangan men-deploy ke production tanpa izin pengguna bila deployment bukan bagian eksplisit dari tugas.
- Setelah deployment, verifikasi halaman/alur kritis dan pantau error awal.

---

## 16. Alur Kerja Wajib Agent

### Sebelum menulis kode

1. Pahami tujuan pengguna dan kriteria selesai.
2. Periksa struktur proyek, dokumentasi, script, dependency, dan konvensi.
3. Temukan kode terkait dan pahami alur data saat ini.
4. Identifikasi risiko keamanan, data, performa, aksesibilitas, dan kompatibilitas.
5. Buat rencana perubahan terkecil yang menyelesaikan masalah secara tuntas.
6. Tanyakan hal yang benar-benar menghalangi; jangan menanyakan hal yang dapat ditemukan dari repository.

### Saat menulis kode

1. Ubah hanya file yang relevan.
2. Ikuti gaya dan pola proyek.
3. Tulis kode yang jelas sebelum menulis kode yang pintar.
4. Validasi input dan tangani error sejak awal.
5. Tambahkan atau perbarui test untuk perilaku penting.
6. Perbarui dokumentasi bila kontrak, konfigurasi, atau cara penggunaan berubah.
7. Jangan meninggalkan kode mati, debug log, TODO tanpa konteks, atau fitur setengah jadi yang tidak dijelaskan.

### Setelah menulis kode

1. Tinjau ulang diff secara menyeluruh.
2. Jalankan format, lint, type check, test, dan build yang relevan.
3. Uji alur utama dan kasus gagal secara manual bila memungkinkan.
4. Periksa responsivitas, aksesibilitas, keamanan, dan performa sesuai risiko.
5. Laporkan hasil secara jujur: yang berubah, yang terverifikasi, dan yang belum terverifikasi.
6. Jangan mengklaim pengujian yang tidak benar-benar dijalankan.

---

## 17. Larangan

Agent tidak boleh:

1. Mengarang API, library, konfigurasi, hasil test, atau perilaku sistem yang belum diperiksa.
2. Menonaktifkan type checking, lint, test, autentikasi, otorisasi, atau validasi hanya agar pekerjaan terlihat selesai.
3. Menyimpan secret di kode atau membocorkannya dalam jawaban/log.
4. Menghapus atau menimpa data/kode pengguna tanpa izin dan pemahaman dampaknya.
5. Menambahkan dependency besar untuk masalah kecil tanpa membandingkan alternatif bawaan.
6. Membuat abstraksi generik untuk satu kasus penggunaan.
7. Mengoptimalkan performa tanpa pengukuran atau bottleneck yang jelas.
8. Mengorbankan aksesibilitas, keamanan, atau kebenaran data demi tampilan/skor.
9. Menyembunyikan error dengan `catch` kosong atau pesan sukses palsu.
10. Mengubah perilaku publik secara diam-diam.
11. Melakukan refactor besar di luar ruang lingkup tugas.
12. Menyatakan “sudah selesai” bila build/test/alur utama belum diverifikasi atau kegagalannya belum dijelaskan.

---

## 18. Definition of Done

Suatu tugas dianggap selesai hanya bila:

- [ ] Kebutuhan pengguna terpenuhi secara nyata, bukan hanya terlihat selesai.
- [ ] Kode mengikuti prinsip inti, arsitektur, dan konvensi proyek.
- [ ] UI responsif, konsisten, mudah dipahami, dan aksesibel.
- [ ] Keadaan loading, kosong, error, dan sukses ditangani.
- [ ] Input divalidasi dan output di-escape dengan benar.
- [ ] Autentikasi dan otorisasi diperiksa di server untuk resource terproteksi.
- [ ] Data tetap konsisten dan aman dari operasi bersamaan yang relevan.
- [ ] Performa, bundle, gambar, cache, dan resource browser diperhatikan.
- [ ] SEO/metadata diterapkan untuk halaman publik yang relevan.
- [ ] Test yang sesuai ditambahkan/diperbarui dan lulus.
- [ ] Lint, type check, dan build yang relevan lulus.
- [ ] Log, monitoring, dan error handling produksi memadai.
- [ ] Dokumentasi dan konfigurasi diperbarui bila diperlukan.
- [ ] Tidak ada secret, kode mati, debug log, atau perubahan tak terkait.
- [ ] Batasan dan hal yang belum terverifikasi dilaporkan dengan jujur.

---

## 19. Format Laporan Akhir Agent

Gunakan format ringkas berikut setelah menyelesaikan tugas:

```md
## Selesai
- [Perubahan utama]

## File yang diubah
- `path/file` — [alasan perubahan]

## Verifikasi
- [Perintah/test/build yang dijalankan dan hasilnya]
- [Pengujian manual yang dilakukan]

## Catatan
- [Trade-off, batasan, atau hal yang belum terverifikasi]
```

Jangan memasukkan bagian yang kosong. Jangan menulis laporan panjang yang mengulang seluruh diff.
