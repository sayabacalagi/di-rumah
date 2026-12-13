-- ============================================================================
-- RESET DATA UJI COBA UNTUK OPEN BETA (AMAN: MEMPERTAHANKAN PROFILES & BOARD)
-- Jalankan di Supabase SQL Editor. Disarankan backup/snapshot dulu bila perlu.
-- ============================================================================

begin;

-- 1. Cek jumlah baris data uji coba sebelum dibersihkan
select
  (select count(*) from public.notifications) as notifications_before,
  (select count(*) from public.bookmarks) as bookmarks_before,
  (select count(*) from public.reactions) as reactions_before,
  (select count(*) from public.comments) as comments_before,
  (select count(*) from public.posts) as posts_before,
  (select count(*) from public.learning_progress) as learning_progress_before;

-- 2. Hapus interaksi & postingan uji coba (urutan aman terhadap foreign key)
delete from public.notifications;
delete from public.bookmarks;
delete from public.reactions;
delete from public.comments;
delete from public.posts;

-- 3. Reset histori progres/kuis & saldo poin/XP di profil ke nol
delete from public.learning_progress;

update public.profiles
set points_balance = 0
where coalesce(points_balance, 0) <> 0;

-- 4. Cek jumlah baris setelah dibersihkan (semua harus 0)
select
  (select count(*) from public.notifications) as notifications_after,
  (select count(*) from public.bookmarks) as bookmarks_after,
  (select count(*) from public.reactions) as reactions_after,
  (select count(*) from public.comments) as comments_after,
  (select count(*) from public.posts) as posts_after,
  (select count(*) from public.learning_progress) as learning_progress_after,
  (select coalesce(max(points_balance), 0) from public.profiles) as max_points_after;

commit;
