import {
  CatalogFilterClient,
  type CatalogSystemCard,
} from "@/components/materi/CatalogFilterClient";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const SHORT_SUMMARY: Record<string, string> = {
  endokrin: "Aksis hormon dan kelainan endokrin klinis.",
  gastrointestinal: "Saluran cerna, absorpsi, dan gejala GI.",
  hematoimmuno: "Imunologi dasar dan sel darah.",
  intergumen: "Struktur kulit dan morfologi lesi.",
  kardiovaskular: "EKG, BLS/ACLS, dan kasus jantung.",
  nefro: "Fisiologi nefron dan keseimbangan cairan.",
  neuro: "Jaras neuroanatomi dan penyakit neurologis.",
  obsgyn: "Fisiologi maternal dan stase kebidanan.",
  osce: "Anamnesis, pemeriksaan fisik, dan checklist OSCE.",
  pulmo: "Ventilasi, pertukaran gas, dan respirasi.",
};

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  const cards: CatalogSystemCard[] = systems.map((sys) => ({
    slug: sys.slug,
    name: sys.name,
    lessonCount: sys.lessons.length,
    focusSummary: SHORT_SUMMARY[sys.slug] ?? "Konsep inti dan latihan pre/posttest.",
  }));

  return (
    <div className="space-y-12">
      <header className="space-y-2.5 pt-6 sm:pt-12">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Jelajahi ilmu kedokteran.
        </h1>
        <p className="dr-meta-row dr-tabular pt-1">
          <span>{systems.length} sistem organ</span>
          <span aria-hidden="true">·</span>
          <span>{totalLessons} submateri</span>
          <span aria-hidden="true">·</span>
          <span>Preklinik &amp; Koas</span>
        </p>
      </header>

      <CatalogFilterClient systems={cards} />
    </div>
  );
}
