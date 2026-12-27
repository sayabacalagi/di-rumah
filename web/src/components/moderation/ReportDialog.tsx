"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useFocusTrap } from "@/lib/a11y/useFocusTrap";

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

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const selectRef = useRef<HTMLSelectElement | null>(null);

  useFocusTrap(true, dialogRef, {
    onEscape: onClose,
    initialFocusRef: selectRef,
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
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
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          className="w-full max-w-md rounded-2xl border p-6 shadow-2xl focus:outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 id="report-dialog-title" className="font-editorial text-xl">
              Laporkan Konten
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog laporan"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {done ? (
            <div className="mt-4 space-y-4">
              <p
                role="status"
                aria-live="polite"
                className="text-sm leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                Terima kasih telah membantu menjaga keamanan ruang belajar di-rumah. Tim moderasi
                akan segera meninjau laporanmu.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px]"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Tutup
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="report-reason" className="mb-1 block text-xs font-semibold">
                  Alasan Laporan
                </label>
                <select
                  id="report-reason"
                  ref={selectRef}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border px-3 text-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px] sm:text-xs"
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
                <label htmlFor="report-details" className="mb-1 block text-xs font-semibold">
                  Catatan Tambahan (opsional)
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Jelaskan singkat bagian yang bermasalah..."
                  className="w-full resize-none rounded-xl border p-3 text-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:p-2.5 sm:text-xs"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-xl border px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px]"
                  style={{ borderColor: "var(--dr-border)" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center rounded-xl px-4 text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px]"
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
