"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  Atom,
  Baby,
  BarChart3,
  Bone,
  BookOpen,
  Brain,
  Bug,
  ClipboardList,
  Cross,
  Droplet,
  Droplets,
  Ear,
  Eye,
  FileSearch,
  FileText,
  FlaskConical,
  HeartHandshake,
  HeartPulse,
  Layers,
  MessageSquare,
  Microscope,
  Pill,
  Sparkles,
  Stethoscope,
  Syringe,
  Users,
  Wind,
  type LucideIcon,
} from "lucide-react";

export type PillarKey = "materi" | "osce" | "penelitian" | "farmakologi";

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

const TABS: { key: PillarKey; label: string; icon: LucideIcon }[] = [
  { key: "materi", label: "Materi", icon: BookOpen },
  { key: "osce", label: "OSCE", icon: Stethoscope },
  { key: "penelitian", label: "Penelitian", icon: Microscope },
  { key: "farmakologi", label: "Farmakologi", icon: Pill },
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
  farmakologi: Pill,
};

function getSystemIcon(slug: string): LucideIcon {
  if (SYSTEM_ICONS[slug]) return SYSTEM_ICONS[slug];
  if (slug.includes("osce")) return Stethoscope;
  if (slug.includes("penelitian")) return Microscope;
  if (slug.includes("farmako") || slug.includes("medication")) return Pill;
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

function getSubgroupIcon(name: string, pillar: PillarKey): LucideIcon {
  const low = name.toLowerCase();
  if (low.includes("anamnesis")) return ClipboardList;
  if (low.includes("evidence") || low.includes("ebm") || low.includes("pico")) return FileSearch;
  if (low.includes("farmakologi") || low.includes("resep") || low.includes("medication")) return Pill;
  if (low.includes("interpretasi") || low.includes("penunjang") || low.includes("ekg")) return Activity;
  if (low.includes("komunikasi")) return MessageSquare;
  if (low.includes("obstetri") || low.includes("anc") || low.includes("antenatal")) return HeartHandshake;
  if (low.includes("pemeriksaan")) return Stethoscope;
  if (low.includes("prosedur") || low.includes("keterampilan")) return Syringe;
  if (low.includes("stasiun") || low.includes("koas")) return Cross;
  if (low.includes("statistik") || low.includes("biostat")) return BarChart3;
  if (low.includes("penulisan") || low.includes("skripsi") || low.includes("publikasi")) return FileText;
  if (low.includes("metodologi") || low.includes("penelitian")) return Microscope;
  if (low.includes("pengantar")) return BookOpen;
  return pillar === "penelitian" ? Microscope : Stethoscope;
}


interface DisplayCardItem {
  key: string;
  title: string;
  href: string;
  icon: LucideIcon;
}

function resolveSubgroupHref(sysSlug: string, groupName: string): string {
  const low = groupName.toLowerCase();
  if (sysSlug === "osce" || sysSlug === "osce-keterampilan-klinis") {
    if (low.includes("anamnesis")) return "/materi/osce/anamnesis";
    if (low.includes("pemeriksaan")) return "/materi/osce/pemeriksaan-fisik";
    if (low.includes("psikiatri")) return "/materi/osce/psikiatri";
    if (low.includes("keterampilan") || low.includes("prosedur") || low.includes("stasiun")) {
      return "/materi/osce/keterampilan-klinis";
    }
    return "/materi/osce/keterampilan-klinis";
  }
  if (sysSlug === "farmakologi") {
    if (low.includes("materi farmakologi") || low.includes("topik")) {
      return "/materi/farmakologi/topik";
    }
    if (low.includes("symptom") || low.includes("medication") || low.includes("golongan")) {
      return "/materi/farmakologi/golongan";
    }
    return "/materi/farmakologi/golongan";
  }
  return `/materi/${sysSlug}`;
}

export function CatalogFilterClient({ systems }: Props) {
  const [activeTab, setActiveTab] = useState<PillarKey>("materi");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<PillarKey, { modules: number; lessons: number }> = {
      materi: { modules: 0, lessons: 0 },
      osce: { modules: 0, lessons: 0 },
      penelitian: { modules: 0, lessons: 0 },
      farmakologi: { modules: 0, lessons: 0 },
    };
    for (const s of systems) {
      c[s.pillar].modules += 1;
      c[s.pillar].lessons += s.lessonCount;
    }
    return c;
  }, [systems]);

  const activeTabInfo = TABS.find((t) => t.key === activeTab)!;

  const displayCards = useMemo<DisplayCardItem[]>(() => {
    const q = query.trim().toLowerCase();
    const pillarSystems = systems.filter((s) => s.pillar === activeTab);

    if (activeTab === "materi") {
      return pillarSystems
        .filter(
          (s) =>
            !q ||
            s.name.toLowerCase().includes(q) ||
            s.focusSummary.toLowerCase().includes(q)
        )
        .map((sys) => ({
          key: sys.slug,
          title: sys.name,
          href: `/materi/${sys.slug}`,
          icon: getSystemIcon(sys.slug),
        }));
    }

    if (activeTab === "farmakologi") {
      const folderOrder = [
        "farmakologi-dasar",
        "materi-farmakologi",
        "penulisan-resep",
        "symptomp-s",
      ];
      const toSlug = (v: string) =>
        v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

      const cards: DisplayCardItem[] = [];
      for (const sys of pillarSystems) {
        const subs = (sys.subgroups ?? [])
          .map((g) => g.name.split("/")[0].trim())
          .filter(Boolean);
        const uniqueFolders = Array.from(new Set(subs));
        const folders =
          uniqueFolders.length > 0
            ? uniqueFolders
            : ["Farmakologi Dasar", "Materi Farmakologi", "Penulisan Resep", "Symptomp(s)"];

        folders.sort((a, b) => {
          const ia = folderOrder.indexOf(toSlug(a));
          const ib = folderOrder.indexOf(toSlug(b));
          if (ia !== -1 || ib !== -1) {
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
          }
          return a.localeCompare(b, "id");
        });

        for (const folderName of folders) {
          if (
            q &&
            !folderName.toLowerCase().includes(q) &&
            !sys.name.toLowerCase().includes(q)
          ) {
            continue;
          }
          const slug = toSlug(folderName) || "farmakologi-dasar";
          cards.push({
            key: `farm:${slug}`,
            title: folderName,
            href: `/materi/farmakologi/${encodeURIComponent(slug)}`,
            icon: Pill,
          });
        }
      }
      return cards;
    }

    // Tab OSCE & Penelitian: langsung tampilkan subkelompok sebagai kartu bergaya Materi (tanpa banner besar)
    const items: DisplayCardItem[] = [];
    for (const sys of pillarSystems) {
      if (sys.subgroups && sys.subgroups.length > 0) {
        for (const g of sys.subgroups) {
          if (q && !g.name.toLowerCase().includes(q) && !sys.name.toLowerCase().includes(q)) {
            continue;
          }
          items.push({
            key: `${sys.slug}:${g.name}`,
            title: g.name,
            href: resolveSubgroupHref(sys.slug, g.name),
            icon: getSubgroupIcon(g.name, activeTab),
          });
        }
      } else {
        if (q && !sys.name.toLowerCase().includes(q) && !sys.focusSummary.toLowerCase().includes(q)) {
          continue;
        }
        items.push({
          key: sys.slug,
          title: sys.slug === "osce-keterampilan-klinis" ? "Keterampilan Klinis" : sys.name,
          href:
            sys.slug === "osce-keterampilan-klinis"
              ? "/materi/osce/keterampilan-klinis"
              : sys.slug === "farmakologi"
                ? "/materi/farmakologi/golongan"
                : `/materi/${sys.slug}`,
          icon: getSystemIcon(sys.slug),
        });
      }
    }
    return items;
  }, [systems, activeTab, query]);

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
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${tab.label} (${totalSub} materi)`}
                title={`${tab.label} (${totalSub})`}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex h-10 w-10 items-center justify-center gap-2 rounded-full border p-0 text-sm font-medium transition sm:h-auto sm:w-auto sm:px-4 sm:py-2 ${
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
                <TabIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span
                  className={`dr-tabular hidden rounded-full px-2 py-0.5 text-xs sm:inline ${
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

      {/* Daftar Kartu Seragam (Materi, OSCE, Penelitian) */}
      {displayCards.length === 0 ? (
        <div
          className="rounded-xl border p-8 text-center text-sm"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          Tidak ada modul yang cocok dengan pencarian &ldquo;{query}&rdquo; pada tab{" "}
          <strong>{activeTabInfo.label}</strong>.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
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
                    {item.title}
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
      )}
    </div>
  );
}
