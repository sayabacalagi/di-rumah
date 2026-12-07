ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS study_focus TEXT NOT NULL DEFAULT '' CHECK (char_length(study_focus) <= 120),
  ADD COLUMN IF NOT EXISTS show_detailed_scores BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS equipped_frame TEXT NOT NULL DEFAULT 'frame_classic',
  ADD COLUMN IF NOT EXISTS equipped_banner TEXT NOT NULL DEFAULT 'banner_paper',
  ADD COLUMN IF NOT EXISTS equipped_theme TEXT NOT NULL DEFAULT 'theme_editorial',
  ADD COLUMN IF NOT EXISTS equipped_avatar TEXT NOT NULL DEFAULT 'broty_default';

CREATE TABLE IF NOT EXISTS public.shop_items (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('frame', 'banner', 'theme', 'avatar')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'points' CHECK (tier IN ('points', 'coins')),
  cost_points INT NOT NULL DEFAULT 0 CHECK (cost_points >= 0),
  cost_idr INT NOT NULL DEFAULT 0 CHECK (cost_idr >= 0),
  css_token TEXT NOT NULL,
  badge_label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_inventory (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES public.shop_items(id) ON DELETE CASCADE,
  acquired_via TEXT NOT NULL DEFAULT 'points',
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_user_inventory_user
  ON public.user_inventory(user_id, acquired_at DESC);

ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_inventory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone reads shop items" ON public.shop_items;
CREATE POLICY "Anyone reads shop items"
  ON public.shop_items
  FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Users read own inventory" ON public.user_inventory;
CREATE POLICY "Users read own inventory"
  ON public.user_inventory
  FOR SELECT
  USING (auth.uid() = user_id);

INSERT INTO public.shop_items (id, category, name, description, tier, cost_points, cost_idr, css_token, badge_label)
VALUES
  ('frame_classic', 'frame', 'Bingkai Kertas Klasik', 'Bingkai tipis bernuansa editorial tenang untuk profil harian.', 'points', 0, 0, 'classic', 'Dasar'),
  ('frame_sage_leaf', 'frame', 'Bingkai Daun Sage', 'Aksen hijau sage lembut untuk mahasiswa preklinik & koas.', 'points', 30, 0, 'sage', 'XP'),
  ('frame_terracotta_ring', 'frame', 'Bingkai Terakota Hangat', 'Cincin terakota hangat yang menonjol di feed & ranking.', 'points', 60, 0, 'terracotta', 'XP'),
  ('frame_gold_stethoscope', 'frame', 'Bingkai Stetoskop Emas', 'Bingkai eksklusif berlapis aksen emas untuk pendukung sejawat.', 'coins', 0, 15000, 'gold', 'Supporter'),

  ('banner_paper', 'banner', 'Spanduk Ruang Baca', 'Latar kepala profil hangat ala perpustakaan kampus.', 'points', 0, 0, 'paper', 'Dasar'),
  ('banner_botanical_grid', 'banner', 'Spanduk Grid Anatomi', 'Pola garis halus berpadu hijau hutan & sage.', 'points', 40, 0, 'botanical', 'XP'),
  ('banner_night_shift', 'banner', 'Spanduk Jaga Malam', 'Nuansa senja tenang untuk pejuang blok & stase malam.', 'coins', 0, 20000, 'nightshift', 'Supporter'),

  ('theme_editorial', 'theme', 'Tema Editorial Academia', 'Palet asli di-rumah: krem kertas, hijau hutan, dan terakota.', 'points', 0, 0, 'editorial', 'Dasar'),
  ('theme_matcha_clinic', 'theme', 'Tema Matcha Klinik', 'Aksen hijau lembut menenangkan saat ulas catatan & kuis.', 'points', 50, 0, 'matcha', 'XP'),
  ('theme_espresso_library', 'theme', 'Tema Espresso Library', 'Nuansa hangat gelap-krem eksklusif untuk pendukung beta.', 'coins', 0, 25000, 'espresso', 'Supporter'),

  ('broty_default', 'avatar', 'Broty • Teman Belajar', 'Ekspresi ramah Broty siap menemani Pretest & Posttest.', 'points', 0, 0, 'default', 'Dasar'),
  ('broty_focus', 'avatar', 'Broty • Mode Fokus Blok', 'Tatapan fokus siap menghadapi ujian blok & SOCA.', 'points', 25, 0, 'focus', 'XP'),
  ('broty_koas', 'avatar', 'Broty • Koas Siap Jaga', 'Gaya santai siap stase klinik & diskusi kasus.', 'points', 45, 0, 'koas', 'XP')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.purchase_shop_item_with_points(
  p_user_id UUID,
  p_item_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_balance INT;
  v_already_owned BOOLEAN;
BEGIN
  SELECT * INTO v_item FROM public.shop_items WHERE id = p_item_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item tidak ditemukan.');
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.user_inventory WHERE user_id = p_user_id AND item_id = p_item_id
  ) INTO v_already_owned;

  IF v_already_owned THEN
    RETURN jsonb_build_object('ok', true, 'alreadyOwned', true);
  END IF;

  IF v_item.tier <> 'points' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Item ini khusus jalur Supporter / Koin.');
  END IF;

  SELECT points_balance INTO v_balance FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF COALESCE(v_balance, 0) < v_item.cost_points THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('Poin Belajar kurang. Butuh %s XP, punyamu %s XP.', v_item.cost_points, COALESCE(v_balance, 0))
    );
  END IF;

  IF v_item.cost_points > 0 THEN
    UPDATE public.profiles
    SET points_balance = points_balance - v_item.cost_points
    WHERE id = p_user_id;
  END IF;

  INSERT INTO public.user_inventory (user_id, item_id, acquired_via)
  VALUES (p_user_id, p_item_id, 'points')
  ON CONFLICT (user_id, item_id) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'alreadyOwned', false,
    'newBalance', (SELECT points_balance FROM public.profiles WHERE id = p_user_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purchase_shop_item_with_points(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_shop_item_with_points(UUID, TEXT) TO service_role;
