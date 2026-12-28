"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { DOMINION_COMMUNITIES, type DominionCommunity } from "@/lib/constants/fk";

interface EllipseZone {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate?: number;
}

interface PinPoint {
  x: number;
  y: number;
  secondary?: boolean;
}

interface DominionGeometry {
  mainZones: EllipseZone[];
  mainPins?: PinPoint[];
  connectors?: string[];
  insetZones?: EllipseZone[];
  insetPin?: { x: number; y: number };
}

const DOMINION_GEO: Record<string, DominionGeometry> = {
  "tigris-dominion": {
    mainZones: [{ cx: 98, cy: 68, rx: 46, ry: 22, rotate: 42 }],
    mainPins: [{ x: 96, y: 66 }],
  },
  "pongo-dominion": {
    mainZones: [{ cx: 158, cy: 136, rx: 46, ry: 26, rotate: 44 }],
    mainPins: [{ x: 156, y: 136 }],
  },
  "elephas-dominion": {
    mainZones: [{ cx: 226, cy: 208, rx: 56, ry: 28, rotate: 47 }],
    mainPins: [{ x: 226, y: 208 }],
  },
  "rhinoceros-dominion": {
    mainZones: [{ cx: 284, cy: 268, rx: 10, ry: 8 }],
    insetZones: [{ cx: 98, cy: 350, rx: 16, ry: 13 }],
    insetPin: { x: 98, y: 350 },
  },
  "pardus-dominion": {
    mainZones: [{ cx: 294, cy: 282, rx: 28, ry: 12, rotate: 12 }],
    insetZones: [
      { cx: 124, cy: 374, rx: 56, ry: 21, rotate: 8 },
      { cx: 66, cy: 363, rx: 24, ry: 15, rotate: -10 },
    ],
    insetPin: { x: 138, y: 379 },
  },
  "bos-dominion": {
    mainZones: [{ cx: 348, cy: 283, rx: 22, ry: 10, rotate: 6 }],
    insetZones: [{ cx: 228, cy: 372, rx: 44, ry: 17, rotate: 4 }],
    insetPin: { x: 228, y: 371 },
  },
  "nisaetus-dominion": {
    mainZones: [{ cx: 353, cy: 298, rx: 10, ry: 7 }],
    insetZones: [{ cx: 238, cy: 401, rx: 19, ry: 12 }],
    insetPin: { x: 238, y: 401 },
  },
  "pavo-dominion": {
    mainZones: [{ cx: 392, cy: 291, rx: 18, ry: 10, rotate: 6 }],
    insetZones: [{ cx: 318, cy: 386, rx: 35, ry: 18, rotate: 5 }],
    insetPin: { x: 318, y: 385 },
  },
  "manis-dominion": {
    mainZones: [{ cx: 416, cy: 298, rx: 17, ry: 10, rotate: 8 }],
    insetZones: [{ cx: 370, cy: 398, rx: 32, ry: 17, rotate: 8 }],
    insetPin: { x: 370, y: 398 },
  },
  "varanus-dominion": {
    mainZones: [
      { cx: 534, cy: 320, rx: 102, ry: 26, rotate: 8 },
      { cx: 535, cy: 236, rx: 20, ry: 26 },
    ],
    connectors: ["M 535,262 Q 536,278 534,294"],
    mainPins: [
      { x: 534, y: 320 },
      { x: 535, y: 238, secondary: true },
    ],
  },
  "bubalus-dominion": {
    mainZones: [
      { cx: 590, cy: 144, rx: 58, ry: 24, rotate: -18 },
      { cx: 576, cy: 206, rx: 28, ry: 38, rotate: -22 },
    ],
    mainPins: [{ x: 586, y: 158 }],
  },
  "paradisaea-dominion": {
    mainZones: [
      { cx: 416, cy: 168, rx: 86, ry: 54, rotate: -8 },
      { cx: 702, cy: 176, rx: 46, ry: 54 },
      { cx: 856, cy: 224, rx: 102, ry: 56, rotate: 18 },
    ],
    connectors: [
      "M 498,144 Q 592,76 672,134",
      "M 744,182 Q 762,186 774,192",
    ],
    mainPins: [
      { x: 856, y: 224 },
      { x: 416, y: 168, secondary: true },
      { x: 702, y: 176, secondary: true },
    ],
  },
};

