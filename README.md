# 3D Thesis Preview

Simulasi 3D buku skripsi hardcover (A4, biru elektrik #0066FF) untuk Universitas Putra Indonesia YPTK, dibangun dengan React, TypeScript, Vite, dan Three.js.

**Demo:** https://arifmrzd.github.io/thesis-3d-preview/ (dideploy otomatis ke GitHub Pages setiap push ke `main`).

## Menjalankan

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # cek TypeScript + build produksi ke dist/
npm test           # cek perhitungan ketebalan
```

## Struktur

- `src/data/thesis.ts`: identitas skripsi, spesifikasi kertas, dan rumus ketebalan.
- `src/three/`: objek 3D (ThesisScene, ThesisBook, FrontCover, BackCover, BookSpine, PageBlock).
- `src/components/`: UI (ThesisViewer, ViewPresets, CameraControls, BookSettings, InformationPanel).

## Logo

Logo sampul dibaca dari `public/logo-upi-yptk.png` (file dari pengguna). Untuk menggantinya, timpa file itu dengan PNG transparan lain. Jika file tidak ada, sampul menampilkan kotak placeholder "LOGO".

## Catatan

Ketebalan buku = jumlah lembar × tebal kertas + 2 × papan hardcover 2,5 mm. Ini estimasi visual, bukan spesifikasi resmi percetakan.
