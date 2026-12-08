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
    <div className="space-y-12">
      {/* 1. HERO EDITORIAL */}
      <section
        className="grid grid-cols-1 items-center gap-8 border-b pb-10 lg:grid-cols-12"
        style={{ borderColor: "var(--dr-border)" }}
      >
        <div className="space-y-5 lg:col-span-7">
          <p
            className="text-xs font-bold tracking-widest uppercase"
            style={{ color: "var(--dr-terracotta)" }}
          >
            RUANG BELAJAR UNTUK SEJAWAT
          </p>
          <h1 className="font-editorial text-4xl leading-[1.12] sm:text-5xl">
            Setiap dokter pernah menjadi pembelajar.
          </h1>
          <p className="max-w-xl text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            Belajar bersama, bertumbuh sebagai sejawat. Ruang tenang bernuansa editorial untuk
            mengulas blok, berdiskusi lintas kampus, dan saling menyemangati di perjalanan
            preklinik maupun koas.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={isLoggedIn ? "/materi" : "/auth"}
              className="rounded-md px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {isLoggedIn ? "Lanjutkan Belajar" : "Mulai Belajar"}
            </Link>
            <Link
              href="/feed"
              className="rounded-md border px-5 py-2.5 text-sm font-semibold transition-colors"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              Buka Feed Sejawat
            </Link>
          </div>
        </div>

        <div
          className="rounded-lg border p-6 lg:col-span-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center gap-3.5">
            <BrotyPortrait
              emotion="explaining"
              size={56}
              className="border"
              style={{ borderColor: "var(--dr-border)" }}
            />
            <div>
              <p
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--dr-forest)" }}
              >
                Ringkasan Ruang Belajar
              </p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Halo sejawat! Seya siap menemani blok &amp; stasemu.
              </p>
            </div>
          </div>

          <div
            className="mt-4 grid grid-cols-2 gap-4 border-y py-4"
            style={{ borderColor: "var(--dr-border)" }}
          >
            <div>
              <p className="font-editorial text-3xl">{systems.length}</p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Sistem Organ
              </p>
            </div>
            <div>
              <p className="font-editorial text-3xl">{totalLessons}</p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Submateri Aktif
              </p>
            </div>
          </div>
          <blockquote
            className="font-editorial mt-4 border-l-2 pl-3.5 text-base leading-snug"
            style={{ borderColor: "var(--dr-terracotta)" }}
          >
            “Belajar bersama. Bertumbuh sebagai sejawat.”
          </blockquote>
        </div>
      </section>

      {/* 2. KATALOG SISTEM ORGAN */}
      <section className="space-y-5" id="katalog-sistem">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: "var(--dr-terracotta)" }}
            >
              KATALOG MATERI
            </p>
            <h2 className="font-editorial mt-1 text-2xl sm:text-3xl">
              Jelajahi per sistem organ.
            </h2>
          </div>
          <Link
            href="/materi"
            className="text-xs font-semibold hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Lihat semua modul →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {systems.map((sys, idx) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="group rounded-lg border p-4 transition-colors hover:border-emerald-700/50"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold" style={{ color: "var(--dr-terracotta)" }}>
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 font-semibold"
                  style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
                >
                  {sys.lessons.length} Submateri
                </span>
              </div>
              <h3 className="font-editorial mt-2.5 text-lg">{sys.name}</h3>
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
