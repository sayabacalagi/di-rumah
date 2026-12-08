"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useState } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { RankHandlePill, type TopRank } from "@/components/ranking/RankHandlePill";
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

const SCOPE_OPTIONS = [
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
    <div className="space-y-8">
      {/* Kontrol filter 1 baris */}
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

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="ranking-scope-select" className="sr-only">
            Cakupan peringkat
          </label>
          <select
            id="ranking-scope-select"
            value={scope}
            onChange={(e) => {
              const nextScope = e.target.value as RankingScope;
              const targetCampus =
                nextScope === "campus" ? campus || availableCampuses[0] || "" : campus;
              setScope(nextScope);
              if (nextScope === "campus" && !campus && targetCampus) setCampus(targetCampus);
              void loadRanking(period, nextScope, targetCampus);
            }}
            className="rounded-full border px-4 py-2 text-xs font-medium outline-none sm:text-sm"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          >
            {SCOPE_OPTIONS.map((opt) => (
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
                  void loadRanking(period, "campus", e.target.value);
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
      </div>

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
            <strong style={{ color: "var(--dr-forest)" }}>#{data.myEntry.rank}</strong>
            {" · "}Indeks{" "}
            <strong style={{ color: "var(--dr-ink)" }}>{data.myEntry.compositeScore}</strong>
          </p>
        )}
      </div>

      {/* Daftar leaderboard flat dengan avatar & mahkota Top 3 */}
      {data.entries.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada peserta pada filter ini.</p>
          <p className="mx-auto mt-1.5 max-w-[46ch] text-sm" style={{ color: "var(--dr-muted)" }}>
            Selesaikan posttest pertamamu di halaman Materi untuk mulai mencatat skor.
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
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/u/${slug}`}
                          className="truncate text-sm font-medium hover:underline sm:text-base"
                          style={{ color: "var(--dr-ink)" }}
                        >
                          {entry.displayName}
                        </Link>
                        {topRank && (
                          <RankHandlePill handle={slug} rank={topRank} href={`/u/${slug}`} />
                        )}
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
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <BrotyPortrait
            emotion="explaining"
            size={64}
            className="shrink-0 border"
            style={{ borderColor: "var(--dr-border)" }}
          />

          <div className="min-w-0 flex-1 space-y-3">
            <h2 className="font-editorial text-xl leading-snug">
              Bagaimana sistem peringkat dihitung?
            </h2>

            <p className="dr-justify text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              Setiap kali kamu menuntaskan sebuah modul materi, sistem menilai jawaban{" "}
              <strong style={{ color: "var(--dr-ink)" }}>Posttest percobaan pertama</strong>{" "}
              secara langsung di server dan menguncinya agar tidak bisa diulang demi menjaga
              keadilan lintas kampus.
            </p>

            <ul className="space-y-1.5 text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              <li className="dr-justify">
                <strong style={{ color: "var(--dr-ink)" }}>Rumus Indeks:</strong>{" "}
                <span className="dr-tabular">
                  Total Skor Posttest + Bonus Kenaikan (Posttest &minus; Pretest jika skor naik)
                </span>
                . Makin banyak modul yang kamu tuntaskan dan makin besar peningkatan pemahamanmu
                dari Pretest ke Posttest, makin tinggi indeksmu.
              </li>
              <li className="dr-justify">
                <strong style={{ color: "var(--dr-ink)" }}>Penentuan jika seri:</strong> Jika dua
                sejawat memiliki indeks sama, urutan ditentukan berturut-turut dari rata-rata skor
                Posttest, jumlah modul tuntas, lalu saldo XP belajar.
              </li>
              <li className="dr-justify">
                <strong style={{ color: "var(--dr-ink)" }}>Keistimewaan Top 3:</strong> Sejawat di
                peringkat 1, 2, dan 3 otomatis mendapatkan pil{" "}
                <strong style={{ color: "var(--dr-ink)" }}>
                  @handle bermahkota Emas, Perak, dan Perunggu
                </strong>{" "}
                yang tampil di Feed, Profil Publik, dan Papan Peringkat.
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <RankHandlePill handle="rank1" rank={1} />
              <RankHandlePill handle="rank2" rank={2} />
              <RankHandlePill handle="rank3" rank={3} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
