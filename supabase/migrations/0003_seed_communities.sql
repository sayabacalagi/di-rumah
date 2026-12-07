INSERT INTO public.communities (slug, name, category, description, visibility)
VALUES
  ('preklinik-lounge', 'Preklinik Lounge', 'general', 'Ruang santai mahasiswa preklinik: tanya konsep dasar anatomi, fisiologi, biokimia, hingga tips menghadapi ujian blok.', 'public'),
  ('koas-dan-jaga', 'Koas & Jaga', 'general', 'Berbagi pengalaman stase klinik, tips jaga malam, komunikasi pasien, dan saling menyemangati di RS pendidikan.', 'public'),
  ('osce-preparation', 'OSCE Preparation', 'exam_prep', 'Latihan anamnesis, pemeriksaan fisik, checklist stasiun, dan refleksi menghadapi OSCE tanpa panik.', 'public'),
  ('ukmppd-corner', 'UKMPPD Corner', 'exam_prep', 'Bedah soal CBT/OSCE, strategi belajar terstruktur, dan dukungan sejawat pejuang UKMPPD.', 'public'),
  ('diskusi-kasus-klinis', 'Diskusi Kasus Klinis', 'case_discussion', 'Pembahasan kasus edukatif berbasis bukti. Wajib menjaga kerahasiaan pasien (tanpa nama, foto wajah, atau nomor RM).', 'public')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.community_channels (community_id, slug, name, description, sort_order)
SELECT id, 'diskusi-umum', 'Diskusi Umum', 'Percakapan utama komunitas', 0
FROM public.communities
ON CONFLICT (community_id, slug) DO NOTHING;
