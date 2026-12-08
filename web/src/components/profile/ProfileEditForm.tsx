"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { INDONESIAN_FK_LIST } from "@/lib/constants/fk";

interface EditableProfile {
  display_name: string;
  bio: string;
  academic_affiliation: string;
  education_stage: string;
  study_focus?: string;
  show_detailed_scores?: boolean;
  default_identity_mode: string;
}

export function ProfileEditForm({ profile }: { profile: EditableProfile }) {
  const router = useRouter();
  const isPresetFk = INDONESIAN_FK_LIST.includes(
    profile.academic_affiliation as (typeof INDONESIAN_FK_LIST)[number]
  );

  const [displayName, setDisplayName] = useState(profile.display_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [educationStage, setEducationStage] = useState(profile.education_stage || "preklinik");
  const [campusChoice, setCampusChoice] = useState(
    !profile.academic_affiliation
      ? ""
      : isPresetFk
        ? profile.academic_affiliation
        : "__other__"
  );
  const [customCampus, setCustomCampus] = useState(
    !profile.academic_affiliation || isPresetFk ? "" : profile.academic_affiliation
  );
  const [studyFocus, setStudyFocus] = useState(profile.study_focus || "");
  const [showDetailedScores, setShowDetailedScores] = useState(
    Boolean(profile.show_detailed_scores)
  );
  const [defaultIdentityMode, setDefaultIdentityMode] = useState<"pseudonymous" | "professional">(
    profile.default_identity_mode === "professional" ? "professional" : "pseudonymous"
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setErr("");

    const academicAffiliation =
      campusChoice === "__other__" ? customCampus.trim() : campusChoice;

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          academicAffiliation,
          educationStage,
          studyFocus,
          showDetailedScores,
          defaultIdentityMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Gagal menyimpan profil.");
        return;
      }
      setMsg("Profil & preferensi personifikasi tersimpan.");
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSave}
      className="space-y-4 rounded-2xl border p-5"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-editorial text-xl">Personifikasi &amp; Identitas Akademik</h2>
        <span className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
          Fakultas Kedokteran &amp; Tahap Studi
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">Nama Tampilan</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Tahap Studi</label>
          <select
            value={educationStage}
            onChange={(e) => setEducationStage(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <option value="preklinik">Preklinik (Tahun 1–4)</option>
            <option value="koas">Klinik / Koas</option>
            <option value="internship">Internship / Dokter Muda</option>
            <option value="dokter">Dokter</option>
            <option value="umum">Umum</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">Universitas / Fakultas Kedokteran</label>
          <select
            value={campusChoice}
            onChange={(e) => setCampusChoice(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <option value="">Belum memilih / Rahasiakan</option>
            {INDONESIAN_FK_LIST.map((fk) => (
              <option key={fk} value={fk}>
                {fk}
              </option>
            ))}
            <option value="__other__">FK / Kampus Lainnya (ketik manual)</option>
          </select>
          {campusChoice === "__other__" && (
            <input
              type="text"
              value={customCampus}
              onChange={(e) => setCustomCampus(e.target.value)}
              placeholder="Ketik nama FK / kampusmu"
              className="mt-2 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            />
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Fokus / Status Belajar Saat Ini</label>
          <input
            type="text"
            value={studyFocus}
            onChange={(e) => setStudyFocus(e.target.value)}
            placeholder="Contoh: Blok Kardiovaskular / Stase ObsGyn"
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold">Bio Singkat</label>
        <textarea
          rows={2}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Ceritakan minat blok, target OSCE/UKMPPD, atau catatan belajarmu..."
          className="w-full resize-none rounded-xl border p-3 text-sm outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold">Mode Identitas Default:</label>
          <select
            value={defaultIdentityMode}
            onChange={(e) =>
              setDefaultIdentityMode(e.target.value as "pseudonymous" | "professional")
            }
            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <option value="pseudonymous">as @handle</option>
            <option value="professional">Profesional</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={showDetailedScores}
            onChange={(e) => setShowDetailedScores(e.target.checked)}
          />
          <span>Tampilkan rincian nilai Posttest di profil publik</span>
        </label>
      </div>

      {msg && (
        <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
          {msg}
        </p>
      )}
      {err && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{err}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
      >
        {saving ? "Menyimpan..." : "Simpan Personifikasi"}
      </button>
    </form>
  );
}
