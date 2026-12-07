"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CurrentUserProfile } from "@/types/social";

export function ProfileEditForm({ profile }: { profile: CurrentUserProfile }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio || "");
  const [academicAffiliation, setAcademicAffiliation] = useState(profile.academic_affiliation || "");
  const [educationStage, setEducationStage] = useState(profile.education_stage || "preklinik");
  const [defaultIdentityMode, setDefaultIdentityMode] = useState<"pseudonymous" | "professional">(
    profile.default_identity_mode || "pseudonymous"
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          academicAffiliation,
          educationStage,
          defaultIdentityMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMsg(data.error || "Gagal menyimpan profil.");
        return;
      }
      setMsg("Profil diperbarui.");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function onLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        >
          {open ? "Tutup Edit Profil" : "Edit Identitas & Profil"}
        </button>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="rounded-xl border border-red-500/30 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300"
        >
          Keluar
        </button>
      </div>

      {open && (
        <form
          onSubmit={onSave}
          className="space-y-3 rounded-xl border p-4"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        >
          <div>
            <label className="mb-1 block text-xs font-semibold">Nama Tampilan</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Bio Singkat</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contoh: Sedang berjuang di blok renal & persiapan OSCE."
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Tahap Studi</label>
              <select
                value={educationStage}
                onChange={(e) => setEducationStage(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <option value="preklinik">Preklinik</option>
                <option value="koas">Klinik / Koas</option>
                <option value="internship">Internship</option>
                <option value="dokter">Dokter</option>
                <option value="umum">Umum</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">FK / Kampus</label>
              <input
                type="text"
                value={academicAffiliation}
                onChange={(e) => setAcademicAffiliation(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Mode Identitas Default</label>
            <select
              value={defaultIdentityMode}
              onChange={(e) =>
                setDefaultIdentityMode(e.target.value as "pseudonymous" | "professional")
              }
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <option value="pseudonymous">Pseudonim</option>
              <option value="professional">Profesional</option>
            </select>
          </div>

          {msg && <p className="text-xs font-semibold">{msg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      )}
    </div>
  );
}
