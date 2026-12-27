"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, BookOpen, MessageSquare, Trophy, Users } from "lucide-react";

const TABS = [
  { href: "/materi", label: "Materi", icon: BookOpen },
  { href: "/feed", label: "Feed", icon: MessageSquare },
  { href: "/ranking", label: "Peringkat", icon: Trophy },
  { href: "/raport", label: "Rapor", icon: BarChart2 },
  { href: "/communities", label: "Komunitas", icon: Users },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  // Sembunyikan saat membaca artikel atau mengerjakan Pretest/Posttest agar layar penuh
  const isLessonOrQuiz = /^\/materi\/[^/]+\/[^/]+/.test(pathname);
  if (isLessonOrQuiz || pathname.startsWith("/auth")) return null;

  return (
    <nav
      aria-label="Navigasi cepat mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md lg:hidden"
      style={{
        borderColor: "var(--dr-divider)",
        backgroundColor: "var(--dr-header-bg)",
        paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1 pt-1.5">
        {TABS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
              style={{
                color: active ? "var(--dr-forest)" : "var(--dr-muted)",
                fontWeight: active ? 600 : 500,
              }}
            >
              <span
                className="flex h-7 w-11 items-center justify-center rounded-full transition-colors"
                style={{
                  backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.8} />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
