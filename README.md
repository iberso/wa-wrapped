# WhatsApp Wrapped

Rekap obrolan WhatsApp kalian setahun, ditampilkan seperti Instagram Story. Isinya antara lain siapa yang paling cerewet, jam berapa grup paling rame, dan siapa yang suka ngilang.

**Coba langsung:** [wa-wrapped.tukutahu.tech](https://wa-wrapped.tukutahu.tech)

## Privasi

Semua proses terjadi **di browser kamu sendiri**.

- File chat dibaca dan diolah langsung di browser, secara lokal.
- Isi chat **tidak diupload** dan **tidak disimpan di server** mana pun.
- Tidak ada yang disimpan di perangkat. Tutup atau refresh tab, datanya langsung hilang.

Yang diunduh dari internet hanya font, library animasi, dan gambar emoji. Isi chat tidak ikut dikirim ke mana pun.

## Cara pakai

1. **Ekspor chat dari WhatsApp**
   - **Android:** buka chat → ⋮ → Lainnya → Ekspor chat → Tanpa media
   - **iPhone:** buka chat → ketuk nama kontak/grup → Ekspor Chat → Tanpa Media
2. **Buka [wa-wrapped.tukutahu.tech](https://wa-wrapped.tukutahu.tech)**, lalu drop file `.txt` atau `.zip` hasil ekspor.
3. **Pilih tahun** (atau "Semua tahun"), lalu klik **Lihat Wrapped**.
4. Tap kanan untuk lanjut dan tap kiri untuk kembali. Bisa juga pakai tombol panah atau spasi.

Belum punya file? Klik **"Coba pakai chat contoh"** di halaman depan.

### Pengaturan: jam mulai hari

Secara bawaan, hari dimulai jam 00.00. Kalau grupmu suka begadang, mulai hari bisa digeser, misalnya ke 05.00. Dengan begitu chat jam 02.00 dini hari masih dihitung sebagai hari sebelumnya.

Pengaturan ini memengaruhi:
- kalender dan streak
- hari favorit, hari paling heboh, dan hari paling sepi
- siapa yang paling sering membuka dan menutup obrolan

Chart per jam tetap memakai jam asli.

## Isi Wrapped

| Slide | Isinya |
|---|---|
| Total pesan | Jumlah semua pesan (ditampilkan di dalam bubble chat ala WhatsApp), rincian per orang, dan tumpukan buku (1 buku = 1.000 pesan) |
| Konsistensi | Jumlah hari aktif dan streak terpanjang |
| Kalender chat | Jumlah pesan per hari. Tanggalnya bisa diklik |
| Hari paling sepi | Jeda terpanjang tanpa chat, plus 5 pesan terakhir sebelum hening |
| Bulan paling rame | Chart pesan per bulan, dengan penanda tahun untuk rentang panjang |
| Si paling cerewet | Animasi dua orang ngobrol dan peringkat dalam bentuk bubble chat |
| Hantu grup | Orang yang paling jarang bersuara |
| Urusan bales chat | Siapa yang paling cepat dan paling lama membalas, plus rekor nunggu terlama |
| Jam paling rame | Jam tersibuk dan "persona" grup |
| Breakdown per jam | Rata-rata pesan tiap jam |
| Hari favorit | Hari paling rame dalam seminggu dan hari paling heboh |
| Obrolan terpanjang | Sesi ngobrol nonstop terlama dan cara obrolan itu dimulai |
| Buka & tutup chat | Siapa yang paling sering memulai dan mengakhiri hari |
| Tanya jawab | Siapa yang paling banyak bertanya dan siapa yang paling sering dijawab "iya" |
| Edit & hapus pesan | Siapa yang paling sering mengedit dan menghapus pesan |
| Sapaan & kata andalan | "Pagi", "makasih", "OTW", dan sebagainya, beserta porsi tiap orang |
| Link & media | Siapa yang paling rajin kirim link, foto, video, dan stiker |
| Emoji andalan | Emoji terfavorit beserta porsi pemakainya |
| Kata paling sering | 10 kata teratas beserta porsi tiap orang |
| Penghargaan | Gelar-gelar lucu untuk anggota obrolan |
| Struk | Ringkasan akhir bergaya struk belanja, siap di-screenshot |

Potongan riwayat chat ditampilkan dalam bingkai **"Doksli"** (dokumentasi asli).

## Format yang didukung

- Ekspor chat dari **Android** maupun **iPhone**, bahasa Indonesia maupun Inggris
- File `.txt` atau `.zip` (zip dibaca langsung di browser tanpa library tambahan)
- Format tanggal D/M/Y, M/D/Y, dan Y/M/D, dikenali otomatis
- Pesan sistem seperti "Messages and calls are end-to-end encrypted", "added you", atau "You pinned a message" tidak ikut dihitung

## Menjalankan sendiri

Proyek ini memakai HTML, CSS, dan JavaScript biasa. **Tidak ada build step dan tidak perlu `npm install`.**

```bash
git clone https://github.com/iberso/wa-wrapped.git
cd wa-wrapped
```

Lalu buka `index.html` langsung di browser (bisa lewat `file://`), atau jalankan server statis apa saja, misalnya:

```bash
npx serve .
```

### Struktur file

| File | Isi |
|---|---|
| `index.html` | Halaman depan dan kerangka story |
| `style.css` | Semua tampilan dan animasi |
| `app.js` | Parser chat, perhitungan statistik, dan pembuatan slide |
| `dictionary.js` | Kamus: pola pesan sistem, sapaan, kata "iya", stop words, dan data contoh |
| `mascots.js` | Maskot SVG bergerak (hantu, kura-kura, petir, bulan, dan lainnya) |
| `scene3d.js` | Efek gelembung 3D di latar belakang (Three.js) |

### Library dari CDN

- [Three.js r128](https://threejs.org/) untuk animasi latar belakang
- [Twemoji (jdecked)](https://github.com/jdecked/twemoji) agar emoji tampil sama di semua perangkat
- [html2canvas-pro](https://github.com/yorickshan/html2canvas-pro) untuk mengubah slide jadi gambar 9:16 saat tombol **Share ke IG Story** ditekan (baru diunduh saat itu)
- Google Fonts: Plus Jakarta Sans (halaman depan) dan Poppins (slide)

## Deploy

Situs ini di-host di **GitHub Pages** dari branch `main`, dengan domain kustom dari file `CNAME`. Setiap push ke `main` akan otomatis memperbarui situs dalam beberapa menit.

---

© 2026 WhatsApp Wrapped by [tukutahu.tech](https://tukutahu.tech)
