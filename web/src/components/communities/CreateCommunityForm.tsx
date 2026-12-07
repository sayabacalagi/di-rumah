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

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-xl px-4 py-2 text-xs font-semibold"
        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
      >
        {open ? "Tutup Form" : "+ Buat Circle / Komunitas"}
      </button>

      {open && (
        <form
          onSubmit={onSubmit}
          className="mt-4 space-y-3 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <h2 className="font-editorial text-xl">Buat Komunitas Belajar Baru</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Nama Komunitas / Circle</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Renal Study Club"
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              >
                <option value="study_group">Study Group / Circle</option>
                <option value="faculty">Fakultas Kedokteran</option>
                <option value="exam_prep">Persiapan OSCE / UKMPPD</option>
                <option value="case_discussion">Diskusi Kasus Klinis</option>
                <option value="specialty">Minat Spesialis</option>
                <option value="research">Riset &amp; Karya Ilmiah</option>
                <option value="general">Umum</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Deskripsi Singkat</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan topik diskusi atau tujuan belajar kelompok ini..."
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {saving ? "Membuat..." : "Buat Komunitas"}
          </button>
        </form>
      )}
    </div>
  );
}
