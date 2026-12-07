"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  Compass,
  Home,
  MessageSquare,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/materi", label: "Materi", icon: BookOpen },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/raport", label: "Raport", icon: BarChart3 },
  { href: "/toko", label: "Toko Kosmetik", icon: Sparkles },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/communities", label: "Communities", icon: Users },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/auth", label: "Akun", icon: User },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/materi", label: "Materi", icon: BookOpen },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/communities", label: "Komunitas", icon: Users },
  { href: "/auth", label: "Akun", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--dr-paper)" }}>
      <div className="mx-auto flex max-w-6xl">
        <aside
          className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between overflow-y-auto border-r px-4 py-6 md:flex"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        >
          <div className="space-y-6">
            <Link href="/" className="inline-flex items-center gap-2.5 px-2">
              <span
                className="font-editorial inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                d.
              </span>
              <span className="font-editorial text-xl tracking-tight">
                di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
              </span>
            </Link>

            <nav className="space-y-1" aria-label="Navigasi utama">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
                    style={{
                      backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                      color: active ? "var(--dr-forest)" : "var(--dr-ink)",
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 px-2 pt-4">
            <ThemeToggle />
            <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              Ruang belajar kedokteran untuk sejawat.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          <header
            className="sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 md:hidden"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <Link href="/" className="inline-flex items-center gap-2">
              <span
                className="font-editorial inline-flex h-7 w-7 items-center justify-center rounded-md text-base"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                d.
              </span>
              <span className="font-editorial text-lg">
                di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/raport"
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Raport</span>
              </Link>
              <ThemeToggle />
            </div>
          </header>

          <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        </div>
      </div>

      <nav
        className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t py-2 md:hidden"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        aria-label="Navigasi mobile"
      >
        {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-1 px-2 py-1 text-[11px] font-semibold"
              style={{ color: active ? "var(--dr-forest)" : "var(--dr-muted)" }}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
