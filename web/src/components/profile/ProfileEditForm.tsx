"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Camera, Check, Sparkles, Trash2 } from "lucide-react";
import { PERSONA_BADGES } from "@/lib/constants/badges";
import { INDONESIAN_FK_LIST } from "@/lib/constants/fk";

export interface CompletedAchievementOption {
  moduleSlug: string;
  title: string;
  systemName: string;
  score: number;
}

interface EditableProfile {
  display_name: string;
  bio: string;
  academic_affiliation: string;
  education_stage: string;
  study_focus?: string;
  status_text?: string | null;
  avatar_url?: string | null;
  pinned_achievements?: string[] | null;
  show_detailed_scores?: boolean;
  default_identity_mode: string;
}

const STATUS_PRESETS = [
  "Lagi blok",
  "Persiapan OSCE",
  "Jaga malam",
  "Stase koas",
  "Ulas UKMPPD",
  "Istirahat sejenak",
];

const INTEREST_BADGES = PERSONA_BADGES.filter((b) => b.group === "interest");
const VIBE_BADGES = PERSONA_BADGES.filter((b) => b.group === "vibe");

async function compressAvatarFile(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;

  const minDim = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minDim) / 2;
  const sy = (bitmap.height - minDim) / 2;
  ctx.drawImage(bitmap, sx, sy, minDim, minDim, 0, 0, size, size);
  bitmap.close();

  return await new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", 0.86);
  });
}

