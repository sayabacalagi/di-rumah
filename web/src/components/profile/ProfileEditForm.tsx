"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Camera,
  Check,
  ClipboardCheck,
  Coffee,
  Compass,
  Flame,
  GraduationCap,
  Moon,
  RotateCcw,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { BrotyPortrait, avatarTokenToEmotion } from "@/components/broty/BrotyPortrait";
import { ModuleHonorPill, PersonaBadgePill } from "@/components/profile/ProfileBadgePill";
import { RankHandlePill, SubjectRankBadge } from "@/components/ranking/RankHandlePill";
import { PERSONA_BADGES, getPersonaBadge } from "@/lib/constants/badges";
import { INDONESIAN_FK_LIST, getDominionByCampus } from "@/lib/constants/fk";
import type { SubjectRankTag } from "@/lib/ranking/leaderboard";
import { getBannerStyle, getFrameStyle, getThemeAccent } from "@/lib/shop/cosmetics";

export interface CompletedAchievementOption {
  moduleSlug: string;
  canonicalSlug: string;
  title: string;
  systemName: string;
  systemCode: string;
  score: number;
}

interface EditableProfile {
  handle: string;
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
  points_balance?: number;
  equipped_frame?: string | null;
  equipped_banner?: string | null;
  equipped_theme?: string | null;
  equipped_avatar?: string | null;
}

interface PreviewHonors {
  profileRank: 1 | 2 | 3 | null;
  overallRank: number | null;
  subjectTags: SubjectRankTag[];
}

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

const STATUS_PRESETS = [
  { label: "Lagi blok", icon: "book" },
  { label: "Persiapan OSCE", icon: "clipboard" },
  { label: "Jaga malam", icon: "moon" },
  { label: "Stase koas", icon: "stethoscope" },
  { label: "Ulas UKMPPD", icon: "flame" },
  { label: "Istirahat sejenak", icon: "coffee" },
] as const;

function renderPresetIcon(icon: (typeof STATUS_PRESETS)[number]["icon"]) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (icon) {
    case "book":
      return <BookOpen className={cls} aria-hidden="true" />;
    case "clipboard":
      return <ClipboardCheck className={cls} aria-hidden="true" />;
    case "moon":
      return <Moon className={cls} aria-hidden="true" />;
    case "stethoscope":
      return <Stethoscope className={cls} aria-hidden="true" />;
    case "flame":
      return <Flame className={cls} aria-hidden="true" />;
    case "coffee":
      return <Coffee className={cls} aria-hidden="true" />;
  }
}

const INTEREST_BADGES = PERSONA_BADGES.filter((b) => b.group === "interest");
const VIBE_BADGES = PERSONA_BADGES.filter((b) => b.group === "vibe");

