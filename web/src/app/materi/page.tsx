export const metadata = { title: "Nyicil blok bareng Seya" };

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";
import tree from "@/generated/folder-tree.json";
import { hasActivePrePostest } from "@/lib/prepostest/catalog";
import {
  MirrorCatalogTabs,
  type MirrorBranchCard,
  type PillarRoot,
} from "@/components/materi/MirrorCatalogTabs";


type RawFile = { name: string; slug: string; path: string; kind: "md" | "quiz" };
type RawDir = { files?: RawFile[]; dirs?: RawDir[] };
type RawBranch = {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  files?: RawFile[];
  dirs?: RawDir[];
};

function collectMdFiles(files: RawFile[] = [], dirs: RawDir[] = []): RawFile[] {
  const out = files.filter((f) => f.kind === "md");
  for (const d of dirs) {
    out.push(...collectMdFiles(d.files ?? [], d.dirs ?? []));
  }
  return out;
}

export const dynamic = "force-dynamic";

export default async function MateriIndexPage() {
  await requireCompleteProfile();
  const rawBranches = (tree as { branches?: RawBranch[] }).branches ?? [];
  const branches: MirrorBranchCard[] = [];

  for (const b of rawBranches) {
    const activeMd = collectMdFiles(b.files ?? [], b.dirs ?? []).filter((f) =>
      hasActivePrePostest(b.slug, f.slug, f.name)
    );
    if (activeMd.length === 0) continue;
    branches.push({
      root: b.root,
      name: b.name,
      slug: b.slug,
      route: b.route,
      mdCount: activeMd.length,
      quizCount: activeMd.length,
    });
  }

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
      <MirrorCatalogTabs branches={branches} />

      <section aria-label="NEVERENDING — Latihan Soal Tanpa Batas" className="pt-2">
        <Link
          href="/neverending"
          className="group relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--dr-forest)] hover:shadow-[0_18px_40px_-20px_rgba(37,76,67,0.35)] sm:flex-row sm:items-center sm:p-8"
          style={{
            borderColor: "var(--dr-border)",
            background:
              "linear-gradient(135deg, var(--dr-surface) 0%, var(--dr-surface-soft) 55%, var(--dr-paper) 100%)",
          }}
        >
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            <BrotyPortrait
              emotion="happy"
              size={64}
              className="shrink-0 border-2"
              style={{ borderColor: "var(--dr-forest)" }}
            />
            <div className="space-y-1.5">
              <div
                className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em]"
                style={{ color: "var(--dr-forest)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                NEVERENDING · Long Live the Learner
              </div>
              <h2
                className="font-editorial text-2xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)] sm:text-3xl"
                style={{ color: "var(--dr-ink)" }}
              >
                Sudah tuntas materi? Terus asah di mode latihan tanpa akhir.
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Latihan campuran lintas disiplin, ulas soal yang sempat keliru, dan jadwal spaced
                retrieval—satu soal setiap kali, tanpa timer wajib.
              </p>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full px-5 py-2.5 text-sm font-semibold transition-transform group-hover:translate-x-0.5 sm:self-center"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Mulai Latihan
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>
      </section>
    </main>
  );
}