export function IndonesiaDominionMapClient({
  userDominionSlug = null,
}: {
  userDominionSlug?: string | null;
}) {
  const defaultSlug = useMemo(() => {
    if (userDominionSlug && DOMINION_COMMUNITIES.some((d) => d.slug === userDominionSlug)) {
      return userDominionSlug;
    }
    return DOMINION_COMMUNITIES[0]?.slug ?? "tigris-dominion";
  }, [userDominionSlug]);

  const [selectedSlug, setSelectedSlug] = useState<string>(defaultSlug);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedCampus, setHighlightedCampus] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const totalCampuses = useMemo(
    () => DOMINION_COMMUNITIES.reduce((acc, d) => acc + d.campuses.length, 0),
    []
  );

  const activeSlug = hoveredSlug ?? selectedSlug;
  const selectedDominion: DominionCommunity =
    DOMINION_COMMUNITIES.find((d) => d.slug === selectedSlug) ?? DOMINION_COMMUNITIES[0];

  const menuItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOMINION_COMMUNITIES.map((dom) => {
      const matchedCampus = q
        ? dom.campuses.find((c) => c.toLowerCase().includes(q)) ?? null
        : null;
      const matches =
        !q ||
        dom.name.toLowerCase().includes(q) ||
        dom.region.toLowerCase().includes(q) ||
        dom.animal.toLowerCase().includes(q) ||
        String(dom.number) === q ||
        Boolean(matchedCampus);
      return { dom, matchedCampus, matches };
    }).filter((x) => x.matches);
  }, [query]);

  function selectDominion(slug: string, campusName: string | null = null) {
    setSelectedSlug(slug);
    setHighlightedCampus(campusName);
    setMenuOpen(false);
    setQuery("");
  }

  return (
    <section
      aria-label="Peta Dominion FK Indonesia"
      className="mx-auto max-w-5xl overflow-hidden rounded-2xl border"
      style={{
        borderColor: "var(--dr-divider)",
        backgroundColor: "var(--dr-surface)",
      }}
     data-tutorial="dominion-section">
      {/* 1. Header Ramping + 1 Dropdown Terpadu */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 sm:px-6"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-paper)",
        }}
      >
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2
            className="font-editorial text-lg leading-tight sm:text-xl"
            style={{ color: "var(--dr-ink)" }}
          >
            Peta Dominion FK Indonesia
          </h2>
          <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
            {DOMINION_COMMUNITIES.length} wilayah · {totalCampuses} FK
          </span>
        </div>

        {/* Dropdown Pemilih Dominion & Pencarian FK */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-3 text-xs transition-colors"
            style={{
              borderColor: menuOpen ? "var(--dr-forest)" : "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          >
            <span
              className="dr-tabular inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: "var(--dr-terracotta)" }}
            >
              {selectedDominion.number}
            </span>
            <span className="max-w-[140px] truncate font-semibold sm:max-w-[180px]">
              {selectedDominion.name.replace(" Dominion", "")}
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 shrink-0 transition-transform"
              style={{
                color: "var(--dr-muted)",
                transform: menuOpen ? "rotate(180deg)" : "rotate(0deg)",
              }}
             strokeWidth={1.75} />
          </button>

          {menuOpen && (
            <div
              role="listbox"
              aria-label="Pilih dominion atau cari FK"
              className="absolute right-0 z-30 mt-2 w-[300px] overflow-hidden rounded-2xl border shadow-xl sm:w-[340px]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              <div
                className="border-b p-2.5"
                style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
              >
                <div
                  className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  <Search className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--dr-muted)" }}  strokeWidth={1.75} />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari wilayah atau FK (mis. UI, UGM)..."
                    className="w-full bg-transparent text-xs outline-none"
                    style={{ color: "var(--dr-ink)" }}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Hapus pencarian"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      <X className="h-3.5 w-3.5"  strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {menuItems.length === 0 ? (
                  <p className="py-6 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
                    Wilayah atau FK tidak ditemukan.
                  </p>
                ) : (
                  menuItems.map(({ dom, matchedCampus }) => {
                    const active = dom.slug === selectedSlug;
                    return (
                      <button
                        key={dom.slug}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => selectDominion(dom.slug, matchedCampus)}
                        className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--dr-surface-soft)]"
                        style={{
                          backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="dr-tabular inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                            style={{
                              backgroundColor: active ? "var(--dr-terracotta)" : "var(--dr-paper)",
                              color: active ? "#ffffff" : "var(--dr-forest)",
                              border: active ? "none" : "1px solid var(--dr-divider)",
                            }}
                          >
                            {dom.number}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold" style={{ color: "var(--dr-ink)" }}>
                              {dom.name.replace(" Dominion", "")}
                            </p>
                            <p className="truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
                              {matchedCampus ?? dom.region}
                            </p>
                          </div>
                        </div>
                        <span
                          className="dr-tabular shrink-0 text-[10px] font-semibold"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {dom.campuses.length} FK
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Kanvas Peta Bersih */}
      <div
        className="overflow-x-auto px-3 py-4 sm:px-6"
        style={{ backgroundColor: "var(--dr-paper)" }}
      >
        <svg
          viewBox="0 0 1000 445"
          role="img"
          aria-label="Peta kepulauan Indonesia interaktif dengan 12 zona dominion Fakultas Kedokteran dan pembesaran Pulau Jawa"
          className="mx-auto h-auto max-h-[320px] w-full min-w-[600px] select-none"
        >
          <line
            x1="20"
            y1="150"
            x2="980"
            y2="150"
            stroke="var(--dr-divider)"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            opacity="0.65"
          />

          {/* Siluet Kepulauan Indonesia */}
          <g
            fill="var(--dr-forest)"
            fillOpacity="0.14"
            stroke="var(--dr-forest)"
            strokeOpacity="0.46"
            strokeWidth="1.2"
            strokeLinejoin="round"
          >
            {/* Sumatera */}
            <path d="M 60,44 L 82,48 L 102,56 L 124,78 L 145,92 L 165,112 L 186,128 L 204,145 L 212,166 L 232,178 L 252,198 L 262,224 L 265,252 L 258,261 L 244,256 L 228,240 L 205,224 L 188,200 L 168,178 L 152,156 L 136,130 L 116,108 L 96,88 L 74,70 L 58,52 Z" />
            <path d="M 100,122 L 108,126 L 106,137 L 98,132 Z" />
            <path d="M 132,170 L 139,176 L 136,188 L 129,180 Z" />
            <path d="M 266,184 L 278,188 L 282,202 L 270,204 Z" />
            <path d="M 296,198 L 308,199 L 310,210 L 298,210 Z" />

            {/* Jawa + Madura */}
            <path d="M 255,276 L 266,264 L 284,266 L 302,268 L 318,276 L 340,279 L 356,279 L 364,272 L 374,279 L 398,284 L 412,292 L 431,297 L 432,308 L 414,307 L 392,305 L 368,302 L 348,299 L 324,296 L 302,293 L 280,286 L 262,282 Z" />
            <path d="M 401,279 L 424,280 L 425,287 L 402,286 Z" />

            {/* Bali – Nusa Tenggara */}
            <path d="M 436,303 L 453,305 L 454,315 L 442,316 L 435,310 Z" />
            <path d="M 460,306 L 473,306 L 474,317 L 461,317 Z" />
            <path d="M 479,307 L 497,305 L 519,307 L 521,318 L 498,318 L 480,316 Z" />
            <path d="M 526,310 L 532,310 L 531,316 L 525,315 Z" />
            <path d="M 537,307 L 562,306 L 588,305 L 598,308 L 594,317 L 564,318 L 538,316 Z" />
            <path d="M 522,326 L 546,330 L 554,341 L 536,342 L 520,334 Z" />
            <path d="M 604,306 L 624,304 L 624,311 L 604,312 Z" />
            <path d="M 599,344 L 614,332 L 634,322 L 646,324 L 630,338 L 608,348 Z" />

            {/* Kalimantan */}
            <path d="M 326,126 L 342,118 L 368,120 L 398,102 L 432,76 L 464,52 L 486,56 L 502,74 L 492,92 L 500,116 L 512,134 L 492,148 L 488,174 L 472,198 L 458,216 L 438,224 L 414,212 L 384,210 L 356,206 L 340,184 L 332,154 Z" />

            {/* Sulawesi */}
            <path d="M 544,144 L 568,138 L 596,136 L 624,126 L 642,118 L 636,130 L 614,140 L 588,146 L 564,150 L 556,162 L 578,164 L 606,158 L 618,163 L 598,174 L 576,184 L 574,194 L 586,210 L 598,230 L 594,244 L 580,238 L 568,218 L 558,200 L 548,208 L 546,232 L 542,254 L 528,254 L 525,234 L 522,206 L 530,184 L 536,164 Z" />
            <path d="M 598,248 L 606,246 L 604,258 L 596,256 Z" />

            {/* Maluku */}
            <path d="M 684,114 L 694,110 L 696,128 L 710,122 L 714,130 L 698,138 L 710,148 L 704,154 L 692,146 L 694,164 L 686,166 L 684,144 L 678,132 Z" />
            <path d="M 660,208 L 674,208 L 676,219 L 662,220 Z" />
            <path d="M 686,206 L 718,204 L 742,212 L 738,221 L 710,218 L 686,218 Z" />

            {/* Papua */}
            <path d="M 752,166 L 776,158 L 804,162 L 810,174 L 800,186 L 816,202 L 840,194 L 866,184 L 902,188 L 934,198 L 946,200 L 946,314 L 930,314 L 906,298 L 894,280 L 874,252 L 844,232 L 816,222 L 794,212 L 772,206 L 766,192 L 784,186 L 764,182 L 748,174 Z" />
            <path d="M 834,168 L 850,170 L 848,177 L 832,175 Z" />
          </g>

          {/* Garis penghubung Jawa -> Inset */}
          <g stroke="var(--dr-border)" strokeWidth="1" strokeDasharray="3 3" opacity="0.75">
            <line x1="255" y1="282" x2="22" y2="322" />
            <line x1="432" y1="308" x2="418" y2="322" />
          </g>

          {/* Zona & Pin Peta Utama */}
          {DOMINION_COMMUNITIES.map((dom) => {
            const geo = DOMINION_GEO[dom.slug];
            if (!geo) return null;
            const isSelected = dom.slug === selectedSlug;
            const isActive = dom.slug === activeSlug;
            const accent = isActive ? "var(--dr-terracotta)" : "var(--dr-forest)";

            return (
              <g
                key={dom.slug}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSlug(dom.slug)}
                onMouseLeave={() => setHoveredSlug(null)}
                onClick={() => selectDominion(dom.slug)}
              >
                {geo.connectors?.map((d, idx) => (
                  <path
                    key={idx}
                    d={d}
                    fill="none"
                    stroke={accent}
                    strokeOpacity={isActive ? 0.72 : 0.22}
                    strokeWidth={isActive ? 1.5 : 1}
                    strokeDasharray="4 4"
                  />
                ))}

                {geo.mainZones.map((z, idx) => (
                  <ellipse
                    key={idx}
                    cx={z.cx}
                    cy={z.cy}
                    rx={z.rx}
                    ry={z.ry}
                    transform={z.rotate ? `rotate(${z.rotate} ${z.cx} ${z.cy})` : undefined}
                    fill={accent}
                    fillOpacity={isActive ? 0.2 : 0.05}
                    stroke={accent}
                    strokeOpacity={isActive ? 0.8 : 0.26}
                    strokeWidth={isActive ? 1.5 : 1}
                    strokeDasharray={isActive ? undefined : "4 3"}
                  />
                ))}

                {geo.mainPins?.map((pt, idx) => (
                  <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
                    {isActive && !pt.secondary && (
                      <circle r="15.5" fill={accent} fillOpacity="0.16" />
                    )}
                    <circle
                      r={pt.secondary ? 8.5 : isSelected ? 11.5 : 10}
                      fill={accent}
                      fillOpacity={pt.secondary && !isActive ? 0.78 : 1}
                      stroke="var(--dr-paper)"
                      strokeWidth="2"
                    />
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fill="#ffffff"
                      fontSize={pt.secondary ? "8" : "9.5"}
                      fontWeight="700"
                    >
                      {dom.number}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}

          {/* Inset Zoom Pulau Jawa (4–9) */}
          <g>
            <rect
              x="18"
              y="316"
              width="404"
              height="118"
              rx="12"
              fill="var(--dr-surface)"
              stroke="var(--dr-divider)"
              strokeWidth="1.2"
            />
            <text
              x="32"
              y="334"
              fill="var(--dr-muted)"
              fontSize="9"
              fontWeight="700"
              letterSpacing="0.08em"
            >
              PULAU JAWA · DOMINION 4–9
            </text>

            <g
              fill="var(--dr-forest)"
              fillOpacity="0.14"
              stroke="var(--dr-forest)"
              strokeOpacity="0.46"
              strokeWidth="1.2"
              strokeLinejoin="round"
            >
              <path d="M 38,364 L 61,344 L 98,347 L 134,350 L 167,363 L 212,368 L 245,368 L 262,357 L 282,368 L 331,377 L 360,390 L 399,398 L 401,416 L 364,415 L 319,411 L 270,406 L 229,401 L 180,396 L 134,392 L 89,380 L 52,373 Z" />
              <path d="M 337,368 L 385,370 L 387,382 L 340,380 Z" />
            </g>

            {DOMINION_COMMUNITIES.filter((d) => DOMINION_GEO[d.slug]?.insetPin).map((dom) => {
              const geo = DOMINION_GEO[dom.slug];
              if (!geo?.insetPin) return null;
              const isSelected = dom.slug === selectedSlug;
              const isActive = dom.slug === activeSlug;
              const accent = isActive ? "var(--dr-terracotta)" : "var(--dr-forest)";

              return (
                <g
                  key={`inset-${dom.slug}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSlug(dom.slug)}
                  onMouseLeave={() => setHoveredSlug(null)}
                  onClick={() => selectDominion(dom.slug)}
                >
                  {geo.insetZones?.map((z, idx) => (
                    <ellipse
                      key={idx}
                      cx={z.cx}
                      cy={z.cy}
                      rx={z.rx}
                      ry={z.ry}
                      transform={z.rotate ? `rotate(${z.rotate} ${z.cx} ${z.cy})` : undefined}
                      fill={accent}
                      fillOpacity={isActive ? 0.22 : 0.06}
                      stroke={accent}
                      strokeOpacity={isActive ? 0.85 : 0.28}
                      strokeWidth={isActive ? 1.5 : 1}
                      strokeDasharray={isActive ? undefined : "3 3"}
                    />
                  ))}

                  <g transform={`translate(${geo.insetPin.x}, ${geo.insetPin.y})`}>
                    {isActive && <circle r="14.5" fill={accent} fillOpacity="0.16" />}
                    <circle
                      r={isSelected ? 11 : 9.5}
                      fill={accent}
                      stroke="var(--dr-surface)"
                      strokeWidth="2"
                    />
                    <text
                      textAnchor="middle"
                      dy="0.35em"
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="700"
                    >
                      {dom.number}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* 3. Detail Dominion Aktif (Menyatu, Satu Lapisan, Tanpa Duplikasi) */}
      <div
        className="border-t px-5 py-4 sm:px-6 sm:py-5"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="dr-tabular text-xs font-bold"
                style={{ color: "var(--dr-terracotta)" }}
              >
                #{selectedDominion.number}
              </span>
              <h3
                className="font-editorial text-lg leading-tight sm:text-xl"
                style={{ color: "var(--dr-ink)" }}
              >
                {selectedDominion.name}
              </h3>
              <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                · {selectedDominion.campuses.length} FK
              </span>
              {selectedDominion.slug === userDominionSlug && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: "rgba(31, 92, 77, 0.12)",
                    color: "var(--dr-forest)",
                  }}
                >
                  Wilayahmu
                </span>
              )}
            </div>
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              {selectedDominion.region} · {selectedDominion.animal}
            </p>
          </div>

          <Link
            href={`/communities/${selectedDominion.slug}`}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: "var(--dr-forest)",
              color: "var(--dr-on-primary)",
            }}
          >
            <span>Buka Ruang</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <ul className="mt-3.5 grid grid-cols-1 gap-x-6 gap-y-1.5 border-t pt-3.5 sm:grid-cols-2 lg:grid-cols-3" style={{ borderColor: "var(--dr-divider)" }}>
          {selectedDominion.campuses.map((campus) => {
            const isMatch = highlightedCampus === campus;
            return (
              <li
                key={campus}
                className="truncate text-xs leading-relaxed"
                title={campus}
                style={{
                  color: isMatch ? "var(--dr-forest)" : "var(--dr-ink)",
                  fontWeight: isMatch ? 600 : 400,
                }}
              >
                {campus}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
