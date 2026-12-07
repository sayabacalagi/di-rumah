import { ShopClient } from "@/components/shop/ShopClient";
import type { EquippedCosmetics, ShopItem } from "@/lib/shop/cosmetics";
import { createClient } from "@/lib/supabase/server";

const FALLBACK_ITEMS: ShopItem[] = [
  {
    id: "frame_classic",
    category: "frame",
    name: "Bingkai Kertas Klasik",
    description: "Bingkai tipis bernuansa editorial tenang untuk profil harian.",
    tier: "points",
    cost_points: 0,
    cost_idr: 0,
    css_token: "classic",
    badge_label: "Dasar",
  },
  {
    id: "frame_sage_leaf",
    category: "frame",
    name: "Bingkai Daun Sage",
    description: "Aksen hijau sage lembut untuk mahasiswa preklinik & koas.",
    tier: "points",
    cost_points: 30,
    cost_idr: 0,
    css_token: "sage",
    badge_label: "XP",
  },
  {
    id: "frame_terracotta_ring",
    category: "frame",
    name: "Bingkai Terakota Hangat",
    description: "Cincin terakota hangat yang menonjol di feed & ranking.",
    tier: "points",
    cost_points: 60,
    cost_idr: 0,
    css_token: "terracotta",
    badge_label: "XP",
  },
  {
    id: "frame_gold_stethoscope",
    category: "frame",
    name: "Bingkai Stetoskop Emas",
    description: "Bingkai eksklusif berlapis aksen emas untuk pendukung sejawat.",
    tier: "coins",
    cost_points: 0,
    cost_idr: 15000,
    css_token: "gold",
    badge_label: "Supporter",
  },
  {
    id: "banner_paper",
    category: "banner",
    name: "Spanduk Ruang Baca",
    description: "Latar kepala profil hangat ala perpustakaan kampus.",
    tier: "points",
    cost_points: 0,
    cost_idr: 0,
    css_token: "paper",
    badge_label: "Dasar",
  },
  {
    id: "banner_botanical_grid",
    category: "banner",
    name: "Spanduk Grid Anatomi",
    description: "Pola garis halus berpadu hijau hutan & sage.",
    tier: "points",
    cost_points: 40,
    cost_idr: 0,
    css_token: "botanical",
    badge_label: "XP",
  },
  {
    id: "banner_night_shift",
    category: "banner",
    name: "Spanduk Jaga Malam",
    description: "Nuansa senja tenang untuk pejuang blok & stase malam.",
    tier: "coins",
    cost_points: 0,
    cost_idr: 20000,
    css_token: "nightshift",
    badge_label: "Supporter",
  },
  {
    id: "theme_editorial",
    category: "theme",
    name: "Tema Editorial Academia",
    description: "Palet asli di-rumah: krem kertas, hijau hutan, dan terakota.",
    tier: "points",
    cost_points: 0,
    cost_idr: 0,
    css_token: "editorial",
    badge_label: "Dasar",
  },
  {
    id: "theme_matcha_clinic",
    category: "theme",
    name: "Tema Matcha Klinik",
    description: "Aksen hijau lembut menenangkan saat ulas catatan & kuis.",
    tier: "points",
    cost_points: 50,
    cost_idr: 0,
    css_token: "matcha",
    badge_label: "XP",
  },
  {
    id: "theme_espresso_library",
    category: "theme",
    name: "Tema Espresso Library",
    description: "Nuansa hangat gelap-krem eksklusif untuk pendukung beta.",
    tier: "coins",
    cost_points: 0,
    cost_idr: 25000,
    css_token: "espresso",
    badge_label: "Supporter",
  },
  {
    id: "broty_default",
    category: "avatar",
    name: "Broty • Teman Belajar",
    description: "Ekspresi ramah Broty siap menemani Pretest & Posttest.",
    tier: "points",
    cost_points: 0,
    cost_idr: 0,
    css_token: "default",
    badge_label: "Dasar",
  },
  {
    id: "broty_focus",
    category: "avatar",
    name: "Broty • Mode Fokus Blok",
    description: "Tatapan fokus siap menghadapi ujian blok & SOCA.",
    tier: "points",
    cost_points: 25,
    cost_idr: 0,
    css_token: "focus",
    badge_label: "XP",
  },
  {
    id: "broty_koas",
    category: "avatar",
    name: "Broty • Koas Siap Jaga",
    description: "Gaya santai siap stase klinik & diskusi kasus.",
    tier: "points",
    cost_points: 45,
    cost_idr: 0,
    css_token: "koas",
    badge_label: "XP",
  },
];

export default async function TokoPage() {
  const supabase = await createClient();
  const { data: dbItems } = await supabase
    .from("shop_items")
    .select("id, category, name, description, tier, cost_points, cost_idr, css_token, badge_label")
    .order("cost_points", { ascending: true });

  const items = (dbItems && dbItems.length > 0 ? dbItems : FALLBACK_ITEMS) as ShopItem[];

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let ownedIds: string[] = [];
  let points = 0;
  let userHandle: string | null = null;
  let userDisplayName = "Sejawat";
  let userCampus = "";
  let userStage = "Preklinik";
  let equipped: EquippedCosmetics = {
    frame: "classic",
    banner: "paper",
    theme: "editorial",
    avatar: "default",
  };

  if (user) {
    const [{ data: prof }, { data: inv }] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "handle, display_name, education_stage, academic_affiliation, points_balance, equipped_frame, equipped_banner, equipped_theme, equipped_avatar"
        )
        .eq("id", user.id)
        .maybeSingle(),
      supabase.from("user_inventory").select("item_id").eq("user_id", user.id),
    ]);

    if (prof) {
      userHandle = prof.handle;
      userDisplayName = prof.display_name || prof.handle;
      userCampus = prof.academic_affiliation || "";
      userStage = prof.education_stage === "koas" ? "Klinik / Koas" : "Preklinik";
      points = Number(prof.points_balance ?? 0);
      equipped = {
        frame: String(prof.equipped_frame ?? "frame_classic").replace(/^frame_/, ""),
        banner: String(prof.equipped_banner ?? "banner_paper").replace(/^banner_/, ""),
        theme: String(prof.equipped_theme ?? "theme_editorial").replace(/^theme_/, ""),
        avatar: String(prof.equipped_avatar ?? "broty_default").replace(/^broty_/, ""),
      };
    }

    ownedIds = (inv ?? []).map((r: { item_id: string }) => r.item_id);
  }

  return (
    <div className="space-y-6">
      <header>
        <p
          className="text-xs font-bold tracking-widest uppercase"
          style={{ color: "var(--dr-terracotta)" }}
        >
          TOKO KOSMETIK SEJAWAT
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Personalisasi Laman &amp; Gaya Belajar</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          Tukarkan Poin Belajar (XP) hasil mengerjakan Pretest/Posttest atau dukung pengembangan
          platform lewat aksesoris kosmetik opsional.
        </p>
      </header>

      <ShopClient
        items={items}
        initialOwnedIds={ownedIds}
        initialPoints={points}
        initialEquipped={equipped}
        isLoggedIn={Boolean(user)}
        userHandle={userHandle}
        userDisplayName={userDisplayName}
        userCampus={userCampus}
        userStage={userStage}
      />
    </div>
  );
}
