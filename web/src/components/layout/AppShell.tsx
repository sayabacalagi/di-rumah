"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  Bell,
  Bookmark,
  ChevronDown,
  Crown,
  LogOut,
  Menu,
  MessageSquare,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "./ThemeToggle";
import { QuickSearch } from "./QuickSearch";
import { TopProgressBar } from "./TopProgressBar";
import { MobileBottomNav } from "./MobileBottomNav";
import { TrakteerButton } from "@/components/support/TrakteerButton";
import { OpenBetaTutorialModal } from "@/components/tutorial/OpenBetaTutorialModal";
import { BetaTutorialOverlay } from "@/components/onboarding/BetaTutorialOverlay";

const PRIMARY_NAV = [
  { href: "/materi", label: "Materi" },
  { href: "/feed", label: "Feed" },
  { href: "/ranking", label: "Peringkat" },
  { href: "/raport", label: "Rapor" },
  { href: "/communities", label: "Komunitas" },
];

const DIRECT_OR_COMMUNITY_TYPES = new Set([
  "message",
  "comment",
  "reply",
  "mention",
  "community",
  "community_post",
  "community_invite",
  "discussion",
]);

interface NavUser {
  handle: string;
  display_name: string;
  rank?: 1 | 2 | 3 | null;
}

interface NotificationItem {
  id: string;
  type?: string | null;
  is_read?: boolean;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasCompletedPosttest, setHasCompletedPosttest] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("dirumah_posttest_completed_v1") === "1";
    } catch {
      return false;
    }
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<NavUser | null>(null);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const lastNavSyncRef = useRef<{ ts: number; path: string }>({ ts: 0, path: "" });

  useEffect(() => {
    const now = Date.now();
    const prevPath = lastNavSyncRef.current.path;
    const forceRefresh =
      prevPath === "" ||
      prevPath === "/auth" ||
      pathname === "/notifications" ||
      pathname === "/messages" ||
      now - lastNavSyncRef.current.ts > 60_000;
    lastNavSyncRef.current = { ts: forceRefresh ? now : lastNavSyncRef.current.ts, path: pathname };
    if (!forceRefresh) return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const user =
          json?.ok && json.user
            ? { handle: json.user.handle, display_name: json.user.display_name, rank: json.user.rank ?? null }
            : null;
        setActiveUser(user);
        if (user?.handle?.replace(/^@+/, "").toLowerCase() === "jujubrot") {
          setHasCompletedPosttest(true);
          try { window.localStorage.setItem("dirumah_posttest_completed_v1", "1"); } catch {}
        }

        if (!user) {
          setUnreadNotifCount(0);
          setUnreadMessageCount(0);
          return;
        }

        fetch("/api/notifications")
          .then((res) => (res.ok ? res.json() : null))
          .then((notifJson) => {
            if (!active || !notifJson?.ok || !Array.isArray(notifJson.items)) return;
            const items = notifJson.items as NotificationItem[];
            const relevantUnread = items.filter(
              (item) =>
                !item.is_read &&
                DIRECT_OR_COMMUNITY_TYPES.has(String(item.type ?? "").toLowerCase())
            );
            const messageUnread = relevantUnread.filter(
              (item) => String(item.type ?? "").toLowerCase() === "message"
            );
            setUnreadNotifCount(relevantUnread.length);
            setUnreadMessageCount(messageUnread.length);
          })
          .catch(() => {});
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    const onPosttest = () => {
      setHasCompletedPosttest(true);
      try { window.localStorage.setItem("dirumah_posttest_completed_v1", "1"); } catch {}
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("dirumah:posttest-submitted", onPosttest);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("dirumah:posttest-submitted", onPosttest);
    };
  }, []);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setActiveUser(null);
    setUnreadNotifCount(0);
    setUnreadMessageCount(0);
    setAccountOpen(false);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  const cleanHandle = activeUser ? activeUser.handle.replace(/^@+/, "") : "";
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (window.innerWidth >= 1024 || menuOpen || accountOpen) {
          setHeaderHidden(false);
          lastScrollYRef.current = window.scrollY;
          return;
        }
        const currentY = Math.max(0, window.scrollY);
        const delta = currentY - lastScrollYRef.current;
        if (currentY <= 48) {
          setHeaderHidden(false);
        } else if (delta > 10 && currentY > 96) {
          setHeaderHidden(true);
        } else if (delta < -8) {
          setHeaderHidden(false);
        }
        lastScrollYRef.current = currentY;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [menuOpen, accountOpen]);

  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setIsOffline(!window.navigator.onLine);
    });
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    if (
      process.env.NODE_ENV === "production" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <div className="min-h-dvh pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0" style={{ backgroundColor: "var(--dr-paper)", color: "var(--dr-ink)" }}>
      <Suspense fallback={null}>
        <TopProgressBar />
      </Suspense>
      {isOffline && (
        <div
          role="status"
          className="px-4 py-2 text-center text-xs font-medium"
          style={{
            backgroundColor: "var(--dr-terracotta)",
            color: "#FFFFFF",
          }}
        >
          Sedang offline — materi yang baru dibuka tetap bisa dibaca.
        </div>
      )}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-[transform,colors] duration-200 ${headerHidden ? "-translate-y-full lg:translate-y-0" : "translate-y-0"}`}
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-header-bg)",
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            onClick={() => {
              setMenuOpen(false);
              setAccountOpen(false);
            }}
            className="inline-flex shrink-0 items-center gap-2 transition-opacity hover:opacity-80"
          >
            <span className="font-editorial text-[1.35rem] tracking-tight">
              di-rumah<span style={{ color: "var(--dr-terracotta)" }}>.</span>
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1.5 lg:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-3.5 py-1.5 text-[13.5px] transition-colors"
                  style={{
                    backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                    color: active ? "var(--dr-forest)" : "var(--dr-muted)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <QuickSearch />
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            {activeUser && (
              <Link
                href="/notifications"
                onClick={() => {
                  setMenuOpen(false);
                  setAccountOpen(false);
                }}
                aria-label={
                  unreadNotifCount > 0
                    ? `Notifikasi (${unreadNotifCount} belum dibaca)`
                    : "Notifikasi"
                }
                title="Notifikasi"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:opacity-80"
                style={{
                  borderColor: isActive("/notifications") ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: isActive("/notifications")
                    ? "var(--dr-surface-soft)"
                    : "var(--dr-surface)",
                  color: isActive("/notifications") ? "var(--dr-forest)" : "var(--dr-ink)",
                }}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 && (
                  <span
                    className="dr-tabular absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none"
                    style={{
                      backgroundColor: "var(--dr-terracotta)",
                      color: "var(--dr-on-primary)",
                    }}
                  >
                    {unreadNotifCount > 9 ? "9+" : unreadNotifCount}
                  </span>
                )}
              </Link>
            )}

            {activeUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setMenuOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px] sm:text-sm ${activeUser.rank ? `dr-rank-pill-${activeUser.rank}` : ""}`}
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-ink)",
                  }}
                >
                  {activeUser.rank ? <Crown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
                  <span className="max-w-[96px] truncate sm:max-w-[120px]">@{cleanHandle}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${accountOpen ? "rotate-180" : ""}`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    style={{ color: "var(--dr-muted)" }}
                  />
                </button>

                {accountOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 rounded-2xl border p-1.5"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      boxShadow: "var(--dr-shadow-lift)",
                    }}
                  >
                    <Link
                      href={`/u/${cleanHandle}`}
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span className="truncate">Profil @{cleanHandle}</span>
                    </Link>

                    <Link
                      href="/messages"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5" />
                        Pesan
                      </span>
                      {unreadMessageCount > 0 && (
                        <span
                          className="dr-tabular rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none"
                          style={{
                            backgroundColor: "var(--dr-terracotta)",
                            color: "var(--dr-on-primary)",
                          }}
                        >
                          {unreadMessageCount > 9 ? "9+" : unreadMessageCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/bookmarks"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Tersimpan
                    </Link>

                    <div
                      className="my-1 border-t"
                      style={{ borderColor: "var(--dr-divider)" }}
                    />

                    <Link
                      href="/raport"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      Rapor belajar
                    </Link>
                    <Link
                      href="/toko"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      Toko poin
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium hover:opacity-80"
                    >
                      Pengaturan akun
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex min-h-[44px] w-full items-center gap-2 border-t px-3 text-left text-xs font-medium text-red-700 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] dark:text-red-300 sm:min-h-[36px]"
                      style={{ borderColor: "var(--dr-divider)" }}
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="dr-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-xs font-medium transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px] sm:text-sm"
                style={
                  isActive("/auth")
                    ? {
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-forest)",
                        boxShadow: "none",
                      }
                    : undefined
                }
              >
                Masuk
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev);
                setAccountOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none lg:hidden"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              {menuOpen ? <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" /> : <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Drawer HP: identik dengan navigasi utama PC */}
        {menuOpen && (
          <div
            className="border-t px-4 py-4 lg:hidden"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="mx-auto max-w-5xl space-y-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {PRIMARY_NAV.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl px-3 py-2 text-sm transition-colors"
                      style={{
                        backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                        color: active ? "var(--dr-forest)" : "var(--dr-ink)",
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div
                className="flex items-center justify-between gap-3 border-t pt-3"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  Ulas blok · Diskusi sejawat
                </span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">{children}</main>

      <footer
        className="mt-24 border-t py-10"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1.5 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            <p>
              <strong style={{ color: "var(--dr-ink)" }}>di-rumah.</strong> — Ruang belajar mandiri
              sejawat.
            </p>
            <p>Bukan pengganti buku teks, pedoman klinis, maupun bimbingan langsung.</p>
          </div>
          <div className="shrink-0">
            <TrakteerButton compact />
          </div>
        </div>
      </footer>
    
      <BetaTutorialOverlay
        isAuthenticated={Boolean(activeUser)}
        completedLessonsCount={0}
        hasCompletedPosttest={hasCompletedPosttest}
      />
      {hasCompletedPosttest && <OpenBetaTutorialModal />}
      <MobileBottomNav />
    </div>
  );
}
