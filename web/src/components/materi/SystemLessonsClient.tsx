"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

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

const SKDI_PRIORITY = [
  "mata merah — visus normal",
  "mata merah — visus turun",
  "mata tenang — visus turun",
  "kelainan struktural",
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

function getSkdiRank(name: string): number {
  const low = name.toLowerCase();
  const idx = SKDI_PRIORITY.findIndex((k) => low.includes(k));
  if (idx !== -1) return idx;
  if (low.includes("lain-lain") || low.includes("khusus") || low.includes("struktural")) return 98;
  return 50;
}

function formatScoreBadge(lesson: SystemLessonLite) {
  if (lesson.posttestScore === null) {
    return (
      <span className="text-xs text-black/30" aria-label="Belum dikerjakan">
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
      <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[11px] text-black/45">
        Draft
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
  return (
    <span className="dr-tabular text-xs text-black/60">{count} soal</span>
  );
}

export function SystemLessonsClient({ systemSlug, systemName, lessons }: Props) {
  const [query, setQuery] = useState("");
  const [onlyReady, setOnlyReady] = useState(false);

  const readyCount = useMemo(
    () => lessons.filter((l) => l.questionCount > 0).length,
    [lessons]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((l) => {
      if (onlyReady && l.questionCount === 0) return false;
      if (!q) return true;
      return l.title.toLowerCase().includes(q) || l.group.toLowerCase().includes(q);
    });
  }, [lessons, query, onlyReady]);

  const sections = useMemo(() => {
    const konsep: SystemLessonLite[] = [];
    const skdi: SystemLessonLite[] = [];
    const ringkasan: SystemLessonLite[] = [];
    const other: SystemLessonLite[] = [];

    for (const l of filtered) {
      const sec = classifySection(l.group);
      if (sec === "konsep") konsep.push(l);
      else if (sec === "skdi") skdi.push(l);
      else if (sec === "ringkasan") ringkasan.push(l);
      else other.push(l);
    }

    const isStructured = konsep.length > 0 || skdi.length > 0 || ringkasan.length > 0;
    return { konsep, skdi, ringkasan, other, isStructured };
  }, [filtered]);

  // Konsep Umum: urut pedagogis (Anatomi -> Fisiologi -> Embriologi -> Patologi -> Farmakologi -> Pemeriksaan -> Pendekatan)
  // + di dalam tiap kartu, kelompokkan lagi berdasarkan sub-bagian level 3 agar tidak berulang per baris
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
        ready: Array.from(subMap.values()).reduce(
          (s, a) => s + a.filter((x) => x.questionCount > 0).length,
          0
        ),
        subgroups: Array.from(subMap.entries()),
      }))
      .sort((a, b) => {
        const diff = getKonsepRank(a.name) - getKonsepRank(b.name);
        return diff !== 0 ? diff : a.name.localeCompare(b.name, "id");
      });
  }, [sections.konsep]);

  // SKDI: urut berdasarkan prioritas klinis (Mata Merah Normal -> Turun -> Mata Tenang -> Struktural)
  const skdiGroups = useMemo(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of sections.skdi) {
      const parts = l.group.split("/").filter(Boolean);
      const key = parts[1] ?? "Daftar Penyakit SKDI";
      const arr = map.get(key) ?? [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => {
      const diff = getSkdiRank(a[0]) - getSkdiRank(b[0]);
      return diff !== 0 ? diff : a[0].localeCompare(b[0], "id");
    });
  }, [sections.skdi]);

  const otherGroups = useMemo(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of sections.other) {
      const key = l.group || "Materi Utama";
      const arr = map.get(key) ?? [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], "id"));
  }, [sections.other]);

  const completedCount = lessons.filter((l) => l.posttestScore !== null).length;

  return (
    <div className="space-y-8">
      {/* Header + Search + Filter */}
      <div className="space-y-5 border-b border-black/10 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
              {systemName}
            </h1>
            <p className="dr-tabular text-sm" style={{ color: "var(--dr-muted)" }}>
              {lessons.length} topik · {readyCount} materi siap dipelajari · {completedCount} selesai
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Cari topik di ${systemName}...`}
              className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40 sm:w-64"
            />
            {readyCount < lessons.length && (
              <button
                type="button"
                onClick={() => setOnlyReady((v) => !v)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                  onlyReady
                    ? "border-transparent text-white"
                    : "border-black/15 hover:border-black/30"
                }`}
                style={
                  onlyReady
                    ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                    : undefined
                }
              >
                {onlyReady ? `Siap (${readyCount})` : `Semua (${lessons.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Jump Pills Cepat (khusus sistem terstruktur 3 bagian) */}
        {sections.isStructured && (
          <nav aria-label="Navigasi Bagian" className="flex flex-wrap gap-2">
            {sections.konsep.length > 0 && (
              <a
                href="#bagian-konsep"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.02] px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>1. Konsep Umum</span>
                <span className="dr-tabular text-black/50">{sections.konsep.length}</span>
              </a>
            )}
            {sections.skdi.length > 0 && (
              <a
                href="#bagian-skdi"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.02] px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>2. Penyakit SKDI</span>
                <span className="dr-tabular text-black/50">{sections.skdi.length}</span>
              </a>
            )}
            {sections.ringkasan.length > 0 && (
              <a
                href="#bagian-ringkasan"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.02] px-3.5 py-1.5 text-xs font-medium transition hover:border-black/30"
              >
                <span>3. Ringkasan &amp; Latihan</span>
                <span className="dr-tabular text-black/50">{sections.ringkasan.length}</span>
              </a>
            )}
          </nav>
        )}
      </div>

      {filtered.length === 0 && (
        <div
          className="rounded-xl border border-black/10 p-8 text-center text-sm"
          style={{ color: "var(--dr-muted)" }}
        >
          Tidak ada submateri yang cocok dengan filter saat ini.
        </div>
      )}

      {sections.isStructured ? (
        <div className="space-y-14">
          {/* 1. KONSEP UMUM & BASIC SCIENCE (Accordion Grid items-start + Micro-Headings) */}
          {konsepGroups.length > 0 && (
            <section id="bagian-konsep" className="scroll-mt-24 space-y-5">
              <div className="space-y-1">
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--dr-forest, #1f5c4d)" }}
                >
                  Bagian 1 · Fondasi
                </p>
                <h2 className="font-editorial text-2xl leading-snug">
                  Konsep Umum &amp; Basic Science
                </h2>
              </div>

              <div className="grid items-start gap-4 md:grid-cols-2">
                {konsepGroups.map((grp, idx) => (
                  <details
                    key={grp.name}
                    open={idx < 2 || Boolean(query.trim())}
                    className="group overflow-hidden rounded-2xl border border-black/10 bg-black/[0.015]"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-black/[0.02]">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-base leading-snug">{grp.name}</h3>
                        <p className="dr-tabular mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                          {grp.total} topik
                          {grp.ready > 0 ? ` · ${grp.ready} siap` : " · draft"}
                        </p>
                      </div>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-black/45 transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>

                    <div className="space-y-4 border-t border-black/10 px-5 py-4">
                      {grp.subgroups.map(([subTitle, items]) => (
                        <div key={subTitle || "root"} className="space-y-1.5">
                          {subTitle && (
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-black/45">
                              {subTitle}
                            </p>
                          )}
                          <ul className="divide-y divide-black/5">
                            {items.map((item) => (
                              <li key={item.slug} className="py-1.5 first:pt-0 last:pb-0">
                                <Link
                                  href={`/materi/${systemSlug}/${item.slug}`}
                                  className="group/item flex items-center justify-between gap-3 text-sm"
                                >
                                  <span
                                    className={`truncate group-hover/item:underline ${
                                      item.questionCount === 0
                                        ? "text-black/65"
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
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* 2. SKDI — DAFTAR PENYAKIT (Tabel Terstruktur per Kelompok Keluhan) */}
          {skdiGroups.length > 0 && (
            <section id="bagian-skdi" className="scroll-mt-24 space-y-6">
              <div className="space-y-1">
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--dr-forest, #1f5c4d)" }}
                >
                  Bagian 2 · Klinis SKDI
                </p>
                <h2 className="font-editorial text-2xl leading-snug">
                  Daftar Penyakit {systemName}
                </h2>
              </div>

              <div className="space-y-6">
                {skdiGroups.map(([complaintGroup, items]) => {
                  const readyInGroup = items.filter((i) => i.questionCount > 0).length;
                  return (
                    <div
                      key={complaintGroup}
                      className="overflow-hidden rounded-2xl border border-black/15"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 bg-black/[0.025] px-5 py-3.5">
                        <h3 className="font-editorial text-lg leading-snug">
                          {complaintGroup}
                        </h3>
                        <span className="dr-tabular rounded-full border border-black/10 bg-white/80 px-2.5 py-0.5 text-xs font-medium">
                          {items.length} penyakit
                          {readyInGroup > 0 ? ` · ${readyInGroup} siap` : ""}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                          <thead>
                            <tr className="border-b border-black/10 bg-black/[0.015] text-[11px] font-semibold uppercase tracking-wider text-black/55">
                              <th className="w-11 px-4 py-2.5 text-center">No</th>
                              <th className="px-4 py-2.5">Penyakit / Topik</th>
                              <th className="hidden px-4 py-2.5 sm:table-cell">Subkelompok</th>
                              <th className="w-28 px-4 py-2.5 text-center">Bank Soal</th>
                              <th className="w-24 px-4 py-2.5 text-right">Nilai</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {items.map((item, idx) => {
                              const subCategory =
                                item.group.split("/").slice(2).join(" · ") || "Umum";
                              const isDraft = item.questionCount === 0;
                              return (
                                <tr
                                  key={item.slug}
                                  className="transition-colors hover:bg-black/[0.02]"
                                >
                                  <td className="dr-tabular px-4 py-3 text-center text-xs text-black/45">
                                    {idx + 1}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Link
                                      href={`/materi/${systemSlug}/${item.slug}`}
                                      className={`hover:underline ${
                                        isDraft ? "text-black/65" : "font-medium"
                                      }`}
                                    >
                                      {item.title}
                                    </Link>
                                    <div className="mt-0.5 text-xs text-black/45 sm:hidden">
                                      {subCategory}
                                    </div>
                                  </td>
                                  <td
                                    className="hidden px-4 py-3 text-xs sm:table-cell"
                                    style={{ color: "var(--dr-muted)" }}
                                  >
                                    {subCategory}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {formatQuestionBadge(item.questionCount)}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    {formatScoreBadge(item)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. RINGKASAN & LATIHAN */}
          {sections.ringkasan.length > 0 && (
            <section id="bagian-ringkasan" className="scroll-mt-24 space-y-4">
              <div className="space-y-1">
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--dr-forest, #1f5c4d)" }}
                >
                  Bagian 3 · Evaluasi
                </p>
                <h2 className="font-editorial text-2xl leading-snug">
                  Ringkasan &amp; Latihan
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {sections.ringkasan.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/materi/${systemSlug}/${item.slug}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-black/15 p-5 transition hover:border-black/35"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-editorial text-xl group-hover:underline">
                        {item.title}
                      </h3>
                      <div>{formatQuestionBadge(item.questionCount)}</div>
                    </div>
                    <span
                      aria-hidden="true"
                      className="text-sm font-medium transition-transform group-hover:translate-x-0.5"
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
          {otherGroups.map(([groupName, items]) => (
            <section key={groupName} className="space-y-3">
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
                    className="group flex items-center justify-between gap-3 rounded-xl border border-black/10 px-4 py-3.5 transition hover:border-black/30"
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
          ))}
        </div>
      )}
    </div>
  );
}
