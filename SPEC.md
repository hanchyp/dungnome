# Dungnome: spesifikasi proyek

> **Tagline:** *Every floor is a realm you deploy.* Dungeon pixel art untuk belajar Gno: kamu menaklukkan tiap lantai dengan men-deploy realm milikmu sendiri, dan chain yang mengujinya.
>
> Submisi #1 untuk Gnome Tavern Hackathon (Gno.land). Deadline **18 Des 2026 01:00 UTC**; target submit **16 Des**.
> Dokumen ini adalah sumber kebenaran untuk pengerjaan. Tanda **[V]** = harus diverifikasi dengan kode/chain sebelum dipakai. Tanda **[A]** = asumsi.
> Terakhir diperbarui: 11 Des 2026 (kurikulum v2 + sprint, lihat §5C dan §8).

---

## 1. Ringkasan

| | |
|---|---|
| **Masalah** | Belajar Gno itu lambat: bahasanya baru, API sering berubah (`std` dipecah jadi `chain/*`, sintaks `cross(cur)`), tutorial pasif, dan tidak ada bukti skill yang bisa dicek. Pemilik bounty (ada ±11 bounty board di hackathon ini) tidak bisa memfilter reviewer yang benar-benar paham Gno. |
| **Solusi** | Dungeon on-chain. Tiap lantai mengajarkan satu konsep dan mendefinisikan sebuah interface. Pemain men-deploy realm yang mengimplementasikannya, lalu memanggil `Submit`. Realm Dungnome memanggil kode pemain dengan input yang tidak bisa ditebak, memeriksa hasilnya, lalu memberi XP, level, dan badge pixel. |
| **Kenapa Web3/Gno** | Kredensialnya adalah *bukti deploy itu sendiri*: hanya chain yang bisa menjamin "alamat X men-deploy kode yang lolos uji ini". Gno bisa memanggil interface Go pada objek milik realm lain, dan source pemain tersimpan dan terbaca on-chain. Kredensialnya bisa di-import realm lain dengan satu baris. |
| **Target pengguna** | Developer yang onboarding ke Gno: peserta hackathon berikutnya, calon kontributor GovDAO, dev Go/Solidity yang penasaran. Sekunder: pemilik bounty/DAO yang butuh filter skill. |
| **Pembeda** | Tidak ada submisi serupa di 41 build per 28 Nov. Padanan di EVM: Ethernaut/CryptoZombies, yang versi Gno-nya belum ada. Playground/gno-by-example tidak memverifikasi deploy dan tidak memberi kredensial. |
| **Yang sudah ada on-chain** (cek 28 Nov, 467 realm mainnet) | `r/moul/x/daily/quizstreak/v0`: kuis pilihan ganda dengan streak (belum ada pemain). `r/samcrew/memba_quest_attestation_v1`: catatan quest/XP dari voucher yang ditandatangani off-chain (2 completion). Tantangan GopherCon 2024 (`r/challenges/...`) pernah ada di testnet lama, tapi tidak ada di mainnet/onyx sekarang. **Belum ada yang menguji realm hasil deploy pemain secara on-chain.** |

---

## 2. Gameplay

### 2.1 Loop inti

```
Masuk dungeon (gnoweb) ─► baca lantai N (cerita + materi + interface)
        ▲                                    │
        │                                    ▼
  lantai N+1 terbuka              tulis realm kecil, `gno test`
        ▲                                    │
        │                                    ▼
 XP, level, badge, Hall of Fame ◄── deploy ─► panggil Submit dari realm-mu
                                             (chain menguji kodemu)
```

### 2.2 Elemen game

| Elemen | Aturan | Implementasi |
|---|---|---|
| **Hero** | Dibuat otomatis saat pertama kali Submit sukses. Nama hero = alamat atau nama `r/sys/users` (nanti) | `heroes avl.Tree` (address string → *Hero) |
| **Lantai (Floor)** | Berurutan; lantai N+1 terkunci sampai N selesai | `floors []*Floor` (hardcode per versi realm) |
| **XP** | F1 100, F2 150, F3 250, F4 200 (+ stretch) | field `Hero.XP` |
| **Level** | Lv1 0 XP, Lv2 100, Lv3 250, Lv4 500, Lv5 700 | fungsi murni `levelFor(xp)` |
| **First Blood** | Orang pertama yang menyelesaikan suatu lantai mendapat +50 XP dan namanya tercatat permanen | `Floor.FirstBlood` |
| **Kelas** (stretch) | Ditentukan jalur lantai: Realmsmith (state), Render Bard (render), Cross Knight (interrealm), Coin Warden (banker) | dihitung dari lantai yang selesai |
| **Badge** | Sprite pixel per lantai, digambar realm sebagai SVG | package `pixel` |
| **Hall of Fame** | Leaderboard XP + daftar first blood | `ranking` (diurutkan saat render, maks 50) |
| **Anti-curang** | Input uji diturunkan dari `sha256(height ‖ alamat ‖ floorID)`; hardcode jawaban gagal | helper `seed()` |

### 2.3 Daftar lantai

> **Diperbarui 11 Des:** kurikulum lengkap v2 (Babak I–III + ruang MCP) ada di **§5C**. Tabel di bawah tetap berlaku untuk checker F1–F4.

> Konten lantai = materi belajar. Tiap lantai: cerita singkat, konsep, interface, contoh kerangka kode, petunjuk, dan "kesalahan umum".

| # | Nama | Konsep | Interface (structural, pemain tidak wajib import) | Uji oleh checker |
|---|---|---|---|---|
| **F1** | The Greeting Hall | Deploy realm, crossing function, memanggil realm lain | `type Greeter interface { Greet(name string) string }` | Untuk 5 nama dari seed: `Greet(n) == "Hello, " + n + "!"` |
| **F2** | The Render Shrine | Konvensi `Render`, Markdown gnoweb, membangun string | `type Shrine interface { Page(title string, items []string) string }` | Untuk judul + 1–5 item dari seed: baris pertama output = `# ` + title, lalu tiap item muncul sebagai baris `- ` + item, berurutan |
| **F3** | The AVL Vault | State persisten dengan `avl.Tree`, urutan key, pointer receiver | `type Vault interface { Set(k string, v int); Get(k string) (int, bool); Size() int; Keys(offset, limit int) []string }` | Masukkan 20 pasangan dari seed (termasuk overwrite), cek Get/Size, dan cek `Keys` terurut leksikografis + paginasi |
| **F4** | The Herald's Bridge | Import realm lain, memanggil fungsi publiknya, readonly taint | `type Herald interface { Announce(msg string) string }` | `Announce(m)` harus mengembalikan `dungnome.Seal(m)`, fungsi publik non-crossing di realm Dungnome yang harus di-import dan dipanggil pemain |
| F5 (stretch) | The Toll Gate | `chain/banker`, `OriginSend`, guard `IsUserCall` | **[V]** desain menunggu spike banker | – |
| Boss (stretch) | The Lich's Ledger | Gabungan: mini vault yang aman dari serangan | **[V]** | Checker mencoba "serangan" (withdraw orang lain, double claim) |

