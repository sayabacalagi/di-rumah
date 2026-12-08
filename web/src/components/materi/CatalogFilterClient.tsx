"use client";

import Link from "next/link";
import { useState } from "react";

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  focusSummary: string;
}

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = systems.filter((sys) => {
    if (!q) return true;
    return (
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-10">
      <div className="max-w-md">
        <label htmlFor="catalog-search" className="sr-only">
          Cari sistem organ atau topik
        </label>
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari sistem atau topik…"
          className="w-full rounded-full border px-5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-ink)",
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="font-editorial text-xl">Tidak ada sistem yang cocok.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Coba kata kunci lain.
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 border-t sm:grid-cols-2 sm:gap-x-12"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {filtered.map((sys) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="group block border-b py-6 transition-opacity hover:opacity-80"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-editorial text-xl leading-snug group-hover:underline sm:text-2xl">
                  {sys.name}
                </h2>
                <span
                  className="dr-tabular shrink-0 text-xs font-medium"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {sys.lessonCount} materi
                </span>
              </div>

              <p
                className="mt-1.5 text-sm leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                {sys.focusSummary}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
