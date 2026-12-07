export type CosmeticCategory = "frame" | "banner" | "theme" | "avatar";
export type CosmeticTier = "points" | "coins";

export interface ShopItem {
  id: string;
  category: CosmeticCategory;
  name: string;
  description: string;
  tier: CosmeticTier;
  cost_points: number;
  cost_idr: number;
  css_token: string;
  badge_label: string;
}

export interface EquippedCosmetics {
  frame: string;
  banner: string;
  theme: string;
  avatar: string;
}

export function getFrameStyle(token: string): {
  ringColor: string;
  ringWidth: string;
  label: string;
} {
  switch (token) {
    case "sage":
      return { ringColor: "var(--dr-sage)", ringWidth: "3px", label: "Daun Sage" };
    case "terracotta":
      return { ringColor: "var(--dr-terracotta)", ringWidth: "3px", label: "Terakota" };
    case "gold":
      return { ringColor: "#eab308", ringWidth: "3px", label: "Stetoskop Emas" };
    default:
      return { ringColor: "var(--dr-border)", ringWidth: "2px", label: "Klasik" };
  }
}

export function getBannerStyle(token: string): {
  background: string;
  subtitle: string;
} {
  switch (token) {
    case "botanical":
      return {
        background:
          "linear-gradient(120deg, rgba(37,76,67,0.16) 0%, rgba(167,181,160,0.34) 100%)",
        subtitle: "Grid Anatomi & Catatan Blok",
      };
    case "nightshift":
      return {
        background:
          "linear-gradient(120deg, rgba(28,59,52,0.92) 0%, rgba(199,123,91,0.45) 100%)",
        subtitle: "Night Shift • Jaga & Ulas Kasus",
      };
    default:
      return {
        background:
          "linear-gradient(120deg, var(--dr-surface-soft) 0%, var(--dr-paper) 100%)",
        subtitle: "Ruang Belajar Sejawat",
      };
  }
}

export function getThemeAccent(token: string): {
  accentColor: string;
  softBg: string;
} {
  switch (token) {
    case "matcha":
      return { accentColor: "#2f6f5e", softBg: "rgba(167,181,160,0.22)" };
    case "espresso":
      return { accentColor: "#8c4a2f", softBg: "rgba(199,123,91,0.18)" };
    default:
      return { accentColor: "var(--dr-forest)", softBg: "var(--dr-surface-soft)" };
  }
}

export function getAvatarBadge(token: string): {
  code: string;
  tag: string;
} {
  switch (token) {
    case "focus":
      return { code: "BF", tag: "Fokus Blok" };
    case "koas":
      return { code: "BK", tag: "Koas Siap Jaga" };
    default:
      return { code: "DR", tag: "Broty" };
  }
}
