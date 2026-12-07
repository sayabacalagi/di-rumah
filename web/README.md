# di-rumah v2.0 — Social Learning Network (Closed Beta)

Platform belajar & komunitas kedokteran berbasis Next.js (App Router, TypeScript strict, Tailwind CSS) dan Supabase (PostgreSQL + Auth + RLS + Realtime), sambil mempertahankan seluruh catatan materi Markdown Obsidian di root repositori.

## 1. Setup Lokal
1. Masuk ke folder web: `cd web`
2. Salin env: `cp .env.local.example .env.local` lalu isi 3 key Supabase
3. Install & jalankan: `npm install && npm run dev`

## 2. Setup Database Supabase (Urutan Wajib)
Jalankan 4 file di `../supabase/migrations/` lewat Supabase SQL Editor:
1. `0001_initial_schema.sql`
2. `0002_rls_and_views.sql`
3. `0003_seed_communities.sql`
4. `0004_enable_realtime_messages.sql`

## 3. Verifikasi & Build
Jalankan `npx tsc --noEmit && npm run lint && npm run build`.

