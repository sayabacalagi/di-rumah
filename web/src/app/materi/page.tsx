import type { Metadata } from "next";
import {
  CatalogFilterClient,
  type CatalogSubgroup,
  type CatalogSystemCard,
  type PillarKey,
} from "@/components/materi/CatalogFilterClient";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const FOCUS_SUMMARY: Record<string, string> = {
  "basic-science":
    "Anatomi, histologi, fisiologi, biokimia, biologi molekuler, mikrobiologi, parasitologi, imunologi, farmakologi, dan patologi dasar.",
  "bedah-gawat-darurat":
    "Akut abdomen, trauma ATLS, luka bakar, bedah elektif, syok, toksikologi, dan kegawatdaruratan lintas sistem.",
  intergumen:
    "Lesi eksematosa, papuloskuamosa, vesikobulosa, infeksi kulit, pigmentasi, tumor kulit, dan reaksi obat berat.",
  endokrinologi:
    "Diabetes melitus, sindrom metabolik, tiroid, hipofisis, adrenal, paratiroid, MEN, gonad, dan nutrisi klinis.",
  gastrointestinal:
    "Esofagus, lambung, usus halus, kolon, hati, bilier, pankreas, infeksi saluran cerna, dan akut abdomen.",
  "hematoimunologi-onkologi":
    "Anemia, hemostasis, leukemia, limfoma, mieloma, imunodefisiensi, autoimun, alergi, dan reaksi transfusi.",
  "ilmu-dasar-komunitas":
    "Bioetika, medikolegal, forensik, IKM, kedokteran keluarga, SKN/BPJS, geriatri, dan manajemen layanan kesehatan.",
  "infeksi-tropis":
    "Malaria, demam tifoid, dengue, leptospirosis, tetanus, rabies, HIV/AIDS, kecacingan, dan penyakit vektor tropis.",
  kardiovaskular:
    "Sindrom koroner akut, gagal jantung, hipertensi, aritmia, penyakit katup, vaskular, kongenital, dan syok.",
  mata:
    "Mata merah visus normal/turun, mata tenang visus turun, glaukoma, katarak, retina, trauma mata, dan neuro-oftalmologi.",
  muskuloskeletal:
    "Artritis, penyakit autoimun sendi, osteoporosis, osteomielitis, fraktur, nyeri punggung, dan tendinopati.",
  "nefrologi-urologi":
    "Glomerulopati, AKI/CKD, gangguan elektrolit & asam-basa, ISK, nefrolitiasis, prostat, dan trauma urogenital.",
  neurologi:
    "Nyeri kepala, stroke, kejang & epilepsi, penyakit neuromuskular, kesadaran, demensia, movement disorder, dan infeksi SSP.",
  "pediatri-neonatal":
    "Demam anak, diare-dehidrasi, sesak, kejang, ikterus neonatorum, gagal tumbuh, PJB, kegawatan neonatal, dan imunisasi.",
  psikiatri:
    "Gangguan mood, ansietas, psikotik, perkembangan, makan, tidur, kepribadian, zat, somatoform, dan psikiatri perinatal.",
  pulmonologi:
    "Infeksi saluran napas, TB, asma, PPOK, penyakit interstisial, pleura, neoplasma paru, vaskular paru, dan gagal napas.",
  reproduksi:
    "Perdarahan kehamilan, hipertensi kehamilan, persalinan, nifas, menstruasi, nyeri/massa panggul, payudara, KB, dan andrologi.",
  "tht-kl":
    "Otalgia, gangguan pendengaran, vertigo, tinitus, obstruksi hidung, epistaksis, nyeri tenggorok, serak, dan massa leher.",
  medications:
    "Prinsip penulisan resep rasional, farmakokinetik & farmakodinamik klinis, rekonsiliasi obat, serta pedoman terapi per gejala.",
  "interpretasi-penunjang":
    "Interpretasi sistematis EKG, foto polos toraks & abdomen, analisa gas darah, elektrolit, profil jantung, serta panel lab hati, ginjal, dan hematologi.",
  osce:
    "Anamnesis, pemeriksaan fisik umum & khusus sistem, interpretasi penunjang (EKG/CXR/Lab), resep, ANC, komunikasi SPIKES, prosedur, dan stasiun koas.",
  farmakologi:
    "Farmakologi klinis, rekonsiliasi obat, formularium, resep rasional, serta panduan terapi berbasis gejala dan indikasi.",
  penelitian:
    "Evidence-Based Medicine (PICO, searching, telaah kritis), metodologi penelitian, biostatistik, serta penulisan ilmiah & skripsi.",
};

function resolvePillar(slug: string): PillarKey {
  if (slug === "osce") return "osce";
  if (slug === "penelitian") return "penelitian";
  if (slug === "farmakologi") return "farmakologi";
  if (slug === "medications" || slug === "interpretasi-penunjang") return "materi";
  return "materi";
}

function buildTopSubgroups(lessons: { group: string }[]): CatalogSubgroup[] {
  const map = new Map<string, { name: string; count: number }>();
  for (const l of lessons) {
    const top = (l.group || "Materi Utama").split("/")[0].trim() || "Materi Utama";
    const key = top.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, { name: top, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export const metadata: Metadata = {
  title: "Materi Belajar",
  description:
    "Kumpulan materi kedokteran SKDI, stasiun OSCE & keterampilan klinis, serta panduan penelitian & EBM lengkap dengan pretest dan posttest.",
  alternates: { canonical: "https://di-rumah.com/materi" },
};

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();

  const cards: CatalogSystemCard[] = systems.map((sys) => {
    const pillar = resolvePillar(sys.slug);
    const isBasicScience = sys.slug === "basic-science";
    const displayName = isBasicScience ? "Konsep" : sys.name;
    return {
      slug: sys.slug,
      name: displayName,
      lessonCount: sys.lessons.length,
      pillar,
      sublabel: isBasicScience ? "Konsep" : "SKDI",
      stageTag: "keduanya",
      stageLabel: "Preklinik & Koas",
      focusSummary:
        FOCUS_SUMMARY[sys.slug] ??
        "Ringkasan konsep inti, Seya, dan latihan soal pre/posttest.",
      subgroups: buildTopSubgroups(sys.lessons),
    };
  });

  // Urutkan tab Materi: Konsep Basic Science paling atas, lalu 17 sistem SKDI alfabetis
  cards.sort((a, b) => {
    if (a.slug === "basic-science") return -1;
    if (b.slug === "basic-science") return 1;
    return a.name.localeCompare(b.name, "id");
  });

  return (
    <div className="dr-reveal pb-8 pt-2 sm:pt-4">
      <h1 className="sr-only">Katalog Materi, OSCE &amp; Penelitian Kedokteran</h1>
      <CatalogFilterClient systems={cards} />
    </div>
  );
}
