"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LogOut, Menu, User, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "./ThemeToggle";

const PRIMARY_NAV = [
  { href: "/", label: "Beranda" },
  { href: "/feed", label: "Feed" },
  { href: "/materi", label: "Materi" },
  { href: "/ranking", label: "Peringkat" },
  { href: "/raport", label: "Rapor" },
  { href: "/toko", label: "Toko" },
  { href: "/communities", label: "Komunitas" },
];

const SECONDARY_NAV = [
  { href: "/explore", label: "Jelajah" },
  { href: "/messages", label: "Pesan" },
  { href: "/notifications", label: "Notifikasi" },
  { href: "/bookmarks", label: "Tersimpan" },
];

interface NavUser {
  handle: string;
  display_name: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<NavUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.ok) {
          setActiveUser(json.user ? { handle: json.user.handle, display_name: json.user.display_name } : null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setActiveUser(null);
    setAccountOpen(false);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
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

          <nav aria-label="Navigasi utama" className="hidden items-center gap-5 lg:flex">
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

            {activeUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm"
                  style={{
                    borderColor: "var(--dr-forest)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-forest)",
                  }}
                >
                  <span className="max-w-[120px] truncate">@{activeUser.handle.replace(/^@+/, "")}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                </button>

                {accountOpen && (
                  <div
                    className="absolute right-0 mt-2 w-48 rounded-lg border p-1.5 shadow-lg"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                    }}
                  >
                    <Link
                      href={`/u/${activeUser.handle.replace(/^@+/, "")}`}
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      <User className="h-3.5 w-3.5" />
                      Profil @{activeUser.handle.replace(/^@+/, "")}
                    </Link>
                    <Link
                      href="/raport"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      Rapor Belajar
                    </Link>
                    <Link
                      href="/auth"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      Pengaturan Akun
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 border-t px-3 py-2 text-left text-xs font-semibold text-red-700 hover:opacity-80"
                      style={{ borderColor: "var(--dr-border)" }}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="rounded-md px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
                style={{
                  backgroundColor: isActive("/auth") ? "var(--dr-surface-soft)" : "var(--dr-forest)",
                  color: isActive("/auth") ? "var(--dr-forest)" : "var(--dr-on-primary)",
                }}
              >
                Masuk
              </Link>
            )}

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
        <div
          className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6"
          style={{ color: "var(--dr-muted)" }}
        >
          <div>
            <p className="font-editorial text-base" style={{ color: "var(--dr-ink)" }}>
              di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
            </p>
            <p className="mt-1 max-w-[65ch]">
              Ruang belajar mandiri sejawat — bukan pengganti buku teks, jurnal, maupun bimbingan klinis.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link href="/feed" className="hover:underline">Feed</Link>
            <Link href="/materi" className="hover:underline">Materi</Link>
            <Link href="/ranking" className="hover:underline">Peringkat</Link>
            <Link href="/raport" className="hover:underline">Rapor</Link>
            <Link href="/toko" className="hover:underline">Toko</Link>
            <Link href="/communities" className="hover:underline">Komunitas</Link>
            <Link href="/explore" className="hover:underline">Jelajah</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
