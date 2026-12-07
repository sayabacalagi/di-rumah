"use client";

import Link from "next/link";
import { useState } from "react";
import { Award, Medal, Sparkles, Trophy } from "lucide-react";
import type {
  RankingPeriod,
  RankingResponse,
  RankingScope,
} from "@/lib/ranking/leaderboard";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik / Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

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

  const topThree = data.entries.slice(0, 3);
  const restEntries = data.entries.slice(3);
  const availableCampuses = Array.from(
    new Set([...(userCampus ? [userCampus] : []), ...data.campuses])
  ).sort((a, b) => a.localeCompare(b, "id"));

  return (
    <div className="space-y-6">
      <div
        className="space-y-3 rounded-2xl border p-4"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-xl p-1" style={{ backgroundColor: "var(--dr-surface-soft)" }}>
            {(
              [
                { id: "all", label: "All-Time" },
                { id: "monthly", label: "Bulan Ini" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPeriod(p.id);
                  void loadRanking(p.id, scope, campus);
                }}
                className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: period === p.id ? "var(--dr-surface)" : "transparent",
                  color: period === p.id ? "var(--dr-forest)" : "var(--dr-muted)",
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            {loading ? "Memperbarui..." : `${data.totalParticipants} sejawat terdata`}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "global", label: "Top Global" },
              { id: "preklinik", label: "Preklinik" },
              { id: "koas", label: "Klinik / Koas" },
              { id: "campus", label: "Per Universitas" },
            ] as const
          ).map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                const targetCampus =
                  sc.id === "campus" ? campus || availableCampuses[0] || "" : campus;
                setScope(sc.id);
                if (sc.id === "campus" && !campus && targetCampus) setCampus(targetCampus);
                void loadRanking(period, sc.id, targetCampus);
              }}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: scope === sc.id ? "var(--dr-forest)" : "var(--dr-paper)",
                color: scope === sc.id ? "var(--dr-on-primary)" : "var(--dr-muted)",
              }}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {scope === "campus" && (
          <div className="pt-1">
            <select
              aria-label="Pilih Fakultas Kedokteran"
              value={campus}
              onChange={(e) => {
                setCampus(e.target.value);
                void loadRanking(period, "campus", e.target.value);
              }}
              className="w-full rounded-xl border px-3.5 py-2 text-xs font-semibold outline-none sm:max-w-sm"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            >
              <option value="">Pilih FK / Universitas...</option>
              {availableCampuses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {data.myEntry && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4"
          style={{ borderColor: "var(--dr-forest)", backgroundColor: "var(--dr-surface-soft)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="font-editorial inline-flex h-10 w-10 items-center justify-center rounded-xl text-lg"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              #{data.myEntry.rank}
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
                Posisi Kamu Saat Ini
              </p>
              <p className="text-sm font-bold">
                {data.myEntry.displayName}{" "}
                <span className="font-normal" style={{ color: "var(--dr-muted)" }}>
                  {data.myEntry.handle}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-right text-xs">
            <div>
              <p style={{ color: "var(--dr-muted)" }}>Indeks</p>
              <p className="text-sm font-bold">{data.myEntry.compositeScore}</p>
            </div>
            <div>
              <p style={{ color: "var(--dr-muted)" }}>Rata Posttest</p>
              <p className="text-sm font-bold">{data.myEntry.avgPosttest}%</p>
            </div>
            <div>
              <p style={{ color: "var(--dr-muted)" }}>Poin</p>
              <p className="text-sm font-bold" style={{ color: "var(--dr-terracotta)" }}>
                {data.myEntry.pointsBalance} XP
              </p>
            </div>
          </div>
        </div>
      )}

      {data.entries.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <Trophy className="mx-auto h-8 w-8" style={{ color: "var(--dr-terracotta)" }} />
          <p className="font-editorial mt-3 text-xl">Papan peringkat masih menunggu peserta pertama.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Selesaikan Posttest pertamamu di halaman Materi untuk mencatat skor dan meraih Poin Belajar.
          </p>
          <Link
            href="/materi"
            className="mt-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Mulai Belajar &amp; Posttest →
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {topThree.map((entry) => {
              const slug = entry.handle.replace(/^@/, "");
              const accent =
                entry.rank === 1
                  ? "var(--dr-forest)"
                  : entry.rank === 2
                    ? "var(--dr-terracotta)"
                    : "var(--dr-sage)";
              return (
                <div
                  key={entry.userId}
                  className="flex flex-col justify-between rounded-2xl border p-5"
                  style={{
                    borderColor: entry.rank === 1 ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                        style={{ backgroundColor: accent, color: "var(--dr-on-primary)" }}
                      >
                        <Medal className="h-3.5 w-3.5" />
                        Peringkat #{entry.rank}
                      </span>
                      <span className="text-xs font-bold" style={{ color: "var(--dr-terracotta)" }}>
                        {entry.pointsBalance} XP
                      </span>
                    </div>

                    <Link
                      href={`/u/${slug}`}
                      className="font-editorial mt-3 block truncate text-xl hover:underline"
                    >
                      {entry.displayName}
                    </Link>
                    <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                      {entry.handle} • {STAGE_LABEL[entry.educationStage] ?? entry.educationStage}
                    </p>
                    {entry.academicAffiliation && (
                      <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
                        {entry.academicAffiliation}
                      </p>
                    )}
                  </div>

                  <div
                    className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-center text-xs"
                    style={{ borderColor: "var(--dr-border)" }}
                  >
                    <div>
                      <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                        Indeks
                      </p>
                      <p className="font-bold">{entry.compositeScore}</p>
                    </div>
                    <div>
                      <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                        Posttest
                      </p>
                      <p className="font-bold">{entry.avgPosttest}%</p>
                    </div>
                    <div>
                      <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                        Modul
                      </p>
                      <p className="font-bold">{entry.modulesCompleted}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {restEntries.length > 0 && (
            <div
              className="overflow-hidden rounded-2xl border"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <div className="divide-y" style={{ borderColor: "var(--dr-border)" }}>
                {restEntries.map((entry) => {
                  const slug = entry.handle.replace(/^@/, "");
                  return (
                    <div
                      key={entry.userId}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="w-8 shrink-0 text-center text-xs font-bold tabular-nums"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          #{entry.rank}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/u/${slug}`}
                            className="block truncate text-sm font-bold hover:underline"
                          >
                            {entry.displayName}{" "}
                            <span className="font-normal text-xs" style={{ color: "var(--dr-muted)" }}>
                              {entry.handle}
                            </span>
                          </Link>
                          <p className="truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
                            {STAGE_LABEL[entry.educationStage] ?? entry.educationStage}
                            {entry.academicAffiliation ? ` • ${entry.academicAffiliation}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-xs tabular-nums">
                        <span style={{ color: "var(--dr-muted)" }}>
                          {entry.modulesCompleted} modul
                        </span>
                        <span className="font-semibold">{entry.avgPosttest}%</span>
                        <span
                          className="rounded-md px-2 py-0.5 font-bold"
                          style={{
                            backgroundColor: "var(--dr-surface-soft)",
                            color: "var(--dr-forest)",
                          }}
                        >
                          {entry.compositeScore}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      <div
        className="flex items-start gap-2.5 rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          color: "var(--dr-muted)",
        }}
      >
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--dr-forest)" }} />
        <p>
          <strong>Rumus Adil Indeks Capaian:</strong> Total skor Posttest percobaan pertama + bonus
          kenaikan dari Pretest. Skor dikunci di server pada percobaan pertama agar adil dan tidak
          bisa di-<em>farming</em>. Poin Belajar (+10 Pretest, +30 Posttest, +20 bonus ≥ 80%) dapat
          dipantau di halaman{" "}
          <Link href="/raport" className="font-semibold underline" style={{ color: "var(--dr-forest)" }}>
            Raport
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
