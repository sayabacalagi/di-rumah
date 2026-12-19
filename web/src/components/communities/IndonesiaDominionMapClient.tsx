import Link from "next/link";
import { DOMINION_COMMUNITIES } from "@/lib/constants/fk";

const DOMINION_COORDS: Record<string, { x: number; y: number; rx: number; ry: number }> = {
  "tigris-dominion": { x: 112, y: 108, rx: 42, ry: 30 },
  "pongo-dominion": { x: 162, y: 170, rx: 40, ry: 32 },
  "elephas-dominion": { x: 224, y: 242, rx: 48, ry: 36 },
  "rhinoceros-dominion": { x: 286, y: 298, rx: 20, ry: 15 },
  "pardus-dominion": { x: 318, y: 318, rx: 28, ry: 18 },
  "bos-dominion": { x: 372, y: 318, rx: 26, ry: 16 },
  "nisaetus-dominion": { x: 382, y: 340, rx: 18, ry: 13 },
  "pavo-dominion": { x: 428, y: 324, rx: 25, ry: 16 },
  "manis-dominion": { x: 468, y: 334, rx: 26, ry: 16 },
  "varanus-dominion": { x: 562, y: 330, rx: 72, ry: 32 },
  "bubalus-dominion": { x: 642, y: 196, rx: 50, ry: 46 },
  "paradisaea-dominion": { x: 836, y: 238, rx: 104, ry: 60 },
};

export function IndonesiaDominionMapClient() {
  const totalCampuses = DOMINION_COMMUNITIES.reduce((acc, d) => acc + d.campuses.length, 0);

  return (
    <section
      aria-label="Peta Dominion FK Indonesia"
      className="overflow-hidden rounded-lg border"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-surface)",
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2"
        style={{
          backgroundColor: "var(--dr-surface-soft)",
          borderBottom: "1px solid var(--dr-divider)",
        }}
      >
        <h2
          className="text-sm font-bold tracking-wide"
          style={{ color: "var(--dr-terracotta)" }}
        >
          Peta Area Dominion FK Indonesia
        </h2>
        <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
          {DOMINION_COMMUNITIES.length} dominion · {totalCampuses} Fakultas Kedokteran
        </span>
      </div>

      <div className="space-y-4 p-4">
        {/* Peta Statis Compact */}
        <div
          className="overflow-x-auto rounded border p-2"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          <svg
            viewBox="0 0 1000 390"
            role="img"
            aria-label="Peta kepulauan Indonesia dengan 12 pin dominion Fakultas Kedokteran"
            className="mx-auto h-auto max-h-[240px] w-full min-w-[560px] select-none"
          >
            {/* Siluet Kepulauan Indonesia */}
            <g fill="var(--dr-forest)" fillOpacity="0.18" stroke="var(--dr-forest)" strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round">
              <path d="M 75,78 L 116,94 L 154,132 L 194,176 L 236,216 L 266,262 L 252,282 L 218,266 L 178,224 L 132,174 L 92,126 L 68,94 Z" />
              <path d="M 272,302 L 320,308 L 380,316 L 444,322 L 494,332 L 490,346 L 434,344 L 368,338 L 306,328 L 270,316 Z" />
              <path d="M 504,336 L 526,336 L 528,348 L 504,348 Z" />
              <path d="M 538,338 L 570,336 L 574,348 L 538,348 Z" />
              <path d="M 584,338 L 632,334 L 636,346 L 584,348 Z" />
              <path d="M 644,342 L 690,332 L 696,344 L 646,354 Z" />
              <path d="M 412,150 L 468,116 L 522,126 L 546,162 L 530,214 L 504,248 L 446,250 L 408,226 L 398,186 Z" />
              <path d="M 594,194 L 620,164 L 678,154 L 690,168 L 644,180 L 636,204 L 672,216 L 664,232 L 626,222 L 636,264 L 614,274 L 602,238 L 588,266 L 574,258 L 586,214 Z" />
              <path d="M 716,174 L 736,168 L 742,196 L 722,202 Z" />
              <path d="M 716,232 L 758,228 L 762,244 L 718,246 Z" />
              <path d="M 786,198 L 832,188 L 876,204 L 948,214 L 952,298 L 908,292 L 872,272 L 836,256 L 802,244 L 780,224 Z" />
            </g>

            {/* Zona & Pin 12 Dominion */}
            {DOMINION_COMMUNITIES.map((dom) => {
              const c = DOMINION_COORDS[dom.slug];
              if (!c) return null;
              return (
                <g key={dom.slug}>
                  {dom.slug === "paradisaea-dominion" && (
                    <ellipse
                      cx={472}
                      cy={186}
                      rx={70}
                      ry={56}
                      fill="var(--dr-forest)"
                      fillOpacity="0.08"
                      stroke="var(--dr-forest)"
                      strokeOpacity="0.35"
                      strokeDasharray="4 3"
                    />
                  )}
                  <ellipse
                    cx={c.x}
                    cy={c.y}
                    rx={c.rx}
                    ry={c.ry}
                    fill="var(--dr-forest)"
                    fillOpacity="0.1"
                    stroke="var(--dr-forest)"
                    strokeOpacity="0.4"
                    strokeDasharray="4 3"
                  />
                  <g transform={`translate(${c.x}, ${c.y})`}>
                    <circle r="10.5" fill="var(--dr-forest)" stroke="var(--dr-paper)" strokeWidth="2" />
                    <text textAnchor="middle" dy="0.35em" fill="#ffffff" fontSize="9.5" fontWeight="700">
                      {dom.number}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legenda 12 Dominion & Daftar FK dalam Grid Padat */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {DOMINION_COMMUNITIES.map((dom) => (
            <div
              key={dom.slug}
              className="rounded border p-2.5 text-xs"
              style={{
                borderColor: "var(--dr-divider)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/communities/${dom.slug}`}
                  className="font-bold hover:underline"
                  style={{ color: "var(--dr-terracotta)" }}
                >
                  {dom.number}. {dom.name.replace(" Dominion", "")}
                </Link>
                <span className="dr-tabular shrink-0 text-[10px]" style={{ color: "var(--dr-muted)" }}>
                  {dom.campuses.length} FK
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
                {dom.region} · {dom.animal}
              </p>
              <details className="mt-1.5">
                <summary
                  className="cursor-pointer select-none text-[11px] font-medium hover:underline"
                  style={{ color: "var(--dr-forest)" }}
                >
                  Lihat daftar FK
                </summary>
                <ul
                  className="mt-1.5 space-y-0.5 border-t pt-1.5 text-[11px] leading-snug"
                  style={{ borderColor: "var(--dr-divider)", color: "var(--dr-ink)" }}
                >
                  {dom.campuses.map((campus) => (
                    <li key={campus}>• {campus}</li>
                  ))}
                </ul>
              </details>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
