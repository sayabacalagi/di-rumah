-- ============================================================================
-- di-rumah Social Learning Network — Migration 0002: RLS Policies & Safe Views
-- ============================================================================

-- Helper: cek apakah user saat ini admin / moderator
CREATE OR REPLACE FUNCTION public.is_moderator()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'moderator')
  );
$$;

-- Helper: cek keanggotaan komunitas aktif
CREATE OR REPLACE FUNCTION public.is_community_member(cid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members
    WHERE community_id = cid AND user_id = auth.uid() AND status = 'active'
  );
$$;

-- Helper: cek keanggotaan percakapan
CREATE OR REPLACE FUNCTION public.is_conversation_member(conv_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members
    WHERE conversation_id = conv_id AND user_id = auth.uid()
  );
$$;

-- Helper: cek apakah ada blokir dua arah
CREATE OR REPLACE FUNCTION public.is_blocked_between(a UUID, b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocks
    WHERE (blocker_id = a AND blocked_id = b)
       OR (blocker_id = b AND blocked_id = a)
  );
$$;

-- ============================================================================
-- AKTIFKAN RLS DI SELURUH TABEL
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_account_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reposts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cheers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- POLICIES: IDENTITY & SETTINGS
-- ============================================================================
CREATE POLICY "profiles_select_visible" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR (
      NOT public.is_blocked_between(auth.uid(), id)
      AND (
        NOT EXISTS (SELECT 1 FROM public.user_settings s WHERE s.user_id = profiles.id AND s.profile_visibility = 'private')
        OR EXISTS (
          SELECT 1 FROM public.user_settings s
          JOIN public.follows f ON f.following_id = profiles.id AND f.follower_id = auth.uid()
          WHERE s.user_id = profiles.id AND s.profile_visibility = 'followers_only'
        )
      )
    )
  );

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "identities_select_public" ON public.user_identities
  FOR SELECT USING (auth.uid() = user_id OR NOT public.is_blocked_between(auth.uid(), user_id));

CREATE POLICY "identities_manage_own" ON public.user_identities
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "settings_manage_own" ON public.user_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- user_roles hanya dibaca (untuk badge verified), penulisan hanya via service_role
CREATE POLICY "roles_select_all" ON public.user_roles
  FOR SELECT USING (TRUE);

-- legacy_account_migrations: TIDAK ADA policy publik -> 100% hanya service_role

-- ============================================================================
-- POLICIES: COMMUNITIES
-- ============================================================================
CREATE POLICY "communities_select" ON public.communities
  FOR SELECT USING (
    deleted_at IS NULL
    AND (visibility IN ('public', 'restricted') OR public.is_community_member(id) OR public.is_moderator())
  );

CREATE POLICY "communities_insert_auth" ON public.communities
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "communities_update_admin" ON public.communities
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.community_members m
      WHERE m.community_id = communities.id AND m.user_id = auth.uid() AND m.role IN ('admin', 'moderator') AND m.status = 'active'
    ) OR public.is_moderator()
  );

CREATE POLICY "community_members_select" ON public.community_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_community_member(community_id)
    OR EXISTS (SELECT 1 FROM public.communities c WHERE c.id = community_id AND c.visibility = 'public')
  );

CREATE POLICY "community_members_join_self" ON public.community_members
  FOR INSERT WITH CHECK (auth.uid() = user_id AND role = 'member');

CREATE POLICY "community_members_leave_self" ON public.community_members
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "community_channels_select" ON public.community_channels
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = community_id AND (c.visibility IN ('public', 'restricted') OR public.is_community_member(c.id))
    )
  );

CREATE POLICY "community_invitations_own" ON public.community_invitations
  FOR SELECT USING (auth.uid() IN (inviter_id, invitee_id));

-- ============================================================================
-- POLICIES: POSTS & SAFE ANONYMOUS VIEW
-- ============================================================================
-- Direct SELECT pada posts dibatasi ke pemilik & moderator agar author_id post anonim tidak bocor
CREATE POLICY "posts_select_own_or_mod" ON public.posts
  FOR SELECT USING (auth.uid() = author_id OR public.is_moderator());

CREATE POLICY "posts_insert_own" ON public.posts
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND (community_id IS NULL OR public.is_community_member(community_id))
  );

CREATE POLICY "posts_update_own" ON public.posts
  FOR UPDATE USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

-- View publik untuk Feed: menyembunyikan author_id & handle saat is_anonymous = TRUE
CREATE OR REPLACE VIEW public.feed_posts_view AS
SELECT
  p.id,
  CASE WHEN p.is_anonymous THEN NULL ELSE p.author_id END AS public_author_id,
  CASE WHEN p.is_anonymous THEN 'Anonymous Sejawat' ELSE COALESCE(ui.display_name, pr.display_name) END AS author_display_name,
  CASE WHEN p.is_anonymous THEN NULL ELSE pr.handle END AS author_handle,
  CASE WHEN p.is_anonymous THEN NULL ELSE COALESCE(ui.avatar_url, pr.avatar_url) END AS author_avatar_url,
  CASE WHEN p.is_anonymous THEN NULL ELSE pr.education_stage END AS author_stage,
  CASE WHEN p.is_anonymous THEN NULL ELSE pr.academic_affiliation END AS author_affiliation,
  p.identity_mode,
  p.is_anonymous,
  (p.author_id = auth.uid()) AS is_owner,
  p.post_type,
  p.medical_label,
  p.community_id,
  p.channel_id,
  p.quote_post_id,
  p.content,
  p.content_json,
  p.reference_meta,
  p.is_pinned,
  p.created_at,
  p.updated_at
