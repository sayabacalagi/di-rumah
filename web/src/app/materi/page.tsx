import {
  CatalogFilterClient,
  type CatalogSystemCard,
} from "@/components/materi/CatalogFilterClient";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const STAGE_META: Record<
  string,
  { stageTag: "preklinik" | "koas" | "keduanya"; stageLabel: string; focusSummary: string }
> = {
  endokrin: {
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary: "Fisiologi aksis hormon, kelainan endokrin dasar, hingga kasus klinis.",
  },
  gastrointestinal: {
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary: "Saluran cerna, absorpsi, hingga pendekatan klinis gejala GI.",
  },
  hematoimmuno: {
    stageTag: "preklinik",
    stageLabel: "Preklinik",
    focusSummary: "Imunologi dasar, sel darah, dan mekanisme pertahanan tubuh.",
  },
  intergumen: {
    stageTag: "preklinik",
    stageLabel: "Preklinik",
    focusSummary: "Struktur kulit, adneksa, morfologi lesi, dan patologi dasar.",
  },
  kardiovaskular: {
    stageTag: "koas",
    stageLabel: "Klinis & Koas",
    focusSummary: "EKG, alur kegawatdaruratan BLS/ACLS, dan kasus kardiovaskular.",
  },
  nefro: {
    stageTag: "preklinik",
    stageLabel: "Preklinik",
    focusSummary: "Fisiologi nefron, keseimbangan cairan, dan fungsi ginjal dasar.",
  },
  neuro: {
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary: "Jaras neuroanatomi dan pengenalan penyakit neurologis.",
  },
  obsgyn: {
    stageTag: "koas",
    stageLabel: "Klinis & Koas",
    focusSummary: "Anatomi & fisiologi maternal serta persiapan stase kebidanan.",
  },
  osce: {
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary: "Keterampilan anamnesis, pemeriksaan fisik, dan checklist stasiun OSCE.",
  },
  pulmo: {
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary: "Ventilasi, pertukaran gas, dan masalah pernapasan sehari-hari.",
  },
};

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  const cards: CatalogSystemCard[] = systems.map((sys) => {
    const mapped = STAGE_META[sys.slug] ?? {
      stageTag: "keduanya" as const,
      stageLabel: "Preklinik & Koas",
      focusSummary: "Ringkasan konsep inti, Seya, dan latihan soal pre/posttest.",
    };
    return {
      slug: sys.slug,
      name: sys.name,
      lessonCount: sys.lessons.length,
      ...mapped,
    };
  });

  return (
    <div className="space-y-12">
      <header className="space-y-3 py-8 sm:py-14">
        <p className="dr-eyebrow">Katalog materi</p>
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Jelajahi ilmu kedokteran.
        </h1>
        <p className="dr-tabular max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          {systems.length} sistem organ · {totalLessons} submateri untuk Preklinik &amp; Koas.
        </p>
      </header>

      <CatalogFilterClient systems={cards} />
    </div>
  );
}
