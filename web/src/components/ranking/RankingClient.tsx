"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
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

const PERIOD_TABS = [
  { id: "all", label: "Sepanjang waktu" },
  { id: "monthly", label: "Bulan ini" },
] as const;

const SCOPE_TABS = [
  { id: "global", label: "Semua" },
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
  const [campus, setCampus] = useState<string>(initialData.campus || userCampus);
  const [loading, setLoading] = useState(false);

  async function loadRanking(
    nextPeriod: RankingPeriod,
    nextScope: RankingScope,
    nextCampus: string
  ) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ period: nextPeriod, scope: nextScope });
      if (nextScope === "campus" && nextCampus) qs.set("campus", nextCampus);
      const res = await fetch(`/api/ranking?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.ok) {
        setData(json as RankingResponse);
      }
    } finally {
      setLoading(false);
    }
  }

  const availableCampuses = Array.from(
    new Set([...(userCampus ? [userCampus] : []), ...data.campuses])
  ).sort((a, b) => a.localeCompare(b, "id"));

  return (
    <div className="space-y-6">
      {/* Baris kontrol periode & cakupan */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                    void loadRanking(p.id, scope, campus);
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm"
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

          <p className="dr-meta-row dr-tabular">
            <span>{loading ? "Memperbarui…" : `${data.totalParticipants} sejawat terdata`}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Cakupan peringkat"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SCOPE_TABS.map((sc) => {
              const active = scope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    const targetCampus =
                      sc.id === "campus" ? campus || availableCampuses[0] || "" : campus;
                    setScope(sc.id);
                    if (sc.id === "campus" && !campus && targetCampus) setCampus(targetCampus);
                    void loadRanking(period, sc.id, targetCampus);
                  }}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                    color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          {scope === "campus" && (
            <div className="w-full sm:w-auto sm:min-w-[260px]">
              <label htmlFor="ranking-campus-select" className="sr-only">
                Pilih Fakultas Kedokteran atau Universitas
              </label>
              <select
                id="ranking-campus-select"
                value={campus}
                onChange={(e) => {
                  setCampus(e.target.value);
                  void loadRanking(period, "campus", e.target.value);
                }}
                className="w-full rounded-xl border px-3.5 py-1.5 text-xs font-medium outline-none"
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
            </div>
          )}
        </div>
      </div>

      {/* Ringkasan posisi pengguna saat ini (satu baris subtle) */}
      {data.myEntry && (
        <div
          className="grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-xl px-4 py-3.5 sm:grid-cols-[48px_1fr_auto_auto] sm:px-5"
          style={{ backgroundColor: "var(--dr-surface-soft)" }}
        >
          <span
            className="dr-tabular text-xl font-semibold"
            style={{ color: "var(--dr-forest)" }}
          >
            #{data.myEntry.rank}
          </span>

          <div className="min-w-0">
            <p className="truncate text-base font-semibold">
              {data.myEntry.displayName}
            </p>
            <p className="dr-meta-row truncate">
              <span>Posisi kamu</span>
              <span aria-hidden="true">·</span>
              <span>@{cleanHandle(data.myEntry.handle)}</span>
              <span aria-hidden="true">·</span>
              <span className="dr-tabular">Posttest {data.myEntry.avgPosttest}%</span>
            </p>
          </div>

          <div className="text-right">
            <p className="dr-tabular text-base font-semibold" style={{ color: "var(--dr-ink)" }}>
              {data.myEntry.compositeScore}
            </p>
            <p className="text-xs sm:hidden" style={{ color: "var(--dr-muted)" }}>
              {data.myEntry.pointsBalance} XP
            </p>
          </div>

          <span
            className="dr-tabular hidden text-right text-xs font-medium sm:inline"
            style={{ color: "var(--dr-muted)" }}
          >
            {data.myEntry.pointsBalance} XP
          </span>
        </div>
      )}

      {/* Daftar leaderboard utama */}
      {data.entries.length === 0 ? (
        <div
          className="dr-card p-8 text-center"
          style={{ borderStyle: "dashed" }}
        >
          <p className="font-editorial text-xl">Belum ada peserta pada filter ini.</p>
          <p className="mx-auto mt-1.5 max-w-[50ch] text-sm" style={{ color: "var(--dr-muted)" }}>
            Selesaikan posttest pertamamu di halaman Materi untuk mencatat skor dan muncul di papan
            peringkat.
          </p>
          <Link
            href="/materi"
            className="mt-5 inline-block rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Mulai belajar
          </Link>
        </div>
      ) : (
        <div className="dr-card overflow-hidden">
          <div
            className="hidden grid-cols-[48px_1fr_96px_80px] items-center gap-4 border-b px-5 py-3 text-xs font-semibold uppercase tracking-wider sm:grid"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
          >
            <span>No</span>
            <span>Sejawat</span>
            <span className="text-right">Indeks</span>
            <span className="text-right">Poin</span>
          </div>

          <ol className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
            {data.entries.map((entry) => {
              const slug = cleanHandle(entry.handle);
              const isMe = data.myEntry?.userId === entry.userId;
              const rankColor =
                entry.rank === 1
                  ? "var(--dr-forest)"
                  : entry.rank <= 3
                    ? "var(--dr-terracotta)"
                    : "var(--dr-muted)";

              return (
                <li
                  key={entry.userId}
                  className="grid grid-cols-[48px_1fr_auto] items-center gap-4 px-4 py-4 sm:grid-cols-[48px_1fr_96px_80px] sm:px-5"
                  style={{
                    backgroundColor: isMe ? "var(--dr-surface-soft)" : "transparent",
                  }}
                >
                  <span
                    className="dr-tabular text-xl font-semibold"
                    style={{ color: rankColor }}
                  >
                    {entry.rank}
                  </span>

                  <div className="min-w-0">
                    <Link
                      href={`/u/${slug}`}
                      className="block truncate text-base font-medium hover:underline"
                      style={{ color: "var(--dr-ink)" }}
                    >
                      {entry.displayName}
                    </Link>
                    <p className="dr-meta-row truncate">
                      <span>@{slug}</span>
                      <span aria-hidden="true">·</span>
                      <span>{STAGE_LABEL[entry.educationStage] ?? entry.educationStage}</span>
                      {entry.academicAffiliation && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{entry.academicAffiliation}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="dr-tabular">
                        {entry.modulesCompleted} modul · {entry.avgPosttest}%
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className="dr-tabular text-base font-semibold"
                      style={{ color: "var(--dr-ink)" }}
                    >
                      {entry.compositeScore}
                    </p>
                    <p className="dr-tabular text-xs sm:hidden" style={{ color: "var(--dr-muted)" }}>
                      {entry.pointsBalance} XP
                    </p>
                  </div>

                  <span
                    className="dr-tabular hidden text-right text-xs font-medium sm:inline"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    {entry.pointsBalance} XP
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Penjelasan rumus yang tenang */}
      <details
        className="dr-card px-5 py-4"
        style={{ color: "var(--dr-muted)" }}
      >
        <summary
          className="flex cursor-pointer list-none items-center justify-between text-sm font-medium"
          style={{ color: "var(--dr-ink)" }}
        >
          <span>Cara menghitung indeks &amp; poin</span>
          <ChevronDown className="h-4 w-4 shrink-0" style={{ color: "var(--dr-muted)" }} />
        </summary>
        <p className="mt-3 max-w-[65ch] text-sm leading-relaxed">
          Indeks capaian dihitung dari total skor posttest percobaan pertama ditambah bonus
          kenaikan dari pretest. Skor dikunci di server pada percobaan pertama agar adil. Poin
          belajar (+10 pretest, +30 posttest, +20 bonus ≥ 80%) dapat dipantau di halaman{" "}
          <Link
            href="/raport"
            className="font-medium underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Rapor
          </Link>
          .
        </p>
      </details>
    </div>
  );
}
