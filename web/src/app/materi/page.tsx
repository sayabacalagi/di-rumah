import {
  CatalogFilterClient,
  type CatalogSystemCard,
} from "@/components/materi/CatalogFilterClient";
import { OSCE_CATEGORIES, PREKLINIK_PHASES } from "@/lib/content/curriculum";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const FOCUS_SUMMARY: Record<string, string> = {
  endokrin: "Fisiologi aksis hormon, kelainan endokrin dasar, hingga kasus klinis.",
  gastrointestinal: "Saluran cerna, absorpsi, hingga pendekatan klinis gejala GI.",
  hematoimmuno: "Imunologi dasar, sel darah, dan mekanisme pertahanan tubuh.",
  intergumen: "Struktur kulit, adneksa, morfologi lesi, dan patologi dasar.",
  kardiovaskular: "EKG, alur kegawatdaruratan BLS/ACLS, dan kasus kardiovaskular.",
  nefro: "Fisiologi nefron, keseimbangan cairan, dan fungsi ginjal dasar.",
  neuro: "Jaras neuroanatomi dan pengenalan penyakit neurologis.",
  obsgyn: "Anatomi & fisiologi maternal serta persiapan stase kebidanan.",
  osce: "Keterampilan anamnesis, pemeriksaan fisik, dan checklist stasiun OSCE.",
  pulmo: "Ventilasi, pertukaran gas, dan masalah pernapasan sehari-hari.",
};

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);
  const totalPreklinikBlocks = PREKLINIK_PHASES.reduce(
    (sum, p) => sum + p.blocks.length,
    0,
  );

  const cards: CatalogSystemCard[] = systems.map((sys) => ({
    slug: sys.slug,
    name: sys.name,
    lessonCount: sys.lessons.length,
    stageTag: "keduanya",
    stageLabel: "Preklinik & Koas",
    focusSummary:
      FOCUS_SUMMARY[sys.slug] ??
      "Ringkasan konsep inti, Seya, dan latihan soal pre/posttest.",
  }));

  return (
    <div className="space-y-12">
      <header className="space-y-3 py-8 sm:py-14">
        <p className="dr-eyebrow">Katalog materi</p>
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Jelajahi ilmu kedokteran.
        </h1>
        <p
          className="dr-tabular max-w-[65ch] text-base leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          {systems.length} modul aktif ({totalLessons} submateri) · {totalPreklinikBlocks} blok
          kurikulum Preklinik · {OSCE_CATEGORIES.length} kategori OSCE &amp; Misc.
        </p>
      </header>

      <CatalogFilterClient systems={cards} />
    </div>
  );
}
