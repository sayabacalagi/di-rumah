ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS points_balance INT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.learning_points_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  points INT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_key)
);

CREATE INDEX IF NOT EXISTS idx_points_ledger_user
  ON public.learning_points_ledger(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_progress_posttest_at
  ON public.learning_progress(posttest_submitted_at DESC)
  WHERE posttest_score IS NOT NULL;

ALTER TABLE public.learning_points_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own points ledger" ON public.learning_points_ledger;
CREATE POLICY "Users read own points ledger"
  ON public.learning_points_ledger
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.award_learning_points(
  p_user_id UUID,
  p_event_key TEXT,
  p_points INT,
  p_reason TEXT
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_id UUID;
BEGIN
  IF p_points <= 0 THEN
    RETURN 0;
  END IF;

  INSERT INTO public.learning_points_ledger (user_id, event_key, points, reason)
  VALUES (p_user_id, p_event_key, p_points, p_reason)
  ON CONFLICT (user_id, event_key) DO NOTHING
  RETURNING id INTO inserted_id;

  IF inserted_id IS NOT NULL THEN
    UPDATE public.profiles
    SET points_balance = points_balance + p_points
    WHERE id = p_user_id;
    RETURN p_points;
  END IF;

  RETURN 0;
END;
$$;

REVOKE ALL ON FUNCTION public.award_learning_points(UUID, TEXT, INT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.award_learning_points(UUID, TEXT, INT, TEXT) TO service_role;