**Catatan F3:** metode `Set` milik pemain dijalankan di bawah authority realm pemain (*borrow rule #1*: fungsi yang dideklarasikan di `/r/X` berjalan dengan storage-context `/r/X`), sehingga state yang diubah adalah state milik realm pemain sendiri. Realm Dungnome tidak bisa diubah oleh kode pemain (*readonly taint*).

---

## 3. Arsitektur

### 3.1 Paket

| Path (ganti `<ns>` dengan namespace kita, mis. `g1abc…` atau nama terdaftar) | Jenis | Isi |
|---|---|---|
| `gno.land/p/<ns>/pixel` | pure package | Sprite (grid string + palet) → SVG `<rect>` → data URI base64. **Reusable** oleh proyek lain |
| `gno.land/r/<ns>/dungnome` | realm | State game, `Submit`, read API, `Render`, definisi lantai + checker |
| `gno.land/r/<ns>/guildgate` | realm contoh | Konsumen kredensial: hanya hero Lv ≥ 2 yang boleh mendaftar sebagai reviewer. Menunjukkan composability |
| `examples/solutions/f1…f4` | realm milik pemain (referensi) | Solusi referensi; dideploy dengan wallet uji |

Kenapa definisi lantai ada di dalam realm, bukan registry dinamis: package Gno **immutable** setelah deploy. Menambah lantai = versi baru (`/v2`), atau (stretch) realm "floor pack" yang didaftarkan admin. Registry dinamis membuka risiko *impl-substitution* (Class 3 di skill keamanan), jadi tidak masuk MVP.

### 3.2 Alur `Submit` (inti teknis)

Kode pemain (di-deploy di `gno.land/r/g1pemain…/f1`):

```go
package f1

import "gno.land/r/<ns>/dungnome"

type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

// Dipanggil pemain lewat MsgCall (gnokey maketx call / gnoweb / Adena).
func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f1", greeter{})
}
```

Realm Dungnome (sketsa, **[V]** semua API dicek dengan `gno test` sebelum final):

```go
func Submit(cur realm, floorID string, solution any) string {
	caller := cur.Previous()               // realm pemain yang memanggil kita
	if !caller.IsCode() {                  // wajib dari realm, bukan langsung dari wallet
		panic("submit from your own deployed realm")
	}
	owner := ownerFromPkgPath(caller.PkgPath()) // "gno.land/r/g1xxx/..." → g1xxx
	if owner == "" || owner != unsafe.OriginCaller().String() {
		panic("realm must live in your own namespace and be submitted by you")
	}
	f := mustFloor(floorID)
	h := heroOf(owner)                     // buat baru kalau belum ada
	if !h.unlocked(f) { panic("floor locked") }
	if h.cleared(f) { return "already cleared" }

	ok, why := f.check(solution, seed(owner, f.ID)) // memanggil kode pemain
	if !ok { panic("trial failed: " + why) }        // panic → tx gagal, tidak ada state berubah

	h.clear(f)                              // ubah state SETELAH semua pengecekan
	chain.Emit("FloorCleared", "hero", owner, "floor", f.ID)
	return "cleared " + f.ID
}
```

Keputusan keamanan:
- **Identitas dari namespace, bukan argumen.** Tidak ada parameter `addr` (mencegah *designation forgery*, Class 2). Path `gno.land/r/<g1addr>/…` hanya bisa di-deploy oleh pemilik alamat itu **[V]**.
- **Pemilik namespace harus = penandatangan tx**, supaya orang lain tidak bisa "menumpang" memanggil `Submit` di realm orang lain.
- **Tidak meneruskan `cur`** ke kode pemain (mencegah *cur-disclosure*, Class 1a). Kode pemain hanya menerima string/int.
- **Tidak menyimpan objek solusi** pemain di state kita, cukup hasil pengecekan.
- **Panic saat gagal**: seluruh tx di-revert, tidak ada state setengah jadi.
- **Gas** ditanggung pemain; checker dibatasi (≤ 20 iterasi, string pendek) supaya biaya kecil.
- **Kode pemain yang jahat** (panic, loop panjang, memanggil balik `Submit`) hanya merugikan tx miliknya sendiri. Tetap diuji di filetest.

### 3.3 State

```go
var (
	owner      address        // admin (p/nt/ownable/v0)
	floors     []*Floor       // F1..F4, urut
	heroes     *avl.Tree      // address string → *Hero
	totalClear int
)

type Floor struct {
	ID, Title, Concept, Lore string
	XP         int
	FirstBlood string          // address, "" kalau belum ada
	Clears     int
	check      func(sol any, seed []byte) (bool, string)
}

type Hero struct {
	Addr      string
	XP        int
	Cleared   *avl.Tree        // floorID → int64 (block height saat clear)
	FirstSeen int64
}
```

### 3.4 API publik

| Fungsi | Crossing? | Siapa | Kegunaan |
|---|---|---|---|
| `Submit(cur realm, floorID string, solution any) string` | ✅ | realm pemain | Menguji dan mencatat kelulusan |
| `Seal(msg string) string` | ❌ | siapa saja | Fungsi bantu untuk F4: 12 karakter pertama hex `sha256(salt ‖ msg)`, dengan `salt` = variabel internal yang diisi saat `init()`. Pemain harus meng-import dan memanggilnya, bukan menyalin rumusnya |
| `Cleared(addr address, floorID string) bool` | ❌ | realm lain | Kredensial |
| `Level(addr address) int` / `XP(addr address) int` | ❌ | realm lain | Gating |
| `Render(path string) string` | ❌ | gnoweb | UI |
| `SetPaused(cur realm, p bool)` | ✅ | admin | Rem darurat |

### 3.5 Rute `Render`

Routing dengan `switch` sederhana di `Render` (bukan `mux`: hanya 5 rute, dan tidak perlu menyimpan fungsi callback di state realm). Semua teks dari URL disanitasi dengan `gno.land/p/nt/markdown/sanitize/v0`.

| URL gnoweb | Isi |
|---|---|
| `/r/<ns>/dungnome` | Gerbang dungeon: banner pixel, cerita singkat, peta lantai (terkunci/terbuka), statistik global, tombol "Mulai di Lantai 1" |
| `/r/<ns>/dungnome:floor/f1` | Halaman lantai: lore, konsep, interface, kerangka kode siap salin, langkah deploy (gnokey & gnomcp), daftar 10 penakluk terbaru, first blood |
| `/r/<ns>/dungnome:hero/<addr>` | Kartu hero: sprite sesuai level, XP bar, badge yang didapat, tanggal tiap clear (link ke tx), link "share" |
| `/r/<ns>/dungnome:hall` | Hall of Fame: top 50 XP + first blood per lantai |
| `/r/<ns>/dungnome:help` | Cara mulai dari nol: install gnokey/Adena, faucet, deploy pertama, troubleshooting |

---

## 4. Desain visual (pixel art)

| Aspek | Pedoman |
|---|---|
| **Mood** | Dungeon gelap tapi ramah: batu, obor, lumut, gnome kecil sebagai maskot hero |
| **Palet** | 16 warna. Dasar gelap (`#1a1c2c`, `#333c57`, `#566c86`), aksen hangat (`#ef7d57`, `#ffcd75`), hijau lumut (`#38b764`), biru (`#41a6f6`). Mulai dari palet CC0 ala "Sweetie 16" lalu sesuaikan |
| **Sprite** | Hero 16×16 (5 varian sesuai level), badge lantai 16×16, ikon kunci/gembok 8×8, tile peta 8×8 |
| **Font (frontend)** | `Press Start 2P` (Google Fonts) untuk judul, font mono yang mudah dibaca untuk kode |
| **Teknik on-chain** | Sprite disimpan sebagai `[]string` (1 karakter = 1 indeks palet) → `pixel.SVG(sprite, palette, scale)` menghasilkan `<svg>` dengan `<rect>` per run horizontal (gabungkan pixel bersebelahan agar SVG kecil) + `shape-rendering="crispEdges"` → `pixel.DataURI()` = `data:image/svg+xml;base64,…` (pakai `encoding/base64`) → `![hero](data:…)` di Markdown |
| **Batasan gnoweb** | Raw HTML dibuang; gambar hanya tampil dari origin gnoweb, `data:` URI, atau host di allowlist CSP. Gunakan `<gno-columns>` untuk tata letak dan alert Markdown untuk kotak lore. **[V]** ukuran maksimum output Render/gas query untuk SVG |
| **Aset** | Semua sprite dibuat sendiri (Aseprite/Piskel/LibreSprite) atau CC0 dengan atribusi di README. Jangan memakai aset atau gaya yang meniru game terkenal, dan jangan meniru logo Gno.land |

---

## 5. Frontend web (wajib, keputusan 28 Nov)

**Dua lapisan, satu sumber data.** Realm adalah satu-satunya sumber data dan logika. gnoweb (`Render()`) harus berfungsi penuh sebagai cadangan dan bukti fitur khas Gno. Web Next.js adalah "wajah" aplikasi untuk user appeal & demo.

**Aturan keras:** frontend **tidak punya database, server, atau logika game sendiri**. Ia hanya membaca state realm dan mengirim transaksi lewat wallet. Kalau web mati, semua tetap bisa dipakai lewat gnoweb.

| Aspek | Pilihan |
|---|---|
| Framework | **Next.js** (App Router) + **TypeScript** + **React** |
| Styling | **Tailwind CSS**, font `Press Start 2P` (Google Fonts), `image-rendering: pixelated`, palet yang sama dengan §4 |
| Baca chain | `@gnolang/gno-js-client` / `@gnolang/tm2-js-client` → `vm/qrender` (halaman) dan `vm/qeval` (`Level`, `XP`, `Cleared`) **[V]** nama paket & method |
| Tulis chain | **Adena wallet** (extension): connect, ambil alamat, kirim `MsgCall` **[V]** API Adena (`window.adena`) |
| Sprite | SVG dari realm (sama dengan gnoweb) + sprite PNG/SVG statis untuk animasi |
| Hosting | **Vercel** (gratis), ditautkan dari README & deskripsi DoraHacks |
| Konfigurasi | `NEXT_PUBLIC_RPC_URL`, `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_REALM_PATH`, agar mudah pindah testnet/mainnet |

**Tiga layar MVP:**

| Layar | Isi | Data dari realm |
|---|---|---|
| **Peta Dungeon** (`/`) | Peta lantai bergaya pixel, status terbuka/terkunci per hero yang connect, statistik global, tombol Connect Adena | `Render("")` / `qeval` statistik |
| **Lantai** (`/floor/[id]`) | Lore, interface, kerangka kode (tombol salin), langkah deploy (gnokey/gnomcp), tombol "Submit" yang memanggil fungsi `Submit` di realm pemain lewat Adena, daftar penakluk | `Render("floor/<id>")` |
| **Kartu Hero** (`/hero/[addr]`) | Sprite sesuai level, XP bar beranimasi, badge, link share | `qeval Level/XP/Cleared` + sprite |

**Stretch:** editor kode di browser → "Deploy with Adena" (`MsgAddPackage`) → Submit, jadi onboarding tanpa CLI sama sekali. **[V]** Adena mendukung `MsgAddPackage`.

**Spike frontend (sebelum 5 Des):** F-1 baca `qrender`/`qeval` onyx dari browser (CORS RPC) **[V]**; F-2 Adena connect + `MsgCall` ke realm di onyx **[V]**.

---

## 5B. Versi game (keputusan 5 Des)

> Menggantikan "tiga layar MVP" di §5. Aturan keras §5 tetap berlaku: web tanpa database/server/logika game sendiri; realm satu-satunya sumber kebenaran untuk progres; gnoweb tetap berfungsi penuh.

**Konsep:** setiap lantai adalah satu ruangan pixel art top-down (±16×12 tile). Pemain menggerakkan gnome-nya (WASD/panah, D-pad virtual di HP), lalu berinteraksi (`E`) dengan objek ruangan. Ada tombol "Skip to quest" untuk yang ingin langsung ke materi.

| Objek | Fungsi |
|---|---|
| Gnome penjaga (NPC) | Dialog RPG (teks mengetik): lore + quest; menyampaikan hasil Submit (gagal → pesan error chain dibuat ramah) |
| Prasasti | Pelajaran bab mini (4–6 halaman) |
| NPC kuis | 3 soal pilihan ganda + penjelasan; lulus kuis membuka altar (off-chain, tanpa XP) |
| Altar | Deteksi realm pemain (`vm/qpaths` di `gno.land/r/<alamat>/`), perintah deploy berisi alamat pemain, tombol Submit via Adena |
| Tangga | Terkunci sampai lantai lulus (status dari chain) |
| Rak buku (opsional) | Link pendalaman ke docs.gno.land dan realm contoh |

**Bab mini per lantai (±10–15 menit):** cerita → pelajaran (konsep, contoh kode beranotasi, *Go vs Gno*, jebakan umum) → uji pemahaman (3 soal) → quest (deploy + Submit, diuji chain) → pendalaman (opsional).

**Kurikulum (bertahap, bisa diperluas setelah hackathon):**

| # | Lantai | Konsep | Status |
|---|---|---|---|
| F1 | The Greeting Hall | Package, realm, namespace, deploy, crossing function | realm ✅ |
| F2 | The Render Shrine | `Render`, Markdown gnoweb, routing path | realm ✅ |
| F3 | The AVL Vault | State persisten, `avl.Tree`, pointer, paginasi | realm ✅ |
| F4 | The Herald's Bridge | Import realm, fungsi publik, composability | realm ✅ |
| F5 | The Warden's Gate | Interrealm & keamanan: `cur.Previous()`, cek pemanggil, jangan percaya argumen alamat | baru **[V]** desain checker |
| F6 | The Toll Bridge | `banker`, `OriginSend`, `IsUserCall` | baru **[V]** spike banker |
| Boss | The Lich's Ledger | Gabungan; vault mini yang tahan serangan | stretch |

**Pembagian konten:**
- *On-chain (realm):* daftar lantai, interface, kerangka kode, checker, XP/level/badge, ringkasan untuk gnoweb. Web membaca lewat read API JSON (`FloorsJSON()`, `HeroJSON(addr)`, `HallJSON()`) **[V]**; menambah API ini = redeploy ke path baru (data uji 5 Des hilang, tidak masalah).
- *Web (MDX di repo):* halaman pelajaran, kuis, dialog NPC. Murah direvisi; menambah materi tidak perlu menyentuh chain.

**Extensibility:** materi baru = file MDX baru; lantai baru = ruangan baru + checker di versi realm berikutnya (pola "floor pack", §15).

**Teknis:** Canvas 2D buatan sendiri (gerak per tile, tabrakan sederhana, animasi 2–4 frame; ±300–500 baris) + overlay React/Tailwind untuk dialog/pop-up/HUD. Tanpa Phaser. Aset buatan sendiri (sprite string seperti di realm) atau CC0; tidak meniru game terkenal. Stretch: editor + "Deploy with Adena" (`MsgAddPackage`) di altar **[V]** Adena mendukung `MsgAddPackage`.

**Gnrow:** ditunda/dibatalkan (5 Des) agar fokus penuh ke satu submisi.

---

## 5C. Kurikulum v2: belajar build di Gno (keputusan 11 Des)

> Menggantikan daftar lantai di §2.3 dan kurikulum di §5B. Alasan: 4 lantai terlalu tipis untuk produk "belajar Gno", dan lantai coding dari nol terlalu lama (±15 menit). Fokus baru: **belajar build di Gno**, dari menyiapkan perkakas sampai membangun dengan AI agent.

### 5C.1 Kurikulum

| Babak | Lantai | Materi | Cara lulus | XP |
|---|---|---|---|---|
| **I. The Workshop** (perkakas builder, tanpa coding) | O1 Wanderer's Camp | chain, akun, key, tx, gas; game wallet vs Adena | quiz web + `Enter()` (tx pertama) | 50 |
| | O2 Lookout Tower | gnoweb, path realm, `p/` vs `r/`, membaca source | quiz + kirim **kata rune milikmu** yang tampil di `dungnome:rune/<alamatmu>` | 50 |
| | O3 Ledger Stone | explorer, block, fee, testnet vs mainnet | quiz + kirim **nomor block** tx `Enter()`-mu | 50 |
| | O4 The Forge | toolchain lokal: `gno test`, `gnodev`, `gnokey` | quiz + jalankan snippet berisi angka milikmu, kirim hasilnya | 50 |
| **II. Inner Halls** (coding singkat) | F1–F4 | deploy & crossing, Render, `avl`, import realm (checker v1) | isi TODO → deploy → `Submit` | 100 |
| **III. The Deep** (keamanan & token) | F5 Warden's Gate | pemanggil = `cur.Previous()`, bukan penandatangan tx / argumen | perbaiki bug | 150 |
| | F6 Coin Mint | token GRC20 dengan `gno.land/p/nt/grc20/v0` | isi TODO | 150 |
| | F7 Keeper's Seal | kontrol akses: hanya pemilik yang boleh mengubah | perbaiki bug | 150 |
| **Ruang rahasia** (opsional) | ✨ Familiar's Den | build dengan AI lewat MCP (gnomcp): key agent sendiri, session & batas belanja, jangan beri seed phrase ke agent | handshake on-chain (§5C.4) | bonus 100 + hewan peliharaan di kartu hero |
| *Stretch* | F8 Toll Bridge, Boss Lich's Ledger | `banker`/`OriginSend`; vault tahan serangan | coding | – |

**F6 diganti** dari rencana awal "Event Bell": `chain.Emit` hanya tercatat di hasil ABCI untuk indexer off-chain, sehingga checker on-chain **tidak bisa** memverifikasinya. Event tetap diajarkan di bab F6 sebagai materi (GRC20 memancarkan event `NewToken`/`Transfer`).

Level baru (total wajib 1.050 XP): Lv1 0 · Lv2 150 · Lv3 400 · Lv4 700 · Lv5 1.000 **[A]**, disetel ulang saat Sprint 1.

### 5C.2 Format coding singkat
- Editor berisi realm lengkap; pemain hanya mengisi **1–5 baris `// TODO`** di konsep yang diajarkan. Babak III memakai format **perbaiki bug** (realm rentan diberikan, pemain memperbaiki 1–2 baris).
- Tombol **Hint** bertahap dan mode **Full editor**. Target ±5 menit per lantai.
- On-chain tetap nyata: realm pemain di-deploy, lalu `Submit` diuji checker.

### 5C.3 Lantai quiz: quiz web + bukti on-chain per pemain
Kunci jawaban pilihan ganda tidak disimpan on-chain (terbaca publik; hash pun bisa ditebak, 4⁵ = 1024). Jadi:
1. **Quiz di web**: pilihan ganda + penjelasan, boleh diulang, lulus membuka altar. Off-chain, tanpa XP.
2. **Bukti on-chain**: satu jawaban yang **berbeda untuk tiap pemain** dan hanya bisa ditemukan dengan memakai alatnya, dikirim lewat `Answer(cur, floorID, answer)` langsung dari wallet (`cur.Previous().IsUserCall()`); identitas dari pemanggil tx, bukan dari argumen.

### 5C.4 Ruang MCP: handshake familiar
1. Pemain memasang gnomcp (`go install github.com/gnoverse/gno-mcp/cmd/gnomcp@latest`, modul publik, v0.13.1 per 11 Des), membuat key agent, lalu menyuruh agent memanggil `BindFamiliar(<alamat hero>)` dengan key agent (MsgCall).
2. Di game, hero menekan **Accept familiar** → `AcceptFamiliar(<alamat agent>)` dari wallet hero. Hanya berhasil kalau agent itu memang sudah mengikat diri ke hero ini, jadi dua kunci berbeda ikut menandatangani.

### 5C.5 Arsitektur realm v2: floor pack
- **Core** `r/<ns>/dungnome/v2`: hero, XP, level, badge, Hall, `Enter`/`Answer` (checker quiz generik), familiar, registry lantai, read API, `Render`.
- **`p/<ns>/dungnome/floorkit`**: kontrak bersama. `Trial` (`Info()` + `Run(cur, hero, solution)`), struct `Info` (judul, babak, urutan, XP, format, lore, lesson, interface, starter dengan placeholder `{{CORE}}`, hint, badge), `BadgePalette`, dan `Seed`. Tipe ada di `/p/` karena realm tidak boleh membuat struct milik realm lain, sedangkan struct dari `/p/` boleh dibuat siapa saja. Id lantai harus sama dengan path pack (`…/floors/<id>` atau `…/floors/<id>/v2` untuk perbaikan checker; statistik dipertahankan).
- Biaya gas di gnodev: `Enter` ±8 jt, `Answer` ±10–11 jt.
- **Floor pack** `r/<ns>/dungnome/floors/<id>`: satu realm per lantai coding, mengimplementasikan
  ```go
  type Trial interface {
      Run(cur realm, hero string, solution any) string // "" = lulus
  }
  ```
  dan mendaftar sendiri di `init(cur realm)` lewat `core.RegisterFloor(cross(cur), id, trial{})`. Otoritas dari path: hanya realm di bawah `…/floors/` (namespace kita) yang boleh mendaftar, jadi tidak perlu kunci admin. Lantai baru = deploy satu pack; core dan progres pemain tidak tersentuh.
- `Run` adalah crossing method: core memanggil `f.trial.Run(cross(cur), …)`, sehingga checker punya `cur` sendiri untuk cross ke method crossing milik pemain (F5).
- **Kasus gagal diuji lewat nilai `error`, bukan panic**: panic yang melewati batas realm membatalkan seluruh tx dan tidak bisa di-`recover`, jadi interface lantai yang menguji kasus "harus ditolak" mengembalikan `error`.
- Redeploy ke v2 menghapus progres testnet v1 (diterima; ini redeploy core terakhir).

### 5C.6 Web
- Mode quiz di tampilan quest (soal → penjelasan → "Seal your answer", ditandatangani game wallet).
- Editor TODO + hint + Full editor.
- Peta menara per babak (11+ lantai), pilih lantai yang sudah terbuka.
- Babak I berlatar luar ruangan (perkemahan, menara pengintai), Babak III lebih gelap; tile yang ada dipakai ulang.
- UI Accept familiar + hewan peliharaan di kartu hero.

### 5C.7 Acuan HackQuest (keputusan 11 Des)

Pengguna menetapkan HackQuest sebagai acuan produk; jadwal tidak lagi jadi pertimbangan utama. Riset (11 Des): di HackQuest, materi, quiz, guided project, maskot, daily quest, dan streak semuanya off-chain; yang on-chain hanya **sertifikat SBT per track**, diterbitkan setelah track + "developer quest" selesai. Verifikasi kelulusan lewat server mereka. Dungnome lebih kuat di bagian ini karena chain yang menguji kode pemain.

| HackQuest | Dungnome |
|---|---|
| Learning Track | **Gno Builder Track** = menara 3 babak |
| Course | Babak (Workshop, Inner Halls, The Deep) |
| Unit → Lesson interaktif | Tiap lantai = **3–6 lesson pendek**, tiap lesson diakhiri **satu soal cek**; progres lesson disimpan di browser; kelulusan lantai tetap on-chain |
| Guided Project | **Proyek akhir per babak**: Babak II realm Guestbook, Babak III Boss (vault tahan serangan). Langkah dipandu di web, hasil akhir diuji floor pack |
| Electives | **Ruang samping** yang tidak menghalangi menara (floor pack). Familiar's Den (MCP) jadi elective pertama |
| Developer Quest + SBT | **Sertifikat soulbound grc721** per babak (lulus semua lantai babak itu + proyek akhirnya) + sertifikat **Gno Builder** (ketiga babak). Diklaim dengan `ClaimCertificate(act)`; realm tidak menyediakan fungsi transfer. SVG pixel on-chain. Tidak memakai label "co-issued with gno.land" (bukan pihak resmi). Badge per lantai tetap catatan di state |
| Learn tab / dashboard | Peta menara di web = dashboard track: progres % per babak, lesson berikutnya, klaim sertifikat |
| Maskot Quack | Gnome hero (level on-chain) + familiar |
| Daily quest, streak, koin | **Off-chain** di web (localStorage), tanpa gas, hanya untuk motivasi |
| Rekomendasi sesuai level | Setelah `Enter`, pemain memilih jalur. **Babak II boleh dibuka langsung setelah O1**; sertifikat Workshop dan Gno Builder hanya kalau Babak I juga selesai. Aturan buka-kunci: lantai pertama Babak II butuh O1; selebihnya butuh lantai sebelumnya |

**Web tetap game (keputusan 11 Des).** Pemain tetap berjalan sebagai gnome di ruangan pixel art; unsur HackQuest ada *di dalam* game, bukan menggantikannya:
- tiap lantai = satu ruangan; mendekati NPC/objek membuka **panel quest**: lesson pendek per halaman (dialog NPC) + soal cek, lalu editor (isi-TODO / perbaiki bug / langkah proyek) dan Deploy & Submit;
- P2 = ruang perpustakaan dengan buku tamu; P3 = **pertarungan boss** dengan Lich, tiap langkah yang lulus terlihat;
- sertifikat = **altar** di ujung babak (Claim → animasi, gambar dari chain);
- dashboard track = layar **Journal** (quest log RPG) yang dibuka dengan tombol, bukan halaman utama;
- daily quest + streak = **Quest board** + api unggun di camp (off-chain);
- familiar = burung hantu yang ikut berjalan; sprite gnome mengikuti level dari chain.

**[V]** sebelum dibangun: API `gno.land/p/nt/grc721` v1.8.0, dan apakah Adena menampilkan grc721 di onyx (kalau tidak, sertifikat tetap tampil di gnoweb dan web).

---

## 6. Struktur repo

```
Dungnome/
├── SPEC.md                  ← dokumen ini
├── CLAUDE.md                ← aturan kerja untuk Claude di proyek ini
├── README.md                ← (dibuat hari 13) untuk juri & pengguna
├── gnowork.toml             ← penanda workspace (agar import /p/ lokal resolve)
├── p/pixel/
│   ├── gnomod.toml          ← module = "gno.land/p/<ns>/pixel"
│   ├── pixel.gno            ← Sprite, Palette, SVG(), DataURI()
│   ├── sprites.gno          ← (opsional) sprite umum
│   └── pixel_test.gno
├── r/dungnome/
│   ├── gnomod.toml          ← module = "gno.land/r/<ns>/dungnome"
│   ├── dungnome.gno         ← state, Submit, read API, admin
│   ├── floors.gno           ← definisi F1–F4 + checker
│   ├── seed.gno             ← seed sha256 + generator input
│   ├── render.gno           ← routing mux + halaman
│   ├── art.gno              ← sprite hero/badge/peta
│   ├── dungnome_test.gno
│   └── filetests/           ← skenario: curang, EOA langsung, namespace orang lain, panic solver
├── r/guildgate/             ← contoh konsumen kredensial
├── examples/solutions/f1 … f4/
├── web/                     ← Next.js + TS + Tailwind + Adena (§5); tanpa database
├── scripts/
│   ├── deploy.ps1           ← deploy semua paket ke onyx-1 / gnodev
│   └── demo.ps1             ← skenario demo otomatis
└── docs/ (architecture.md, security.md, floors/*.md)
```

---

## 7. Spike teknis (wajib sebelum membangun, target 29–30 Nov)

| # | Pertanyaan | Cara uji | Jika gagal |
|---|---|---|---|
| S1 | Realm A bisa menerima `any` berisi objek bertipe milik realm B dan memanggil metodenya lewat type assertion ke interface | `gno test` dengan 2 realm lokal + `testing.SetRealm(testing.NewCodeRealm(...))`, lalu gnodev | Alternatif: pemain mengirim hasil komputasi, bukan objek. Lemah; pertimbangkan pindah ide |
| S2 | `cur.Previous().PkgPath()` di `Submit` = path realm pemain, dan `unsafe.OriginCaller()` = penandatangan | Uji di gnodev dengan 2 key | Cari cara lain mengikat realm ↔ pemilik |
| S3 | Hanya pemilik alamat yang bisa men-deploy ke `gno.land/r/<g1addr>/…` | Coba deploy ke namespace alamat lain di gnodev/onyx (harus ditolak) | Wajibkan registrasi nama via `r/sys/users` |
| S4 | SVG data URI tampil di gnoweb onyx; batas ukuran wajar | Deploy realm kecil berisi sprite 16×16 | Kurangi ukuran sprite / gunakan lebih sedikit `<rect>` |
| S5 | Toolchain lokal = rilis chain | Build ulang `gno` dari tag **v1.8.0** (commit `fc79041f4`, sama dengan onyx), jalankan `gno lint` + `gno test` | Wajib; di chain *inert*, simulasi tidak type-check dan paket bisa parkir selamanya |

### 7.1 Hasil spike (28 Nov 2026), semua ✅

Kode spike: `spike/` (sekali pakai; versi final ditulis ulang). Semua tes dijalankan dengan toolchain **v1.8.0** (= onyx `build_version v1.8.0-rc.1`, commit `fc79041f4`).

| # | Hasil | Bukti |
|---|---|---|
| S1 | ✅ Realm Dungnome bisa menerima objek milik realm pemain lewat `any`, type-assert ke interface, dan memanggil metodenya. Solver hardcode ditolak. Metode pointer pemain mengubah **state milik realm pemain** (storage diff `r/<pemain>/f3:+232b`), bukan state Dungnome | `filetests/f1_ok`, `f1_wrong`, `f3_vault` |
| S2 | ✅ Di dalam `Submit`, `cur.Previous().PkgPath()` = path realm pemain dan `IsCode()` = true. `unsafe.OriginCaller()` = penandatangan. Namespace ≠ penandatangan → ditolak; panggilan langsung dari EOA → ditolak | `impersonate`, `TestDirectEOARejected` |
| S3 | ✅ Dikonfirmasi live di onyx: `r/sys/names.IsEnabled()=true`, `IsPaused()=false`. `IsAuthorizedAddressForNamespace(A, A)=true`, `(A, B)=false`, `(A, "spike")=false`. Aturan di `verifier.gno`: namespace alamat hanya untuk alamat itu sendiri, selain itu harus nama terdaftar milik pemanggil | query `vm/qeval` ke onyx |
| S4 | ✅ Sprite 16×16 → SVG run-length (1,8 KB) → data URI base64 tampil tajam di gnoweb v1.8.0 (gnodev lokal) | `TestRenderHasSprite` + screenshot |
| S5 | ✅ Toolchain v1.8.0 terpasang (lihat §7.2) | `gno version: v1.8.0` |

Biaya: `Submit` ± **0,5 juta gas**; render 1 sprite ± 7 juta gas. Batas gas query default node v1.8.0 = **3 miliar** (`DefaultQueryMaxGas`), jadi aman. Di versi final, data URI sprite dihitung sekali dan disimpan sebagai string, bukan dihitung ulang tiap render.

### 7.2 Temuan tooling & gotcha (wajib dibaca sebelum coding)

1. **Tooling Gno di Windows native rusak untuk dependensi**: `gno mod download`/`gno test` menulis path paket dengan backslash (`bad pkg path "gno.land\\p\\nt\\..."`). **Semua `gno test`, `gno lint`, dan `gnodev` dijalankan lewat WSL** dengan skrip `../tools/gnowsl.sh`:
   ```powershell
   wsl -d Ubuntu-22.04 -- bash /mnt/d/Kuliah/lomba/GNOME/tools/gnowsl.sh /mnt/d/Kuliah/lomba/GNOME/Dungnome/<folder> deps
   ```
   ```powershell
   wsl -d Ubuntu-22.04 -- bash /mnt/d/Kuliah/lomba/GNOME/tools/gnowsl.sh /mnt/d/Kuliah/lomba/GNOME/Dungnome/<folder> test -v ./...
   ```
   ```powershell
   wsl -d Ubuntu-22.04 -- bash /mnt/d/Kuliah/lomba/GNOME/tools/gnowsl.sh /mnt/d/Kuliah/lomba/GNOME/Dungnome/<folder> dev
   ```
   (`dev` = gnodev + gnoweb di http://localhost:8888.) Binary: rilis v1.8.0 di WSL `~/.gno/bin`; `GNOROOT` diarahkan ke source v1.8.0 di `C:\Users\farha\gno-v1.8.0-rc.1`; cache dependensi onyx di WSL `~/.cache/gno/onyx`. Dari Git Bash, awali dengan `MSYS_NO_PATHCONV=1` agar path `/mnt/...` tidak diubah.
2. **Filetest yang memanggil crossing function**: `func main(cur realm)`, dan `// PKGPATH:` **harus di baris pertama** file.
3. **Jangan pakai `testing.SetOriginCaller` di filetest realm pemain**: fungsi itu juga mengganti realm aktif menjadi user realm, sehingga `cur.Previous()` di realm kita kehilangan path realm pemain. Penandatangan default filetest adalah `g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm`; pakai alamat itu sebagai namespace realm pemain di filetest.
4. Unit test realm: `testing.SetRealm(testing.NewUserRealm(addr))` langsung di fungsi tes (bukan helper) untuk mensimulasikan EOA.
5. Di v1.8.0, `uassert.PanicsWithMessage` / `AbortsWithMessage` / `NotPanics` butuh argumen `realm` kedua: tulis tes sebagai `func TestX(cur realm, t *testing.T)` lalu `uassert.PanicsWithMessage(t, cur, "msg", func() {...})`. Untuk callback `func()`, nilai `cur` diabaikan.

### 7.3 Spike v2 (11 Des 2026), semua ✅

Kode: `spike/v2/` (core + `floors/f5` + `floors/f6`, sekali pakai). `gno test` + `gno lint` v1.8.0: 2 unit test + 5 filetest lulus.

| # | Pertanyaan | Hasil | Bukti |
|---|---|---|---|
| S6 | Floor pack mendaftar sendiri di `init(cur realm)`, core menyimpan nilai `Trial` milik realm lain lalu memanggilnya dari `Submit` | ✅ `init(cur realm)` didukung (dipakai juga oleh `r/demo/defi/foo20`). Registrasi tersimpan saat deploy pack, lalu dibaca `Submit` di `main`. Realm di luar `…/floors/` ditolak. ✅ Lintas tx sungguhan di gnodev lokal (11 Des): pack terdaftar saat deploy; realm pemain di-deploy di tx terpisah; `SubmitF5` lulus, versi bug ditolak dengan pesannya, `SubmitF6` lulus, `Enter` lalu `Answer("o3", <block>)` lulus dan jawaban salah ditolak. Ulangi di onyx saat Sprint 2 | `a_f5_ok`, `d_register_outside` |
| S7 | `Enter`/`Answer` hanya dari wallet; jawaban per pemain tidak bisa disalin | ✅ dari realm ditolak; pemain lain yang belum `Enter` tidak bisa memakai jawaban hero | `e_enter_from_code`, `TestEnterAnswer` |
| S8 | Token GRC20 buatan pemain bisa dibaca checker | ✅ `grc20.NewToken(name, sym, dec, 0, cur)` di `init(cur)` realm pemain, checker membaca `GetSymbol`/`BalanceOf` | `c_f6_token` |
| S9 | Handshake familiar dua kunci | ✅ hero tidak bisa menerima agent yang belum mengikat; orang lain tidak bisa mengklaim agent milik hero | `TestFamiliarHandshake` |
| S10 | Checker cross ke method crossing pemain (interface dengan `cur realm`) dan mendeteksi bug penandatangan-vs-pemanggil | ✅ vault yang mencatat `unsafe.OriginCaller()` gagal dengan pesan yang menjelaskan; vault dengan `cur.Previous().Address()` lulus | `a_f5_ok`, `b_f5_origin_bug` |

Level (11 Des): 7 level, ambang `{0, 150, 400, 700, 1000, 1300, 1600}` XP: Apprentice, Delver, Rune Keeper, Warden, **Artificer** (sprite kacamata), Champion, **Tower Master** (mahkota + jubah). Babak I ≈200 XP, Babak II ≈650, Babak III ≈750, jadi level 7 = menara tamat (tanpa first blood). Web harus membaca `LevelNames`/`HeroSprites` dari `Art()`, bukan menganggap 5 level.

Gotcha (11 Des): `avl.Tree.Get(k)` di `p/nt/avl/v0` mengembalikan **satu nilai** (`any`, `nil` kalau tidak ada), bukan `(value, found)`.

Gotcha baru: di unit test, callback `uassert.AbortsWithMessage` ditulis `func() { … }` (memakai `cur` milik test). `func(cur realm)` membuat panggilan seolah berasal dari realm test, bukan dari user.

---

## 7B. Acceptance scenarios

> Format diadaptasi dari OpenSpec: tiap requirement memakai **SHALL/MUST** dan punya scenario **WHEN/THEN**. **Satu scenario = minimal satu tes** (unit test atau filetest); ID scenario dicantumkan di nama tes/komentar, mis. `// AC-SUB-3`.
> Notasi: *pemain* = realm di `gno.land/r/<addr>/…`; *A*, *B* = dua alamat berbeda.

### Requirement SUB: Submit hanya dari realm milik penandatangan
`Submit` SHALL menerima solusi hanya dari code realm yang berada di namespace alamat penandatangan transaksi, dan MUST tidak mengubah state apa pun bila ditolak.

| ID | WHEN | THEN |
|---|---|---|
| AC-SUB-1 | realm `r/A/f1` memanggil `Submit("f1", solusiBenar)` dalam tx yang ditandatangani A | sukses, mengembalikan `"cleared f1"`; `Cleared(A,"f1") == true` |
| AC-SUB-2 | `Submit` dipanggil langsung dari wallet (MsgCall EOA) | panic `"submit from your own deployed realm"` |
| AC-SUB-3 | realm `r/B/f1` memanggil `Submit` dalam tx yang ditandatangani A | panic memuat `"must be the signer"`; state tidak berubah |
| AC-SUB-4 | realm berada di namespace nama (`r/alice/f1`), bukan alamat | panic memuat `"namespace"` (MVP hanya mendukung namespace alamat) |
| AC-SUB-5 | `floorID` tidak dikenal | panic `"unknown floor <id>"` |
| AC-SUB-6 | `sol` tidak mengimplementasikan interface lantai | panic `"solution does not implement <Interface>"` |
| AC-SUB-7 | solusi salah pada salah satu input | panic diawali `"trial failed:"`; XP, Cleared, dan statistik lantai tidak berubah |
| AC-SUB-8 | metode solusi sendiri yang panic | transaksi gagal; state Dungnome tidak berubah |
| AC-SUB-9 | realm dalam keadaan paused | panic `"dungeon is closed"` |

### Requirement SEED: Input uji tidak bisa ditebak dengan hardcode
Input setiap trial SHALL diturunkan dari `sha256(chainHeight ‖ owner ‖ floorID)`, sehingga berbeda per pemain dan per blok.

| ID | WHEN | THEN |
|---|---|---|
| AC-SEED-1 | dua pemain berbeda submit di blok yang sama | input yang dihasilkan berbeda |
| AC-SEED-2 | pemain yang sama submit di dua blok berbeda | input berbeda |
| AC-SEED-3 | solusi mengembalikan jawaban tetap (hardcode) | ditolak (`"trial failed:"`) |

### Requirement FLOOR: Pemeriksaan tiap lantai
Setiap lantai SHALL memeriksa perilaku solusi sesuai §2.3.

| ID | WHEN | THEN |
|---|---|---|
| AC-F1-1 | `Greet(n)` mengembalikan `"Hello, " + n + "!"` untuk semua nama dari seed | lulus |
| AC-F1-2 | `Greet` salah huruf/tanda baca | `"trial failed: Greet(<n>) = <got>"` |
| AC-F2-1 | `Page(title, items)` baris 1 = `# title` dan tiap item muncul sebagai `- item` berurutan | lulus |
| AC-F2-2 | item hilang, urutan salah, atau judul tanpa `# ` | `"trial failed:"` |
| AC-F3-1 | Vault benar: Set (dengan overwrite), Get, Size, Keys terurut + paginasi `Keys(offset, limit)` | lulus |
| AC-F3-2 | `Keys` tidak terurut, atau Size menghitung overwrite dua kali | `"trial failed:"` |
| AC-F3-3 | Vault milik pemain dipakai | state yang berubah adalah state realm pemain (storage diff di realm pemain) |
| AC-F4-1 | `Announce(m) == dungnome.Seal(m)` untuk semua pesan dari seed | lulus |
| AC-F4-2 | `Announce` mengembalikan teks lain | `"trial failed:"` |

### Requirement PROG: Progres hero
Dungnome SHALL mencatat XP, level, dan urutan lantai, dan MUST tidak memberi XP dua kali untuk lantai yang sama.

| ID | WHEN | THEN |
|---|---|---|
| AC-PROG-1 | pemain baru lulus F1 | hero dibuat; XP = 100 (+50 jika first blood); level sesuai tabel §2.2 |
| AC-PROG-2 | pemain submit F2 sebelum lulus F1 | panic `"floor locked"` |
| AC-PROG-3 | pemain submit ulang lantai yang sudah lulus | mengembalikan `"already cleared"`; XP tidak bertambah |
| AC-PROG-4 | pemain pertama yang lulus suatu lantai | `Floor.FirstBlood` = alamatnya, +50 XP; pemain berikutnya tidak mendapat bonus |
| AC-PROG-5 | lantai dilulusi | event `FloorCleared` dengan atribut `hero`, `floor`, `xp` |

### Requirement READ: API baca untuk realm lain
`Cleared`, `Level`, dan `XP` SHALL bisa dipanggil realm lain tanpa transaksi khusus dan MUST mengembalikan nilai nol untuk alamat yang belum pernah bermain.

| ID | WHEN | THEN |
|---|---|---|
| AC-READ-1 | alamat belum pernah bermain | `Cleared=false`, `Level=1`, `XP=0` |
| AC-READ-2 | realm `guildgate` memanggil `dungnome.Level(addr)` | mendapat level terbaru |
| AC-READ-3 | `guildgate.Apply` oleh hero Lv1 | panic `"requires level 2"` |
| AC-READ-4 | `guildgate.Apply` oleh hero Lv ≥ 2 | terdaftar sebagai reviewer |

### Requirement API: Read API terstruktur untuk web
Getter SHALL mengembalikan struct baru (bukan objek tersimpan) supaya `vm/qeval_json` mengembalikan nilai inline, dan MUST tidak membocorkan slice state yang bisa diubah klien.

| ID | WHEN | THEN |
|---|---|---|
| AC-API-1 | `Floors()` | semua lantai berurutan, berisi lore/lesson/iface/starter (path realm ini terisi)/hint + badge data URI |
| AC-API-2 | `HeroCard(addr)` untuk alamat baru | `Exists=false`, Level 1, XP 0, `NextLevelXP=100`, sprite level 1 |
| AC-API-3 | `HeroCard(addr)` setelah lulus F1+F2 | XP, level, nama level, `Cleared` urut lantai, sprite sesuai level |
| AC-API-4 | `Hall(limit)` | urut XP menurun, `Rank` mulai 1; limit di luar 1..50 → 50 |
| AC-API-5 | `Floors()[i].Recent` diubah klien | state realm tidak berubah (salinan) |
| AC-API-6 | `Art()` | 5 sprite hero, nama & ambang level, badge per lantai, gembok |

### Requirement ADMIN: Kendali darurat
Hanya pemilik SHALL bisa pause/unpause; pause MUST tidak menghapus progres.

| ID | WHEN | THEN |
|---|---|---|
| AC-ADM-1 | bukan pemilik memanggil `SetPaused` | panic (ownable) |
| AC-ADM-2 | pemilik pause lalu unpause | progres semua hero tetap; Submit kembali berjalan |

### Requirement VIEW: Halaman gnoweb
`Render` SHALL menampilkan rute §3.5 dan MUST menyanitasi semua teks yang berasal dari pemain atau path.

| ID | WHEN | THEN |
|---|---|---|
| AC-VIEW-1 | `Render("")` | memuat judul, peta 4 lantai (status terbuka/terkunci), statistik global |
| AC-VIEW-2 | `Render("floor/f1")` | memuat lore, interface, kerangka kode, perintah deploy, penakluk terbaru |
| AC-VIEW-3 | `Render("hero/<addr>")` | sprite sesuai level, XP bar, badge yang didapat |
| AC-VIEW-4 | `Render("hero/<teks berbahaya markdown>")` | teks disanitasi; tidak ada link/gambar sisipan |
| AC-VIEW-5 | `Render("hall")` | top hero diurutkan XP menurun (maks 50) + first blood per lantai |
| AC-VIEW-6 | rute tidak dikenal | halaman 404 yang ramah, tidak panic |

### Requirement PIX: Package pixel
`p/pixel` SHALL mengubah sprite menjadi SVG deterministik dan data URI.

| ID | WHEN | THEN |
|---|---|---|
| AC-PIX-1 | sprite 16×16 dengan palet | SVG deterministik (golden test), `shape-rendering="crispEdges"`, piksel bersebelahan sewarna digabung |
| AC-PIX-2 | karakter tidak ada di palet | pixel transparan (tidak ada `<rect>`) |
| AC-PIX-3 | baris sprite panjangnya tidak sama | panic `"ragged sprite"` |
| AC-PIX-4 | `DataURI(svg)` | diawali `data:image/svg+xml;base64,` dan dapat di-decode kembali ke svg |

---

## 7C. Tasks

> Centang (`[x]`) saat selesai **dan** tes terkait lulus. Nomor mengikuti urutan pengerjaan.

**1. Fondasi**
- [x] 1.1 Toolchain v1.8.0 + WSL (`tools/gnowsl.sh`)
- [x] 1.2 Spike S1–S5
- [x] 1.3 Struktur repo + `gnowork.toml` + `git init`. Namespace sudah diganti ke alamat deployer `g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd` (5 Des)
- [x] 1.4 Key testnet via gnomcp + faucet (lihat §10.1)

**2. `p/pixel`** ✅ (5 tes lulus, `gno lint` bersih, 28 Nov)
- [x] 2.1 `Sprite`/`Palette`, `SVG()` run-length (AC-PIX-1..3)
- [x] 2.2 `DataURI()` + `Image()` (AC-PIX-4)
- [x] 2.3 Golden test

**3. `r/dungnome` inti** ✅ (12 unit test + 4 filetest lulus, `gno lint` bersih, 28 Nov)
- [x] 3.1 State + `ownable` + `SetPaused` (AC-ADM-*)
- [x] 3.2 `Submit` + identitas (AC-SUB-1..6, 9)
- [x] 3.3 Seed + generator input (AC-SEED-*)
- [x] 3.4 F1 Greeting Hall (AC-F1-*)
- [x] 3.5 Progres: XP, level, unlock, first blood, event (AC-PROG-1..4 dites; **AC-PROG-5 event belum dites**, tambahkan `// Events:` di filetest)
- [x] 3.6 F2 Render Shrine (AC-F2-*)
- [x] 3.7 F3 AVL Vault (AC-F3-*)
- [x] 3.8 F4 Herald's Bridge + `Seal` (AC-F4-*)
- [x] 3.9 Read API `Cleared`/`Level`/`XP` (AC-READ-1)
- [x] 3.10 Filetest kasus jahat (AC-SUB-7, 8)

**4. Tampilan** ✅ (7 tes render lulus, dicek visual di gnoweb lokal, 28 Nov)
- [x] 4.1 Routing + halaman gerbang (menara lantai dengan badge) + 404 (AC-VIEW-1, 6)
- [x] 4.2 Halaman lantai (AC-VIEW-2)
- [x] 4.3 Halaman hero + sanitasi (AC-VIEW-3, 4)
- [x] 4.4 Hall of Fame (AC-VIEW-5)
- [x] 4.5 Sprite final: gnome 5 level (palet per level, Champion bertopi emas + bintang), 4 badge lantai, ikon gembok. "Peta" = menara lantai di beranda

**5. Ekosistem & rilis**
- [ ] 5.1 `r/guildgate` (AC-READ-2..4)
- [x] 5.2 Solusi referensi `examples/solutions/f1–f4` (lint bersih; baru F1 yang di-deploy)
- [x] 5.3 Deploy onyx-1 + bukti call nyata (5 Des, lihat §10.1)
- [ ] 5.4 Audit (skill gno-audit) → `docs/security.md`
- [ ] 5.5 README + video + deskripsi DoraHacks
- [x] 5.6 (stretch) editor + deploy dari browser via Adena → sudah tercakup di 6.6

**6. Web game (Next.js), lihat §5B**
- [x] 6.1 Spike F-1 (baca onyx dari browser) & F-2 (Adena `MsgCall`), keduanya ✅ 5 Des (§10.1)
- [x] 6.2 Read API terstruktur di realm (`Floors`, `HeroCard`, `Hall`, `Stats`, `Art`, dibaca via `vm/qeval_json`) + redeploy ke `…/dungnome/v1` + tes (5 Des, §10.2)
- [x] 6.3 Setup Next.js 16 + TS + Tailwind 4 + font pixel (Press Start 2P + JetBrains Mono) + env config (`web/src/lib/config.ts`, `.env.example`); klien chain (`rpc.ts`, decoder `amino.ts`, API bertipe `dungnome.ts` dengan validasi alamat), wallet Adena (`adena.ts`, `WalletProvider`), halaman status sementara; 12 tes vitest dengan fixture asli onyx (5 Des)
- [x] 6.4 Engine: tilemap, gerak per tile, tabrakan, interaksi `E`, D-pad HP (kamera tidak perlu: satu ruangan muat satu layar, skala integer)
- [x] 6.5 Aset pixel: tileset, gnome jalan 4 arah (warna per level), NPC penjaga, altar, prasasti, tangga
- [x] 6.6 Gameplay disederhanakan (keputusan 5 Des): jalan ke altar → pop-up quest terbuka otomatis berisi pelajaran + editor kode + satu tombol **Deploy & Submit** (MsgAddPackage via Adena → tunggu paket `live` → MsgCall `Submit`; path baru `fNvK` tiap percobaan; draft disimpan di localStorage; pesan error ramah). NPC, kuis, dan rak buku jadi hiasan saja; gamifikasi hanya untuk tampilan. ✅ Diuji end-to-end dengan Adena pengguna (F1 lulus, 5 Des). Revisi: quest dibuka dengan **E** (bukan otomatis) lewat transisi iris ke tampilan quest layar penuh
- [x] 6.7 Materi bab mini F1–F4 (5 Des): tab Learn · Go vs Gno · Pitfalls · Task · More di panel kiri tampilan quest, isi di `web/src/content/chapters.ts` (TS, bukan MDX), diselaraskan dengan referensi Gno. Kuis dihapus sesuai keputusan gameplay sederhana (6.6)
- [x] 6.8 Ruangan F1–F4 + animasi lulus / level up / badge. Sebagian ✅ (5 Des): pop-up "Floor cleared" (badge, +XP, level up, konfeti) → gnome berjalan sendiri ke tangga (BFS) → transisi iris ke lantai berikutnya. Ruangan per lantai ✅: F1 aula penyambutan, F2 perpustakaan (lorong rak buku), F3 gudang harta (sumur rune), F4 penyeberangan (kanal rune + jembatan kayu); F5+ memakai ulang peta bergiliran. Test memastikan altar & tangga terjangkau tiap lantai
- [x] 6.9 Kartu Hero `/hero/[addr]` (sprite level, XP bar beranimasi, rank, first bloods, badge F1–F4 + blok clear, copy link, share ke X, link verifikasi gnoweb); dibuka dari HUD, Hall of Heroes (baris bisa diklik), layar Floor cleared, panel wallet
- [ ] 6.10 Deploy Vercel + tautan di README
- [ ] 6.11 (bertahap) Lantai F5 The Warden's Gate (realm + materi), lalu F6 The Toll Bridge (setelah spike banker)
- [ ] 6.13 **Polish UI/UX** (10–11 Des). Isi task ini: Claude memberi tahu pengguna "sekarang waktunya polish UI/UX" setelah 6.7–6.9 selesai; detail polesan diputuskan bersama saat itu
- [x] 6.14 **Game wallet** (approve sekali): kunci acak di localStorage menandatangani deploy + Submit sendiri; isi sekali dari Adena (`/bank.MsgSend`); panel wallet (saldo, cadangan/pulihkan kunci, mode Adena opsional); fee diturunkan (deploy 0,1 GNOT, submit 0,05 GNOT). E2E di browser: F1 lulus tanpa popup, ±0,89 GNOT per lantai (§10.3)
- [x] 6.12 Main menu fullscreen di `/` (scene dungeon hidup dengan cahaya, partikel, makhluk; logo; menu keyboard; pop-up How to Play & Hall of Heroes; pita berita on-chain); game pindah ke `/play`

**7. Kurikulum v2 (§5C), dikerjakan per sprint (§8)**
- [x] 7.0 Sprint 0: desain §5C + spike S6–S10 (§7.3) + sumber gnomcp
- [x] 7.1 Core v2 (11 Des): `r/dungnome/v2` (registry, hero/XP/level baru, `Enter`, `Answer` O1–O4, familiar, read API v2, `Render`), `p/dungnome/floorkit` (kontrak `Trial` + `Info` + `Seed`), `p/pixel/v2`. 24 unit test + tes floorkit/pixel lulus, lint bersih. Diuji di gnodev: Enter → O2 (rune dari halaman) → O3 (block) → O4 (snippet dijalankan dengan `gno test`). Kode v1 dipindah ke `legacy/`. Filetest integrasi dengan pack sungguhan menyusul di 7.2
- [x] 7.2 Floor pack F1–F4 (pindahan checker v1) + F5–F7 baru; template TODO / bug, solusi referensi, tes ✅ (11 Des: pack F1–F7 + realm `f7/intruder`, tes unit tiap pack, filetest perjalanan `z1_journey` O1→F7 dengan pack sungguhan, lint bersih; di gnodev lintas tx: F5 versi bug ditolak dengan pesannya, F1–F7 lulus, hero Level 5 · 1250 XP)
- [ ] 7.3 Deploy v2 ke onyx + daftarkan semua pack + uji end-to-end O1→F7 lewat gnomcp (sekalian bukti S6 lintas tx)
- [ ] 7.4 Web: klien API v2, peta menara per babak, mode quiz, editor TODO + hint, UI familiar + hewan peliharaan, ruangan baru
- [ ] 7.5 Materi + soal quiz semua lantai + ruang MCP (bahasa Inggris, direview pengguna)
- [ ] 7.6 (stretch) F8 Toll Bridge
- [x] 7.7 Halaman hero diperjelas: kode lantai (O1…) + `block #…` (pengguna sempat mengira nomor block = nomor lantai)
- [x] 7.8 Aturan jalur: Babak II terbuka setelah O1 (§5C.7)
- [x] 7.9 Proyek akhir per babak sebagai floor pack: Guestbook (Babak II), Boss vault (Babak III) ✅ (11 Des: format `floorkit.FormatProject` + `Steps`; `floors/p2` (+ realm `p2/visitor`) dan `floors/p3` (+ realm penyerang `p3/lich`); pesan gagal diawali `step N:`; P2 = Act 2 Order 9 (250 XP), P3 = Act 3 Order 9 (300 XP), jadi F5 butuh P2)
- [x] 7.10 Sertifikat soulbound grc721 per babak + Gno Builder (`ClaimCertificate`, SVG, halaman gnoweb, read API) ✅ (11 Des: realm `r/<ns>/dungnome/certs` memakai `p/nt/grc721/v0` + `metadata/v0`; hanya `issuer` (core v2, bisa dipindah admin lewat `SetIssuer`) yang boleh `Issue`; extension `soulbound` memveto transfer; read API gaya GRC721: `Name/Symbol/TotalSupply/BalanceOf/OwnerOf/TokenURI/Has/Get`; core `ClaimCertificate(kind)` + `Certificates(addr)` + bagian di halaman hero. Gas klaim ±23M di gnodev. **[V] belum:** apakah Adena menampilkan koleksi ini)
- [x] 7.11 Web: dashboard track, pemutar lesson (lesson kiri, editor/quiz kanan), klaim sertifikat, daily quest + streak off-chain ✅ 12 Des (diuji di gnodev lewat UI: O1–O4 dengan tx sungguhan, klaim sertifikat Babak I di block 13, F1 deploy+Submit)
  - Klien API v2 (`web/src/lib/dungnome.ts`), `.env.example` punya blok gnodev; signer `call(path, func, args)`.
  - Ruangan untuk 13 lantai (O1–O4, P2, F5–F7, P3 baru), suasana per babak (terang/klasik/gelap), Lich di P3 (hilang setelah lulus), altar sertifikat `C` di O4/P2/P3, 7 sprite level.
  - Pemutar lesson (`LessonPane`): lesson pendek + soal cek, progres di localStorage; isi O1–O4 di `content/lessons.ts`, lantai lain sementara dari `chapters.ts`/teks chain (Sprint 5).
  - `ProofPanel` untuk O1–O4 (Enter, rune di gnoweb, block, forge); `ShrineModal` (ClaimCertificate + gambar dari realm certs); `Journal` [J] (progres per babak, lesson, sertifikat, streak + daily quest off-chain `lib/streak.ts`).
  - Gotcha: tm2-js-client menaruh panic VM di `err.log`, `message` hanya "unknown error: /abci.StringError" → `friendlyError` membaca `log`.
  - UI familiar di Journal (AcceptFamiliar; agent memanggil BindFamiliar lewat gnomcp) + burung hantu yang mengikuti gnome ✅; komentar web/src sudah bahasa Inggris semua ✅.
- [ ] 7.12 Materi dipecah jadi lesson pendek + soal cek untuk semua lantai
- [ ] 7.13 Elective tambahan (opsional)
- Task lama yang digantikan: 5.1 `guildgate` (dibuang; floor pack sudah jadi bukti composability), 6.11 (masuk 7.2)

---

## 8. Rencana kerja harian

Jadwal sampai 5 Des sudah selesai (lihat riwayat git). Sejak 11 Des pekerjaan dibagi per sprint. Mulai 11 Des sore, acuan produknya HackQuest (§5C.7) dan jadwal per tanggal tidak lagi mengikat. Keputusan 11 Des: **deploy ke onyx dilakukan di akhir** (setelah web, materi, polish), supaya path v2 dan isi pack baru terkunci sekali saat semuanya final. Urutan kerjanya:

| Sprint | Isi | Selesai kalau |
|---|---|---|
| **0. Persiapan** ✅ | Desain §5C, spike S6–S10, sumber gnomcp | SPEC final, spike lulus `gno test` |
| **1. Core v2** ✅ | Task 7.1 | Semua tes lulus, Babak I bisa dimainkan di gnodev |
| **2. Floor pack** ✅ | 7.2 (F1–F7 + filetest pack sungguhan), 7.7, 7.8 | Satu hero menamatkan O1→F7 di gnodev |
| **3. Proyek akhir + sertifikat** ✅ | 7.9, 7.10 | Sertifikat babak bisa diklaim di gnodev |
| **4. Web ala HackQuest** | 7.4, 7.11; diuji terhadap gnodev lokal | Track bisa dimainkan dari browser dengan game wallet (gnodev) |
| **5. Materi lesson** | 7.12, 7.5 | Semua lantai punya lesson + soal cek |
| **6. Polish** | 6.13 polish UI/UX, versi HP, 5.4 audit, uji 2–3 orang (gnodev) | Tampilan final, temuan audit beres |
| **7. Deploy + rilis** | 7.3 deploy onyx (core sekali, lalu semua pack), uji end-to-end lewat gnomcp; web diarahkan ke onyx; 6.10 Vercel; 5.5 README + video + DoraHacks | Semua realm jalan di onyx, aset submisi siap |
| **8. Submit** | Checklist §12 (deadline 18 Des 01:00 UTC) | Terkirim |

---

## 9. Pengujian

- **Unit test** (`*_test.gno`):
  - Solver benar → lulus dan XP bertambah.
  - Solver salah → panic "trial failed".
  - Solver hardcode (jawaban dari seed lain) → gagal.
  - Dipanggil langsung dari EOA (`testing.SetRealm(testing.NewUserRealm(addr))`) → ditolak.
  - Realm di namespace orang lain → ditolak.
  - Lantai terkunci → ditolak.
  - Double clear → tidak menambah XP.
  - First blood hanya sekali.
- **Filetest** (`filetests/*_filetest.gno`): skenario lintas realm penuh dengan `// PKGPATH:` dan `// Error:`. Termasuk solver yang panic dan solver yang mencoba memanggil `Submit` ulang.
- **Pixel:** output SVG deterministik (golden test), ukuran < batas.
- **Integrasi:** `scripts/demo.ps1` di gnodev: deploy semua → 2 pemain → verifikasi `Render`.
- **CI:** GitHub Action menjalankan `gno test ./...` dengan toolchain v1.8.0.

---

## 10. Deploy

- Testnet: **onyx-1**, RPC `https://rpc.onyx.testnets.gno.land:443` (alias stabil `https://rpc.latest.testnets.gno.land:443`; chain-id berubah setiap testnet baru).
- Di onyx paket melalui **approval otomatis** (gpao): biasanya live dalam hitungan detik. Paket yang gagal type-check akan **parkir tanpa pesan**, jadi lint lokal dulu (S5).
- **MsgRun diblokir** di onyx (allowlist); semua interaksi lewat MsgCall ke realm.
- Urutan deploy: `p/pixel` → `r/dungnome` → `r/guildgate` → solusi referensi (wallet uji terpisah).
- Contoh perintah (via gnomcp lebih disarankan karena aman untuk key):

```powershell
gnokey maketx addpkg -pkgpath "gno.land/r/<ns>/dungnome" -pkgdir .\r\dungnome -gas-fee 5000000ugnot -gas-wanted 50000000 -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <key>
```

(Angka gas di atas hanya perkiraan **[A]**; gunakan estimasi/simulasi gnomcp.)

### 10.1 Hasil deploy onyx-1 (5 Des 2026)

| Item | Nilai |
|---|---|
| Deployer / admin (key agent gnomcp `default`) | `g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd` |
| Pemain uji (key agent `hero-alice`) | `g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg` |
| `p/…/pixel` | live, tx `84b0d035f927…`, gas 5,8 jt |
| `r/…/dungnome` | live, tx `b266174884f3…`, gas 42,6 jt. Source on-chain dicek identik byte-per-byte dengan file lokal (`vm/qfile`) |
| Solusi F1 `r/<hero-alice>/dungeon/f1` | live, tx `a4a0d9ffa716…` |
| `Submit` F1 oleh hero-alice | `"cleared f1"`, tx `f2f2fb5cbfcf…`, blok 1635286, gas 7,7 jt. XP 150 (100 + first blood 50), Level 2 |
| Uji negatif | `SetPaused` oleh non-admin (simulasi) → `ownable: caller is not owner` |
| gnoweb | https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome (sprite & badge tampil di gnoweb onyx asli) |

Catatan:
- **Faucet onyx (web & agent) memberi 403 dari AWS ELB** ke IP kita, termasuk preflight CORS (di browser muncul "Failed to fetch"). Akun `default` diisi manual oleh pengguna; `hero-alice` diisi lewat `gno_key_send` (20 GNOT).
- gnomcp di Windows melaporkan error `sync dir … Access is denied` saat `gno_key_generate`, tapi key tetap tersimpan.
- Gas `Submit` di chain asli ±7,7 jt (lebih besar dari 0,5 jt di spike lokal); `-gas-wanted 30000000` di halaman lantai masih cukup.

**Spike F-1 ✅:** RPC onyx mengirim `access-control-allow-origin: *` (preflight `OPTIONS` → 204). Dari browser (`localhost`), `vm/qrender` dan `vm/qeval` (`TotalClears`, `HeroCount`, `Level`, `XP`, `Cleared`) berhasil; 6 query berurutan ±2,7 dtk, jadi di web query dijalankan paralel. Format data: qrender `"<pkgpath>:<path>"`, qeval `"<pkgpath>.<expr>"`, hasil base64 di `result.response.ResponseBase.Data`. Halaman uji: `spike/web/index.html` (server: `.claude/launch.json` → `spike-web`).

### 10.2 Redeploy v1 dengan read API (5 Des 2026)

Realm aktif sekarang: **`gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1`** (path lama `…/dungnome` tetap ada di chain tapi tidak dipakai lagi; package Gno tidak bisa di-upgrade, jadi versi baru = path baru).

| Item | Nilai |
|---|---|
| `r/…/dungnome/v1` | live, tx `73c4754b289e…`, gas 49 jt; source on-chain identik byte-per-byte dengan lokal |
| Solusi F1 hero-alice `r/<hero-alice>/dungeon/v1/f1` | sempat `inert` beberapa detik (menunggu approver gpao), lalu live |
| `Submit` F1 | `"cleared f1"`, tx `a900a13da614…`, gas 8,2 jt |
| gnoweb | https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1 |

**Read API (pola dari referensi gno: jangan bangun JSON di realm).** Getter mengembalikan struct baru; node meng-encode Amino JSON lewat `vm/qeval_json`. Struct datang dengan field per indeks; nama field diambil sekali per tipe lewat `vm/qtype_json` (`<realm>.FloorView`, dst.) lalu di-cache. Decoder JS ±50 baris ada di `spike/web/index.html` (fungsi `decode`), dites dari browser: `Stats`, `HeroCard`, `Hall(10)`, `Floors`, `Art` ter-decode benar, 5 query paralel ±1,5 dtk. Primitive: string di `V.StringValue`, angka/bool di `N` (base64 8 byte little-endian), nilai nol bisa tanpa `N`/`V`.

**Spike F-2 ✅:** wallet `default` di-import ke Adena (seed phrase 24 kata dari file key gnomcp, alamat cocok). Dari halaman uji: `AddEstablish` → `GetAccount` → `DoContract` dengan pesan `{type: "/vm.m_call", value: {caller, send: "", pkg_path, func, args}}`, `gasFee: 1000000`, `gasWanted: 10000000`. Panggilan `SetPaused(false)` ke Dungnome (khusus admin) → `status: success`; terverifikasi di chain (sequence akun 3 → 4, `IsPaused()` tetap false). Jaringan onyx-1 ditambahkan di Adena sebagai custom network.

### 10.3 Spike game wallet: approve sekali (5 Des 2026) ✅

Tujuan: pengalaman "approve sekali" ala Privy. Adena wajib popup per tx, deploy dan Submit tidak bisa digabung dalam satu tx (paket `inert` sampai approver menyalakannya), dan session chain tidak bisa menandatangani `addpkg`. Solusinya **game wallet**: kunci acak di browser (localStorage), diisi GNOT sekali dari Adena, lalu menandatangani deploy dan Submit sendiri.

| Item | Hasil |
|---|---|
| Library | `@gnolang/gno-js-client@4` + `@gnolang/tm2-js-client@4`: `GnoWallet.fromPrivateKey`, `GnoJSONRPCProvider.create(rpc)`, `deployPackage`, `callMethod`, fee `{gas_wanted: bigint, gas_fee: "<n>ugnot"}` |
| Script | `web/scripts/spike-game-wallet.mjs` (kunci di file argumen, tidak pernah dicetak) |
| Wallet uji | `g1rgj0uqsqyuj32vp47s6d3ttysfpcyf0ugs04n6`, diisi 10 GNOT lewat realm dev `r/<default>/tools/forward` (gnomcp tidak bisa kirim ke alamat luar; faucet onyx 403) |
| Deploy `r/<burner>/dungeon/f1` | sukses (5,4 dtk commit), `inert` → `live` dalam 29 dtk |
| `Submit` | `"cleared f1"` (2,3 dtk), tanpa popup |
| Biaya | 6,72 GNOT (fee 5+1 GNOT + deposit storage ±0,72). Fee kita kebesaran: gnomcp cukup 20.000 ugnot per 10 jt gas. Untuk integrasi turunkan fee (±100k ugnot deploy, ±50k submit) supaya top-up awal ±5 GNOT cukup untuk semua lantai |

Konsekuensi untuk integrasi: progres hero tercatat di alamat game wallet, bukan alamat Adena. Maka perlu export/import kunci (atau cadangan) dan teks yang jelas di UI. Adena tetap jadi opsi "mode dompet sendiri".

**Integrasi (task 6.14):** mode default di web adalah game wallet. Uji E2E di browser (wallet `g1lzc0…za8x`, diisi 3 GNOT lewat forwarder): deploy → `inert` → `live` → Submit `cleared f1`, layar Floor cleared +100 XP dan Level Up muncul; biaya nyata 0,89 GNOT per lantai dengan fee baru.

---

## 11. Demo & video

### 11.1 Skrip video (± 2:45)

| Waktu | Bagian | Isi layar | Narasi inti |
|---|---|---|---|
| 0:00–0:12 | Hook | Peta dungeon pixel di gnoweb | "This dungeon lives on-chain. You can't fake your way through it." |
| 0:12–0:35 | Masalah | Statistik: 11 bounty board, 0 cara cek skill Gno | Belajar Gno = docs + tebak-tebakan; skill tidak terbukti |
| 0:35–1:40 | Demo | Lantai 1 → salin kerangka → `gno test` → deploy → Submit → badge + level up. Lalu solver curang ditolak | "The chain itself ran my code." |
| 1:40–2:00 | Composability | `guildgate` menolak hero Lv1, menerima Lv2 | Satu baris import = filter skill |
| 2:00–2:20 | Kenapa Gno | Diagram: realm pemain ↔ Dungnome (interface, namespace, source on-chain) | Hanya Gno yang bisa memanggil interface Go milik realm lain |
| 2:20–2:40 | Visi | Lantai komunitas, sponsor bounty per lantai, onboarding hackathon resmi | – |
| 2:40–2:45 | Ajakan | URL realm | "Clear floor 1 in ten minutes." |

### 11.2 Skenario demo & cadangan

1. H-1: dua key (`hero-alice` lulus, `hero-bob` curang) sudah dapat faucet. Solusi sudah ditulis.
2. Rekam di onyx. Kalau RPC lambat atau error: rekam ulang di **gnodev lokal** dengan kode yang sama (`gnodev` memuat paket dari folder).
3. Kalau testnet di-reset/berganti: `scripts/deploy.ps1 -ChainId <baru> -Remote https://rpc.latest.testnets.gno.land:443`, redeploy < 5 menit. README menyimpan screenshot + link GnoScan dari deploy sebelumnya.
4. Video selesai paling lambat 15 Des. Jangan bergantung pada live demo di hari deadline.

---

## 12. Checklist submisi

- [ ] Paket ter-deploy dan berjalan di **onyx-1** (link gnoweb + link tx GnoScan)
- [ ] Repo GitHub publik, lisensi Apache-2.0/MIT
- [ ] Komponen Gno asli: `p/<ns>/pixel`, `r/<ns>/dungnome/v2`, floor pack `r/<ns>/dungnome/floors/*`
- [ ] README: masalah, cara main, arsitektur, keamanan, cara deploy, link
- [ ] Video demo 2–3 menit
- [ ] Deskripsi singkat DoraHacks
- [ ] Nama tidak diawali "Gno"; tanpa logo/warna yang meniru branding resmi
- [ ] `gno test` lulus + badge CI
- [ ] Bukan mockup: semua yang tampil di video benar-benar on-chain
- [ ] Web Next.js live (URL Vercel) **dan** gnoweb tetap berfungsi penuh tanpa web
- [ ] Tidak berbagi kode dengan Gnrow (agar tidak dianggap duplikat)

---

## 13. Pertanyaan sulit juri

1. **"Solusi bisa disalin dari source orang lain."** Benar, seperti kursus mana pun. Yang dibuktikan adalah kemampuan men-deploy dan mengintegrasikan realm dengan benar. Input dari seed mencegah hardcode; lantai atas (state, interrealm) tidak bisa lulus tanpa memahami pola. Ke depan: lantai "kreatif" dengan review peer.
2. **"Memanggil kode tak tepercaya itu berbahaya."** Kode pemain berjalan di bawah authority realm-nya sendiri (borrow rule) dan tidak bisa menulis state kita (readonly taint). Kami tidak meneruskan `cur`, tidak menyimpan objek pemain, mengubah state hanya setelah semua cek, dan identitas diambil dari namespace. Ada filetest untuk solver jahat.
3. **"Apa bedanya dengan Playground/docs?"** Playground menjalankan kode di sandbox; Dungnome memverifikasi kode yang *benar-benar di-deploy* di chain dan menghasilkan kredensial yang bisa di-import realm lain.
4. **"Siapa yang memakai setelah hackathon?"** Peserta hackathon Gno berikutnya, kontributor baru, dan pemilik bounty yang butuh filter. Rencananya diajukan ke tim Gno sebagai jalur onboarding.
5. **"Bagaimana kalau API Gno berubah?"** Lantai berversi (`/v2`). Perubahan API justru alasan Dungnome ada: kurikulum yang dijalankan chain tidak bisa basi diam-diam.

---

## 14. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| S1 gagal (interface lintas realm) | Konsep inti runtuh | Spike hari pertama; cadangan: ide lain |
| Toolchain ≠ chain | Paket parkir tanpa error | S5 di hari pertama |
| Render SVG terlalu berat | Halaman lambat/gagal | Gabungkan run pixel, sprite kecil, cache string sprite |
| Testnet reset | Link mati saat penjurian | Skrip redeploy + bukti di README |
| Waktu terbagi dengan Gnrow | Fitur tidak selesai | Prioritas jelas (§8); stretch hanya kalau inti selesai |
| Aturan "wallet baru tidak dihitung" (retensi) | Pemain baru tidak terhitung | Tanyakan ke panitia di Discord |

---

## 15. Setelah hackathon (bonus retensi)

| Bulan | Rilis | Target |
|---|---|---|
| 1 | Deploy ke mainnet; F5 + boss floor | 20 alamat |
| 2 | Floor pack komunitas (didaftarkan admin) | 35 alamat, 300 tx |
| 3 | Integrasi dengan 1–2 bounty board dari hackathon ini | 50 alamat, 500 tx, ≥ 1 importer |
| 4 | Season + hadiah sponsor per lantai | 70 alamat |
| 5 | Lantai keamanan ala Ethernaut (bobol realm rentan) | 85 alamat |
| 6 | Proposal ke GovDAO sebagai jalur onboarding resmi | 100 alamat, 1.500 tx, 50 MAU |

---

## 16. Referensi

- Skill lokal: `gno`, `gno-build`, `gno-audit`, `gno-debug` (di `~/.claude/skills`), terutama `references/interrealm.md`, `security.md`, `render.md`, `networks.md`
- Paket standar di onyx (dicek 28 Nov): `p/nt/avl/v0`, `p/nt/mux/v0`, `p/nt/markdown/sanitize/v0`, `p/nt/ownable/v0`, `p/nt/ufmt/v0`, `p/nt/seqid/v0`, `p/nt/svg/v0`, `p/nt/uassert/v0`, `p/nt/urequire/v0`, `p/nt/testutils/v0`
- Stdlib tersedia: `crypto/sha256`, `encoding/base64`, `encoding/hex`, `strings`, `strconv`, `sort`, `time`, `chain`, `chain/runtime`, `chain/runtime/unsafe`, `chain/banker`, `testing`
- Docs: https://docs.gno.land · Faucet: https://faucet.gno.land · Explorer: https://gnoscan.io
- Strategi umum & analisis kompetitor: `../STRATEGI.md`

- **7.12 Lesson F1–P3 ✅ (12 Des):** tiap lantai Babak II/III dipecah jadi 2–4 lesson pendek + soal cek di `web/src/content/lessons.ts` (F1–F4 memakai isi bab lama; P2, F5–F7, P3 ditulis baru).
- **Sprint 6 sebagian ✅ (12 Des):** audit → `docs/security.md` (temuan R1 re-entrancy Submit sudah diperbaiki + filetest z5); layout HP (HUD bertumpuk, tap target, quest view muat 375px); kartu hero menampilkan sertifikat + familiar. Belum: uji coba 2–3 orang, review UI menyeluruh di layar yang terlihat.
