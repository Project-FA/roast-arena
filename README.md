# Roast Arena

**v1.0.0** — Single-page browser mini-game: duel roasting melawan RoastBot 9000. Tanpa backend, database, bundler, atau API key. Langsung bisa dimainkan begitu halaman dibuka. Status: siap deploy (cyber-underground / neo-arcade, dependency-free).

## Jalankan

Buka `index.html` langsung di browser modern. Untuk pengalaman module ES yang paling konsisten, jalankan static server:

```bash
python3 -m http.server 8080
```

Buka http://localhost:8080.

GitHub Pages bisa memakai root repository langsung.

## Cara main

1. Tulis roast dalam Bahasa Indonesia, atau klik salah satu **quick-prompt chip** di atas input (`⚡ Roast Fisik`, `💻 Sindir Coding`, `💔 Bahas Jomblo`) untuk meluncurkan serangan instan satu klik.
2. Pilih mode arena di header: **ROOKIE** (damage bot lebih ringan), **NORMAL** (standar), atau **SAVAGE** (bot jauh lebih galak, damage & crit lebih pedas, aura arena menghijau merah). Mode bisa diganti sebelum atau di tengah match.
3. Klik **ROAST!** atau tekan Enter.
4. RoastBot membalas sesuai tema dan kekuatan roast-mu.
5. HP berkurang sesuai hasil serangan; habiskan HP RoastBot sebelum HP kamu habis.
6. Setelah menang atau kalah, overlay menampilkan badge progres lokal (total menang, kalah, streak berjalan, best combo) yang tersimpan di `localStorage`. Klik **DOWNLOAD ROAST CARD** untuk menyimpan kartu hasil 1200×630 PNG (termasuk label mode), atau **MAIN LAGI** untuk memulai match baru dengan bank dialog yang di-reset.

Tidak ada pengaturan API, API key, endpoint, atau model yang perlu diisi pemain. Semua balasan dibuat lokal di browser.

## Kontrol Keyboard

- **`Enter`** di input roast → kirim roast (diabaikan saat IME composing).
- **`Tab` / `Shift+Tab`** → mode pill (roving tabindex), tombol mute, 3 quick chip, input roast, `ROAST!`, lalu tombol overlay (`MAIN LAGI`, `DOWNLOAD ROAST CARD`).
- **Panah kiri/kanan/atas/bawah** pada radiogroup mode → pindah & pilih mode; **`Home` / `End`** → lompat ke `ROOKIE` / `SAVAGE`.
- **`Enter` / `Space`** → aktifkan tombol yang difokuskan.
- **Overlay hasil** → fokus otomatis ke `MAIN LAGI`, `Tab`/`Shift+Tab` terjebak di modal, dan fokus kembali ke input setelah `MAIN LAGI`.
- **Tombol mute kanan-atas** (`🔊`/`🔇`) → mematikan/menyalakan SFX, BGM, TTS, dan layer vokal robotik sekaligus (`aria-pressed` sinkron).

## Smart Local Roast Engine

`src/ai/` berisi engine offline tanpa request jaringan:

- **Bank dialog besar** — 144 kalimat utuh dalam 9 tema (16 per tema, termasuk tema quick chip `fisik`, `skill`, `asmara`), ditambah 4 deck kondisi × 15 kalimat (`normal`, `crit`, `combo` x2+, `near-death`), 3 deck mode arena × 12 kalimat (`rookie`, `normal`, `savage`), 12 opener, 15 finisher, dan 15 kalimat kemenangan. Total 282 kalimat unik tanpa duplikat.
- **Anti-repeat shuffle-bag** — setiap kategori punya deck/queue sendiri: kalimat diambil acak tanpa pengembalian sampai stok kategori habis, lalu dikocok ulang tanpa menduplikat item terakhir. Rotasi 4 slot (tema → mode → tema → kondisi normal) membuat tema quick chip tetap dominan; `usedDialogs` menjaga tidak ada kalimat persis sama dalam satu match, dan semua bag di-reset bersih di `MAIN LAGI`/`reset()`. Jika stok benar-benar habis, engine menyusun kombinasi opener + punchline tema sebagai cadangan.
- **Deteksi tema** — kata kunci sederhana untuk `fisik`, `skill` (coding/game), `asmara`, `uang`, `malas`, `kasar`, `ngawur`, `bot` (target AI), dan `umum`.
- **Kekuatan roast** — panjang kalimat, jumlah kata, variasi kata, kata kunci tema, multi-tema, serangan langsung ke bot, tanda seru/tanya, dan hukuman untuk input yang diulang.
- **Combo & critical** — roast solid berturut-turut menaikkan combo (`COMBO x2`, `x3`, ...) dengan bonus damage; roast multi-tema atau direct hit yang kuat bisa critical.
- **Ekspresi reaktif** — `laughing` untuk roast lemah/ngawur, `idle` untuk serangan tipis, `talking` untuk serangan solid, `angry` untuk serangan pedas/kasar, dan `shocked` untuk critical atau finishing blow.
- **Finisher** — saat HP RoastBot atau pemain habis, engine memilih kalimat penutup khusus.

## Audio, Juice & Share Card

- **Suara robot berat** — TTS memprioritaskan suara pria `id-ID` (`Google Bahasa Indonesia`, `Andika`, `Ardi`), lalu fallback pria natural bahasa Inggris/Melayu; pitch dijaga di rentang berat `0.55–0.85` per ekspresi.
- **Layer vokal robotik** — saat RoastBot bicara, Web Audio menambahkan hum vocoder/ring-mod, sub-bass, static noise ter-gate, dan crackle acak, plus beep radio singkat di awal/akhir kalimat. Semua ikut tombol mute.
- **Critical hit & combo** — crit punya antisipasi singkat (telegraph ring mengecil + RoastBot menunduk) sebelum burst 2 ring + 16 spark + floater `CRIT!` dan shake; badge combo naik bertingkat (`x2` cyan, `x3` oranye, `x4+` ultra) dengan flare ring dan bump; semua animasi baru hanya `transform`/`opacity`.
- **SFX mengikuti combo** — pitch dan intensitas impact Web Audio naik bertahap seiring combo (`x1` = 1.0×, `x4` = 1.195× pitch / 1.27× gain, clamp di `x8`), dan SFX crit dijadwalkan 0.12 dtk agar sinkron dengan burst setelah antisipasi.
- **Zona bahaya** — saat HP pemain atau bot di bawah 25, panggung bergetar halus dengan vignette merah berdenyut; HP pemain rendah memakai vignette lebih tebal dan pulse lebih cepat. Semua efek punya fallback statis di `prefers-reduced-motion`.
- **Roast Card** — hasil match dirender lokal ke `<canvas>` 1200×630 berisi badge hasil, pill mode arena (`MODE // ROOKIE/NORMAL/SAVAGE`), gelar, strip statistik (ronde, best combo, HP kamu, HP bot), panel **BEST ROAST** dengan highlight roast terbaik yang membungkus otomatis (maks 3 baris, termasuk roast 240 karakter tanpa spasi), dan maskot RoastBot; diunduh sebagai PNG tanpa aset eksternal.
- **Meta & SEO siap rilis** — `index.html` memuat meta description, Open Graph (`og:title`, `og:description`, `og:image` 1200×630 `assets/og-cover.png`), Twitter `summary_large_image`, dan favicon SVG inline (tanpa request jaringan).
- **Mode & progres lokal** — `ROOKIE` / `NORMAL` / `SAVAGE` mengatur pengali damage bot (0.62× / 1× / 1.5×) dan bonus crit `SAVAGE`; total menang/kalah, streak, best streak, dan best combo disimpan di `localStorage` dengan fallback aman jika storage gagal atau berisi data tidak valid.

## Aksesibilitas & Reduced Motion

