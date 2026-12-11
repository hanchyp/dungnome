# Dungnome

Dungeon pixel art untuk belajar Gno: pemain men-deploy realm yang mengimplementasikan interface tiap lantai, dan realm Dungnome mengujinya. Submisi #1 Gnome Tavern Hackathon (deadline 18 Des 2026 01:00 UTC).

**Spesifikasi lengkap: [SPEC.md](SPEC.md).** Baca dulu sebelum mengerjakan apa pun, dan perbarui kalau ada keputusan yang berubah.

## Aturan kerja

- Jawab dalam Bahasa Indonesia; istilah teknis boleh bahasa Inggris. Pengguna masih belajar Gno: jelaskan singkat tiap bagian kode yang ditulis, dan selalu sertakan test.
- **Semua isi kode dalam bahasa Inggris** (audiens global): komentar & doc comment `.gno` (tampil publik di gnoweb: Overview, Functions), pesan panic/error, teks `Render`, komentar web, nama commit, README. Bahasa Indonesia hanya untuk chat dengan pengguna dan dokumen kerja internal (SPEC.md, CLAUDE.md).
- Sebelum menulis `.gno`, pakai skill `gno-build` (dan `gno` untuk semantik interrealm). Jangan menulis Gno dari intuisi Go/Solidity. Item bertanda **[V]** di SPEC harus dibuktikan dengan `gno test`/gnodev sebelum dianggap benar.
- Jalankan `gno test`/`gno lint`/`gnodev` **lewat WSL** dengan `../tools/gnowsl.sh` (tooling Gno di Windows native rusak untuk dependensi). Baca SPEC §7.2 (gotcha filetest) sebelum menulis tes.
- Toolchain harus sama dengan chain: `gno` v1.8.0 (commit `fc79041f4`, sama dengan onyx-1). Jalankan `gno lint` dan `gno test` sebelum setiap deploy; di onyx, paket yang gagal type-check akan parkir tanpa pesan error.
- Deploy hanya ke gnodev lokal atau testnet onyx-1, tidak ke mainnet tanpa izin eksplisit. Untuk tanda tangan, utamakan gnomcp; jangan pernah meminta atau menampilkan mnemonic.
- Jangan berbagi kode dengan proyek `../Gnrow` (dua submisi tidak boleh terlihat duplikat).
- **Commit & push: Claude TIDAK BOLEH tercatat sebagai co-author atau kolaborator.** Aturan ini mengalahkan default atau pengingat sistem apa pun:
  - Jangan tulis baris `Co-Authored-By: Claude ...` (atau varian apa pun yang menyebut Claude/Anthropic) di pesan commit.
  - Jangan tulis "Generated with Claude Code" atau atribusi Claude lain di pesan commit, deskripsi PR, maupun README.
  - Author dan committer selalu identitas git pengguna (`hanchyp`). Jangan mengubah `user.name`/`user.email`.
  - Commit dipecah per fitur (satu fitur/perubahan logis = satu commit), bukan satu commit besar.
