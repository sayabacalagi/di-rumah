"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ModalPortal } from "@/components/ui/ModalPortal";

const REASONS = [
  { value: "patient_privacy_violation", label: "Pelanggaran Privasi Pasien (nama/foto/no. RM)" },
  { value: "medical_misinformation", label: "Informasi Medis Berbahaya / Keliru" },
  { value: "harassment", label: "Pelecehan / Senioritas Tidak Pantas" },
  { value: "spam", label: "Spam / Promosi Tidak Relevan" },
  { value: "inappropriate_content", label: "Konten Tidak Pantas" },
  { value: "other", label: "Lainnya" },
] as const;

export function ReportDialog({
  targetType,
  targetId,
  onClose,
}: {
  targetType: "post" | "comment" | "community";
  targetId: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<string>("patient_privacy_violation");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reason, details }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim laporan.");
        return;
      }
      setDone(true);
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Laporkan Konten"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      >
        <div
          className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl">Laporkan Konten</h3>
            <button type="button" onClick={onClose} aria-label="Tutup" className="p-1">
              <X className="h-4 w-4" />
            </button>
          </div>

          {done ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Terima kasih telah membantu menjaga keamanan ruang belajar di-rumah. Tim moderasi
                akan segera meninjau laporanmu.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl py-2 text-xs font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Tutup
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Alasan Laporan</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Catatan Tambahan (opsional)
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Jelaskan singkat bagian yang bermasalah..."
                  className="w-full resize-none rounded-xl border p-2.5 text-xs outline-none"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                />
              </div>

              {error && (
                <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: "var(--dr-border)" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  {submitting ? "Mengirim..." : "Kirim Laporan"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
