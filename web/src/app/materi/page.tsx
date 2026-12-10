import type { Metadata } from "next";
import {
  CatalogFilterClient,
  type CatalogSystemCard,
} from "@/components/materi/CatalogFilterClient";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const FOCUS_SUMMARY: Record<string, string> = {
  bedah: "Kegawatdaruratan bedah, trauma toraks ATLS, akut abdomen, dan luka bakar.",
  bioetika: "Kaidah dasar bioetika, informed consent, dan keselamatan pasien.",
  endokrin: "Fisiologi aksis hormon, kelainan endokrin dasar, hingga kasus klinis.",
  farmakologi: "Farmakokinetik, farmakodinamik, interaksi obat, dan terapi rasional.",
  forensik: "Tanatologi, traumatologi forensik, dan penyusunan Visum et Repertum.",
  gastrointestinal: "Saluran cerna, absorpsi, hingga pendekatan klinis gejala GI.",
  hematoimmuno: "Imunologi dasar, sel darah, infeksi tropis, dan mekanisme pertahanan tubuh.",
  ikm: "Epidemiologi klinis, uji diagnostik, dan biostatistik kedokteran.",
  indera: "Oftalmologi (mata) dan THT-KL: evaluasi mata merah hingga infeksi telinga.",
  intergumen: "Struktur kulit, adneksa, morfologi lesi, dan dermatologi klinis.",
  kardiovaskular: "EKG, alur kegawatdaruratan BLS/ACLS, dan kasus kardiovaskular.",
  muskuloskeletal: "Sendi, tulang, degenerasi kartilago, dan penyakit metabolik tulang.",
  nefro: "Fisiologi nefron, keseimbangan cairan, dan fungsi ginjal dasar.",
  neuro: "Jaras neuroanatomi dan pengenalan penyakit neurologis.",
  obsgyn: "Anatomi & fisiologi maternal serta persiapan stase kebidanan.",
  osce: "Keterampilan anamnesis, pemeriksaan fisik, prosedur, dan checklist stasiun OSCE.",
  pediatri: "Tumbuh kembang, kegawatdaruratan anak, dan infeksi pediatrik.",
  psikiatri: "Psikopatologi, gangguan mood, dan kegawatdaruratan psikiatri.",
  pulmo: "Ventilasi, pertukaran gas, dan masalah pernapasan sehari-hari.",
  skn: "Sistem Kesehatan Nasional, pembiayaan kesehatan, dan layanan primer.",
};

export const metadata: Metadata = {
  title: "Katalog Materi Kedokteran | di-rumah",
  description:
    "Kumpulan materi kedokteran preklinik, koas, dan OSCE lintas sistem organ lengkap dengan pretest dan posttest.",
  alternates: { canonical: "https://di-rumah.com/materi" },
};

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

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
    <div className="dr-reveal space-y-10 pb-8 sm:space-y-12">
      <header className="max-w-3xl space-y-3 pt-4 sm:pt-8">
        <p className="dr-eyebrow">Perpustakaan Materi</p>
        <h1 className="font-editorial text-4xl leading-[1.08] tracking-tight sm:text-5xl">
          Jelajahi ilmu kedokteran.
        </h1>
        <p
          className="dr-tabular text-sm leading-relaxed sm:text-base"
          style={{ color: "var(--dr-muted)" }}
        >
          {systems.length} sistem organ · {totalLessons} submateri untuk Preklinik &amp; Koas.
        </p>
      </header>

      <CatalogFilterClient systems={cards} />
    </div>
  );
}
