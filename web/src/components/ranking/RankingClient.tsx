"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import {
  RankHandlePill,
  SubjectRankBadge,
  type TopRank,
} from "@/components/ranking/RankHandlePill";
import type {
  RankingPeriod,
  RankingResponse,
  RankingScope,
  RankingSubjectOption,
} from "@/lib/ranking/leaderboard";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

const VIEW_TABS = [
  { id: "umum", label: "Umum" },
  { id: "materi", label: "Per materi" },
] as const;

const PERIOD_TABS = [
  { id: "all", label: "Sepanjang waktu" },
  { id: "monthly", label: "Bulan ini" },
] as const;

const GENERAL_SCOPE_OPTIONS = [
  { id: "global", label: "Semua sejawat" },
  { id: "preklinik", label: "Preklinik" },
  { id: "koas", label: "Klinik & Koas" },
  { id: "campus", label: "Per universitas" },
] as const;

const RANK_MEDAL: Record<
  1 | 2 | 3,
  { bg: string; border: string; text: string; ring: string }
> = {
  1: {
    bg: "rgba(180, 83, 9, 0.11)",
    border: "rgba(180, 83, 9, 0.38)",
    text: "#b45309",
    ring: "rgba(180, 83, 9, 0.45)",
  },
  2: {
    bg: "rgba(100, 116, 139, 0.12)",
    border: "rgba(100, 116, 139, 0.35)",
    text: "#64748b",
    ring: "rgba(100, 116, 139, 0.4)",
  },
  3: {
    bg: "rgba(154, 52, 18, 0.10)",
    border: "rgba(154, 52, 18, 0.32)",
    text: "#9a3412",
    ring: "rgba(154, 52, 18, 0.35)",
  },
};

function cleanHandle(handle: string): string {
  return handle.replace(/^@+/, "");
}

