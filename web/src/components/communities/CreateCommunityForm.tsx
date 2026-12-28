"use client";

import { useRouter } from "next/navigation";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useEffect, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";

const CATEGORY_OPTIONS = [
  { value: "study_group", label: "Kelompok Belajar" },
  { value: "exam_prep", label: "OSCE & UKMPPD" },
  { value: "case_discussion", label: "Kasus Klinis" },
  { value: "faculty", label: "Fakultas Kedokteran" },
  { value: "specialty", label: "Minat Spesialis" },
  { value: "research", label: "Riset & Ilmiah" },
  { value: "general", label: "Umum" },
] as const;

function previewSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function CreateCommunityForm({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("study_group");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const slugPreview = useMemo(() => previewSlug(name), [name]);

  if (!isLoggedIn) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) {
      setError("Nama komunitas minimal 3 karakter.");
      return;
    }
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
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 sm:text-sm"
        style={{
          backgroundColor: "var(--dr-forest)",
          color: "var(--dr-on-primary, #ffffff)",
        }}
      >
        <Plus className="h-4 w-4" aria-hidden="true"  strokeWidth={1.75} />
        <span>Buat Komunitas</span>
      </button>

      {open && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-community-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--dr-divider)" }}>
              <div className="space-y-1">
                <p
                  className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--dr-forest)" }}
                >
                  Ruang Belajar Baru
                </p>
                <h2 id="create-community-title" className="font-editorial text-2xl leading-tight">
                  Buat Komunitas Sejawat
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup dialog"
                className="rounded-full border p-1.5 transition hover:opacity-80"
                style={{
                  borderColor: "var(--dr-divider)",
                  color: "var(--dr-muted)",
                  backgroundColor: "var(--dr-paper)",
                }}
              >
                <X className="h-4 w-4"  strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="comm-name-input"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--dr-ink)" }}
                >
                  Nama Komunitas / Circle
                </label>
                <input
                  id="comm-name-input"
                  type="text"
                  required
                  autoFocus
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Renal Study Club, Pejuang UKMPPD Mei"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--dr-forest)]"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-paper)",
                    color: "var(--dr-ink)",
                  }}
                />
                {slugPreview && (
                  <p className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    Tautan: <span className="font-mono">/communities/{slugPreview}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold" style={{ color: "var(--dr-ink)" }}>
                  Kategori
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_OPTIONS.map((opt) => {
                    const active = category === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setCategory(opt.value)}
                        className="rounded-full border px-3 py-1.5 text-xs transition-colors"
                        style={{
                          borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                          backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
                          color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="comm-desc-input"
                    className="font-semibold"
                    style={{ color: "var(--dr-ink)" }}
                  >
                    Deskripsi Singkat
                  </label>
                  <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    {description.length}/1000
                  </span>
                </div>
                <textarea
                  id="comm-desc-input"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan fokus pembahasan, target ujian, atau aturan diskusi kelompok ini..."
                  className="w-full resize-y rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition focus:border-[var(--dr-forest)]"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-paper)",
                    color: "var(--dr-ink)",
                  }}
                />
              </div>

              {error && (
                <p className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {error}
                </p>
              )}

              <div
                className="flex items-center justify-end gap-2 border-t pt-4"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full border px-4 py-2 text-xs font-medium transition hover:opacity-80"
                  style={{
                    borderColor: "var(--dr-border)",
                    color: "var(--dr-muted)",
                    backgroundColor: "var(--dr-paper)",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || name.trim().length < 3}
                  className="rounded-full px-5 py-2 text-xs font-semibold shadow-sm transition hover:opacity-95 disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--dr-forest)",
                    color: "var(--dr-on-primary, #ffffff)",
                  }}
                >
                  {saving ? "Membuat..." : "Buat & Buka Ruang"}
                </button>
              </div>
            </form>
          </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
