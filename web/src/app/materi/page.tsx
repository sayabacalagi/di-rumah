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

  const cards: CatalogSystemCard[] = systems.map((sys) => ({
    slug: sys.slug,
    name: sys.name,
    lessonCount: sys.lessons.length,
    focusSummary: SHORT_SUMMARY[sys.slug] ?? "Konsep inti dan latihan pre/posttest.",
  }));

  return (
    <div className="space-y-12">
      <h1 className="sr-only">Katalog materi</h1>

      <CatalogFilterClient systems={cards} />
    </div>
  );
}
