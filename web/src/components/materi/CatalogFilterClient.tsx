"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Atom,
  Baby,
  Bone,
  BookOpen,
  Brain,
  Bug,
  Cross,
  Droplet,
  Droplets,
  Ear,
  Eye,
  FlaskConical,
  HeartHandshake,
  HeartPulse,
  Layers,
  Microscope,
  Pill,
  Sparkles,
  Stethoscope,
  Users,
  Wind,
  type LucideIcon,
} from "lucide-react";

export type PillarKey = "materi" | "osce" | "penelitian";

export interface CatalogSubgroup {
  name: string;
  count: number;
}

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  pillar: PillarKey;
  sublabel?: string;
  stageTag?: string;
  stageLabel?: string;
  focusSummary: string;
  subgroups?: CatalogSubgroup[];
}

interface Props {
  systems: CatalogSystemCard[];
}

const TABS: { key: PillarKey; label: string; desc: string }[] = [
  {
    key: "materi",
    label: "Materi",
    desc: "Konsep Basic Science & 17 sistem penyakit SKDI (Preklinik, Koas, hingga PPDS).",
  },
  {
    key: "osce",
    label: "OSCE",
    desc: "Keterampilan klinis, anamnesis, pemeriksaan fisik, prosedur, interpretasi penunjang, dan stasiun koas.",
  },
  {
    key: "penelitian",
    label: "Penelitian",
    desc: "Evidence-Based Medicine (PICO), metodologi penelitian, biostatistik, dan penulisan ilmiah.",
  },
];

const SYSTEM_ICONS: Record<string, LucideIcon> = {
  "basic-science": Atom,
  "bedah-gawat-darurat": Cross,
  endokrinologi: FlaskConical,
  gastrointestinal: Pill,
  "hematoimunologi-onkologi": Droplet,
  "ilmu-dasar-komunitas": Users,
  "infeksi-tropis": Bug,
  intergumen: Layers,
  kardiovaskular: HeartPulse,
  mata: Eye,
  muskuloskeletal: Bone,
  "nefrologi-urologi": Droplets,
  neurologi: Brain,
  "pediatri-neonatal": Baby,
  psikiatri: Sparkles,
  pulmonologi: Wind,
  reproduksi: HeartHandshake,
  "tht-kl": Ear,
  osce: Stethoscope,
  penelitian: Microscope,
};

function getSystemIcon(slug: string): LucideIcon {
  if (SYSTEM_ICONS[slug]) return SYSTEM_ICONS[slug];
  if (slug.includes("osce")) return Stethoscope;
  if (slug.includes("penelitian")) return Microscope;
  if (slug.includes("kardio")) return HeartPulse;
  if (slug.includes("neuro")) return Brain;
  if (slug.includes("pulmo")) return Wind;
  if (slug.includes("nefro")) return Droplets;
  if (slug.includes("hemato")) return Droplet;
  if (slug.includes("pediatri")) return Baby;
  if (slug.includes("psikiatri")) return Sparkles;
  if (slug.includes("bedah")) return Cross;
  return BookOpen;
}

function slugifyAnchor(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "bagian"
  );
}

export function CatalogFilterClient({ systems }: Props) {
  const [activeTab, setActiveTab] = useState<PillarKey>("materi");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<PillarKey, { modules: number; lessons: number }> = {
      materi: { modules: 0, lessons: 0 },
      osce: { modules: 0, lessons: 0 },
      penelitian: { modules: 0, lessons: 0 },
    };
    for (const s of systems) {
      c[s.pillar].modules += 1;
      c[s.pillar].lessons += s.lessonCount;
    }
    return c;
  }, [systems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return systems.filter((s) => {
      if (s.pillar !== activeTab) return false;
      if (!q) return true;
      if (s.name.toLowerCase().includes(q) || s.focusSummary.toLowerCase().includes(q)) {
        return true;
      }
      return Boolean(s.subgroups?.some((g) => g.name.toLowerCase().includes(q)));
    });
  }, [systems, activeTab, query]);

  const activeTabInfo = TABS.find((t) => t.key === activeTab)!;

  return (
    <div className="space-y-7">
      {/* Bar 3 Tab Pilar + Pencarian */}
      <div
        className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div role="tablist" aria-label="Pilar Katalog" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const totalSub = counts[tab.key].lessons;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "border-transparent text-white shadow-sm"
                    : "border-black/15 bg-transparent hover:border-black/30"
                }`}
                style={
                  isActive
                    ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                    : { color: "var(--dr-ink, inherit)" }
                }
              >
                <span>{tab.label}</span>
                <span
                  className={`dr-tabular rounded-full px-2 py-0.5 text-xs ${
                    isActive ? "bg-white/20 text-white" : "bg-black/5"
                  }`}
                >
                  {totalSub}
                </span>
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-64">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari di ${activeTabInfo.label}...`}
            className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
          />
        </div>
      </div>

      {/* Daftar Kartu */}
      {filtered.length === 0 ? (
        <div
          className="rounded-xl border p-8 text-center text-sm"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          Tidak ada modul yang cocok dengan pencarian &ldquo;{query}&rdquo; pada tab{" "}
          <strong>{activeTabInfo.label}</strong>.
        </div>
      ) : activeTab === "materi" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((sys) => {
            const Icon = getSystemIcon(sys.slug);
            return (
              <Link
                key={sys.slug}
                href={`/materi/${sys.slug}`}
                className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface-soft)",
                      color: "var(--dr-forest)",
                    }}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.6} />
                  </span>
                  <h2 className="font-editorial pt-1 text-xl leading-snug group-hover:underline">
                    {sys.name}
                  </h2>
                </div>

                <div
                  className="mt-5 flex items-center justify-between border-t pt-3 text-xs font-medium"
                  style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                >
                  <span className="transition-colors group-hover:text-[var(--dr-forest)]">
                    Buka modul
                  </span>
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
                  >
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((sys) => {
            const Icon = getSystemIcon(sys.slug);
            return (
              <div key={sys.slug} className="space-y-5">
                <Link
                  href={`/materi/${sys.slug}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border p-5 transition hover:border-[var(--dr-forest)] sm:p-6"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-forest)",
                      }}
                      aria-hidden="true"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <h2 className="font-editorial text-2xl leading-tight group-hover:underline">
                      {sys.name}
                    </h2>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-2 text-xs font-medium transition-colors group-hover:text-[var(--dr-forest)] sm:text-sm"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    <span>Buka modul</span>
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </div>
                </Link>

                {sys.subgroups && sys.subgroups.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {sys.subgroups
                      .filter(
                        (g) =>
                          !query.trim() ||
                          g.name.toLowerCase().includes(query.trim().toLowerCase())
                      )
                      .map((g) => (
                        <Link
                          key={g.name}
                          href={`/materi/${sys.slug}#${slugifyAnchor(g.name)}`}
                          className="group flex items-center justify-between rounded-xl border px-4 py-3.5 transition hover:border-[var(--dr-forest)]"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-surface)",
                          }}
                        >
                          <span className="text-sm font-medium group-hover:underline">
                            {g.name}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-xs transition-transform group-hover:translate-x-0.5"
                            style={{ color: "var(--dr-muted)" }}
                          >
                            →
                          </span>
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
