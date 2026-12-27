"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import type { GifAttachment } from "@/lib/feed/gif";

const QUICK_TAGS = ["semangat", "belajar", "dokter", "kopi", "mantap", "terima kasih"];

export function GifPicker({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (gif: GifAttachment) => void;
}) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<GifAttachment[]>([]);
  const [provider, setProvider] = useState<"giphy" | "tenor" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({ limit: "18" });
        if (query.trim()) qs.set("q", query.trim());
        const res = await fetch(`/api/gifs?${qs.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok || !data.ok) {
          setItems([]);
          setError(data.error || "Gagal memuat GIF.");
          return;
        }
        setProvider(data.provider ?? null);
        setItems(data.items ?? []);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Koneksi terganggu. Coba lagi.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query.trim() ? 300 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="dr-anim-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih GIF"
        onClick={(e) => e.stopPropagation()}
        className="dr-anim-sheet flex max-h-[82vh] w-full max-w-lg flex-col rounded-t-3xl border-t shadow-2xl sm:max-h-[75vh] sm:rounded-2xl sm:border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          color: "var(--dr-ink)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {/* Drag handle mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span
            className="h-1 w-10 rounded-full opacity-25"
            style={{ backgroundColor: "var(--dr-ink)" }}
          />
        </div>

        {/* Header + search */}
        <div className="space-y-2.5 border-b px-4 pb-3 pt-3" style={{ borderColor: "var(--dr-divider)" }}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Pilih GIF</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pemilih GIF"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari GIF (mis. semangat, belajar, kopi)…"
              className="min-h-[44px] w-full rounded-xl border pl-9 pr-3 text-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px] sm:text-sm"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            />
          </div>

          {/* Quick tags mobile-friendly */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-xs font-medium transition-colors hover:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[28px]"
                style={{
                  borderColor: query === tag ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: query === tag ? "var(--dr-surface-soft)" : "transparent",
                  color: query === tag ? "var(--dr-forest)" : "var(--dr-muted)",
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Grid GIF */}
        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex items-center justify-center py-12" aria-label="Memuat GIF">
              <Loader2 className="h-5 w-5 animate-spin opacity-60 motion-reduce:animate-none" strokeWidth={1.75} />
            </div>
          ) : error ? (
            <p className="py-10 text-center text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              {error}
            </p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
              Tidak ada GIF yang cocok untuk &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {items.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    onSelect(g);
                    onClose();
                  }}
                  aria-label={`Pilih GIF ${g.alt}`}
                  className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-xl border bg-black/5 transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                  style={{ borderColor: "var(--dr-border)" }}
                >
                  <img
                    src={g.previewUrl}
                    alt={g.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Atribusi penyedia resmi */}
        {provider && (
          <div
            className="border-t px-4 py-2 text-right text-[11px]"
            style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
          >
            {provider === "giphy" ? "Powered by GIPHY" : "Via Tenor"}
          </div>
        )}
      </div>
    </div>
  );
}