FROM public.posts p
JOIN public.profiles pr ON pr.id = p.author_id
LEFT JOIN public.user_identities ui
  ON ui.user_id = p.author_id AND ui.mode = p.identity_mode
WHERE p.deleted_at IS NULL
  AND (
    p.community_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.communities c
      WHERE c.id = p.community_id
        AND c.deleted_at IS NULL
        AND (c.visibility IN ('public', 'restricted') OR public.is_community_member(c.id))
    )
  )
  AND (auth.uid() IS NULL OR NOT public.is_blocked_between(auth.uid(), p.author_id));

GRANT SELECT ON public.feed_posts_view TO anon, authenticated;

-- Comments: pola yang sama (direct SELECT hanya milik sendiri, publik via view aman)
CREATE POLICY "comments_select_own_or_mod" ON public.comments
  FOR SELECT USING (auth.uid() = author_id OR public.is_moderator());

CREATE POLICY "comments_insert_own" ON public.comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "comments_update_own" ON public.comments
  FOR UPDATE USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

CREATE OR REPLACE VIEW public.feed_comments_view AS
SELECT
  c.id,
  c.post_id,
  c.parent_comment_id,
  CASE WHEN c.is_anonymous THEN NULL ELSE c.author_id END AS public_author_id,
  CASE WHEN c.is_anonymous THEN 'Anonymous Sejawat' ELSE COALESCE(ui.display_name, pr.display_name) END AS author_display_name,
  CASE WHEN c.is_anonymous THEN NULL ELSE pr.handle END AS author_handle,
  CASE WHEN c.is_anonymous THEN NULL ELSE COALESCE(ui.avatar_url, pr.avatar_url) END AS author_avatar_url,
  c.identity_mode,
  c.is_anonymous,
  (c.author_id = auth.uid()) AS is_owner,
  c.content,
  c.reference_meta,
  c.is_helpful,
  c.created_at,
  c.updated_at
FROM public.comments c
JOIN public.profiles pr ON pr.id = c.author_id
LEFT JOIN public.user_identities ui
  ON ui.user_id = c.author_id AND ui.mode = c.identity_mode
WHERE c.deleted_at IS NULL
  AND (auth.uid() IS NULL OR NOT public.is_blocked_between(auth.uid(), c.author_id));

GRANT SELECT ON public.feed_comments_view TO anon, authenticated;

CREATE POLICY "attachments_select_all" ON public.post_attachments FOR SELECT USING (TRUE);
CREATE POLICY "attachments_insert_owner" ON public.post_attachments
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()));

CREATE POLICY "reactions_select_all" ON public.reactions FOR SELECT USING (TRUE);
CREATE POLICY "reactions_manage_own" ON public.reactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reposts_select_all" ON public.reposts FOR SELECT USING (TRUE);
CREATE POLICY "reposts_manage_own" ON public.reposts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "bookmarks_manage_own" ON public.bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "follows_select_all" ON public.follows FOR SELECT USING (TRUE);
CREATE POLICY "follows_manage_own" ON public.follows
  FOR ALL USING (auth.uid() = follower_id) WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "hashtags_select_all" ON public.hashtags FOR SELECT USING (TRUE);
CREATE POLICY "post_hashtags_select_all" ON public.post_hashtags FOR SELECT USING (TRUE);
CREATE POLICY "mentions_select_own" ON public.mentions FOR SELECT USING (auth.uid() = mentioned_user_id);

-- ============================================================================
-- POLICIES: MESSAGING, NOTIFICATIONS, MODERATION & EDUCATION
-- ============================================================================
CREATE POLICY "conversations_member_select" ON public.conversations
  FOR SELECT USING (public.is_conversation_member(id));

CREATE POLICY "conversation_members_select" ON public.conversation_members
  FOR SELECT USING (public.is_conversation_member(conversation_id));

CREATE POLICY "messages_member_select" ON public.messages
  FOR SELECT USING (deleted_at IS NULL AND public.is_conversation_member(conversation_id));

CREATE POLICY "messages_member_insert" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_conversation_member(conversation_id));

CREATE POLICY "message_reads_own" ON public.message_reads
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (auth.uid() = recipient_id) WITH CHECK (auth.uid() = recipient_id);

CREATE POLICY "notif_prefs_own" ON public.notification_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "blocks_own" ON public.blocks
  FOR ALL USING (auth.uid() = blocker_id) WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY "mutes_own" ON public.mutes
  FOR ALL USING (auth.uid() = muter_id) WITH CHECK (auth.uid() = muter_id);

CREATE POLICY "reports_insert_own" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "reports_select_own_or_mod" ON public.reports
  FOR SELECT USING (auth.uid() = reporter_id OR public.is_moderator());

CREATE POLICY "moderation_actions_mod_only" ON public.moderation_actions
  FOR ALL USING (public.is_moderator()) WITH CHECK (public.is_moderator());

CREATE POLICY "learning_modules_select_all" ON public.learning_modules FOR SELECT USING (TRUE);

CREATE POLICY "learning_progress_own" ON public.learning_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "material_requests_select_all" ON public.material_requests FOR SELECT USING (TRUE);
CREATE POLICY "material_requests_insert_any" ON public.material_requests FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "cheers_select_all" ON public.cheers FOR SELECT USING (TRUE);
CREATE POLICY "cheers_insert_any" ON public.cheers FOR INSERT WITH CHECK (TRUE);
