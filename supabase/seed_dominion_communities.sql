-- 1. Pastikan constraint category di tabel communities mengizinkan 'dominion' (jika ada check constraint)
do $$
declare
  c_name text;
begin
  select conname into c_name
  from pg_constraint
  where conrelid = 'public.communities'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%category%';
  if c_name is not null then
    execute format('alter table public.communities drop constraint %I', c_name);
    execute $chk$alter table public.communities add constraint communities_category_check check (category in ('study_group', 'faculty', 'exam_prep', 'case_discussion', 'general', 'dominion'))$chk$;
  end if;
end $$;

-- 2. Seed 12 Dominion Communities
insert into public.communities (slug, name, category, description, visibility)
values
  ('tigris-dominion', 'Tigris Dominion', 'dominion', 'Aceh – Sumatera Utara — Harimau Sumatera.', 'public'),
  ('pongo-dominion', 'Pongo Dominion', 'dominion', 'Sumut – Sumbar – Riau — Orangutan Sumatera.', 'public'),
  ('elephas-dominion', 'Elephas Dominion', 'dominion', 'Riau – Jambi – Sumsel – Lampung — Gajah Sumatera.', 'public'),
  ('rhinoceros-dominion', 'Rhinoceros Dominion', 'dominion', 'Jakarta — Badak Jawa.', 'public'),
  ('pardus-dominion', 'Pardus Dominion', 'dominion', 'Jawa Barat – Banten — Macan tutul Jawa.', 'public'),
  ('bos-dominion', 'Bos Dominion', 'dominion', 'Jawa Tengah — Banteng Jawa.', 'public'),
  ('nisaetus-dominion', 'Nisaetus Dominion', 'dominion', 'DI Yogyakarta — Elang Jawa.', 'public'),
  ('pavo-dominion', 'Pavo Dominion', 'dominion', 'Jawa Timur Barat – Tengah — Merak hijau.', 'public'),
  ('manis-dominion', 'Manis Dominion', 'dominion', 'Jawa Timur Tengah – Timur — Trenggiling Sunda.', 'public'),
  ('varanus-dominion', 'Varanus Dominion', 'dominion', 'Bali – Nusa Tenggara – Sulawesi Selatan — Komodo.', 'public'),
  ('bubalus-dominion', 'Bubalus Dominion', 'dominion', 'Sulawesi Tengah – Utara – Tenggara – Gorontalo — Anoa dataran rendah.', 'public'),
  ('paradisaea-dominion', 'Paradisaea Dominion', 'dominion', 'Kalimantan – Maluku – Papua — Cenderawasih kuning-besar.', 'public')
on conflict (slug) do update
set name = excluded.name,
    category = excluded.category,
    description = excluded.description,
    visibility = excluded.visibility;