export function ProfileEditForm({
  profile,
  completedModules,
}: {
  profile: EditableProfile;
  completedModules: CompletedAchievementOption[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPresetFk = INDONESIAN_FK_LIST.includes(
    profile.academic_affiliation as (typeof INDONESIAN_FK_LIST)[number]
  );

  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url ?? null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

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
  const [statusText, setStatusText] = useState(profile.status_text || profile.study_focus || "");
  const [pinned, setPinned] = useState<string[]>(
    Array.isArray(profile.pinned_achievements) ? profile.pinned_achievements.slice(0, 3) : []
  );
  const [showDetailedScores, setShowDetailedScores] = useState(
    Boolean(profile.show_detailed_scores)
  );
  const [defaultIdentityMode, setDefaultIdentityMode] = useState<"pseudonymous" | "professional">(
    profile.default_identity_mode === "professional" ? "professional" : "pseudonymous"
  );

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setMsg("");
    setErr("");
    try {
      const compressed = await compressAvatarFile(file);
      const fd = new FormData();
      fd.append("file", new File([compressed], "avatar.jpg", { type: "image/jpeg" }));

      const res = await fetch("/api/profile/avatar", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Gagal mengunggah foto profil.");
        return;
      }
      setAvatarUrl(data.avatarUrl);
      setMsg("Foto profil diperbarui.");
      router.refresh();
    } catch {
      setErr("Gagal memproses foto. Coba gambar lain.");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Gagal menghapus foto profil.");
        return;
      }
      setAvatarUrl(null);
      setMsg("Foto profil dihapus.");
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function toggleBadge(token: string) {
    setPinned((prev) => {
      if (prev.includes(token)) return prev.filter((x) => x !== token);
      if (prev.length >= 3) return prev;
      return [...prev, token];
    });
  }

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
          studyFocus: statusText,
          statusText,
          pinnedAchievements: pinned,
          showDetailedScores,
          defaultIdentityMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Gagal menyimpan profil.");
        return;
      }
      setMsg("Personalisasi profil tersimpan.");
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
      className="space-y-8 border-t pt-8"
      style={{ borderColor: "var(--dr-divider)" }}
    >
      {/* 1. Foto Profil */}
      <div className="space-y-3">
        <h2 className="font-editorial text-2xl leading-snug">Foto profil</h2>
        <div className="flex flex-wrap items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-16 w-16 rounded-full border object-cover"
              style={{ borderColor: "var(--dr-border)" }}
            />
          ) : (
            <div
              className="font-editorial flex h-16 w-16 items-center justify-center rounded-full text-xl"
              style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
            >
              {(displayName || "S").slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              <Camera className="h-3.5 w-3.5" />
              {uploadingAvatar ? "Mengunggah…" : avatarUrl ? "Ganti foto" : "Tambah foto"}
            </button>

            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => void handleRemoveAvatar()}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-red-700 transition-opacity hover:opacity-80 disabled:opacity-50 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Identitas, Universitas & Jenjang */}
      <div
        className="space-y-4 border-t pt-8"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <h2 className="font-editorial text-2xl leading-snug">Identitas &amp; akademik</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-display-name"
              className="mb-1 block text-xs font-medium"
              style={{ color: "var(--dr-muted)" }}
            >
              Nama tampilan
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--dr-forest)]"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          </div>

          <div>
            <label
              htmlFor="profile-stage"
              className="mb-1 block text-xs font-medium"
              style={{ color: "var(--dr-muted)" }}
            >
              Jenjang / tahap studi
            </label>
            <select
              id="profile-stage"
              value={educationStage}
              onChange={(e) => setEducationStage(e.target.value)}
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--dr-forest)]"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <option value="preklinik">Preklinik (Tahun 1–4)</option>
              <option value="koas">Klinik / Koas</option>
              <option value="internship">Internship / Dokter Muda</option>
              <option value="dokter">Dokter</option>
              <option value="umum">Umum</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-campus"
            className="mb-1 block text-xs font-medium"
            style={{ color: "var(--dr-muted)" }}
          >
            Universitas / Fakultas Kedokteran
          </label>
          <select
            id="profile-campus"
            value={campusChoice}
            onChange={(e) => setCampusChoice(e.target.value)}
            className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <option value="">Belum memilih / Rahasiakan</option>
            {INDONESIAN_FK_LIST.map((fk) => (
              <option key={fk} value={fk}>
                {fk}
              </option>
            ))}
            <option value="__other__">FK / Kampus lainnya (ketik manual)</option>
          </select>
          {campusChoice === "__other__" && (
            <input
              type="text"
              value={customCampus}
              onChange={(e) => setCustomCampus(e.target.value)}
              placeholder="Ketik nama FK / kampusmu"
              className="mt-2 w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--dr-forest)]"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          )}
        </div>

        <div>
          <label
            htmlFor="profile-bio"
            className="mb-1 block text-xs font-medium"
            style={{ color: "var(--dr-muted)" }}
          >
            Bio singkat
          </label>
          <textarea
            id="profile-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ceritakan minat blok atau target belajarmu…"
            className="w-full resize-none rounded-xl border p-3 text-sm outline-none focus:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        </div>
      </div>

      {/* 3. Status Aktif + Preset */}
      <div
        className="space-y-3 border-t pt-8"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <label htmlFor="profile-status-input" className="block font-editorial text-2xl leading-snug">
          Status saat ini
        </label>
        <input
          id="profile-status-input"
          type="text"
          maxLength={80}
          value={statusText}
          onChange={(e) => setStatusText(e.target.value)}
          placeholder="Sedang fokus apa hari ini? (cth: Blok Kardio, Jaga malam)"
          className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--dr-forest)]"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
        <div className="flex flex-wrap gap-1.5">
          {STATUS_PRESETS.map((preset) => {
            const active = statusText === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setStatusText(active ? "" : preset)}
                className="rounded-full border px-3 py-1 text-xs transition-colors"
                style={{
                  borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                  color: active ? "var(--dr-forest)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Pilih 3 Badge Profil (Minat, Vibe ala Discord, & Pencapaian Modul) */}
      <div
        className="space-y-5 border-t pt-8"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl leading-snug">Badge profil publik</h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
              Pilih hingga 3 badge — bebas campur antara minat, vibe sejawat, atau pencapaian modul.
            </p>
          </div>
          <span className="dr-tabular text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
            {pinned.length}/3 dipilih
          </span>
        </div>

        {/* Minat Spesialis */}
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
            Minat spesialis
          </p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_BADGES.map((b) => {
              const selected = pinned.includes(b.id);
              const disabled = !selected && pinned.length >= 3;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleBadge(b.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40"
                  style={{
                    borderColor: selected ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: selected ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                    color: selected ? "var(--dr-forest)" : "var(--dr-ink)",
                    fontWeight: selected ? 600 : 400,
                  }}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Vibe & Humor Sejawat */}
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
            Vibe sejawat
          </p>
          <div className="flex flex-wrap gap-2">
            {VIBE_BADGES.map((b) => {
              const selected = pinned.includes(b.id);
              const disabled = !selected && pinned.length >= 3;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleBadge(b.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40"
                  style={{
                    borderColor: selected ? "var(--dr-terracotta)" : "var(--dr-border)",
                    backgroundColor: selected ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                    color: selected ? "var(--dr-terracotta)" : "var(--dr-ink)",
                    fontWeight: selected ? 600 : 400,
                  }}
                >
                  {selected ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3 w-3 opacity-60" />
                  )}
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pencapaian Modul */}
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
            Pencapaian modul tuntas
          </p>
          {completedModules.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Selesaikan posttest modul materi untuk membuka badge pencapaian belajar.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {completedModules.map((mod) => {
                const selected = pinned.includes(mod.moduleSlug);
                const disabled = !selected && pinned.length >= 3;
                return (
                  <button
                    key={mod.moduleSlug}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleBadge(mod.moduleSlug)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40"
                    style={{
                      borderColor: selected ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: selected ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                      color: selected ? "var(--dr-forest)" : "var(--dr-ink)",
                      fontWeight: selected ? 600 : 400,
                    }}
                  >
                    {selected ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Award className="h-3.5 w-3.5 opacity-60" />
                    )}
                    <span className="max-w-[200px] truncate">{mod.title}</span>
                    <span className="dr-tabular opacity-60">{mod.score}%</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Preferensi Privasi & Identitas Default */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="profile-identity-mode" style={{ color: "var(--dr-muted)" }}>
              Identitas default:
            </label>
            <select
              id="profile-identity-mode"
              value={defaultIdentityMode}
              onChange={(e) =>
                setDefaultIdentityMode(e.target.value as "pseudonymous" | "professional")
              }
              className="bg-transparent font-medium outline-none"
              style={{ color: "var(--dr-ink)" }}
            >
              <option value="pseudonymous">@handle</option>
              <option value="professional">Profesional</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={showDetailedScores}
              onChange={(e) => setShowDetailedScores(e.target.checked)}
            />
            <span>Tampilkan nilai Posttest di badge modul publik</span>
          </label>
        </div>
      </div>

      {msg && (
        <p className="text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
          {msg}
        </p>
      )}
      {err && <p className="text-xs font-medium text-red-700 dark:text-red-300">{err}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
      >
        {saving ? "Menyimpan…" : "Simpan personalisasi"}
      </button>
    </form>
  );
}
