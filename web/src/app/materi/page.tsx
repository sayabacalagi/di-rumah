import {
  CatalogFilterClient,
  type CatalogSystemCard,
} from "@/components/materi/CatalogFilterClient";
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
      <CatalogFilterClient systems={cards} />
    </div>
  );
}
