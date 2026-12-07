# di-rumah Social Learning Network — Engineering Progress

## Status Saat Ini
- **Active Branch:** `feat/v2-foundation` (branch `main` tetap utuh melayani produksi v1).
- **Stage A (Audit & Architecture):** Selesai.
- **Stage B (Backend Foundation & DB Migration):** Sedang berjalan (B.1 SQL schema & RLS selesai ditulis).

## Completed Work
- [x] Phase 0 Repository Audit, Technical Debt Report, Risk Assessment & Roadmap.
- [x] Pembersihan *broken Git refs* dan file duplikat iCloud/Drive di `public/`.
- [x] `supabase/migrations/0001_initial_schema.sql` (Identity, Communities, Social, Messaging, Notifications, Moderation, Education).
- [x] `supabase/migrations/0002_rls_and_views.sql` (RLS seluruh tabel + `feed_posts_view` & `feed_comments_view` anti-kebocoran identitas anonim).

## Pending Work
- [ ] Stage B.2: Terapkan migrasi di proyek Supabase & buat skrip migrasi non-destruktif dari Google Sheets (`Accounts`, `Progress`, `Requests`, `Cheers`).
- [ ] Stage C: Autentikasi `@handle` + *lazy password upgrade* & multi-mode identitas.
- [ ] Stage D: Inisialisasi Next.js App Router + Design System *Editorial Academia* + migrasi 10 sistem organ, 29 materi, dan server-side quiz grading.
- [ ] Stage E–J: Feed, Profil, Komentar/Reaksi, Communities, Messaging/Notifications, Optional AI, QA & Closed Beta.

## Known Risks & Notes
- Folder kerja saat ini berada di `Documents/sayabacalagi/Webpage` (terpantau sinkronisasi cloud). Disarankan pindah ke folder lokal non-sync (mis. `~/Dev/di-rumah`) sebelum menjalankan `npm install` Next.js.