- **Keyboard penuh** — `Tab` / `Shift+Tab` menjangkau mode pill (roving tabindex, panah kiri/kanan/atas/bawah + `Home`/`End` untuk memilih mode), tombol mute, 3 quick-prompt chip, input roast, `ROAST!`, lalu tombol overlay. `Enter` / `Space` mengaktifkan tombol; overlay `WIN`/`LOSE` memindahkan fokus otomatis ke `MAIN LAGI`, menjebak `Tab` di dalam modal, dan mengembalikan fokus ke input setelah `MAIN LAGI` ditekan.
- **Fokus neon** — semua kontrol punya ring `:focus-visible` cyan `#9ffcff` (atau ring putih inset untuk tombol clipped seperti `ROAST!`, `MAIN LAGI`, `DOWNLOAD ROAST CARD`) yang kontras di tema gelap.
- **ARIA & live region** — tombol ikon-only (mute, mode pill, quick chip) punya `aria-label`; subtitle RoastBot, badge combo, dan status sr-only (`#arena-live`) memakai `aria-live="polite"`; subtitle memakai `aria-busy` selama typewriter. Hasil turn (tema, damage, crit, combo, HP), perubahan mode, dan hasil menang/kalah diumumkan ke pembaca layar.
- **Kontras teks** — label HP bar, mode pill aktif/nonaktif, subtitle, hint input, quick chip, dan footer overlay berada di atas rasio WCAG AA 4.5:1 (sampel terendah 5.18:1; mode aktif 6.1–9.9:1).
- **`prefers-reduced-motion: reduce`** — mematikan seluruh animasi/transisi (breathing, bounce bicara, shake arena, pulse danger, glow, spark/ring crit, parallax scanline, fade overlay) sambil menjaga state tetap terbaca: HP, teks dialog, floater damage statis, vignette bahaya statis, dan overlay langsung tampil penuh.

## Ketahanan & Performa

