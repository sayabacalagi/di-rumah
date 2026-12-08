"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  OSCE_CATEGORIES,
  PREKLINIK_PHASES,
} from "@/lib/content/curriculum";

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  stageTag: "preklinik" | "koas" | "keduanya";
  stageLabel: string;
  focusSummary: string;
}

type ViewTab = "aktif" | "preklinik" | "osce";

const VIEW_TABS: Array<{ id: ViewTab; label: string }> = [
  { id: "aktif", label: "Modul Aktif" },
  { id: "preklinik", label: "Preklinik (Tahun 1–4)" },
  { id: "osce", label: "OSCE & Misc." },
];

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [activeTab, setActiveTab] = useState<ViewTab>("aktif");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const activeSystemSlugs = new Set(systems.map((s) => s.slug));
  const systemBySlug = new Map(systems.map((s) => [s.slug, s]));

  const filteredSystems = systems.filter(
    (sys) =>
      !q ||
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q) ||
      sys.stageLabel.toLowerCase().includes(q),
  );

  const filteredPreklinik = PREKLINIK_PHASES.map((phase) => ({
    ...phase,
    blocks: phase.blocks.filter(
      (b) =>
        !q ||
        phase.year.toLowerCase().includes(q) ||
        phase.title.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q),
    ),
  })).filter((phase) => phase.blocks.length > 0);

  const filteredOsce = OSCE_CATEGORIES.map((cat) => {
    if (!q) return cat;
    const catHit =
      cat.title.toLowerCase().includes(q) ||
      cat.subtitle.toLowerCase().includes(q);
    if (catHit) return cat;

    const matchedItems = cat.items?.filter((it) => it.toLowerCase().includes(q));
    const matchedSubgroups = cat.subgroups
      ?.map((sg) => ({
        ...sg,
        items: sg.title.toLowerCase().includes(q)
          ? sg.items
          : sg.items.filter((it) => it.toLowerCase().includes(q)),
      }))
      .filter((sg) => sg.items.length > 0);

    if (
      (matchedItems && matchedItems.length > 0) ||
      (matchedSubgroups && matchedSubgroups.length > 0)
    ) {
      return {
        ...cat,
        items: matchedItems,
        subgroups: matchedSubgroups,
      };
    }
    return null;
  }).filter((c): c is NonNullable<typeof c> => c !== null);

  return (
    <div className="space-y-8">
      {/* Bar Filter Tab + Pencarian */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Kategori katalog materi"
          className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full p-1"
          style={{ backgroundColor: "var(--dr-surface-soft)" }}
        >
          {VIEW_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm"
                style={{
                  backgroundColor: active ? "var(--dr-surface)" : "transparent",
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:flex sm:max-w-[420px] sm:flex-1 sm:justify-end">
          <label htmlFor="catalog-search" className="sr-only">
            Cari blok, pemeriksaan OSCE, atau parameter lab
          </label>
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari blok, OSCE, lab (mis. Troponin, PRISMA)…"
            className="w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          />
        </div>
      </div>

      {/* TAB 1: MODUL AKTIF */}
      {activeTab === "aktif" &&
        (filteredSystems.length === 0 ? (
          <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
            <p className="font-editorial text-xl">Tidak ada modul aktif yang cocok.</p>
            <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
              Coba pindah ke tab Preklinik atau OSCE &amp; Misc. untuk melihat peta materi lengkap.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {filteredSystems.map((sys) => (
              <Link
                key={sys.slug}
                href={`/materi/${sys.slug}`}
                className="dr-card group flex min-w-0 flex-col justify-between gap-4 p-6 transition-colors hover:border-[var(--dr-forest)] sm:p-7"
              >
                <div className="space-y-2.5">
                  <p className="dr-meta-row dr-tabular">
                    <span>{sys.stageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sys.lessonCount} submateri</span>
                  </p>
                  <h2 className="font-editorial text-xl leading-snug sm:text-[22px]">
                    {sys.name}
                  </h2>
                  <p
                    className="line-clamp-2 text-sm leading-relaxed"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    {sys.focusSummary}
                  </p>
                </div>
                <span
                  className="inline-block w-fit text-sm font-medium transition-opacity group-hover:underline"
                  style={{ color: "var(--dr-forest)" }}
                >
                  Buka modul
                </span>
              </Link>
            ))}
          </div>
        ))}

      {/* TAB 2: KURIKULUM PREKLINIK (TAHUN 1-4) */}
      {activeTab === "preklinik" &&
        (filteredPreklinik.length === 0 ? (
          <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
            <p className="font-editorial text-xl">Tidak ada blok preklinik yang cocok.</p>
            <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
              Bersihkan pencarian untuk melihat seluruh 4 fase kurikulum preklinik.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {filteredPreklinik.map((phase) => (
              <section key={phase.year} className="space-y-4">
                <div className="space-y-1">
                  <p className="dr-eyebrow">{phase.year}</p>
                  <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
                    {phase.title}
                  </h2>
                  <p className="max-w-[68ch] text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {phase.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {phase.blocks.map((block) => {
                    const isAvailable =
                      Boolean(block.systemSlug) &&
                      activeSystemSlugs.has(block.systemSlug as string);
                    const matchedSys = block.systemSlug
                      ? systemBySlug.get(block.systemSlug)
                      : undefined;

                    const cardInner = (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-medium"
                              style={{
                                color: isAvailable ? "var(--dr-forest)" : "var(--dr-muted)",
                              }}
                            >
                              {isAvailable && matchedSys
                                ? `Tersedia · ${matchedSys.lessonCount} submateri`
                                : "Segera hadir"}
                            </span>
                          </div>
                          <h3 className="font-editorial text-lg leading-snug sm:text-xl">
                            {block.name}
                          </h3>
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: "var(--dr-muted)" }}
                          >
                            {block.description}
                          </p>
                        </div>

                        {isAvailable ? (
                          <span
                            className="inline-block w-fit text-sm font-medium group-hover:underline"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            Buka modul
                          </span>
                        ) : (
                          <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                            Dalam penyusunan
                          </span>
                        )}
                      </>
                    );

                    if (isAvailable && block.systemSlug) {
                      return (
                        <Link
                          key={block.name}
                          href={`/materi/${block.systemSlug}`}
                          className="dr-card group flex flex-col justify-between gap-4 p-5 transition-colors hover:border-[var(--dr-forest)] sm:p-6"
                        >
                          {cardInner}
                        </Link>
                      );
                    }

                    return (
                      <div
                        key={block.name}
                        className="dr-card flex flex-col justify-between gap-4 p-5 opacity-85 sm:p-6"
                      >
                        {cardInner}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ))}

      {/* TAB 3: OSCE & MISC. */}
      {activeTab === "osce" &&
        (filteredOsce.length === 0 ? (
          <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
            <p className="font-editorial text-xl">Tidak ada topik OSCE &amp; Misc. yang cocok.</p>
            <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
              Coba kata kunci lain seperti Anamnesis, EKG, Hematologi, atau PRISMA.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOsce.map((cat, idx) => {
              const isAvailable =
                Boolean(cat.systemSlug) &&
                activeSystemSlugs.has(cat.systemSlug as string);
              const totalCount =
                (cat.items?.length ?? 0) +
                (cat.subgroups?.reduce((acc, g) => acc + g.items.length, 0) ?? 0);

              return (
                <details
                  key={cat.id}
                  open={Boolean(q) || idx === 0}
                  className="dr-card group overflow-hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 sm:px-6">
                    <div className="min-w-0 space-y-1">
                      <p className="dr-meta-row dr-tabular">
                        <span>{cat.subtitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{totalCount} topik</span>
                      </p>
                      <h2 className="font-editorial text-xl leading-snug sm:text-2xl">
                        {cat.title}
                      </h2>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {isAvailable && cat.systemSlug && (
                        <Link
                          href={`/materi/${cat.systemSlug}`}
                          className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:border-[var(--dr-forest)]"
                          style={{
                            borderColor: "var(--dr-border)",
                            color: "var(--dr-forest)",
                          }}
                        >
                          Buka modul
                        </Link>
                      )}
                      <ChevronDown
                        className="h-5 w-5 transition-transform duration-200 group-open:rotate-180"
                        style={{ color: "var(--dr-muted)" }}
                        aria-hidden="true"
                      />
                    </div>
                  </summary>

                  <div
                    className="space-y-6 border-t px-5 py-5 sm:px-6"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {cat.items && cat.items.length > 0 && (
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {cat.items.map((item) => (
                          <li
                            key={item}
                            className="rounded-lg px-3 py-2 text-sm leading-snug"
                            style={{
                              backgroundColor: "var(--dr-surface-soft)",
                              color: "var(--dr-ink)",
                            }}
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}

                    {cat.subgroups &&
                      cat.subgroups.map((sg) => (
                        <div key={sg.title} className="space-y-2.5">
                          <h3
                            className="text-xs font-semibold uppercase tracking-wider"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            {sg.title}
                          </h3>
                          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {sg.items.map((item) => (
                              <li
                                key={item}
                                className="rounded-lg px-3 py-2 text-sm leading-snug"
                                style={{
                                  backgroundColor: "var(--dr-surface-soft)",
                                  color: "var(--dr-ink)",
                                }}
                              >
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                  </div>
                </details>
              );
            })}
          </div>
        ))}
    </div>
  );
}
