"use client";

import { useMemo, useState } from "react";
import { Compass, GraduationCap, MapPin, Search, X } from "lucide-react";
import { DOMINION_COMMUNITIES, type DominionCommunity } from "@/lib/constants/fk";

interface PinCoord {
  x: number;
  y: number;
  rx: number;
  ry: number;
  shortLabel: string;
}

const DOMINION_COORDS: Record<string, PinCoord> = {
  "tigris-dominion": { x: 112, y: 108, rx: 46, ry: 34, shortLabel: "Aceh–Sumut" },
  "pongo-dominion": { x: 162, y: 170, rx: 44, ry: 36, shortLabel: "Sumut–Sumbar–Riau" },
  "elephas-dominion": { x: 224, y: 242, rx: 52, ry: 40, shortLabel: "Jambi–Sumsel–Lampung" },
  "rhinoceros-dominion": { x: 286, y: 298, rx: 24, ry: 18, shortLabel: "Jakarta" },
  "pardus-dominion": { x: 318, y: 318, rx: 32, ry: 20, shortLabel: "Jabar–Banten" },
  "bos-dominion": { x: 372, y: 318, rx: 30, ry: 18, shortLabel: "Jateng" },
  "nisaetus-dominion": { x: 382, y: 340, rx: 22, ry: 15, shortLabel: "DIY" },
  "pavo-dominion": { x: 428, y: 324, rx: 28, ry: 18, shortLabel: "Jatim Barat" },
  "manis-dominion": { x: 468, y: 334, rx: 30, ry: 18, shortLabel: "Jatim Timur" },
  "varanus-dominion": { x: 562, y: 330, rx: 78, ry: 36, shortLabel: "Bali–Nusra–Sulsel" },
  "bubalus-dominion": { x: 642, y: 196, rx: 56, ry: 52, shortLabel: "Sulawesi" },
  "paradisaea-dominion": { x: 836, y: 238, rx: 112, ry: 68, shortLabel: "Kalimantan–Maluku–Papua" },
};