- **Timer & efek bersih** — semua timer damage/floater/impact dilacak dan dibatalkan saat reset, mute, atau dialog baru; reset di tengah giliran membatalkan giliran lama lewat token (`turnRun`/`dialogRun`) sehingga hint atau HP basi tidak menimpa arena baru. Typewriter membatalkan timeout yang masih pending, dan crit burst lama tidak bisa menghapus burst baru.
- **Input aman** — input kosong/spasi ditolak dengan hint, input sangat panjang dipotong di engine, dan output selalu dirender lewat `textContent` (payload HTML/`<script>` tetap teks biasa, 0 XSS). `maxlength="240"` di input, batas internal 2000 karakter.
- **Fallback browser** — `localStorage` yang throw/korup, `speechSynthesis` yang tidak ada/melempar error, dan `AudioContext` yang gagal dibuat semuanya ditangani tanpa error; game tetap bisa dimainkan dan `AudioContext` yang gagal ditutup kembali.
- **Zero request eksternal** — seluruh aset (SVG, CSS, JS, audio prosedural) lokal; total payload game ~244 KB dan tidak ada URL eksternal yang menggantung.
- **QA Pass 11** — 91 cek otomatis lulus: baseline timer/DOM, aksesibilitas + reduced-motion, audio unlock/BGM/ducking/TTS cancel/mute di tengah dialog, edge-case input + XSS + spam klik, stress 24 ronde + 8 reset dengan jumlah node DOM stabil, fallback storage/TTS/AudioContext, full match + share card + progres; 0 error console/runtime.
- **QA Pass 12** — 61 cek otomatis lulus via Playwright (`docs/qa-archive/pass12-qa.mjs`, Chromium `--mute-audio`): integritas 282 kalimat (0 kosong/duplikat, terpanjang 151 char), distribusi shuffle-bag tiap tema (3 siklus × 16 draw unik, frekuensi 3/3/3) dan tiap deck kondisi/mode/finisher/victory (15/15 unik), 3 match penuh berturut-turut spam quick chip (`fisik`/`skill`/`asmara`) dengan 0 duplikat beruntun dan reset bag bersih di `MAIN LAGI`, subtitle kalimat terpanjang utuh di desktop 1366×768 & mobile 390×844 (0 overflow), share card 1200×630 teks tidak terpotong/menabrak robot, plus regresi a11y, audio, reduced-motion, dan 0 error console/network.
- **QA Pass 13** — 27 cek otomatis lulus via Playwright (`docs/qa-archive/pass13-qa.mjs`, `--mute-audio`): keyframes game-feel 100% compositor-only, telegraph crit → burst (2 ring + 16 spark) dengan token/timer bersih saat reset, kritikal nyata menjadwalkan SFX critical delay 0.12 dtk, transisi combo `x2/x3/x4` (kelas tier + flare + bump via MutationObserver), pitch/gain SFX impact naik monoton `x1→x4`, state near-death pemain/bot, DOM stabil (410 node), reduced-motion 0 animasi berjalan dengan state tetap terbaca, 0 error console/AudioContext.
- **QA Pass 14** — 28 cek otomatis lulus via Playwright (`docs/qa-archive/pass14-qa.mjs`, `--mute-audio`): 11 tag meta/OG/Twitter + favicon inline valid, `assets/og-cover.png` PNG 1200×630, instrumentasi `fillText` membuktikan 0 teks keluar frame/kolom kiri dan 0 teks ter-squeeze pada kartu menang/kalah/ROOKIE/NORMAL/SAVAGE, roast 240 char multi-kata & token tanpa spasi tetap muat di panel BEST ROAST (<=3 baris, min 13px), combo tinggi `x12` dan HP akhir tampil utuh, alur nyata menang/kalah + `MAIN LAGI` bersih, overlay desktop 1366×768 & mobile 390×844 muat, 0 error console/404/request eksternal.
- **QA Pass 15** — 34 cek regresi penuh lulus via Playwright (`docs/qa-archive/pass15-qa.mjs`, `--mute-audio`): audit arsip permanen `docs/qa-archive/` (laporan JSON pass 11–15, screenshot baseline + pass 10–14, journal `game_loop.py`), regresi Pass 10 (Tab/roving tabindex/radiogroup panah/ARIA live/focus-trap modal/reduced-motion 0 animasi), regresi Pass 11 (input kosong, XSS 0, stress 12 turn + 3 reset dengan DOM 427 node stabil & 0 timer, full match menang 3 turn & kalah 15 turn, fallback storage throw/korup + speechSynthesis hilang + AudioContext blocked), lalu menjalankan ulang suite Pass 12 (61/61), Pass 13 (27/27), dan Pass 14 (28/28) sebagai subprocess; 0 console error/404/request eksternal.
- **QA Pass 16** — audit rilis `docs/qa-archive/pass16-qa.mjs` (`--mute-audio`): 0 `console.log`/debugger/TODO/FIXME di kode game, hanya `console.warn` di catch kegagalan turn yang dipertahankan; hook `window.__roastArena` dipertahankan untuk QA; sesi browser bersih (0 error/warning console, 0 request gagal/404/eksternal) di desktop & mobile; alur main, share card, reduced-motion, dan metadata terverifikasi; README final + arsip permanen lengkap.

## Arsitektur & Struktur

Modul ES native tanpa build step: `index.html` memuat `src/core/main.js`, yang mengimpor `src/core/state.js` (state match), `src/core/progression.js` (`localStorage` record + mode), `src/ai/client.js` + `src/ai/roastBank.js` (Smart Local Roast Engine + shuffle-bag), `src/ui/character.js` (SVG RoastBot + efek), `src/ui/shareCard.js` (canvas Roast Card), `src/ui/typewriter.js` (subtitle), dan `src/audio/` (`engine.js` direktur audio, `sfx.js` Web Audio prosedural, `bgm.js` synthwave, `tts.js` speech synthesis). Semua status runtime dipegang `main.js` dan diekspos lewat `window.__roastArena` untuk QA.

