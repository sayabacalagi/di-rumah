"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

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

function classifySection(group: string): "konsep" | "skdi" | "ringkasan" | "other" {
  const g = (group || "").toLowerCase();
  if (g.startsWith("konsep umum") || g.includes("basic science")) return "konsep";
  if (g.startsWith("skdi")) return "skdi";
  if (g.startsWith("ringkasan")) return "ringkasan";
  return "other";
}

function stripTopPrefix(group: string): string {
  const parts = (group || "Materi Utama").split("/").filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Materi Utama";
  return parts.slice(1).join(" · ");
}

function formatScoreBadge(lesson: SystemLessonLite) {
  if (lesson.posttestScore === null) {
    return (
      <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[11px] font-medium text-black/60">
        Belum dikerjakan
      </span>
    );
  }
  const pass = lesson.posttestScore >= 70;
  return (
    <span
      className={`dr-tabular rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        pass ? "bg-emerald-600/15 text-emerald-800" : "bg-amber-500/15 text-amber-800"
      }`}
    >
      Nilai {Math.round(lesson.posttestScore)}
      {lesson.isRetake ? " · Ulang" : ""}
    </span>
  );
}

export function SystemLessonsClient({ systemSlug, systemName, lessons }: Props) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.group.toLowerCase().includes(q)
    );
  }, [lessons, query]);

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

  // Kelompokkan Konsep Umum berdasarkan sub-bagian level 2 (mis. Anatomi Mata, Fisiologi Mata, ...)
  const konsepGroups = useMemo(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of sections.konsep) {
      const parts = l.group.split("/").filter(Boolean);
      const key = parts[1] ?? "Konsep Umum";
      const arr = map.get(key) ?? [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [sections.konsep]);

  // Kelompokkan SKDI berdasarkan kelompok keluhan level 2 (mis. Mata Merah — Visus Normal, ...)
  const skdiGroups = useMemo(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const l of sections.skdi) {
      const parts = l.group.split("/").filter(Boolean);
      const key = parts[1] ?? "Daftar Penyakit SKDI";
      const arr = map.get(key) ?? [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [sections.skdi]);

  // Fallback grouping untuk sistem yang belum memakai struktur 3 bagian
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
    <div className="space-y-10">
      {/* Header + Search */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
            {systemName}
          </h1>
          <p className="dr-tabular text-sm" style={{ color: "var(--dr-muted)" }}>
            {lessons.length} submateri · {completedCount} selesai dikerjakan
          </p>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari topik di ${systemName}...`}
            className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
          />
        </div>
      </div>

      {filtered.length === 0 && (
        <div
          className="rounded-xl border border-black/10 p-8 text-center text-sm"
          style={{ color: "var(--dr-muted)" }}
        >
          Tidak ada submateri yang cocok dengan &ldquo;{query}&rdquo;.
        </div>
      )}

      {sections.isStructured ? (
        <div className="space-y-12">
          {/* 1. KONSEP UMUM & BASIC SCIENCE (Tampilan Kartu Terkelompok) */}
          {konsepGroups.length > 0 && (
            <section className="space-y-5" aria-label="Konsep Umum dan Basic Science">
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

              <div className="grid gap-4 md:grid-cols-2">
                {konsepGroups.map(([subName, items]) => (
                  <div
                    key={subName}
                    className="rounded-2xl border border-black/10 bg-black/[0.015] p-5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-black/10 pb-2.5">
                      <h3 className="font-semibold text-base">{subName}</h3>
                      <span
                        className="dr-tabular text-xs"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        {items.length} topik
                      </span>
                    </div>
                    <ul className="divide-y divide-black/5">
                      {items.map((item) => {
                        const subDetail = item.group.split("/").slice(2).join(" · ");
                        return (
                          <li key={item.slug} className="py-2 first:pt-0 last:pb-0">
                            <Link
                              href={`/materi/${systemSlug}/${item.slug}`}
                              className="group flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="min-w-0">
                                <span className="font-medium group-hover:underline">
                                  {item.title}
                                </span>
                                {subDetail && (
                                  <span
                                    className="ml-2 text-xs"
                                    style={{ color: "var(--dr-muted)" }}
                                  >
                                    · {subDetail}
                                  </span>
                                )}
                              </div>
                              <span
                                aria-hidden="true"
                                className="shrink-0 text-xs transition-transform group-hover:translate-x-0.5"
                                style={{ color: "var(--dr-muted)" }}
                              >
                                →
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2. SKDI — DAFTAR PENYAKIT (Tampilan Tabel Terstruktur) */}
          {skdiGroups.length > 0 && (
            <section className="space-y-6" aria-label="Daftar Penyakit SKDI">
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
                {skdiGroups.map(([complaintGroup, items]) => (
                  <div
                    key={complaintGroup}
                    className="overflow-hidden rounded-2xl border border-black/15"
                  >
                    <div className="flex items-center justify-between border-b border-black/10 bg-black/[0.03] px-5 py-3.5">
                      <h3 className="font-editorial text-lg leading-snug">
                        {complaintGroup}
                      </h3>
                      <span
                        className="dr-tabular rounded-full border border-black/10 bg-white/70 px-2.5 py-0.5 text-xs font-medium"
                      >
                        {items.length} penyakit
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-black/10 bg-black/[0.015] text-[11px] font-semibold uppercase tracking-wider text-black/60">
                            <th className="w-12 px-4 py-2.5 text-center">No</th>
                            <th className="px-4 py-2.5">Penyakit / Topik</th>
                            <th className="hidden px-4 py-2.5 sm:table-cell">Subkelompok</th>
                            <th className="w-24 px-4 py-2.5 text-center">Soal</th>
                            <th className="w-36 px-4 py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/10">
                          {items.map((item, idx) => {
                            const subCategory =
                              item.group.split("/").slice(2).join(" · ") || "Umum";
                            return (
                              <tr
                                key={item.slug}
                                className="transition-colors hover:bg-black/[0.02]"
                              >
                                <td className="dr-tabular px-4 py-3 text-center text-xs text-black/50">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-3">
                                  <Link
                                    href={`/materi/${systemSlug}/${item.slug}`}
                                    className="font-medium hover:underline"
                                  >
                                    {item.title}
                                  </Link>
                                  <div className="mt-0.5 text-xs text-black/50 sm:hidden">
                                    {subCategory}
                                  </div>
                                </td>
                                <td
                                  className="hidden px-4 py-3 text-xs sm:table-cell"
                                  style={{ color: "var(--dr-muted)" }}
                                >
                                  {subCategory}
                                </td>
                                <td className="dr-tabular px-4 py-3 text-center text-xs">
                                  {item.questionCount} soal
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
                ))}
              </div>
            </section>
          )}

          {/* 3. RINGKASAN & LATIHAN (Blok Sorotan Khusus) */}
          {sections.ringkasan.length > 0 && (
            <section className="space-y-4" aria-label="Ringkasan dan Latihan">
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
                    <div className="space-y-1">
                      <h3 className="font-editorial text-xl group-hover:underline">
                        {item.title}
                      </h3>
                      <p className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                        {item.questionCount} soal tersedia
                      </p>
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

          {/* Jika masih ada file di luar 3 bagian utama */}
          {otherGroups.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-editorial text-xl">Materi Tambahan</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {sections.other.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/materi/${systemSlug}/${item.slug}`}
                    className="flex items-center justify-between rounded-xl border border-black/10 px-4 py-3 text-sm hover:border-black/30"
                  >
                    <span className="font-medium">{item.title}</span>
                    <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                      {stripTopPrefix(item.group)} →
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
                      <p className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                        {item.questionCount} soal
                      </p>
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
