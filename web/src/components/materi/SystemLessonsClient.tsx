"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ClinicalSkdiNavigator } from "./ClinicalSkdiNavigator";

export interface SystemLessonLite {
  slug: string;
  title: string;
  group: string;
  questionCount: number;
  posttestScore: number | null;
  posttestCorrect: number | null;
  posttestTotal: number | null;
  attemptCount: number;
  isRetake: boolean;
}

interface Props {
  systemSlug: string;
  systemName: string;
  lessons: SystemLessonLite[];
}

const KONSEP_ORDER = [
  "anatomi",
  "fisiologi",
  "embriologi",
  "patologi",
  "farmakologi",
  "pemeriksaan",
  "pendekatan",
];

function classifySection(group: string): "konsep" | "skdi" | "ringkasan" | "other" {
  const g = (group || "").toLowerCase();
  if (g.startsWith("konsep umum") || g.includes("basic science")) return "konsep";
  if (g.startsWith("skdi")) return "skdi";
  if (g.startsWith("ringkasan")) return "ringkasan";
  return "other";
}

function getKonsepRank(name: string): number {
  const low = name.toLowerCase();
  const idx = KONSEP_ORDER.findIndex((k) => low.includes(k));
  return idx === -1 ? 99 : idx;
}

function formatScoreBadge(lesson: SystemLessonLite) {
  if (lesson.posttestScore === null) {
    return (
      <span className="text-xs " aria-label="Belum dipelajari">
        —
      </span>
    );
  }
  const pass = lesson.posttestScore >= 70;
  return (
    <span
      className={`dr-tabular inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        pass ? "bg-emerald-600/15 text-emerald-800" : "bg-amber-500/15 text-amber-800"
      }`}
    >
      {Math.round(lesson.posttestScore)}
      {lesson.isRetake ? " · Ulang" : ""}
    </span>
  );
}

function formatQuestionBadge(count: number) {
  if (count === 0) {
    return (
      <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-muted)" }}>
        Referensi
      </span>
    );
  }
  if (count >= 10) {
    return (
      <span
        className="dr-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold"
        style={{ backgroundColor: "rgba(31, 92, 77, 0.12)", color: "var(--dr-forest, #1f5c4d)" }}
      >
        {count} soal
      </span>
    );
  }
  return <span className="dr-tabular text-xs ">{count} soal</span>;
}

function slugifyAnchor(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "bagian"
  );
}

