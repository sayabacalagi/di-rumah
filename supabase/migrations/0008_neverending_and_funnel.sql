-- 0008: NEVERENDING question progress, reports, and learning funnel analytics

CREATE TABLE IF NOT EXISTS public.neverending_question_progress (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_key TEXT NOT NULL,
  discipline_code TEXT NOT NULL,
  entry_slug TEXT NOT NULL,
  question_num INT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  incorrect_count INT NOT NULL DEFAULT 0,
  streak INT NOT NULL DEFAULT 0,
  last_correct BOOLEAN,
  mastery_state TEXT NOT NULL DEFAULT 'new'
    CHECK (mastery_state IN ('new', 'learning', 'review', 'mastered')),
  next_review_at TIMESTAMPTZ,
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  last_answered_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, question_key)
);

CREATE INDEX IF NOT EXISTS idx_ne_progress_user_due
  ON public.neverending_question_progress(user_id, next_review_at)
  WHERE next_review_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ne_progress_user_mistakes
  ON public.neverending_question_progress(user_id, last_answered_at DESC)
  WHERE last_correct = FALSE;

CREATE INDEX IF NOT EXISTS idx_ne_progress_user_discipline
  ON public.neverending_question_progress(user_id, discipline_code);

ALTER TABLE public.neverending_question_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own neverending progress" ON public.neverending_question_progress;
CREATE POLICY "Users manage own neverending progress"
  ON public.neverending_question_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.neverending_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_key TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 500),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.neverending_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users create own neverending reports" ON public.neverending_reports;
CREATE POLICY "Users create own neverending reports"
  ON public.neverending_reports
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own neverending reports" ON public.neverending_reports;
CREATE POLICY "Users read own neverending reports"
  ON public.neverending_reports
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.learning_funnel_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_slug TEXT NOT NULL,
  event_name TEXT NOT NULL CHECK (
    event_name IN (
      'pretest_started',
      'pretest_submitted',
      'material_opened',
      'material_progressed',
      'posttest_deferred',
      'posttest_resumed',
      'posttest_started',
      'posttest_submitted',
      'posttest_finished_friendly',
      'posttest_finished_score'
    )
  ),
  meta JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_module_event
  ON public.learning_funnel_events(module_slug, event_name, created_at DESC);

ALTER TABLE public.learning_funnel_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users insert own funnel events" ON public.learning_funnel_events;
CREATE POLICY "Users insert own funnel events"
  ON public.learning_funnel_events
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);