export function RankingClient({
  initialData,
  userCampus,
}: {
  initialData: RankingResponse;
  userCampus: string;
}) {
  const [data, setData] = useState<RankingResponse>(initialData);
  const [period, setPeriod] = useState<RankingPeriod>(initialData.period);
  const [scope, setScope] = useState<RankingScope>(initialData.scope);
  const [lastGeneralScope, setLastGeneralScope] = useState<Exclude<RankingScope, "materi">>(
    initialData.scope === "materi" ? "global" : initialData.scope
  );
  const [campus, setCampus] = useState<string>(initialData.campus || userCampus);
  const [subject, setSubject] = useState<string>(
    initialData.subject ||
      initialData.subjects.find((s) => s.participantCount > 0)?.code ||
      "OBGY"
  );
  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [subjectQuery, setSubjectQuery] = useState("");
  const [onlyActiveInMenu, setOnlyActiveInMenu] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [loading, setLoading] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isMateriView = scope === "materi";

  useEffect(() => {
    if (!subjectMenuOpen) return;
    function handlePointer(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSubjectMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSubjectMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [subjectMenuOpen]);

  useEffect(() => {
    const ref = abortRef;
    return () => {
      ref.current?.abort();
    };
  }, []);

  async function loadRanking(
    nextPeriod: RankingPeriod,
    nextScope: RankingScope,
    nextCampus: string,
    nextSubject: string
  ) {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period: nextPeriod, scope: nextScope });
      if (nextScope === "campus" && nextCampus) qs.set("campus", nextCampus);
      if (nextScope === "materi" && nextSubject) qs.set("subject", nextSubject);
      const res = await fetch(`/api/ranking?${qs.toString()}`, { signal: ac.signal });
      const json = await res.json();
      if (!ac.signal.aborted && res.ok && json.ok) {
        const nextData = json as RankingResponse;
        setData(nextData);
        if (nextScope === "materi" && nextData.subject) {
          setSubject(nextData.subject);
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    } finally {
      if (abortRef.current === ac) {
        setLoading(false);
      }
    }
  }

  function selectSubject(code: string) {
    setSubject(code);
    setSubjectMenuOpen(false);
    setSubjectQuery("");
    void loadRanking(period, "materi", campus, code);
  }

  const availableCampuses = useMemo(
    () =>
      Array.from(new Set([...(userCampus ? [userCampus] : []), ...data.campuses])).sort((a, b) =>
        a.localeCompare(b, "id")
      ),
    [userCampus, data.campuses]
  );

  const activeSubjectInfo = data.subjects.find((s) => s.code === subject) ?? null;
  const populatedSubjects = useMemo(
    () => data.subjects.filter((s) => s.participantCount > 0),
    [data.subjects]
  );

  const filteredMenuSubjects = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    return data.subjects.filter((s) => {
      if (onlyActiveInMenu && s.participantCount === 0 && s.code !== subject) return false;
      if (!q) return true;
      return s.code.toLowerCase().includes(q) || s.label.toLowerCase().includes(q);
    });
  }, [data.subjects, onlyActiveInMenu, subject, subjectQuery]);

  const skdiMenuSubjects = filteredMenuSubjects.filter((s) => s.group !== "pilar");
  const pilarMenuSubjects = filteredMenuSubjects.filter((s) => s.group === "pilar");

  const boardTitle = isMateriView
    ? (activeSubjectInfo?.label ?? subject)
    : scope === "campus" && campus
      ? campus
      : (GENERAL_SCOPE_OPTIONS.find((o) => o.id === scope)?.label ?? "Peringkat Umum");

  const periodLabel = period === "monthly" ? "Bulan ini" : "Sepanjang waktu";

  function renderMenuOption(item: RankingSubjectOption) {
    const active = item.code === subject;
    const hasData = item.participantCount > 0;
    return (
      <button
        key={item.code}
        type="button"
        role="option"
        aria-selected={active}
        onClick={() => selectSubject(item.code)}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors"
        style={{
          backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
          color: "var(--dr-ink)",
        }}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            className="dr-tabular inline-flex w-11 shrink-0 justify-center rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider"
            style={{
              backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
              color: active ? "var(--dr-on-primary)" : "var(--dr-forest)",
              border: active ? "1px solid var(--dr-forest)" : "1px solid var(--dr-divider)",
            }}
          >
            {item.code}
          </span>
          <span className="truncate font-medium" style={{ opacity: active || hasData ? 1 : 0.78 }}>
            {item.label}
          </span>
        </span>
        {hasData ? (
          <span
            className="dr-tabular shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
              color: active ? "var(--dr-on-primary)" : "var(--dr-forest)",
            }}
          >
            {item.participantCount}
          </span>
        ) : (
          <span className="shrink-0 text-[10px]" style={{ color: "var(--dr-muted)", opacity: 0.55 }}>
            —
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="space-y-5" data-tutorial="leaderboard-card">
      {/* Baris kontrol utama terpadu */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented control: Umum vs Per materi */}
          <div
            role="tablist"
            aria-label="Jenis papan peringkat"
            className="inline-flex w-fit items-center gap-1 rounded-full border p-1"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            {VIEW_TABS.map((tab) => {
              const active = (tab.id === "materi") === isMateriView;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (tab.id === "materi") {
                      setScope("materi");
                      void loadRanking(period, "materi", campus, subject);
                    } else {
                      setSubjectMenuOpen(false);
                      setScope(lastGeneralScope);
                      void loadRanking(period, lastGeneralScope, campus, subject);
                    }
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-medium transition-all motion-reduce:transition-none sm:text-sm"
                  style={{
                    backgroundColor: active ? "var(--dr-forest)" : "transparent",
                    color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Prestige Dropdown untuk Per Materi */}
          {isMateriView ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={subjectMenuOpen}
                onClick={() => setSubjectMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-3.5 text-xs transition-all motion-reduce:transition-none sm:text-sm"
                style={{
                  borderColor: subjectMenuOpen ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              >
                <span
                  className="dr-tabular rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider"
                  style={{
                    backgroundColor: "var(--dr-surface-soft)",
                    color: "var(--dr-forest)",
                  }}
                >
                  {activeSubjectInfo?.code ?? subject}
                </span>
                <span className="max-w-[180px] truncate font-medium sm:max-w-[240px]">
                  {activeSubjectInfo?.label ?? subject}
                </span>
                {activeSubjectInfo && activeSubjectInfo.participantCount > 0 && (
                  <span
                    className="dr-tabular rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: "var(--dr-paper)",
                      color: "var(--dr-muted)",
                    }}
                  >
                    {activeSubjectInfo.participantCount}
                  </span>
                )}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 transition-transform"
                  style={{
                    color: "var(--dr-muted)",
                    transform: subjectMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                >
                  <path
                    d="M5 7.5L10 12.5L15 7.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {subjectMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Daftar materi peringkat"
                  className="absolute left-0 z-30 mt-2 w-[310px] overflow-hidden rounded-2xl border shadow-xl sm:w-[360px]"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  {/* Pencarian & filter aktif */}
                  <div
                    className="space-y-2 border-b p-3"
                    style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
                  >
                    <div
                      className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface)",
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
                        <path
                          d="M13.5 13.5L17 17"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                      <input
                        type="text"
                        value={subjectQuery}
                        onChange={(e) => setSubjectQuery(e.target.value)}
                        placeholder="Cari sistem atau kode (mis. OBGY, Kardiologi)…"
                        className="w-full bg-transparent text-xs outline-none"
                        style={{ color: "var(--dr-ink)" }}
                      />
                      {subjectQuery && (
                        <button
                          type="button"
                          onClick={() => setSubjectQuery("")}
                          className="text-[11px]"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {populatedSubjects.length > 0 && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span style={{ color: "var(--dr-muted)" }}>
                          {populatedSubjects.length} dari {data.subjects.length} materi terisi
                        </span>
                        <button
                          type="button"
                          onClick={() => setOnlyActiveInMenu((v) => !v)}
                          className="font-medium underline-offset-2 hover:underline"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          {onlyActiveInMenu ? "Tampilkan semua" : "Hanya yang terisi"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Daftar terkelompok */}
                  <div className="max-h-[320px] space-y-3 overflow-y-auto p-2.5">
                    {skdiMenuSubjects.length > 0 && (
                      <div className="space-y-0.5">
                        <p
                          className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          Sistem Organ & SKDI
                        </p>
                        {skdiMenuSubjects.map(renderMenuOption)}
                      </div>
                    )}

                    {pilarMenuSubjects.length > 0 && (
                      <div className="space-y-0.5">
                        <p
                          className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-widest"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          Konsep, Farmakologi, OSCE & Penelitian
                        </p>
                        {pilarMenuSubjects.map(renderMenuOption)}
                      </div>
                    )}

                    {skdiMenuSubjects.length === 0 && pilarMenuSubjects.length === 0 && (
                      <p className="py-6 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
                        Materi tidak ditemukan.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="ranking-scope-select" className="sr-only">
                Cakupan peringkat
              </label>
              <select
                id="ranking-scope-select"
                value={scope}
                onChange={(e) => {
                  const nextScope = e.target.value as Exclude<RankingScope, "materi">;
                  const targetCampus =
                    nextScope === "campus" ? campus || availableCampuses[0] || "" : campus;
                  setScope(nextScope);
                  setLastGeneralScope(nextScope);
                  if (nextScope === "campus" && !campus && targetCampus) setCampus(targetCampus);
                  void loadRanking(period, nextScope, targetCampus, subject);
                }}
                className="rounded-full border px-4 py-1.5 text-xs font-medium outline-none sm:text-sm"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              >
                {GENERAL_SCOPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {scope === "campus" && (
                <>
                  <label htmlFor="ranking-campus-select" className="sr-only">
                    Pilih Fakultas Kedokteran atau Universitas
                  </label>
                  <select
                    id="ranking-campus-select"
                    value={campus}
                    onChange={(e) => {
                      setCampus(e.target.value);
                      void loadRanking(period, "campus", e.target.value, subject);
                    }}
                    className="max-w-[240px] rounded-full border px-4 py-1.5 text-xs font-medium outline-none sm:text-sm"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      color: "var(--dr-ink)",
                    }}
                  >
                    <option value="">Pilih FK / Universitas…</option>
                    {availableCampuses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}
        </div>

        {/* Periode di sisi kanan */}
        <div
          role="tablist"
          aria-label="Periode peringkat"
          className="inline-flex w-fit items-center gap-1 rounded-full border p-1"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
          }}
        >
          {PERIOD_TABS.map((p) => {
            const active = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPeriod(p.id);
                  void loadRanking(p.id, scope, campus, subject);
                }}
                className="rounded-full px-3.5 py-1 text-xs font-medium transition-colors motion-reduce:transition-none sm:text-sm"
                style={{
                  backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pintasan tipis hanya untuk materi yang sudah memiliki peserta */}
      {isMateriView && populatedSubjects.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 text-[11px]" style={{ color: "var(--dr-muted)" }}>
            Aktif saat ini:
          </span>
          {populatedSubjects.slice(0, 8).map((item) => {
            const active = item.code === subject;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => selectSubject(item.code)}
                className="dr-tabular inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors"
                style={{
                  borderColor: active ? "var(--dr-forest)" : "var(--dr-divider)",
                  backgroundColor: active ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                  color: active ? "var(--dr-forest)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span className="font-bold">{item.code}</span>
                <span className="hidden sm:inline">{item.label}</span>
                <span className="opacity-70">· {item.participantCount}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Kartu Papan Kehormatan (Honor Roll) */}
      <section
        className="overflow-hidden rounded-2xl border"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        {/* Masthead Honor Roll */}
        <div
          className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          <div className="space-y-1">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: "var(--dr-forest)" }}
            >
              Papan Kehormatan · {periodLabel}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className="font-editorial text-2xl leading-tight sm:text-[26px]"
                style={{ color: "var(--dr-ink)" }}
              >
                {boardTitle}
              </h2>
              {isMateriView && activeSubjectInfo && (
                <span
                  className="dr-tabular rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-forest)",
                  }}
                >
                  {activeSubjectInfo.code}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="dr-tabular rounded-full border px-3 py-1"
              style={{
                borderColor: "var(--dr-divider)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-muted)",
              }}
            >
              {loading ? "Memperbarui…" : `${data.totalParticipants} sejawat`}
            </span>
            {data.myEntry && (
              <span
                className="dr-tabular rounded-full border px-3 py-1 font-medium"
                style={{
                  borderColor: "rgba(180, 83, 9, 0.25)",
                  backgroundColor: "rgba(180, 83, 9, 0.06)",
                  color: "var(--dr-ink)",
                }}
              >
                Posisimu{" "}
                <strong style={{ color: "var(--dr-forest)" }}>
                  {isMateriView ? `${subject} #${data.myEntry.rank}` : `#${data.myEntry.rank}`}
                </strong>
                {" · "}Indeks <strong>{data.myEntry.compositeScore}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Isi Daftar Peringkat */}
        {data.entries.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
              Belum ada sejawat tercatat pada papan ini.
            </p>
            <p
              className="mx-auto mt-1.5 max-w-[46ch] text-sm"
              style={{ color: "var(--dr-muted)" }}
            >
              {isMateriView && activeSubjectInfo
                ? `Jadilah sejawat pertama yang meraih gelar ${activeSubjectInfo.code} #1 dengan menuntaskan Posttest di modul ${activeSubjectInfo.label}.`
                : "Selesaikan Posttest pertamamu di halaman Materi untuk mulai mencatat skor."}
            </p>
            <Link
              href="/materi"
              className="mt-5 inline-block rounded-full px-5 py-2 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              Mulai belajar
            </Link>
          </div>
        ) : (
          <>
            <div
              className="grid grid-cols-[44px_1fr_auto] items-center gap-3 border-b px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] sm:px-6"
              style={{
                borderColor: "var(--dr-divider)",
                color: "var(--dr-muted)",
              }}
            >
              <span>Peringkat</span>
              <span>Sejawat</span>
              <span className="text-right">Indeks</span>
            </div>

            <ol className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
              {data.entries.map((entry) => {
                const slug = cleanHandle(entry.handle);
                const isMe = data.myEntry?.userId === entry.userId;
                const topRank: TopRank | null =
                  entry.rank === 1 || entry.rank === 2 || entry.rank === 3 ? entry.rank : null;
                const medal = topRank ? RANK_MEDAL[topRank] : null;
                const subline =
                  entry.academicAffiliation ||
                  STAGE_LABEL[entry.educationStage] ||
                  entry.educationStage;
                const initial = (entry.displayName || "S").slice(0, 1).toUpperCase();

                const visibleTags = isMateriView
                  ? topRank
                    ? [
                        {
                          code: subject,
                          label: activeSubjectInfo?.label ?? subject,
                          rank: topRank,
                        },
                      ]
                    : []
                  : entry.subjectTags.slice(0, 4);

                return (
                  <li
                    key={entry.userId}
                    className="grid grid-cols-[44px_1fr_auto] items-center gap-3 px-5 py-4 transition-colors motion-reduce:transition-none sm:px-6"
                    style={{
                      backgroundColor: isMe ? "var(--dr-surface-soft)" : "transparent",
                      boxShadow: isMe ? "inset 3px 0 0 var(--dr-forest)" : "none",
                    }}
                  >
                    {/* Nomor / Medali Peringkat */}
                    <div className="flex items-center">
                      {medal ? (
                        <span
                          className="dr-tabular inline-flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold"
                          style={{
                            backgroundColor: medal.bg,
                            borderColor: medal.border,
                            color: medal.text,
                          }}
                        >
                          {entry.rank}
                        </span>
                      ) : (
                        <span
                          className="dr-tabular pl-2 text-sm font-semibold"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {entry.rank}
                        </span>
                      )}
                    </div>

                    {/* Identitas Sejawat */}
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Link
                        href={`/u/${slug}`}
                        aria-label={`Buka profil ${entry.displayName}`}
                        className="shrink-0"
                      >
                        {entry.avatarUrl ? (
                          <img
                            src={entry.avatarUrl}
                            alt={entry.displayName}
                            className="h-10 w-10 rounded-full object-cover"
                            style={{
                              boxShadow: medal ? `0 0 0 2px ${medal.ring}` : "none",
                            }}
                          />
                        ) : (
                          <div
                            className="font-editorial flex h-10 w-10 items-center justify-center rounded-full text-sm"
                            style={{
                              backgroundColor: "var(--dr-surface-soft)",
                              color: "var(--dr-forest)",
                              boxShadow: medal ? `0 0 0 2px ${medal.ring}` : "none",
                            }}
                          >
                            {initial}
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/u/${slug}`}
                            className="truncate text-sm font-semibold hover:underline sm:text-[15px]"
                            style={{ color: "var(--dr-ink)" }}
                          >
                            {entry.displayName}
                          </Link>
                          {!isMateriView && topRank && (
                            <RankHandlePill handle={slug} rank={topRank} href={`/u/${slug}`} />
                          )}
                          {visibleTags.map((tag) => (
                            <SubjectRankBadge
                              key={`${tag.code}-${tag.rank}`}
                              code={tag.code}
                              rank={tag.rank}
                              label={tag.label}
                            />
                          ))}
                        </div>
                        <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                          {subline}
                          <span className="hidden sm:inline">
                            {" · "}
                            {entry.modulesCompleted} modul · Rerata {entry.avgPosttest}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Indeks Skor */}
                    <div className="dr-tabular text-right">
                      <p
                        className="text-base font-bold tracking-tight sm:text-lg"
                        style={{ color: "var(--dr-ink)" }}
                      >
                        {entry.compositeScore}
                      </p>
                      {entry.totalImprovement > 0 && (
                        <p className="text-[11px] font-medium" style={{ color: "var(--dr-forest)" }}>
                          +{entry.totalImprovement} bonus
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      {/* Panel Aturan Penilaian (ringkas & dapat dibuka-tutup) */}
      <section
        className="rounded-2xl border px-5 py-4"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          aria-expanded={showRules}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex min-w-0 items-center gap-3">
            <BrotyPortrait
              emotion="proud"
              size={40}
              className="shrink-0 border"
              style={{ borderColor: "var(--dr-border)" }}
            />
            <div className="min-w-0">
              <h3 className="font-editorial text-base leading-snug sm:text-lg">
                Bagaimana sistem peringkat dihitung?
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                Dinilai otomatis di server dari{" "}
                <strong style={{ color: "var(--dr-ink)" }}>Posttest percobaan pertama</strong> dan
                dikunci agar adil lintas kampus.
              </p>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              borderColor: "var(--dr-border)",
              color: "var(--dr-muted)",
              backgroundColor: "var(--dr-paper)",
            }}
          >
            {showRules ? "Tutup" : "Lihat rumus"}
          </span>
        </button>

        {showRules && (
          <div
            className="mt-4 grid grid-cols-1 gap-3.5 border-t pt-4 sm:grid-cols-3"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                1. Rumus Indeks
              </p>
              <p
                className="dr-tabular mt-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-ink)" }}
              >
                Skor Posttest + Bonus Kenaikan (maks. +20)
              </p>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Bonus sebesar 25% dari selisih kenaikan Posttest terhadap Pretest (maksimal +20
                poin per modul agar adil).
              </p>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                2. Jika Skor Seri
              </p>
              <ol
                className="mt-2 space-y-1 text-xs leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                <li>
                  <strong style={{ color: "var(--dr-ink)" }}>1.</strong> Rata-rata skor Posttest
                </li>
                <li>
                  <strong style={{ color: "var(--dr-ink)" }}>2.</strong> Jumlah modul tuntas
                </li>
                <li>
                  <strong style={{ color: "var(--dr-ink)" }}>3.</strong> Konsistensi aktivitas belajar
                </li>
              </ol>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
            >
              <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                3. Keistimewaan Top 3 & Tag Materi
              </p>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Top 3 global mendapat pil mahkota, dan Top 3 tiap sistem mendapat tag 4 huruf
                khusus.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <RankHandlePill handle="rank1" rank={1} />
                <SubjectRankBadge code="OBGY" rank={1} label="Reproduksi" />
                <SubjectRankBadge code="ORTH" rank={2} label="Muskuloskeletal" />
                <SubjectRankBadge code="PEDI" rank={3} label="Pediatri & Neonatal" />
                <SubjectRankBadge code="OSCE" rank={1} label="OSCE & Keterampilan Klinis" />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
