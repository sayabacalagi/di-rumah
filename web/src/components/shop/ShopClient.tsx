"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Coins, Loader2, Sparkles, Store } from "lucide-react";
import { BrotyPortrait, avatarTokenToEmotion } from "@/components/broty/BrotyPortrait";
import {
  getBannerStyle,
  getFrameStyle,
  getThemeAccent,
  type CosmeticCategory,
  type EquippedCosmetics,
  type ShopItem,
} from "@/lib/shop/cosmetics";

export function ShopClient({
  items,
  initialOwnedIds,
  initialPoints,
  initialEquipped,
  isLoggedIn,
  userHandle,
  userDisplayName,
  userCampus,
  userStage,
}: {
  items: ShopItem[];
  initialOwnedIds: string[];
  initialPoints: number;
  initialEquipped: EquippedCosmetics;
  isLoggedIn: boolean;
  userHandle: string | null;
  userDisplayName: string;
  userCampus: string;
  userStage: string;
}) {
  const [category, setCategory] = useState<"all" | CosmeticCategory>("all");
  const [ownedIds, setOwnedIds] = useState<string[]>(initialOwnedIds);
  const [points, setPoints] = useState<number>(initialPoints);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(initialEquipped);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const visibleItems =
    category === "all" ? items : items.filter((it) => it.category === category);

  function isOwned(item: ShopItem): boolean {
    if (item.cost_points === 0 && item.tier === "points") return true;
    return ownedIds.includes(item.id);
  }

  function isEquipped(item: ShopItem): boolean {
    if (item.category === "frame") return equipped.frame === item.css_token;
    if (item.category === "banner") return equipped.banner === item.css_token;
    if (item.category === "theme") return equipped.theme === item.css_token;
    if (item.category === "avatar") return equipped.avatar === item.css_token;
    return false;
  }

  async function handleBuy(item: ShopItem) {
    if (!isLoggedIn) {
      setFeedback({ type: "err", text: "Masuk dengan @handle di menu Akun dulu ya." });
      return;
    }
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({ type: "err", text: data.error || "Gagal memproses item." });
        return;
      }
      setOwnedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
      if (typeof data.pointsBalance === "number") {
        setPoints(data.pointsBalance);
      }
      setFeedback({
        type: "ok",
        text: data.supporterBetaNote
          ? `${item.name} aktif di inventori (${data.supporterBetaNote})`
          : `${item.name} berhasil masuk ke inventorimu!`,
      });
    } catch {
      setFeedback({ type: "err", text: "Koneksi bermasalah saat memproses item." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleEquip(item: ShopItem) {
    if (!isLoggedIn) {
      setFeedback({ type: "err", text: "Masuk dengan @handle dulu untuk memasang aksesoris." });
      return;
    }
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/shop/equip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({ type: "err", text: data.error || "Gagal memasang aksesoris." });
        return;
      }
      setEquipped((prev) => ({
        ...prev,
        [item.category]: item.css_token,
      }));
      setFeedback({ type: "ok", text: `${item.name} kini terpasang di profilmu.` });
    } catch {
      setFeedback({ type: "err", text: "Koneksi bermasalah saat memasang aksesoris." });
    } finally {
      setBusyId(null);
    }
  }

  const frameVis = getFrameStyle(equipped.frame);
  const bannerVis = getBannerStyle(equipped.banner);
  const themeVis = getThemeAccent(equipped.theme);

  return (
    <div className="space-y-6">
      <section
        className="overflow-hidden rounded-2xl border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="p-5" style={{ background: bannerVis.background }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <BrotyPortrait
                emotion={avatarTokenToEmotion(equipped.avatar)}
                size={56}
                style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: themeVis.accentColor }}>
                  Pratinjau Kartu Profil
                </p>
                <h2 className="font-editorial text-xl">
                  {isLoggedIn ? userDisplayName : "Sejawat Preklinik & Koas"}
                </h2>
                <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  {userHandle ? `${userHandle} • ` : ""}
                  {userStage}
                  {userCampus ? ` • ${userCampus}` : ""}
                </p>
              </div>
            </div>

            <div
              className="rounded-xl border px-4 py-2.5 text-right"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <p className="text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
                Saldo Poin Belajar
              </p>
              <p className="dr-tabular font-editorial text-xl" style={{ color: "var(--dr-terracotta)" }}>
                {isLoggedIn ? `${points} XP` : "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs" style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}>
          <span>
            Aksesoris bersifat <strong>100% kosmetik</strong>—tidak memengaruhi akses materi maupun nilai ujian.
          </span>
          {userHandle && (
            <Link
              href={`/u/${userHandle.replace(/^@/, "")}`}
              className="font-bold hover:underline"
              style={{ color: "var(--dr-forest)" }}
            >
              Buka Laman Profil →
            </Link>
          )}
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className="rounded-xl border px-4 py-3 text-xs font-semibold"
          style={{
            borderColor: feedback.type === "ok" ? "var(--dr-forest)" : "#dc2626",
            backgroundColor: feedback.type === "ok" ? "var(--dr-surface-soft)" : "rgba(220,38,38,0.08)",
            color: feedback.type === "ok" ? "var(--dr-forest)" : "#b91c1c",
          }}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto border-b pb-3" style={{ borderColor: "var(--dr-border)" }}>
        {(
          [
            { id: "all", label: "Semua" },
            { id: "frame", label: "Frame Avatar" },
            { id: "banner", label: "Banner Profil" },
            { id: "theme", label: "Tema Warna" },
            { id: "avatar", label: "Ekspresi Seya" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[36px] sm:px-3.5"
            style={{
              backgroundColor: category === tab.id ? "var(--dr-forest)" : "var(--dr-surface)",
              color: category === tab.id ? "var(--dr-on-primary)" : "var(--dr-muted)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {visibleItems.map((item) => {
          const owned = isOwned(item);
          const active = isEquipped(item);
          const busy = busyId === item.id;
          const isPaid = item.tier === "coins";

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border p-5"
              style={{
                borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: isPaid ? "rgba(199,123,91,0.16)" : "var(--dr-surface-soft)",
                      color: isPaid ? "var(--dr-terracotta)" : "var(--dr-forest)",
                    }}
                  >
                    {isPaid ? <Coins className="h-3 w-3"  strokeWidth={1.75}/> : <Sparkles className="h-3 w-3"  strokeWidth={1.75}/>}
                    {isPaid
                      ? `Supporter • Rp${item.cost_idr.toLocaleString("id-ID")}`
                      : item.cost_points === 0
                        ? "Gratis (0 XP)"
                        : `${item.cost_points} XP`}
                  </span>

                  <span className="text-[11px] font-semibold uppercase" style={{ color: "var(--dr-muted)" }}>
                    {item.category}
                  </span>
                </div>

                <h3 className="font-editorial mt-3 text-xl">{item.name}</h3>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  {item.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t pt-3.5" style={{ borderColor: "var(--dr-border)" }}>
                {active ? (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    <Check className="h-4 w-4"  strokeWidth={1.75}/>
                    Sedang Dipakai
                  </span>
                ) : owned ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleEquip(item)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
                    style={{
                      borderColor: "var(--dr-forest)",
                      color: "var(--dr-forest)",
                      backgroundColor: "var(--dr-surface-soft)",
                    }}
                  >
                    {busy ? "Memasang..." : "Pakai di Profil"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleBuy(item)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
                    style={{
                      backgroundColor: isPaid ? "var(--dr-terracotta)" : "var(--dr-forest)",
                      color: "var(--dr-on-primary)",
                    }}
                  >
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" strokeWidth={1.75} /> : <Store className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    {busy
                      ? "Memproses..."
                      : isPaid
                        ? `Aktifkan Supporter (Beta) • Rp${item.cost_idr.toLocaleString("id-ID")}`
                        : `Tukar ${item.cost_points} XP`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
