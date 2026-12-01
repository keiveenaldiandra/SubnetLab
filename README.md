# SubnetLab
Platform belajar jaringan interaktif. Next.js + TypeScript + Tailwind CSS.

## Menjalankan
    npm ci
    npm run dev

## Modul belajar
Empat modul tersedia di `/modul/`: Dasar IP Address, Subnet Mask dan CIDR, Menghitung Subnet, dan Pengenalan VLSM. Setiap modul memuat tujuan belajar, materi bertahap, contoh perhitungan, latihan dengan pembahasan, dan navigasi ke materi berikutnya. Slug yang tidak dikenal menampilkan halaman 404.

## Kuis Interaktif
Kuis subnetting tersedia di `/kuis` dengan 10 soal tentang IPv4, CIDR, perhitungan subnet, dan VLSM. `GET /api/quiz` memberikan soal publik tanpa kunci jawaban atau pembahasan; `POST /api/quiz/submit` menerima pilihan jawaban dan mengembalikan skor serta pembahasan.

Contoh mengambil soal:
```http
GET /api/quiz
```
```json
{"ok":true,"requestId":"req-...","total":10,"questions":[{"id":"ipv4-bits-octet","question":"Berapa jumlah bit pada alamat IPv4 dan berapa jumlah octet-nya?","options":["32 bit dan 4 octet","32 bit dan 8 octet","64 bit dan 4 octet","128 bit dan 4 octet"]}]}
```

Contoh mengirim jawaban dan respons ringkas:
```http
POST /api/quiz/submit
Content-Type: application/json

{"answers":{"ipv4-bits-octet":0}}
```
```json
{"ok":true,"requestId":"req-...","report":{"score":1,"total":10,"percent":10,"answered":1,"results":[{"id":"ipv4-bits-octet","selectedIndex":0,"correctIndex":0,"isCorrect":true,"explanation":"..."}]}}
```

Jalankan seluruh test dengan `npm test`.

## Demo Online
Link deploy: (diisi setelah deploy Vercel)

## Build dan pemeriksaan
    npm test
    npm run build
    npm run test:export
    npm run preview

`npm run build` menghasilkan production build Next.js di `.next`. Build default menggunakan server mode agar API routes berfungsi dan siap dipasang di Vercel; jalankan `npm start` untuk melayani build tersebut secara lokal. Direktori `out/` adalah artefak statis terpisah yang dipakai oleh `npm run preview` dan `npm run test:export`; artefak itu tidak diperbarui oleh build default dan tidak menyediakan API routes.

Untuk preview artefak statis `out/`, `NEXT_PUBLIC_BASE_PATH` default-nya `/SubnetLab`; set ke string kosong untuk root domain atau gunakan path yang diawali `/` tanpa garis miring di akhir untuk subdirektori lain. Preview berjalan pada port 3100 (dapat diubah melalui `PORT`). Gunakan Dockerfile untuk membangun dan menjalankan mode server standalone.

Tes mencakup validasi IPv4, prefix /0 sampai /32, hasil contoh dan alokasi VLSM, serta HTTP untuk seluruh halaman, tautan internal, anchor, aset, dan halaman 404. `npm run typecheck` memeriksa TypeScript.

Saat `npm run dev` berjalan, jalankan `npm run test:dev` dari terminal lain untuk memeriksa akses langsung, refresh, navigasi client, dan 404 pada development server. Target default `http://127.0.0.1:3000` dapat diubah melalui `SUBNETLAB_TEST_ORIGIN`. Mode development tidak mengaktifkan `output: export`; export statis hanya dipakai saat build produksi agar route modul tetap dapat dirender oleh Next.js 14.

## Design pattern
Container-Presenter + Custom Hooks: `SubnetCalculatorContainer` (container), `SubnetResultPresenter` dan `BinaryOctets` (presenter), `useSubnetCalc` (hook). Logika hitung ada di class `IPv4Address` dan `SubnetCalculator` (OOP).

## Docker
    docker build -t <username>/subnetlab:v1-UTS .
    docker run --rm -p 3000:3000 <username>/subnetlab:v1-UTS
    docker push <username>/subnetlab:v1-UTS
Dockerfile memakai build standalone dengan base path kosong, sehingga aplikasi diakses melalui `http://localhost:3000/` dan tidak bergantung pada folder export statis.
Docker Hub: https://hub.docker.com/r/veena0908/subnetlab
