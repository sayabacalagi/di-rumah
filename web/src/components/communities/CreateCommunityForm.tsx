"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreateCommunityForm({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("study_group");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!isLoggedIn) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, description, visibility: "public" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal membuat komunitas.");
        return;
      }
      setOpen(false);
      setName("");
      setDescription("");
      router.push(`/communities/${data.community.slug}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const fieldStyle = {
    borderColor: "var(--dr-border)",
    backgroundColor: "var(--dr-paper)",
    color: "var(--dr-ink)",
  };

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary, #ffffff)" }}
      >
        {open ? "Tutup Form" : "+ Buat Circle / Komunitas"}
      </button>

      {open && (
        <form
          onSubmit={onSubmit}
          className="mt-4 space-y-4 rounded-2xl border p-4 shadow-sm sm:p-5"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-ink)",
          }}
        >
          <div className="space-y-1">
            <h2
              className="font-editorial text-xl leading-snug"
              style={{ color: "var(--dr-ink)" }}
            >
              Buat Komunitas Belajar Baru
            </h2>
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Mulai ruang diskusi topik, persiapan ujian, atau studi kasus bersama.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                className="mb-1.5 block text-xs font-semibold"
                style={{ color: "var(--dr-ink)" }}
              >
                Nama Komunitas / Circle
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Renal Study Club"
                className="w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)] placeholder:text-[var(--dr-muted)]"
                style={fieldStyle}
              />
            </div>

            <div className="min-w-0">
              <label
                className="mb-1.5 block text-xs font-semibold"
                style={{ color: "var(--dr-ink)" }}
              >
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)]"
                style={fieldStyle}
              >
                <option value="study_group" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Study Group / Circle
                </option>
                <option value="faculty" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Fakultas Kedokteran
                </option>
                <option value="exam_prep" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Persiapan OSCE / UKMPPD
                </option>
                <option value="case_discussion" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Diskusi Kasus Klinis
                </option>
                <option value="specialty" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Minat Spesialis
                </option>
                <option value="research" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Riset &amp; Karya Ilmiah
                </option>
                <option value="general" style={{ backgroundColor: "var(--dr-surface)", color: "var(--dr-ink)" }}>
                  Umum
                </option>
              </select>
            </div>
          </div>

          <div className="min-w-0">
            <label
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: "var(--dr-ink)" }}
            >
              Deskripsi Singkat
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan topik diskusi atau tujuan belajar kelompok ini..."
              className="w-full min-w-0 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)] placeholder:text-[var(--dr-muted)]"
              style={fieldStyle}
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-95 disabled:opacity-50 sm:w-auto"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary, #ffffff)" }}
            >
              {saving ? "Membuat..." : "Buat Komunitas"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
