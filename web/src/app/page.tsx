import { cookies } from "next/headers";
import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { HippocraticOathSection } from "@/components/home/HippocraticOathSection";
import {
  MaterialRequestSection,
  type MaterialRequestItem,
} from "@/components/home/MaterialRequestSection";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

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

export default async function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const supabase = await createClient();

  const [authRes, reqRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
    supabase
      .from("material_requests")
      .select("id, requester_label, organ_system, topic, note, status, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const isLoggedIn = Boolean(authRes.data.user);
  const initialRequests = (reqRes.data ?? []) as MaterialRequestItem[];

  return (
    <div className="space-y-16">
      {/* 1. HERO EDITORIAL */}
      <section
        className="grid grid-cols-1 items-center gap-8 border-b pb-12 pt-4 sm:pt-8 lg:grid-cols-12"
        style={{ borderColor: "var(--dr-border)" }}
      >
        <div className="space-y-5 lg:col-span-7">
          <p className="dr-eyebrow">Ruang belajar untuk sejawat</p>
          <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            Setiap dokter pernah menjadi pembelajar.
          </h1>
          <p
            className="max-w-[65ch] text-base leading-relaxed"
            style={{ color: "var(--dr-muted)" }}
          >
            Belajar bersama, bertumbuh sebagai sejawat. Ruang tenang bernuansa editorial untuk
            mengulas blok, berdiskusi lintas kampus, dan saling menyemangati di perjalanan
            preklinik maupun koas.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={isLoggedIn ? "/materi" : "/auth"}
              className="rounded-xl px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {isLoggedIn ? "Lanjutkan belajar" : "Mulai belajar"}
            </Link>
            <Link
              href="/feed"
              className="rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              Buka feed sejawat
            </Link>
          </div>
        </div>

        <div className="dr-card p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center gap-3.5">
            <BrotyPortrait
              emotion="explaining"
              size={52}
              className="border"
              style={{ borderColor: "var(--dr-border)" }}
            />
            <div className="space-y-0.5">
              <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                Ringkasan ruang belajar
              </p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Seya siap menemani blok dan stasemu.
              </p>
            </div>
          </div>

          <div
            className="mt-5 grid grid-cols-2 gap-4 border-y py-4"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <div>
              <p className="dr-tabular font-editorial text-3xl leading-none">{systems.length}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
                Sistem organ
              </p>
            </div>
            <div>
              <p className="dr-tabular font-editorial text-3xl leading-none">{totalLessons}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
                Submateri aktif
              </p>
            </div>
          </div>

          <blockquote
            className="font-editorial mt-4 border-l-2 pl-4 text-base leading-snug"
            style={{ borderColor: "var(--dr-terracotta)" }}
          >
            “Belajar bersama. Bertumbuh sebagai sejawat.”
          </blockquote>
        </div>
      </section>

      {/* 2. KATALOG SISTEM ORGAN */}
      <section className="space-y-6" id="katalog-sistem">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <p className="dr-eyebrow">Katalog materi</p>
            <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
              Jelajahi per sistem organ.
            </h2>
          </div>
          <Link
            href="/materi"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Lihat semua modul
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {systems.map((sys) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="dr-card group flex min-w-0 flex-col justify-between gap-4 p-6 transition-colors hover:border-[var(--dr-forest)] sm:p-7"
            >
              <div className="space-y-2.5">
                <p className="dr-meta-row dr-tabular">
                  <span>Preklinik &amp; Koas</span>
                  <span aria-hidden="true">·</span>
                  <span>{sys.lessons.length} submateri</span>
                </p>
                <h3 className="font-editorial text-xl leading-snug sm:text-[22px]">
                  {sys.name}
                </h3>
                <p
                  className="line-clamp-2 text-sm leading-relaxed"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {FOCUS_SUMMARY[sys.slug] ??
                    "Ringkasan konsep inti, Seya, dan latihan soal pre/posttest."}
                </p>
              </div>
              <span
                className="inline-block w-fit text-sm font-medium group-hover:underline"
                style={{ color: "var(--dr-forest)" }}
              >
                Buka modul
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. TENTANG & USULAN MATERI */}
      <MaterialRequestSection initialRequests={initialRequests} />

      {/* 4. SUMPAH HIPOKRATES (SURAT ARSIP TERBUKA) */}
      <HippocraticOathSection />
    </div>
  );
}