- `index.html` — markup arena, HP bar, mode switch, panggung, subtitle, quick-prompt chips, overlay + badge progres, meta/OG/Twitter, favicon inline
- `style.css` — tema Cyber-Underground / Neo-Arcade, responsive layout, aura mode, animasi compositor-only, damage feedback, ring `:focus-visible`, `prefers-reduced-motion`
- `src/ai/roastBank.js` — bank 282 kalimat dan kata kunci Smart Local Roast Engine
- `src/ai/client.js` — analisis roast, combo, damage, mode arena (`ARENA_MODES`), pemilihan dialog anti-ulang (shuffle-bag)
- `src/audio/` — Web Audio API prosedural (SFX arcade + scaling combo, BGM synthwave, ducking, layer vokal robotik) + browser Text-to-Speech `id-ID` berat dengan ranking suara pria
- `src/ui/character.js` — SVG RoastBot 9000, rig lengan berlapis (upper arm di belakang torso/pauldron, forearm + mic di depan), ekspresi, damage/screen effect, burst critical + antisipasi, flare combo
- `src/ui/shareCard.js` — renderer canvas Roast Card 1200×630 (badge hasil, pill mode, best combo, HP akhir, highlight best roast) dan unduhan PNG
- `src/ui/typewriter.js` — typewriter subtitle dengan tick SFX
- `src/core/` — `main.js` (orkestrasi game), `state.js` (state + damage), `progression.js` (persistensi progres)
- `preview-character.html` — art direction gate untuk ekspresi karakter
- `assets/og-cover.png` — gambar Open Graph 1200×630 (render Roast Card)
- `qa/` — screenshot Visual QA (`idle`, `talking`, `high-damage`, `game-over`, `expression-*`, `preview-character-all`, `crit-fx`, `combo-badge`, `danger-zone`, `overlay-win`, `overlay-lose`, `roast-card-win`, `roast-card-lose`, `viewport-*`, `overlay-*`, `pass9-*` untuk quick chips, mode, progres, dan kartu mode, `pass10-*` untuk fokus keyboard, ruang reduced-motion, dan viewport, `pass11-*` untuk baseline, stress, fallback, dan game over, `pass12-*` untuk variasi dialog, subtitle terpanjang, share card, dan overlay, `pass13-*` untuk antisipasi crit, combo tier, near-death, dan reduced-motion, `pass14-*` untuk kartu menang/kalah, roast panjang, dan overlay share, `pass15-*` untuk regresi reduced-motion penuh, `pass16-*` untuk audit rilis)
- `docs/qa-archive/` — harness Playwright permanen (`lib.mjs`, `pass12-qa.mjs` s/d `pass16-qa.mjs`), laporan JSON (`reports/`), screenshot per pass (`qa/pass*/`), dan salinan journal `game_loop.py` (`journal/`)

## Menjalankan QA

Server statis harus hidup di port 8765 (harness memakai `http://127.0.0.1:8765/index.html`), Chromium/Chrome di `/usr/bin/google-chrome`:

```bash
# dari root proyek
python3 -m http.server 8765 --bind 127.0.0.1 &
cd docs/qa-archive && npm install   # sekali saja (playwright-core)
cd ../..
node docs/qa-archive/pass12-qa.mjs  # anti-repeat & variasi konten
node docs/qa-archive/pass13-qa.mjs  # game feel & reduced-motion
node docs/qa-archive/pass14-qa.mjs  # share card 1200x630 & meta/SEO
node docs/qa-archive/pass16-qa.mjs  # audit rilis & deploy-ready
node docs/qa-archive/pass15-qa.mjs  # regresi penuh + menjalankan ulang pass 12–14
```

Semua skrip Playwright memakai `--mute-audio`; laporan JSON, screenshot, dan journal otomatis tersalin ke `docs/qa-archive/reports/` dan `docs/qa-archive/qa/<pass>/`.

## Bentuk hasil engine

```json
{
  "dialog": "...",
  "expression": "idle | talking | laughing | shocked | angry",
  "damage_to_player": 0,
  "damage_to_ai": 0,
  "title": "...",
  "theme": "skill",
  "power": 64,
  "combo": 2,
  "crit": false,
  "mode": "normal",
  "mode_label": "NORMAL"
}
```