type BadgeTab = "interest" | "vibe" | "module";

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
  honors,
  afterForm,
}: {
  profile: EditableProfile;
  completedModules: CompletedAchievementOption[];
  honors?: PreviewHonors;
  afterForm?: ReactNode;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPresetFk = INDONESIAN_FK_LIST.includes(
    profile.academic_affiliation as (typeof INDONESIAN_FK_LIST)[number]
  );

  const initialSnapshot = useMemo(() => {
    const campusChoice = !profile.academic_affiliation
      ? ""
      : isPresetFk
        ? profile.academic_affiliation
        : "__other__";
    const customCampus =
      !profile.academic_affiliation || isPresetFk ? "" : profile.academic_affiliation;
    return {
      displayName: profile.display_name || "",
      bio: profile.bio || "",
      educationStage: profile.education_stage || "preklinik",
      campusChoice,
      customCampus,
      statusText: profile.status_text || profile.study_focus || "",
      pinned: Array.isArray(profile.pinned_achievements)
        ? profile.pinned_achievements.slice(0, 3)
        : [],
      showDetailedScores: Boolean(profile.show_detailed_scores),
      defaultIdentityMode: (profile.default_identity_mode === "professional"
        ? "professional"
        : "pseudonymous") as "pseudonymous" | "professional",
    };
  }, [profile, isPresetFk]);

  const [savedSnap, setSavedSnap] = useState(initialSnapshot);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url ?? null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [displayName, setDisplayName] = useState(initialSnapshot.displayName);
  const [bio, setBio] = useState(initialSnapshot.bio);
  const [educationStage, setEducationStage] = useState(initialSnapshot.educationStage);
  const [campusChoice, setCampusChoice] = useState(initialSnapshot.campusChoice);
  const [customCampus, setCustomCampus] = useState(initialSnapshot.customCampus);
  const [statusText, setStatusText] = useState(initialSnapshot.statusText);
  const [pinned, setPinned] = useState<string[]>(initialSnapshot.pinned);
  const [showDetailedScores, setShowDetailedScores] = useState(initialSnapshot.showDetailedScores);
  const [defaultIdentityMode, setDefaultIdentityMode] = useState<"pseudonymous" | "professional">(
    initialSnapshot.defaultIdentityMode
  );
  const [badgeTab, setBadgeTab] = useState<BadgeTab>("interest");

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const academicAffiliation =
    campusChoice === "__other__" ? customCampus.trim() : campusChoice;

  const isDirty = useMemo(() => {
    return (
      displayName !== savedSnap.displayName ||
      bio !== savedSnap.bio ||
      educationStage !== savedSnap.educationStage ||
      campusChoice !== savedSnap.campusChoice ||
      customCampus !== savedSnap.customCampus ||
      statusText !== savedSnap.statusText ||
      showDetailedScores !== savedSnap.showDetailedScores ||
      defaultIdentityMode !== savedSnap.defaultIdentityMode ||
      JSON.stringify(pinned) !== JSON.stringify(savedSnap.pinned)
    );
  }, [
    displayName,
    bio,
    educationStage,
    campusChoice,
    customCampus,
    statusText,
    showDetailedScores,
    defaultIdentityMode,
    pinned,
    savedSnap,
  ]);

  const moduleBySlug = useMemo(
    () => new Map(completedModules.map((m) => [m.moduleSlug, m])),
    [completedModules]
  );

  const bannerVis = getBannerStyle(
    String(profile.equipped_banner ?? "banner_paper").replace(/^banner_/, "")
  );
  const frameVis = getFrameStyle(
    String(profile.equipped_frame ?? "frame_classic").replace(/^frame_/, "")
  );
  const themeVis = getThemeAccent(
    String(profile.equipped_theme ?? "theme_editorial").replace(/^theme_/, "")
  );
  const previewDominion = academicAffiliation
    ? getDominionByCampus(academicAffiliation)
    : null;
  const cleanHandle = String(profile.handle || "").replace(/^@+/, "");

  function resetChanges() {
    setDisplayName(savedSnap.displayName);
    setBio(savedSnap.bio);
    setEducationStage(savedSnap.educationStage);
    setCampusChoice(savedSnap.campusChoice);
    setCustomCampus(savedSnap.customCampus);
    setStatusText(savedSnap.statusText);
    setPinned(savedSnap.pinned);
    setShowDetailedScores(savedSnap.showDetailedScores);
    setDefaultIdentityMode(savedSnap.defaultIdentityMode);
    setMsg("");
    setErr("");
  }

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
      setSavedSnap({
        displayName,
        bio,
        educationStage,
        campusChoice,
        customCampus,
        statusText,
        pinned,
        showDetailedScores,
        defaultIdentityMode,
      });
      setMsg("Personalisasi profil tersimpan.");
      router.refresh();
    } catch {
      setErr("Koneksi bermasalah.");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    borderColor: "var(--dr-divider)",
    backgroundColor: "var(--dr-paper)",
    color: "var(--dr-ink)",
  };

  const selectClass =
    "dr-select w-full appearance-none rounded-lg border px-3.5 py-2.5 pr-9 text-sm outline-none transition focus:border-[var(--dr-forest)]";

  function renderResolvedBadge(token: string, compact = false) {
    const persona = getPersonaBadge(token);
    if (persona) {
      return <PersonaBadgePill key={token} badge={persona} compact={compact} />;
    }
    const mod = moduleBySlug.get(token);
    if (mod) {
      return (
        <ModuleHonorPill
          key={token}
          title={mod.title}
          systemCode={mod.systemCode}
          systemName={mod.systemName}
          score={mod.score}
          showScore={showDetailedScores}
          compact={compact}
        />
      );
    }
    return null;
  }

  const previewBadges = pinned.slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-7">
      {/* Kolom Kiri: Kartu Pengaturan + Keamanan Akun */}
      <div className="min-w-0 space-y-5">
        <form onSubmit={onSave} className="space-y-5">
          {/* 1. Kartu Identitas, Foto & Akademik */}
          <section
            className="space-y-5 rounded-2xl border p-5 sm:p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5" style={{ borderColor: "var(--dr-divider)" }}>
              <div className="flex items-center gap-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-16 w-16 shrink-0 rounded-full object-cover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                    style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
                  />
                ) : (
                  <BrotyPortrait
                    emotion={avatarTokenToEmotion(
                      String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
                    )}
                    size={64}
                    style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
                  />
                )}
                <div className="space-y-0.5">
                  <h2 className="font-editorial text-xl leading-snug">Identitas &amp; Akademik</h2>
                  <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                    Foto dikompresi otomatis (persegi, 320px).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden text-[16px] sm:text-sm"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition hover:border-[var(--dr-forest)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-paper)",
                    color: "var(--dr-ink)",
                  }}
                >
                  <Camera className="h-3.5 w-3.5"  strokeWidth={1.75}/>
                  {uploadingAvatar ? "Mengunggah…" : avatarUrl ? "Ganti foto" : "Tambah foto"}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    aria-label="Hapus foto profil"
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:opacity-80 disabled:opacity-50 dark:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="mb-1.5 block text-xs font-semibold"
                  style={{ color: "var(--dr-muted)" }}
                >
                  Nama tampilan
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)]"
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-stage"
                  className="mb-1.5 block text-xs font-semibold"
                  style={{ color: "var(--dr-muted)" }}
                >
                  Jenjang / tahap studi
                </label>
                <div className="relative">
                  <select
                    id="profile-stage"
                    value={educationStage}
                    onChange={(e) => setEducationStage(e.target.value)}
                    className={selectClass}
                    style={inputStyle}
                  >
                  <option value="preklinik">Preklinik (Tahun 1–4)</option>
                  <option value="koas">Klinik / Koas</option>
                  <option value="internship">Internship / Dokter Muda</option>
                  <option value="dokter">Dokter</option>
                    <option value="umum">Umum</option>
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    ▾
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-campus"
                className="mb-1.5 block text-xs font-semibold"
                style={{ color: "var(--dr-muted)" }}
              >
                Universitas / Fakultas Kedokteran
              </label>
              <div className="relative">
                <select
                  id="profile-campus"
                  value={campusChoice}
                  onChange={(e) => setCampusChoice(e.target.value)}
                  className={selectClass}
                  style={inputStyle}
                >
                <option value="">Belum memilih / Rahasiakan</option>
                {INDONESIAN_FK_LIST.map((fk) => (
                  <option key={fk} value={fk}>
                    {fk}
                  </option>
                ))}
                  <option value="__other__">FK / Kampus lainnya (ketik manual)</option>
                </select>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs"
                  style={{ color: "var(--dr-muted)" }}
                >
                  ▾
                </span>
              </div>
              {campusChoice === "__other__" && (
                <input
                  type="text"
                  value={customCampus}
                  onChange={(e) => setCustomCampus(e.target.value)}
                  placeholder="Ketik nama FK / kampusmu"
                  className="mt-2 w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition focus:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                  style={inputStyle}
                />
              )}
              {previewDominion && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px]" style={{ color: "var(--dr-forest)" }}>
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Otomatis terhubung ke <strong>{previewDominion.name}</strong> ({previewDominion.region}).
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="profile-bio"
                  className="font-semibold"
                  style={{ color: "var(--dr-muted)" }}
                >
                  Bio singkat
                </label>
                <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
                  {bio.length}/400
                </span>
              </div>
              <textarea
                id="profile-bio"
                rows={2}
                minLength={0}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan minat blok, stase, atau target belajarmu…"
                className="w-full resize-y rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition focus:border-[var(--dr-forest)]"
                style={inputStyle}
              />
            </div>
          </section>

          {/* 2. Kartu Status Saat Ini */}
          <section
            className="space-y-3.5 rounded-2xl border p-5 sm:p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="profile-status-input" className="font-editorial text-xl leading-snug">
                Status Saat Ini
              </label>
              <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
                {statusText.length}/80
              </span>
            </div>

            <input
              id="profile-status-input"
              type="text"
              maxLength={80}
              value={statusText}
              onChange={(e) => setStatusText(e.target.value)}
              placeholder="Sedang fokus apa hari ini? (cth: Blok Kardio, Jaga malam)"
              className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)]"
              style={inputStyle}
            />

            <div className="flex flex-wrap gap-1.5">
              {STATUS_PRESETS.map((preset) => {
                const active = statusText === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setStatusText(active ? "" : preset.label)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                    style={{
                      borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {renderPresetIcon(preset.icon)}
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Kartu Kurasi 3 Badge Profil Publik */}
          <section
            className="space-y-4 rounded-2xl border p-5 sm:p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-editorial text-xl leading-snug">Kurasi Badge Profil</h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                  Sematkan hingga 3 pil pilihan untuk tampil di kartu dossier publikmu.
                </p>
              </div>
              <span
                className="dr-tabular rounded-full border px-2.5 py-0.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-divider)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-forest)",
                }}
              >
                {pinned.length}/3 dipilih
              </span>
            </div>

            {/* 3 Slot Badge Terpilih */}
            <div
              className="flex flex-wrap items-center gap-2 rounded-xl border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-divider)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              {pinned.length === 0 ? (
                <p className="px-1 py-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                  Belum ada badge disematkan. Pilih dari 3 tab di bawah ini.
                </p>
              ) : (
                pinned.map((token) => (
                  <div key={token} className="inline-flex max-w-full items-center gap-1">
                    {renderResolvedBadge(token, true) ?? (
                      <span className="rounded-full border px-2.5 py-1 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]" style={{ borderColor: "var(--dr-border)" }}>
                        {token}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleBadge(token)}
                      aria-label="Lepas badge"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition hover:border-[var(--dr-terracotta)] hover:text-[var(--dr-terracotta)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                      style={{
                        borderColor: "var(--dr-divider)",
                        backgroundColor: "var(--dr-surface)",
                        color: "var(--dr-muted)",
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Tab 3 Kategori */}
            <div
              role="tablist"
              aria-label="Kategori badge profil"
              className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-divider)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              {(
                [
                  { id: "interest", label: "Minat Spesialis", count: INTEREST_BADGES.length },
                  { id: "vibe", label: "Vibe Sejawat", count: VIBE_BADGES.length },
                  { id: "module", label: "Modul Tuntas", count: completedModules.length },
                ] as const
              ).map((tab) => {
                const active = badgeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setBadgeTab(tab.id)}
                    className="dr-tabular rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                    style={{
                      backgroundColor: active ? "var(--dr-forest)" : "transparent",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {tab.label} <span className="opacity-70">· {tab.count}</span>
                  </button>
                );
              })}
            </div>

            {/* Isi Tab */}
            {badgeTab === "interest" && (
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
                      className="inline-flex items-center gap-1 rounded-full transition-all hover:opacity-90 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                      style={{
                        outline: selected ? `2px solid ${b.accent}` : "none",
                        outlineOffset: "2px",
                      }}
                    >
                      <PersonaBadgePill badge={b} compact />
                      {selected && (
                        <Check className="mr-1 h-3.5 w-3.5 shrink-0" style={{ color: b.accent }}  strokeWidth={1.75}/>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {badgeTab === "vibe" && (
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
                      className="inline-flex items-center gap-1 rounded-full transition-all hover:opacity-90 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                      style={{
                        outline: selected ? `2px solid ${b.accent}` : "none",
                        outlineOffset: "2px",
                      }}
                    >
                      <PersonaBadgePill badge={b} compact />
                      {selected && (
                        <Check className="mr-1 h-3.5 w-3.5 shrink-0" style={{ color: b.accent }}  strokeWidth={1.75}/>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {badgeTab === "module" && (
              completedModules.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed px-4 py-6 text-center text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
                >
                  <Award className="mx-auto mb-2 h-5 w-5 opacity-60" />
                  Selesaikan Posttest modul materi untuk membuka medali pencapaian belajar.
                </div>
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
                        className="inline-flex max-w-full items-center gap-1 rounded-full transition-all hover:opacity-90 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                        style={{
                          outline: selected ? "2px solid var(--dr-forest)" : "none",
                          outlineOffset: "2px",
                        }}
                      >
                        <ModuleHonorPill
                          title={mod.title}
                          systemCode={mod.systemCode}
                          systemName={mod.systemName}
                          score={mod.score}
                          showScore
                          compact
                        />
                        {selected && (
                          <Check
                            className="mr-1 h-3.5 w-3.5 shrink-0"
                            style={{ color: "var(--dr-forest)" }}
                           strokeWidth={1.75}/>
                        )}
                      </button>
                    );
                  })}
                </div>
              )
            )}

            {/* Preferensi Identitas & Privasi Nilai */}
            <div
              className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="flex items-center gap-2 text-xs">
                <span style={{ color: "var(--dr-muted)" }}>Identitas default:</span>
                <div
                  className="inline-flex items-center gap-0.5 rounded-full border p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{
                    borderColor: "var(--dr-divider)",
                    backgroundColor: "var(--dr-paper)",
                  }}
                >
                  {(
                    [
                      { id: "pseudonymous", label: "@handle" },
                      { id: "professional", label: "Profesional" },
                    ] as const
                  ).map((opt) => {
                    const active = defaultIdentityMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDefaultIdentityMode(opt.id)}
                        className="rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                        style={{
                          backgroundColor: active ? "var(--dr-forest)" : "transparent",
                          color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={showDetailedScores}
                  onChange={(e) => setShowDetailedScores(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#1f5c4d]"
                />
                <span style={{ color: "var(--dr-ink)" }}>
                  Tampilkan skor Posttest di badge publik
                </span>
              </label>
            </div>
          </section>

          {msg && (
            <p className="px-1 text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
              {msg}
            </p>
          )}
          {err && (
            <p className="px-1 text-xs font-medium text-red-700 dark:text-red-300">{err}</p>
          )}

          {/* Sticky Save Bar */}
          <div
            className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
            style={{
              borderColor: isDirty ? "var(--dr-forest)" : "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <p className="text-xs font-medium" style={{ color: isDirty ? "var(--dr-ink)" : "var(--dr-muted)" }}>
              {isDirty ? "Ada perubahan yang belum disimpan." : "Semua perubahan sudah tersimpan."}
            </p>
            <div className="flex items-center gap-2">
              {isDirty && (
                <button
                  type="button"
                  onClick={resetChanges}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                  style={{
                    borderColor: "var(--dr-border)",
                    color: "var(--dr-muted)",
                    backgroundColor: "var(--dr-paper)",
                  }}
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
              <button
                type="submit"
                disabled={saving || !isDirty}
                className="rounded-full px-5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                {saving ? "Menyimpan…" : "Simpan perubahan"}
              </button>
            </div>
          </div>
        </form>

        {afterForm}
      </div>

      {/* Kolom Kanan: Sticky Live Preview Kartu Dossier */}
      <aside className="space-y-2.5 lg:sticky lg:top-20" aria-label="Pratinjau profil publik">
        <p
          className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--dr-muted)" }}
        >
          Pratinjau Langsung
        </p>

        <div
          className="overflow-hidden rounded-2xl border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
          }}
        >
          {/* Pita Banner */}
          <div
            className="flex h-20 items-start justify-end px-4 pt-3"
            style={{
              background: bannerVis.background,
              borderBottom: "1px solid var(--dr-divider)",
            }}
          >
            <span
              className="text-[9.5px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: bannerVis.labelColor ?? "var(--dr-muted)" }}
            >
              {bannerVis.subtitle}
            </span>
          </div>

          {/* Badan Kartu */}
          <div className="px-5 pb-5">
            <div className="-mt-8 flex items-end justify-between gap-2">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-16 w-16 rounded-full object-cover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{
                    border: `${frameVis.ringWidth} solid ${
                      honors?.profileRank === 1
                        ? "#b45309"
                        : honors?.profileRank === 2
                          ? "#64748b"
                          : honors?.profileRank === 3
                            ? "#9a3412"
                            : frameVis.ringColor
                    }`,
                    boxShadow: "0 0 0 4px var(--dr-surface)",
                  }}
                />
              ) : (
                <div
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{ boxShadow: "0 0 0 4px var(--dr-surface)" }}
                >
                  <BrotyPortrait
                    emotion={avatarTokenToEmotion(
                      String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
                    )}
                    size={64}
                    style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
                  />
                </div>
              )}

              <span
                className="dr-tabular rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-divider)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-forest)",
                }}
              >
                {Number(profile.points_balance ?? 0)} XP
              </span>
            </div>

            <div className="mt-3 space-y-1.5">
              <h3
                className="font-editorial text-2xl leading-tight tracking-[-0.01em]"
                style={{ color: "var(--dr-ink)" }}
              >
                {displayName.trim() || cleanHandle}
              </h3>

              <div className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                <RankHandlePill handle={cleanHandle} rank={honors?.profileRank ?? null} />
                <span>·</span>
                <span>{STAGE_LABEL[educationStage] ?? educationStage}</span>
              </div>

              {honors?.subjectTags && honors.subjectTags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {honors.subjectTags.slice(0, 3).map((tag) => (
                    <SubjectRankBadge
                      key={`${tag.code}-${tag.rank}`}
                      code={tag.code}
                      rank={tag.rank}
                      label={tag.label}
                    />
                  ))}
                </div>
              )}

              {academicAffiliation && (
                <p
                  className="flex items-start gap-1.5 pt-1 text-xs leading-snug"
                  style={{ color: "var(--dr-ink)" }}
                >
                  <GraduationCap
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    style={{ color: themeVis.accentColor }}
                  />
                  <span>{academicAffiliation}</span>
                </p>
              )}

              {statusText.trim() && (
                <div className="pt-1">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                    style={{
                      borderColor: "var(--dr-divider)",
                      backgroundColor: "var(--dr-paper)",
                      color: "var(--dr-ink)",
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                      style={{ backgroundColor: "var(--dr-forest)" }}
                      aria-hidden="true"
                    />
                    {statusText.trim()}
                  </span>
                </div>
              )}

              {bio.trim() && (
                <p
                  className="border-t pt-2.5 text-xs leading-relaxed"
                  style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                >
                  {bio.trim()}
                </p>
              )}
            </div>

            {previewBadges.length > 0 && (
              <div
                className="mt-4 space-y-2 border-t pt-3.5"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <p
                  className="text-[9.5px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: "var(--dr-muted)" }}
                >
                  Badge Pilihan
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewBadges.map((token) => renderResolvedBadge(token, true))}
                </div>
              </div>
            )}

            <div
              className="mt-4 grid grid-cols-3 divide-x border-t pt-3 text-center"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div>
                <p className="dr-tabular text-sm font-bold" style={{ color: "var(--dr-ink)" }}>
                  {honors?.overallRank ? `#${honors.overallRank}` : "—"}
                </p>
                <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                  Peringkat
                </p>
              </div>
              <div>
                <p className="dr-tabular text-sm font-bold" style={{ color: "var(--dr-ink)" }}>
                  {completedModules.length}
                </p>
                <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                  Modul
                </p>
              </div>
              <div className="px-1">
                <p className="truncate text-xs font-bold leading-5" style={{ color: "var(--dr-forest)" }}>
                  {previewDominion ? previewDominion.name.replace(" Dominion", "") : "—"}
                </p>
                <p className="text-[10px]" style={{ color: "var(--dr-muted)" }}>
                  Dominion
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
