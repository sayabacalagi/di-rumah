-- Backfill postingan Feed (AchievementCard) untuk @jujubrot & @coerghy
with targets (handle_norm, module_slug, lesson_title, system_name) as (
  values
    ('jujubrot', 'bedah/apendisitis-akut', 'Apendisitis Akut', 'Bedah'),
    ('coerghy',  'osce/interpretasi-foto-rontgen-dada', 'Interpretasi Foto Rontgen Dada', 'OSCE & Keterampilan Klinis')
),
ready as (
  select
    p.id as author_id,
    p.handle,
    case
      when p.default_identity_mode in ('professional', 'anonymous', 'pseudonymous')
      then p.default_identity_mode
      else 'pseudonymous'
    end as identity_mode,
    t.module_slug,
    t.lesson_title,
    t.system_name,
    'Menuntaskan materi "' || t.lesson_title || '" pada blok ' || t.system_name ||
      ' dengan skor Posttest ' || lp.posttest_score || '% (' ||
      coalesce(lp.posttest_correct, 0) || '/' || coalesce(lp.posttest_total, 15) || ' benar)' ||
      case
        when lp.pretest_score is not null then ' (Pretest ' || lp.pretest_score || '%)'
        else ''
      end || '.' as content,
    jsonb_build_object(
      'source', 'Modul ' || t.system_name || ' — ' || t.lesson_title,
      'moduleSlug', t.module_slug
    ) as reference_meta
  from targets t
  join public.profiles p
    on lower(trim(leading '@' from p.handle)) = t.handle_norm
  join public.learning_progress lp
    on lp.user_id = p.id
   and lp.module_slug = t.module_slug
   and lp.posttest_submitted_at is not null
),
inserted as (
  insert into public.posts (
    author_id,
    identity_mode,
    is_anonymous,
    post_type,
    medical_label,
    content,
    reference_meta
  )
  select
    r.author_id,
    r.identity_mode,
    (r.identity_mode = 'anonymous'),
    'achievement',
    'community_discussion',
    r.content,
    r.reference_meta
  from ready r
  where not exists (
    select 1
    from public.posts existing
    where existing.author_id = r.author_id
      and existing.post_type = 'achievement'
      and (
        existing.reference_meta->>'moduleSlug' = r.module_slug
        or existing.content ilike '%' || r.lesson_title || '%'
      )
  )
  returning author_id, content, created_at
)
select
  p.handle,
  i.content,
  i.created_at
from inserted i
join public.profiles p on p.id = i.author_id;