export function SystemLessonsClient({ systemSlug, systemName, lessons }: Props) {
  const [query, setQuery] = useState("");

  const readyCount = useMemo(
    () => lessons.filter((l) => l.questionCount > 0).length,
    [lessons]
  );

  const sections = useMemo(() => {
    const konsep: SystemLessonLite[] = [];
    const skdi: SystemLessonLite[] = [];
    const ringkasan: SystemLessonLite[] = [];
    const other: SystemLessonLite[] = [];

    for (const l of lessons) {
      const sec = classifySection(l.group);
      if (sec === "konsep") konsep.push(l);
      else if (sec === "skdi") skdi.push(l);
      else if (sec === "ringkasan") ringkasan.push(l);
      else other.push(l);
    }

    const isStructured = konsep.length > 0 || skdi.length > 0 || ringkasan.length > 0;
    return { konsep, skdi, ringkasan, other, isStructured };
  }, [lessons]);

  const konsepGroups = useMemo(() => {
    const map = new Map<string, Map<string, SystemLessonLite[]>>();
    for (const l of sections.konsep) {
      const parts = l.group.split("/").filter(Boolean);
      const lvl2 = parts[1] ?? "Konsep Umum";
      const lvl3 = parts.slice(2).join(" · ") || "";
      if (!map.has(lvl2)) map.set(lvl2, new Map());
      const subMap = map.get(lvl2)!;
      const arr = subMap.get(lvl3) ?? [];
      arr.push(l);
      subMap.set(lvl3, arr);
    }
    return Array.from(map.entries())
      .map(([name, subMap]) => ({
        name,
        total: Array.from(subMap.values()).reduce((s, a) => s + a.length, 0),
        subgroups: Array.from(subMap.entries()),
      }))
      .sort((a, b) => {
        const diff = getKonsepRank(a.name) - getKonsepRank(b.name);
        return diff !== 0 ? diff : a.name.localeCompare(b.name, "id");
      });
  }, [sections.konsep]);

  const otherGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of sections.other) {
      if (q && !l.title.toLowerCase().includes(q) && !l.group.toLowerCase().includes(q)) {
        continue;
      }
      const key = l.group || "Materi Utama";
      const arr = map.get(key) ?? [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], "id"));
  }, [sections.other, query]);

  const otherTopGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const [groupName, items] of otherGroups) {
      const top = groupName.split("/")[0].trim() || groupName;
      map.set(top, (map.get(top) ?? 0) + items.length);
    }
    return Array.from(map.entries()).map(([name, count]) => ({
      name,
      count,
      anchor: slugifyAnchor(name),
    }));
  }, [otherGroups]);

  useEffect(() => {
    const scrollToHash = () => {
      const rawHash = window.location.hash.replace(/^#/, "");
      if (!rawHash) return;
      const targetId = decodeURIComponent(rawHash);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    const raf = window.requestAnimationFrame(() => {
      scrollToHash();
      window.setTimeout(scrollToHash, 180);
    });
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, [systemSlug]);

  const completedCount = lessons.filter((l) => l.posttestScore !== null).length;

  return (
    <div className="space-y-10">
      {systemSlug === "osce" && (
        <section aria-label="Halaman Kategori OSCE" className="space-y-2.5">
          <p className="dr-eyebrow">Buka di Halaman Terpisah</p>
          <div className="flex flex-wrap gap-2.5">
            {[
              { key: "anamnesis", label: "Anamnesis", count: 65 },
              { key: "pemeriksaan-fisik", label: "Pemeriksaan Fisik", count: 87 },
              { key: "psikiatri", label: "Psikiatri", count: 14 },
              { key: "keterampilan-klinis", label: "Keterampilan Klinis", count: 3 },
            ].map((pill) => (
              <Link
                key={pill.key}
                href={`/materi/osce/kategori/${pill.key}`}
                className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/75 px-4 py-2 text-xs font-semibold transition hover:border-[var(--dr-forest)] sm:text-sm"
              >
                <span>{pill.label}</span>
                <span
                  className="dr-tabular rounded-full px-2 py-0.5 text-[11px]"
                  style={{ backgroundColor: "rgba(31, 92, 77, 0.12)", color: "var(--dr-forest)" }}
                >
                  {pill.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Header Sistem */}
      {(() => {
        const hideVisualHeader =
          systemSlug === "osce" || systemSlug === "penelitian";
        if (hideVisualHeader) {
          return (
            <div className="space-y-4">
              <h1 className="sr-only">{systemName}</h1>
              {!sections.isStructured && (
                <div className="w-full sm:w-72">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Cari topik di ${systemName}...`}
                    className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
                  />
                </div>
              )}
            </div>
          );
        }
        return (
      <div className="space-y-5 border-b border-black/10 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
              {systemName}
            </h1>
            <p className="dr-tabular text-sm" style={{ color: "var(--dr-muted)" }}>
              {lessons.length} topik · {readyCount} siap dipelajari
              {completedCount > 0 ? ` · ${completedCount} selesai` : ""}
            </p>
          </div>

          {!sections.isStructured && (
            <div className="w-full sm:w-72">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Cari topik di ${systemName}...`}
                className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
              />
            </div>
          )}
        </div>

        {/* Jump Pills Cepat */}
        {sections.isStructured && (
          <nav aria-label="Navigasi Bagian" className="flex flex-wrap gap-2">
            {sections.konsep.length > 0 && (
              <a
                href="#bagian-konsep"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white/45 px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>01 · Konsep Umum</span>
                <span className="dr-tabular text-black/50">{sections.konsep.length}</span>
              </a>
            )}
            {sections.skdi.length > 0 && (
              <a
                href="#bagian-skdi"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white/45 px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>02 · Klinis SKDI</span>
                <span className="dr-tabular text-black/50">{sections.skdi.length}</span>
              </a>
            )}
            {sections.ringkasan.length > 0 && (
              <a
                href="#bagian-ringkasan"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white/45 px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>03 · Ringkasan &amp; Latihan</span>
                <span className="dr-tabular text-black/50">{sections.ringkasan.length}</span>
              </a>
            )}
          </nav>
        )}
      </div>
        );
      })()}

      {sections.isStructured ? (
        <div className="space-y-16">
          {/* BAGIAN 01: KONSEP UMUM & BASIC SCIENCE (Masonry 2 Kolom Terbuka) */}
          {konsepGroups.length > 0 && (
            <section id="bagian-konsep" className="scroll-mt-24 space-y-5">
              <div className="space-y-1">
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--dr-forest, #1f5c4d)" }}
                >
                  BAGIAN 01 · FONDASI
                </p>
                <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
                  Konsep Umum &amp; Basic Science.
                </h2>
              </div>

              <div className="columns-1 gap-4 space-y-4 md:columns-2">
                {konsepGroups.map((grp) => (
                  <div
                    key={grp.name}
                    className="break-inside-avoid rounded-2xl border border-black/12 bg-white/45 p-5"
                  >
                    <div className="mb-3.5 flex items-baseline justify-between gap-2 border-b border-black/10 pb-2.5">
                      <h3 className="font-semibold text-base leading-snug">{grp.name}</h3>
                      <span
                        className="dr-tabular shrink-0 text-xs"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        {grp.total} topik
                      </span>
                    </div>

                    <div className="space-y-4">
                      {grp.subgroups.map(([subTitle, items]) => (
                        <div key={subTitle || "root"} className="space-y-1.5">
                          {subTitle && (
                            <p className="text-[10px] font-semibold uppercase tracking-[0.09em] ">
                              {subTitle}
                            </p>
                          )}
                          <ul className="divide-y divide-black/[0.06]">
                            {items.map((item) => (
                              <li key={item.slug} className="py-1.5 first:pt-0 last:pb-0">
                                <Link
                                  href={`/materi/${systemSlug}/${item.slug}`}
                                  className="group/item flex items-center justify-between gap-3 text-sm"
                                >
                                  <span
                                    className={`truncate group-hover/item:underline ${
                                      item.questionCount === 0
                                        ? "text-black/70"
                                        : "font-medium"
                                    }`}
                                  >
                                    {item.title}
                                  </span>
                                  <span className="shrink-0">
                                    {item.questionCount > 0 ? (
                                      formatQuestionBadge(item.questionCount)
                                    ) : (
                                      <span className="text-[11px] text-black/35">→</span>
                                    )}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BAGIAN 02: KLINIS SKDI (Hybrid Clinical Navigation — Bebas Tabel) */}
          {sections.skdi.length > 0 && (
            <ClinicalSkdiNavigator
              systemSlug={systemSlug}
              systemName={systemName}
              lessons={sections.skdi}
            />
          )}

          {/* BAGIAN 03: RINGKASAN & LATIHAN */}
          {sections.ringkasan.length > 0 && (
            <section id="bagian-ringkasan" className="scroll-mt-24 space-y-4">
              <div className="space-y-1">
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--dr-forest, #1f5c4d)" }}
                >
                  BAGIAN 03 · EVALUASI
                </p>
                <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
                  Ringkasan &amp; Latihan.
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {sections.ringkasan.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/materi/${systemSlug}/${item.slug}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-black/12 bg-white/50 p-5 transition-all duration-200 hover:border-black/35 hover:bg-white/80"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-editorial text-xl group-hover:underline">
                        {item.title}
                      </h3>
                      <div>{formatQuestionBadge(item.questionCount)}</div>
                    </div>
                    <span
                      aria-hidden="true"
                      className="text-sm font-medium transition-transform duration-200 group-hover:translate-x-0.5"
                      style={{ color: "var(--dr-forest, #1f5c4d)" }}
                    >
                      Buka →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Tampilan default untuk sistem non-SKDI (OSCE, Penelitian, Basic Science, dll.) */
        <div className="space-y-8">
          {otherTopGroups.length > 1 && (
            <nav aria-label="Lompat ke bagian" className="flex flex-wrap gap-2">
              {otherTopGroups.map((g) => (
                <a
                  key={g.anchor}
                  href={`#${g.anchor}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white/45 px-3.5 py-1.5 text-xs font-medium transition hover:border-[var(--dr-forest)]"
                >
                  <span>{g.name}</span>
                  <span className="dr-tabular text-black/50">{g.count}</span>
                </a>
              ))}
            </nav>
          )}
          {(() => {
            const seenTopAnchors = new Set<string>();
            return otherGroups.map(([groupName, items]) => {
              const topName = groupName.split("/")[0].trim() || groupName;
              const topAnchor = slugifyAnchor(topName);
              const sectionId = seenTopAnchors.has(topAnchor)
                ? slugifyAnchor(groupName)
                : topAnchor;
              seenTopAnchors.add(topAnchor);
              return (
            <section key={groupName} id={sectionId} className="scroll-mt-24 space-y-3">
              <div className="flex items-center justify-between border-b border-black/10 pb-2">
                <h2 className="font-editorial text-xl">{groupName}</h2>
                <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                  {items.length} materi
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/materi/${systemSlug}/${item.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white/45 px-4 py-3.5 transition hover:border-black/30"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium group-hover:underline">
                        {item.title}
                      </p>
                      <div>{formatQuestionBadge(item.questionCount)}</div>
                    </div>
                    {formatScoreBadge(item)}
                  </Link>
                ))}
              </div>
            </section>
              );
            });
          })()}
        </div>
      )}
    </div>
  );
}
