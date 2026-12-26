-- 0009_perf_indexes.sql
-- Composite & timeline indexes untuk menjaga query tetap cepat saat traffic naik.
-- Aman dijalankan berulang kali (IF NOT EXISTS + cek tabel/kolom).

CREATE INDEX IF NOT EXISTS idx_learning_progress_user_resume
  ON public.learning_progress (user_id, completed, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_progress_module_score
  ON public.learning_progress (module_slug, posttest_score);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'created_at'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_posts_created_at_desc
      ON public.posts (created_at DESC);
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'material_requests' AND column_name = 'created_at'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_material_requests_created_at_desc
      ON public.material_requests (created_at DESC);
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'point_ledger' AND column_name = 'user_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_point_ledger_user_created_desc
      ON public.point_ledger (user_id, created_at DESC);
  END IF;
END $$;
