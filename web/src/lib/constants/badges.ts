export interface PersonaBadge {
  id: string;
  label: string;
  group: "interest" | "vibe";
}

export const PERSONA_BADGES: PersonaBadge[] = [
  // Minat Spesialis
  { id: "tag:obgyn", label: "Tertarik ke ObsGyn", group: "interest" },
  { id: "tag:bedah", label: "Tertarik ke Bedah", group: "interest" },
  { id: "tag:interna", label: "Tertarik ke Interna", group: "interest" },
  { id: "tag:pediatri", label: "Tertarik ke Pediatri", group: "interest" },
  { id: "tag:kardio", label: "Tertarik ke Kardio", group: "interest" },
  { id: "tag:neuro", label: "Tertarik ke Neurologi", group: "interest" },
  { id: "tag:psikiatri", label: "Tertarik ke Psikiatri", group: "interest" },
  { id: "tag:derma", label: "Tertarik ke Kulit & Kelamin", group: "interest" },
  { id: "tag:anestesi", label: "Tertarik ke Anestesi", group: "interest" },
  { id: "tag:mata_tht", label: "Tertarik ke Mata / THT", group: "interest" },
  { id: "tag:radiologi", label: "Tertarik ke Radiologi", group: "interest" },
  { id: "tag:forensik", label: "Tertarik ke Forensik", group: "interest" },

  // Vibe & Istilah Sejawat
  { id: "tag:oscephobia", label: "OSCEphobia", group: "vibe" },
  { id: "tag:jaga_malam", label: "Pejuang Jaga Malam", group: "vibe" },
  { id: "tag:kopi_iv", label: "Kopi IV Drip", group: "vibe" },
  { id: "tag:anki_addict", label: "Anki Addict", group: "vibe" },
  { id: "tag:tim_sks", label: "Tim SKS", group: "vibe" },
  { id: "tag:preklinik_survivor", label: "Preklinik Survivor", group: "vibe" },
  { id: "tag:koas_siap", label: "Koas Siap Panggil", group: "vibe" },
  { id: "tag:ukmppd_grind", label: "Pejuang UKMPPD", group: "vibe" },
  { id: "tag:stetoskop_ilang", label: "Stetoskop Sering Hilang", group: "vibe" },
  { id: "tag:baca_harrison", label: "Kolektor PDF Harrison", group: "vibe" },
];

const BADGE_MAP = new Map<string, PersonaBadge>(
  PERSONA_BADGES.map((b) => [b.id, b])
);

export function getPersonaBadge(token: string): PersonaBadge | null {
  return BADGE_MAP.get(token) ?? null;
}
