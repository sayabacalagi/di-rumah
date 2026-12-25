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
      return { ringColor: "#d99b1e", ringWidth: "3px", label: "Stetoskop Emas" };
    default:
      return { ringColor: "var(--dr-border)", ringWidth: "2px", label: "Klasik" };
  }
}

export function getBannerStyle(token: string): {
  background: string;
  subtitle: string;
  isDark?: boolean;
  labelColor?: string;
} {
  switch (token) {
    case "botanical":
      return {
        background:
          "repeating-linear-gradient(90deg, rgba(37,76,67,0.06) 0 1px, transparent 1px 28px), repeating-linear-gradient(0deg, rgba(37,76,67,0.06) 0 1px, transparent 1px 28px), linear-gradient(125deg, rgba(37,76,67,0.18) 0%, rgba(167,181,160,0.38) 100%)",
        subtitle: "Grid Anatomi · Catatan Blok",
        isDark: false,
        labelColor: "var(--dr-forest)",
      };
    case "nightshift":
      return {
        background:
          "radial-gradient(circle at 85% 20%, rgba(199,123,91,0.38), transparent 48%), linear-gradient(125deg, rgba(22,46,40,0.96) 0%, rgba(42,74,66,0.92) 60%, rgba(124,69,48,0.86) 100%)",
        subtitle: "Night Shift · Jaga & Ulas Kasus",
        isDark: true,
        labelColor: "rgba(250,248,243,0.82)",
      };
    default:
      return {
        background:
          "radial-gradient(circle at 90% 10%, rgba(37,76,67,0.09), transparent 55%), linear-gradient(120deg, var(--dr-surface-soft) 0%, var(--dr-paper) 100%)",
        subtitle: "Ruang Belajar Sejawat",
        isDark: false,
        labelColor: "var(--dr-muted)",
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
      return { code: "DR", tag: "Seya" };
  }
}
