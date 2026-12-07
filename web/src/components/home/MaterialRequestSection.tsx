"use client";

import { useState } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

export interface MaterialRequestItem {
  id: string;
  requester_label: string;
  organ_system: string;
  topic: string;
  note: string;
  status: string;
  created_at: string;
}

export function MaterialRequestSection({
  initialRequests,
}: {
  initialRequests: MaterialRequestItem[];
}) {
  const [items, setItems] = useState<MaterialRequestItem[]>(initialRequests);
  const [organSystem, setOrganSystem] = useState("");
  const [topic, setTopic] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  function buildObsidianMarkdown(modVal: string, topVal: string, noteVal: string) {
    const safeTitle = (topVal.trim() || "Topik Baru").replace(/"/g, '\\"');
    const safeMod = (modVal.trim() || "Umum").replace(/"/g, '\\"');
    const safeNote = noteVal.trim() || "- Isi poin utama materi & referensi klinis di sini.";
    return `---\ntitle: "${safeTitle}"\nmodul: "${safeMod}"\nstatus: "request"\n---\n\n## RINGKASAN\n${safeNote}\n`;
  }

  async function handleCopyMarkdown() {
    const md = buildObsidianMarkdown(organSystem, topic, note);
    try {
      await navigator.clipboard.writeText(md);
      setStatusMsg({ text: "Draf frontmatter .md disalin ke clipboard untuk Obsidian." });
    } catch {
      setStatusMsg({ text: "Gagal menyalin otomatis. Coba ulangi dari browser.", isError: true });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) {
      setStatusMsg({ text: "Topik materi wajib diisi.", isError: true });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/material-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organSystem: organSystem.trim() || "Umum",
          topic: topic.trim(),
          note: note.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({ text: json.error ?? "Gagal mengirim usulan.", isError: true });
        return;
      }
      setItems((prev) => [json.item as MaterialRequestItem, ...prev].slice(0, 12));
      setOrganSystem("");
      setTopic("");
      setNote("");
      setStatusMsg({ text: "Usulan materi diterima! Terima kasih sudah berkontribusi." });
    } catch {
      setStatusMsg({ text: "Koneksi bermasalah saat mengirim usulan.", isError: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-12 border-t pt-10" style={{ borderColor: "var(--dr-border)" }}>
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12" id="tentang-di-rumah">
        <div className="lg:col-span-5">
          <p
            className="text-xs font-bold tracking-widest uppercase"
            style={{ color: "var(--dr-terracotta)" }}
          >
            TENTANG DI-RUMAH
          </p>
          <blockquote className="font-editorial mt-3 text-2xl leading-snug sm:text-3xl">
            “Belajar bersama. Bertumbuh sebagai sejawat.”
          </blockquote>
        </div>
        <div className="space-y-3 text-sm leading-relaxed lg:col-span-7" style={{ color: "var(--dr-muted)" }}>
          <p>
            <strong style={{ color: "var(--dr-ink)" }}>di-rumah</strong> lahir dari hal-hal yang
            telah kita pelajari, catat, diskusikan, dan lalui bersama selama perjalanan pendidikan
            kedokteran.
          </p>
          <p>
            Tempat ini bukan pengganti buku teks, jurnal ilmiah, ataupun bimbingan klinis. Ia adalah
            ruang tambahan untuk memahami kembali ilmu yang kita pelajari, menguji pemahaman, dan
            berbagi pengetahuan dengan sesama sejawat.
          </p>
        </div>
      </section>

      <section
        id="request-materi"
        className="rounded-lg border p-6 sm:p-8"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex flex-wrap items-center gap-4">
          <BrotyPortrait
            emotion="thinking"
            size={56}
            className="border"
            style={{ borderColor: "var(--dr-border)" }}
          />
          <div>
            <p
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: "var(--dr-terracotta)" }}
            >
              USULAN MATERI
            </p>
            <h2 className="font-editorial mt-0.5 text-2xl">
              Ada materi yang ingin kamu pelajari?
            </h2>
            <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
              Usulkan topik blok, kasus klinis, atau checklist OSCE berikutnya. Bisa langsung
              disimpan ke antrean atau disalin sebagai draf <code>.md</code> untuk Obsidian.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Sistem / Modul</span>
              <input
                type="text"
                value={organSystem}
                onChange={(e) => setOrganSystem(e.target.value)}
                placeholder="Contoh: Kardiovaskular, Neurologi, OSCE"
                maxLength={80}
                className="w-full rounded-md border px-3 py-2 text-sm font-normal"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-ink)",
                }}
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Topik materi *</span>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Judul atau topik yang diusulkan"
                maxLength={140}
                className="w-full rounded-md border px-3 py-2 text-sm font-normal"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-ink)",
                }}
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold">
            <span>Catatan tambahan (opsional)</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Referensi buku, fokus kasus klinis, atau poin penting yang ingin dibahas..."
              maxLength={600}
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 sm:text-sm"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {submitting ? "Mengirim..." : "Kirim Usulan Materi"}
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="rounded-md border px-4 py-2 text-xs font-semibold sm:text-sm"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            >
              Salin Draf (.md) Obsidian
            </button>
            {statusMsg && (
              <span
                className="text-xs font-medium"
                style={{ color: statusMsg.isError ? "#b91c1c" : "var(--dr-forest)" }}
              >
                {statusMsg.text}
              </span>
            )}
          </div>
        </form>

        {items.length > 0 && (
          <div className="mt-6 border-t pt-5" style={{ borderColor: "var(--dr-border)" }}>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Usulan Sejawat Terbaru ({items.length})
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {items.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border p-3.5"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    <span className="font-semibold" style={{ color: "var(--dr-forest)" }}>
                      {item.organ_system}
                    </span>
                    <span>{item.requester_label}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{item.topic}</p>
                  {item.note && (
                    <p className="mt-1 line-clamp-2 text-xs" style={{ color: "var(--dr-muted)" }}>
                      {item.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
