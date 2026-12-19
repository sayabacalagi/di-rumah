"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useState } from "react";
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
} from "@/lib/ranking/leaderboard";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

const VIEW_TABS = [
  { id: "umum", label: "Peringkat umum" },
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
  const [loading, setLoading] = useState(false);

  const isMateriView = scope === "materi";

  async function loadRanking(
    nextPeriod: RankingPeriod,
    nextScope: RankingScope,
    nextCampus: string,
    nextSubject: string
  ) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period: nextPeriod, scope: nextScope });
      if (nextScope === "campus" && nextCampus) qs.set("campus", nextCampus);
      if (nextScope === "materi" && nextSubject) qs.set("subject", nextSubject);
      const res = await fetch(`/api/ranking?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.ok) {
        const nextData = json as RankingResponse;
        setData(nextData);
        if (nextScope === "materi" && nextData.subject) {
          setSubject(nextData.subject);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  const availableCampuses = Array.from(
    new Set([...(userCampus ? [userCampus] : []), ...data.campuses])
  ).sort((a, b) => a.localeCompare(b, "id"));

  const activeSubjectInfo = data.subjects.find((s) => s.code === subject) ?? null;

  return (
    <div className="space-y-6">
      {/* Baris kontrol utama: Tab Umum / Per Materi + Periode + Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Jenis papan peringkat"
            className="inline-flex w-fit items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--dr-surface-soft)" }}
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
                      setScope(lastGeneralScope);
                      void loadRanking(period, lastGeneralScope, campus, subject);
                    }
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm"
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

          <div
            role="tablist"
            aria-label="Periode peringkat"
            className="inline-flex w-fit items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "var(--dr-surface-soft)" }}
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
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm"
                  style={{
                    backgroundColor: active ? "var(--dr-surface)" : "transparent",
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

        {!isMateriView && (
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
              className="rounded-full border px-4 py-2 text-xs font-medium outline-none sm:text-sm"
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
                  className="max-w-[240px] rounded-full border px-4 py-2 text-xs font-medium outline-none sm:text-sm"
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

      {/* Pemilih 4-huruf Per Materi */}
      {isMateriView && (
        <div
          className="rounded-2xl border p-3.5 sm:p-4"
          style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih materi">
            {data.subjects.map((item) => {
              const active = item.code === subject;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={`${item.code} — ${item.label}`}
                  onClick={() => {
                    setSubject(item.code);
                    void loadRanking(period, "materi", campus, item.code);
                  }}
                  className="dr-tabular inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors"
                  style={{
                    borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
                    color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <span className="font-bold tracking-wide">{item.code}</span>
                  <span className="hidden opacity-85 sm:inline">· {item.label}</span>
                  {item.participantCount > 0 && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: active
                          ? "rgba(255,255,255,0.18)"
                          : "var(--dr-surface-soft)",
                        color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                      }}
                    >
                      {item.participantCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {activeSubjectInfo && (
            <p className="mt-2.5 text-xs" style={{ color: "var(--dr-muted)" }}>
              Menampilkan peringkat khusus{" "}
              <strong style={{ color: "var(--dr-ink)" }}>
                {activeSubjectInfo.code} — {activeSubjectInfo.label}
              </strong>
            </p>
          )}
        </div>
      )}

      {/* Ringkasan status & posisi pengguna */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ color: "var(--dr-muted)" }}
      >
        <p className="dr-tabular">
          {loading ? "Memperbarui…" : `${data.totalParticipants} sejawat terdata`}
        </p>
        {data.myEntry && (
          <p className="dr-tabular">
            Posisimu saat ini:{" "}
            <strong style={{ color: "var(--dr-forest)" }}>
              {isMateriView ? `${subject} #${data.myEntry.rank}` : `#${data.myEntry.rank}`}
            </strong>
            {" · "}Indeks{" "}
            <strong style={{ color: "var(--dr-ink)" }}>{data.myEntry.compositeScore}</strong>
          </p>
        )}
      </div>

      {/* Daftar leaderboard flat dengan avatar, mahkota Top 3, & tag 4-huruf per materi */}
      {data.entries.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada peserta pada filter ini.</p>
          <p className="mx-auto mt-1.5 max-w-[46ch] text-sm" style={{ color: "var(--dr-muted)" }}>
            {isMateriView && activeSubjectInfo
              ? `Jadilah sejawat pertama yang meraih tag ${activeSubjectInfo.code} #1 dengan menuntaskan Posttest di modul ${activeSubjectInfo.label}.`
              : "Selesaikan posttest pertamamu di halaman Materi untuk mulai mencatat skor."}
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
        <div className="border-t" style={{ borderColor: "var(--dr-divider)" }}>
          <ol className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
            {data.entries.map((entry) => {
              const slug = cleanHandle(entry.handle);
              const isMe = data.myEntry?.userId === entry.userId;
              const topRank: TopRank | null =
                entry.rank === 1 || entry.rank === 2 || entry.rank === 3 ? entry.rank : null;
              const rankColor =
                entry.rank === 1
                  ? "#b45309"
                  : entry.rank === 2
                    ? "#64748b"
                    : entry.rank === 3
                      ? "#9a3412"
                      : "var(--dr-muted)";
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
                  className="grid grid-cols-[36px_1fr_auto] items-center gap-3 px-2 py-3.5 transition-colors sm:px-3"
                  style={{
                    backgroundColor: isMe ? "var(--dr-surface-soft)" : "transparent",
                  }}
                >
                  <span
                    className="dr-tabular text-base font-semibold sm:text-lg"
                    style={{ color: rankColor }}
                  >
                    {entry.rank}
                  </span>

                  <div className="flex min-w-0 items-center gap-3">
                    <Link
                      href={`/u/${slug}`}
                      aria-label={`Buka profil ${entry.displayName}`}
                      className="shrink-0"
                    >
                      {entry.avatarUrl ? (
                        <img
                          src={entry.avatarUrl}
                          alt={entry.displayName}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className="font-editorial flex h-9 w-9 items-center justify-center rounded-full text-sm"
                          style={{
                            backgroundColor: "var(--dr-surface-soft)",
                            color: "var(--dr-forest)",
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
                          className="truncate text-sm font-medium hover:underline sm:text-base"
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
                      </p>
                    </div>
                  </div>

                  <span
                    className="dr-tabular text-right text-sm font-semibold sm:text-base"
                    style={{ color: "var(--dr-ink)" }}
                  >
                    {entry.compositeScore}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Kotak Aturan & Perhitungan Peringkat bersama Seya */}
      <section className="dr-card p-6 sm:p-7">
        <div
          className="flex items-center gap-3.5 border-b pb-5"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          <BrotyPortrait
            emotion="proud"
            size={52}
            className="shrink-0 border"
            style={{ borderColor: "var(--dr-border)" }}
          />
          <div className="min-w-0">
            <h2 className="font-editorial text-xl leading-snug">
              Bagaimana sistem peringkat dihitung?
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
              Dinilai otomatis di server dari{" "}
              <strong style={{ color: "var(--dr-ink)" }}>Posttest percobaan pertama</strong> dan
              dikunci agar adil lintas kampus.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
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
              Bonus sebesar 25% dari selisih kenaikan Posttest terhadap Pretest (maksimal +20 poin per modul agar adil).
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
                <strong style={{ color: "var(--dr-ink)" }}>3.</strong> Total saldo XP belajar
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
              Top 3 global mendapat pil mahkota, dan Top 3 tiap sistem mendapat tag 4 huruf khusus.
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
      </section>
    </div>
  );
}
