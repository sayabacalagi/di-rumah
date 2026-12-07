"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const PRIMARY_NAV = [
  { href: "/", label: "Beranda" },
  { href: "/materi", label: "Materi" },
  { href: "/ranking", label: "Ranking" },
  { href: "/raport", label: "Raport" },
  { href: "/toko", label: "Toko" },
  { href: "/communities", label: "Komunitas" },
];

const SECONDARY_NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/messages", label: "Messages" },
  { href: "/notifications", label: "Notifications" },
  { href: "/bookmarks", label: "Bookmarks" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--dr-paper)", color: "var(--dr-ink)" }}>
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-paper)",
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" onClick={() => setMenuOpen(false)} className="inline-flex shrink-0 items-center gap-2.5">
            <span
              className="font-editorial inline-flex h-8 w-8 items-center justify-center rounded-md text-lg"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              d.
            </span>
            <span className="font-editorial text-xl tracking-tight">
              di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-5 lg:flex"
          >
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium transition-colors"
                  style={{
                    color: active ? "var(--dr-forest)" : "var(--dr-muted)",
                    fontWeight: active ? 700 : 500,
                    borderBottom: active ? "2px solid var(--dr-terracotta)" : "2px solid transparent",
                    paddingBottom: "2px",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <Link
              href="/auth"
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
              style={{
                backgroundColor: isActive("/auth") ? "var(--dr-surface-soft)" : "var(--dr-forest)",
                color: isActive("/auth") ? "var(--dr-forest)" : "var(--dr-on-primary)",
              }}
            >
              Akun
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className="border-t px-4 py-4 lg:hidden"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="mx-auto max-w-5xl space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-md px-3 py-2 text-sm font-medium"
                      style={{
                        backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                        color: active ? "var(--dr-forest)" : "var(--dr-ink)",
                        fontWeight: active ? 700 : 500,
                      }}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
                style={{ borderColor: "var(--dr-border)" }}
              >
                <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  Belajar bersama, bertumbuh sebagai sejawat.
                </span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>

      <footer
        className="mt-16 border-t"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6" style={{ color: "var(--dr-muted)" }}>
          <div>
            <p className="font-editorial text-base" style={{ color: "var(--dr-ink)" }}>
              di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
            </p>
            <p className="mt-1">
              Ruang belajar mandiri sejawat — bukan pengganti buku teks, jurnal, maupun bimbingan klinis.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link href="/materi" className="hover:underline">Materi</Link>
            <Link href="/ranking" className="hover:underline">Ranking</Link>
            <Link href="/raport" className="hover:underline">Raport</Link>
            <Link href="/toko" className="hover:underline">Toko</Link>
            <Link href="/communities" className="hover:underline">Komunitas</Link>
            <Link href="/explore" className="hover:underline">Explore</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