export function IndonesiaDominionMapClient() {
  const [selectedSlug, setSelectedSlug] = useState<string>(DOMINION_COMMUNITIES[0].slug);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const matchedDominions = useMemo(() => {
    if (!q) return DOMINION_COMMUNITIES;
    return DOMINION_COMMUNITIES.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.animal.toLowerCase().includes(q) ||
        d.campuses.some((c) => c.toLowerCase().includes(q))
    );
  }, [q]);

  const activeDominion: DominionCommunity = useMemo(() => {
    if (q && matchedDominions.length > 0 && !matchedDominions.some((d) => d.slug === selectedSlug)) {
      return matchedDominions[0];
    }
    return DOMINION_COMMUNITIES.find((d) => d.slug === selectedSlug) ?? DOMINION_COMMUNITIES[0];
  }, [q, matchedDominions, selectedSlug]);

  const totalCampuses = useMemo(
    () => DOMINION_COMMUNITIES.reduce((acc, d) => acc + d.campuses.length, 0),
    []
  );

  return (
    <div className="dr-reveal space-y-8">
      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">Open Beta · Peta Nusantara</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">
          Peta Dominion Fakultas Kedokteran Indonesia
        </h1>
        <p className="max-w-2xl text-sm" style={{ color: "var(--dr-muted)" }}>
          Jelajahi {DOMINION_COMMUNITIES.length} area dominion yang menaungi {totalCampuses} Fakultas
          Kedokteran di seluruh Indonesia. Klik pin di peta atau cari nama kampusmu untuk melihat
          area dominionnya.
        </p>
      </header>

      {/* Search Kampus / Dominion */}
      <div className="relative max-w-xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
          style={{ color: "var(--dr-muted)" }}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari FK / universitas (misal: UI, UGM, UNPAD, UNAIR, UNHAS)..."
          className="w-full rounded-xl border border-black/15 bg-white/80 py-2.5 pr-9 pl-10 text-sm outline-none transition focus:border-[var(--dr-forest)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-4 w-4" style={{ color: "var(--dr-muted)" }} />
          </button>
        )}
      </div>

      {/* Peta SVG Interaktif Indonesia + Panel Detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Peta Indonesia dan Pin Dominion"
          className="dr-card overflow-hidden rounded-2xl border border-black/10 bg-white/75 p-4 sm:p-5 lg:col-span-8"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
              <Compass className="h-3.5 w-3.5" />
              Peta Area Dominion (Klik Pin)
            </span>
            <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Aktif: <strong>{activeDominion.name}</strong> ({activeDominion.region})
            </span>
          </div>

          <div className="relative w-full overflow-x-auto rounded-xl border border-black/10 bg-[#eef5f2] dark:bg-[#16201c]">
            <svg
              viewBox="0 0 1000 420"
              role="img"
              aria-label="Peta kepulauan Indonesia dengan 12 pin dominion universitas"
              className="h-auto w-full min-w-[640px] select-none"
            >
              {/* Grid garis lintang/bujur halus */}
              <g stroke="currentColor" strokeOpacity="0.06" strokeWidth="1">
                <line x1="0" y1="105" x2="1000" y2="105" />
                <line x1="0" y1="210" x2="1000" y2="210" />
                <line x1="0" y1="315" x2="1000" y2="315" />
                <line x1="200" y1="0" x2="200" y2="420" />
                <line x1="400" y1="0" x2="400" y2="420" />
                <line x1="600" y1="0" x2="600" y2="420" />
                <line x1="800" y1="0" x2="800" y2="420" />
              </g>

              {/* Siluet Kepulauan Indonesia */}
              <g fill="#cfe2da" stroke="#6f9688" strokeWidth="1.5" strokeLinejoin="round">
                {/* Sumatera */}
                <path d="M 75,78 L 116,94 L 154,132 L 194,176 L 236,216 L 266,262 L 252,282 L 218,266 L 178,224 L 132,174 L 92,126 L 68,94 Z" />
                {/* Jawa */}
                <path d="M 272,302 L 320,308 L 380,316 L 444,322 L 494,332 L 490,346 L 434,344 L 368,338 L 306,328 L 270,316 Z" />
                {/* Bali & Nusa Tenggara */}
                <path d="M 504,336 L 526,336 L 528,348 L 504,348 Z" />
                <path d="M 538,338 L 570,336 L 574,348 L 538,348 Z" />
                <path d="M 584,338 L 632,334 L 636,346 L 584,348 Z" />
                <path d="M 644,342 L 690,332 L 696,344 L 646,354 Z" />
                {/* Kalimantan */}
                <path d="M 412,150 L 468,116 L 522,126 L 546,162 L 530,214 L 504,248 L 446,250 L 408,226 L 398,186 Z" />
                {/* Sulawesi */}
                <path d="M 594,194 L 620,164 L 678,154 L 690,168 L 644,180 L 636,204 L 672,216 L 664,232 L 626,222 L 636,264 L 614,274 L 602,238 L 588,266 L 574,258 L 586,214 Z" />
                {/* Maluku */}
                <path d="M 716,174 L 736,168 L 742,196 L 722,202 Z" />
                <path d="M 716,232 L 758,228 L 762,244 L 718,246 Z" />
                {/* Papua */}
                <path d="M 786,198 L 832,188 L 876,204 L 948,214 L 952,298 L 908,292 L 872,272 L 836,256 L 802,244 L 780,224 Z" />
              </g>

              {/* Area Dominion (halo elips) */}
              {DOMINION_COMMUNITIES.map((dom) => {
                const c = DOMINION_COORDS[dom.slug];
                if (!c) return null;
                const isSelected = activeDominion.slug === dom.slug;
                const isHovered = hoveredSlug === dom.slug;
                const isMatch = matchedDominions.some((m) => m.slug === dom.slug);

                return (
                  <g key={`zone-${dom.slug}`}>
                    {/* Tambahan zona Kalimantan untuk Paradisaea Dominion */}
                    {dom.slug === "paradisaea-dominion" && (
                      <ellipse
                        cx={472}
                        cy={186}
                        rx={76}
                        ry={62}
                        fill={isSelected ? "#2c5f4e" : "#4e8a7c"}
                        fillOpacity={isSelected ? 0.24 : isHovered ? 0.18 : isMatch ? 0.1 : 0.03}
                        stroke="#2c5f4e"
                        strokeOpacity={isSelected ? 0.7 : 0.25}
                        strokeDasharray="4 3"
                        className="cursor-pointer transition-all"
                        onClick={() => setSelectedSlug(dom.slug)}
                        onMouseEnter={() => setHoveredSlug(dom.slug)}
                        onMouseLeave={() => setHoveredSlug(null)}
                      />
                    )}
                    <ellipse
                      cx={c.x}
                      cy={c.y}
                      rx={c.rx}
                      ry={c.ry}
                      fill={isSelected ? "#2c5f4e" : "#4e8a7c"}
                      fillOpacity={isSelected ? 0.26 : isHovered ? 0.18 : isMatch ? 0.11 : 0.03}
                      stroke="#2c5f4e"
                      strokeWidth={isSelected ? 2 : 1}
                      strokeOpacity={isSelected ? 0.85 : 0.35}
                      strokeDasharray={isSelected ? undefined : "4 3"}
                      className="cursor-pointer transition-all"
                      onClick={() => setSelectedSlug(dom.slug)}
                      onMouseEnter={() => setHoveredSlug(dom.slug)}
                      onMouseLeave={() => setHoveredSlug(null)}
                    />
                  </g>
                );
              })}

              {/* Pin 12 Dominion */}
              {DOMINION_COMMUNITIES.map((dom) => {
                const c = DOMINION_COORDS[dom.slug];
                if (!c) return null;
                const isSelected = activeDominion.slug === dom.slug;
                const isMatch = matchedDominions.some((m) => m.slug === dom.slug);

                return (
                  <g
                    key={`pin-${dom.slug}`}
                    transform={`translate(${c.x}, ${c.y})`}
                    className="cursor-pointer"
                    opacity={isMatch ? 1 : 0.35}
                    onClick={() => setSelectedSlug(dom.slug)}
                    onMouseEnter={() => setHoveredSlug(dom.slug)}
                    onMouseLeave={() => setHoveredSlug(null)}
                  >
                    {isSelected && (
                      <circle r="18" fill="#2c5f4e" fillOpacity="0.22" />
                    )}
                    <circle
                      r={isSelected ? 12 : 9.5}
                      fill={isSelected ? "#1f4d3d" : "#2c5f4e"}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fill="#ffffff"
                      fontSize={isSelected ? "10" : "9"}
                      fontWeight="700"
                    >
                      {dom.number}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Pil Cepat 12 Dominion */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {matchedDominions.map((dom) => {
              const active = activeDominion.slug === dom.slug;
              return (
                <button
                  key={dom.slug}
                  type="button"
                  onClick={() => setSelectedSlug(dom.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition"
                  style={{
                    borderColor: active ? "var(--dr-forest)" : "rgba(0,0,0,0.14)",
                    backgroundColor: active ? "var(--dr-forest)" : "rgba(255,255,255,0.75)",
                    color: active ? "#ffffff" : "var(--dr-ink)",
                  }}
                >
                  <span className="font-bold">{dom.number}.</span>
                  <span>{dom.name.replace(" Dominion", "")}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Panel Daftar Universitas pada Dominion Terpilih */}
        <aside
          aria-label="Detail Dominion Terpilih"
          className="dr-card flex flex-col justify-between gap-5 rounded-2xl border border-black/10 bg-white/80 p-5 lg:col-span-4"
        >
          <div className="space-y-4">
            <div className="space-y-1 border-b border-black/10 pb-4">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ backgroundColor: "rgba(44,95,78,0.12)", color: "var(--dr-forest)" }}
              >
                <MapPin className="h-3 w-3" />
                Dominion #{activeDominion.number}
              </span>
              <h2 className="font-editorial text-2xl leading-snug">{activeDominion.name}</h2>
              <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
                {activeDominion.region} · Satwa Ikonik: {activeDominion.animal}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Daftar Fakultas Kedokteran
                </span>
                <span>{activeDominion.campuses.length} FK</span>
              </div>

              <ul className="space-y-1.5">
                {activeDominion.campuses.map((campus) => {
                  const highlighted = q.length > 0 && campus.toLowerCase().includes(q);
                  return (
                    <li
                      key={campus}
                      className="rounded-xl border px-3 py-2 text-sm transition"
                      style={{
                        borderColor: highlighted ? "var(--dr-forest)" : "rgba(0,0,0,0.08)",
                        backgroundColor: highlighted ? "rgba(44,95,78,0.1)" : "rgba(255,255,255,0.6)",
                        fontWeight: highlighted ? 600 : 400,
                      }}
                    >
                      {campus}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <p className="rounded-xl bg-black/[0.03] p-3 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            Ruang diskusi komunitas & papan peringkat antar-dominion sedang disiapkan untuk fase
            berikutnya setelah Open Beta materi selesai.
          </p>
        </aside>
      </div>
    </div>
  );
}
