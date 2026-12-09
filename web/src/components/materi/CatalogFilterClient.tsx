"use client";

import Link from "next/link";
import { useState } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { OSCE_CATEGORIES, PREKLINIK_PHASES } from "@/lib/content/curriculum";

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  stageTag: "preklinik" | "koas" | "keduanya";
  stageLabel: string;
  focusSummary: string;
}

const VIEW_TABS = [
  { id: "all", label: "Modul Aktif" },
  { id: "preklinik", label: "Preklinik (Thn 1–4)" },
  { id: "osce", label: "OSCE & Keterampilan" },
] as const;

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [viewTab, setViewTab] = useState<"all" | "preklinik" | "osce">("all");
  const [stageFilter, setStageFilter] = useState<"all" | "preklinik" | "koas">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const activeSlugSet = new Set(systems.map((s) => s.slug));

  const filteredSystems = systems.filter((sys) => {
    const matchesStage =
      stageFilter === "all" ||
      sys.stageTag === stageFilter ||
      sys.stageTag === "keduanya";
    const matchesQuery =
      !q ||
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q) ||
      sys.stageLabel.toLowerCase().includes(q);
    return matchesStage && matchesQuery;
  });

  const filteredPhases = PREKLINIK_PHASES.map((phase) => ({
    ...phase,
    blocks: phase.blocks.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        phase.year.toLowerCase().includes(q)
    ),
  })).filter((phase) => phase.blocks.length > 0);

  const filteredOsce = OSCE_CATEGORIES.map((cat) => {
    const directItems = (cat.items ?? []).filter(
      (it) => !q || it.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)
    );
    const subgroups = (cat.subgroups ?? [])
      .map((sg) => ({
        ...sg,
        items: sg.items.filter(
          (it) =>
            !q ||
            it.toLowerCase().includes(q) ||
            sg.title.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        ),
      }))
      .filter((sg) => sg.items.length > 0);

    const catMatches =
      !q ||
      cat.title.toLowerCase().includes(q) ||
      cat.subtitle.toLowerCase().includes(q) ||
      directItems.length > 0 ||
      subgroups.length > 0;

    return catMatches ? { ...cat, filteredItems: directItems, filteredSubgroups: subgroups } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="space-y-8">
      <div
        className="dr-card dr-card-elevated flex flex-col gap-4 rounded-[22px] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Mode tampilan katalog"
            className="inline-flex items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--dr-surface-soft)" }}
          >
            {VIEW_TABS.map((tab) => {
              const active = viewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewTab(tab.id)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm"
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

          {viewTab === "all" && (
            <div className="inline-flex items-center gap-1 rounded-full p-1" style={{ backgroundColor: "var(--dr-paper)" }}>
              {(
                [
                  { id: "all", label: "Semua Tahap" },
                  { id: "preklinik", label: "Preklinik" },
                  { id: "koas", label: "Koas" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageFilter(st.id)}
                  className="rounded-full px-3 py-1 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: stageFilter === st.id ? "var(--dr-forest)" : "transparent",
                    color: stageFilter === st.id ? "var(--dr-on-primary)" : "var(--dr-muted)",
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-full lg:max-w-sm">
          <label htmlFor="catalog-search" className="sr-only">
            Cari blok, stasiun OSCE, atau topik
          </label>
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari blok, OSCE, EKG, anamnesis…"
            className="w-full rounded-xl border px-4 py-2 text-sm outline-none transition-colors"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-paper)",
              color: "var(--dr-ink)",
            }}
          />
        </div>
      </div>

      {viewTab === "all" && (
        <>
          {filteredSystems.length === 0 ? (
            <div className="dr-card flex flex-col items-center gap-3 p-8 text-center" style={{ borderStyle: "dashed" }}>
              <BrotyPortrait emotion="thinking" size={56} />
              <p className="font-editorial text-xl">Tidak ada modul aktif yang cocok.</p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Coba ganti tab ke Preklinik atau OSCE &amp; Keterampilan, atau bersihkan pencarian.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSystems.map((sys) => (
                <Link
                  key={sys.slug}
                  href={`/materi/${sys.slug}`}
                  className="dr-card group flex min-w-0 flex-col justify-between gap-4 p-5 transition-colors hover:border-[var(--dr-forest)] sm:p-6"
                >
                  <div className="space-y-2">
                    <p className="dr-meta-row dr-tabular text-xs">
                      <span>{sys.stageLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sys.lessonCount} submateri</span>
                    </p>
                    <h2 className="font-editorial text-xl leading-snug">{sys.name}</h2>
                    <p className="line-clamp-2 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--dr-muted)" }}>
                      {sys.focusSummary}
                    </p>
                  </div>
                  <span className="text-xs font-semibold sm:text-sm" style={{ color: "var(--dr-forest)" }}>
                    Buka modul <span className="dr-arrow-glide">→</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {viewTab === "preklinik" && (
        <div className="space-y-6">
          {filteredPhases.map((phase) => (
            <section key={phase.year} className="dr-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--dr-border)" }}>
                <div>
                  <p className="dr-eyebrow">{phase.year}</p>
                  <h2 className="font-editorial text-2xl">{phase.title}</h2>
                </div>
                <span className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
                  {phase.blocks.length} blok
                </span>
              </div>
              <p className="text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
                {phase.summary}
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {phase.blocks.map((block) => {
                  const hasActive = block.systemSlug && activeSlugSet.has(block.systemSlug);
                  return (
                    <div
                      key={block.name}
                      className="flex flex-col justify-between gap-3 rounded-xl border p-4"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-paper)",
                      }}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: hasActive ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                              color: hasActive ? "var(--dr-forest)" : "var(--dr-muted)",
                            }}
                          >
                            {hasActive ? "Modul Aktif" : "Peta Kurikulum"}
                          </span>
                        </div>
                        <h3 className="font-editorial text-lg leading-snug">{block.name}</h3>
                        <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                          {block.description}
                        </p>
                      </div>
                      {hasActive && block.systemSlug ? (
                        <Link
                          href={`/materi/${block.systemSlug}`}
                          className="text-xs font-semibold hover:underline"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          Buka {block.systemSlug} <span className="dr-arrow-glide">→</span>
                        </Link>
                      ) : (
                        <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                          Dalam perencanaan
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {viewTab === "osce" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredOsce.map((cat) => {
            const hasSlug = cat.systemSlug && activeSlugSet.has(cat.systemSlug);
            const previewItems =
              cat.filteredItems.length > 0
                ? cat.filteredItems.slice(0, 6)
                : cat.filteredSubgroups.flatMap((sg) => sg.items).slice(0, 6);

            return (
              <details
                key={cat.id}
                open={Boolean(q)}
                className="dr-card group p-5 sm:p-6"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                  <div>
                    <p className="dr-eyebrow">{cat.subtitle}</p>
                    <h2 className="font-editorial mt-1 text-xl">{cat.title}</h2>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--dr-surface-soft)",
                      color: "var(--dr-forest)",
                    }}
                  >
                    {previewItems.length > 0 ? `${previewItems.length}+ topik` : "Kategori"}
                  </span>
                </summary>

                <div className="mt-4 space-y-3 border-t pt-4" style={{ borderColor: "var(--dr-border)" }}>
                  {cat.filteredSubgroups.length > 0 ? (
                    cat.filteredSubgroups.map((sg) => (
                      <div key={sg.title} className="space-y-1.5">
                        <p className="text-xs font-bold" style={{ color: "var(--dr-ink)" }}>
                          {sg.title}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {sg.items.slice(0, 6).map((item) => (
                            <span
                              key={item}
                              className="rounded-lg border px-2.5 py-1 text-xs"
                              style={{
                                borderColor: "var(--dr-border)",
                                backgroundColor: "var(--dr-paper)",
                                color: "var(--dr-muted)",
                              }}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {cat.filteredItems.slice(0, 8).map((item) => (
                        <span
                          key={item}
                          className="rounded-lg border px-2.5 py-1 text-xs"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-paper)",
                            color: "var(--dr-muted)",
                          }}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}

                  {hasSlug && cat.systemSlug && (
                    <div className="pt-2">
                      <Link
                        href={`/materi/${cat.systemSlug}`}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        Buka modul terkait <span className="dr-arrow-glide">→</span>
                      </Link>
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
