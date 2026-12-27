"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSafeInternalPath } from "@/lib/auth/safe-redirect";
import { getDominionByCampus, INDONESIAN_FK_LIST } from "@/lib/constants/fk";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";

type Mode = "login" | "register" | "forgot";

interface ApiDominionPayload {
  slug?: string;
  name: string;
  region?: string;
  animal?: string;
  campuses?: string[];
}

interface WelcomeDominionInfo {
  slug: string;
  name: string;
  region: string;
  animal: string;
  campuses: readonly string[];
}

function toWelcomePayload(
  campus: string,
  fromApi?: ApiDominionPayload
): WelcomeDominionInfo | null {
  const matched = getDominionByCampus(campus);
  if (fromApi?.name) {
    return {
      slug: fromApi.slug ?? matched?.slug ?? "",
      name: fromApi.name,
      region: fromApi.region ?? matched?.region ?? "Indonesia",
      animal: fromApi.animal ?? matched?.animal ?? "",
      campuses: fromApi.campuses ?? matched?.campuses ?? [],
    };
  }
  if (!matched) return null;
  return {
    slug: matched.slug,
    name: matched.name,
    region: matched.region,
    animal: matched.animal,
    campuses: matched.campuses,
  };
}

function DominionMapPreview({ dominion }: { dominion: WelcomeDominionInfo }) {
  const [imgFailed, setImgFailed] = useState(false);
  const regionLower = dominion.region.toLowerCase();

  const highlightSumatra = regionLower.includes("sumatra") || regionLower.includes("aceh");
  const highlightJava =
    regionLower.includes("jawa") ||
    regionLower.includes("jakarta") ||
    regionLower.includes("banten") ||
    regionLower.includes("yogyakarta");
  const highlightKalimantan = regionLower.includes("kalimantan") || regionLower.includes("borneo");
  const highlightSulawesi = regionLower.includes("sulawesi");
  const highlightBaliNusa =
    regionLower.includes("bali") || regionLower.includes("nusa") || regionLower.includes("ntb") || regionLower.includes("ntt");
  const highlightMalukuPapua = regionLower.includes("maluku") || regionLower.includes("papua");

  const activeColor = "var(--dr-forest)";
  const baseColor = "color-mix(in srgb, var(--dr-muted) 22%, transparent)";

  return (
    <div
      className="mt-4 overflow-hidden rounded-2xl border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-paper)",
      }}
    >
      {dominion.slug && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/images/dominions/${dominion.slug}.svg`}
          alt={`Peta ${dominion.name}`}
          width={640}
          height={176}
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-44 w-full rounded-xl object-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
        />
      ) : (
        <svg
          viewBox="0 0 640 240"
          className="h-44 w-full"
          role="img"
          aria-label={`Peta wilayah ${dominion.name}`}
        >
          {/* Sumatra */}
          <path
            d="M58 68 L138 122 L196 184 L178 196 L118 136 L44 82 Z"
            fill={highlightSumatra ? activeColor : baseColor}
          />
          {/* Jawa */}
          <path
            d="M192 192 L292 198 L292 212 L190 206 Z"
            fill={highlightJava ? activeColor : baseColor}
          />
          {/* Kalimantan */}
          <path
            d="M242 94 L326 84 L352 134 L314 166 L246 154 Z"
            fill={highlightKalimantan ? activeColor : baseColor}
          />
          {/* Sulawesi */}
          <path
            d="M376 112 L416 102 L404 146 L442 162 L428 176 L386 154 L364 172 L356 156 Z"
            fill={highlightSulawesi ? activeColor : baseColor}
          />
          {/* Bali & Nusa Tenggara */}
          <path
            d="M306 204 L348 206 L396 214 L394 222 L305 212 Z"
            fill={highlightBaliNusa ? activeColor : baseColor}
          />
          {/* Maluku & Papua */}
          <path
            d="M466 118 L496 124 L486 158 L462 152 Z"
            fill={highlightMalukuPapua ? activeColor : baseColor}
          />
          <path
            d="M512 126 L608 134 L616 186 L568 194 L516 168 Z"
            fill={highlightMalukuPapua ? activeColor : baseColor}
          />
        </svg>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "var(--dr-muted)" }}>
        <span className="font-semibold" style={{ color: "var(--dr-forest)" }}>
          Wilayah: {dominion.region}
        </span>
        {dominion.animal ? <span>Simbol: {dominion.animal}</span> : null}
      </div>
    </div>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCompleteProfileMode = searchParams.get("mode") === "complete-profile";
  const safeNextPath = getSafeInternalPath(searchParams.get("next") ?? searchParams.get("returnTo"), "/materi");

  const [mode, setMode] = useState<Mode>("login");
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [educationStage, setEducationStage] = useState("preklinik");
  const [academicAffiliation, setAcademicAffiliation] = useState("");
  const [customCampus, setCustomCampus] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [welcomeModal, setWelcomeModal] = useState<WelcomeDominionInfo | null>(null);

  const resolvedCampus = (
    academicAffiliation === "Lainnya" ? customCampus : academicAffiliation
  ).trim();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResetMsg(null);
    setLoading(true);

    try {
      if (isCompleteProfileMode) {
        if (!resolvedCampus) {
          setError("Pilih asal kampus terlebih dahulu.");
          return;
        }
        const res = await fetch("/api/auth/complete-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            academicAffiliation: resolvedCampus,
            educationStage,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          dominion?: ApiDominionPayload;
        };
        if (!res.ok) {
          setError(data.error || "Gagal menyimpan profil.");
          return;
        }
        const dom = toWelcomePayload(resolvedCampus, data.dominion);
        if (dom) {
          setWelcomeModal(dom);
          return;
        }
        router.replace(safeNextPath);
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ handle: handle.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
        };
        if (!res.ok) {
          setError(data.error || "Gagal mengirim permintaan reset password.");
        } else {
          setResetMsg(data.message || "Permintaan reset password telah dicatat.");
        }
        return;
      }

      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { handle: handle.trim(), password, turnstileToken }
          : {
              handle: handle.trim(),
              password,
              displayName: displayName.trim() || handle.trim(),
              educationStage,
              academicAffiliation: resolvedCampus,
              turnstileToken,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        dominion?: ApiDominionPayload;
      };

      if (!res.ok) {
        setError(data.error || "Gagal memproses autentikasi.");
        return;
      }

      if (mode === "register") {
        const dom = toWelcomePayload(resolvedCampus, data.dominion);
        if (dom) {
          setWelcomeModal(dom);
          return;
        }
      }

      router.replace(safeNextPath);
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  function closeWelcomeAndGo() {
    setWelcomeModal(null);
    router.replace(safeNextPath);
    router.refresh();
  }

  const showCampusFields = isCompleteProfileMode || mode === "register";

  return (
    <div className="mx-auto max-w-md py-10">
      <div
        className="rounded-2xl border p-6 sm:p-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        {!isCompleteProfileMode && (
          <div
            className="mb-6 flex gap-2 rounded-full border p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setResetMsg(null);
              }}
              className="flex-1 rounded-full py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
              style={{
                backgroundColor: mode === "login" ? "var(--dr-forest)" : "transparent",
                color: mode === "login" ? "var(--dr-on-primary)" : "var(--dr-muted)",
              }}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
                setResetMsg(null);
              }}
              className="flex-1 rounded-full py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
              style={{
                backgroundColor: mode === "register" ? "var(--dr-forest)" : "transparent",
                color: mode === "register" ? "var(--dr-on-primary)" : "var(--dr-muted)",
              }}
            >
              Buat akun
            </button>
          </div>
        )}

        <h1 className="font-editorial text-2xl">
          {isCompleteProfileMode
            ? "Lengkapi asal kampus"
            : mode === "login"
              ? "Masuk ke di-rumah"
              : mode === "register"
                ? "Buat akun sejawat"
                : "Lupa password"}
        </h1>
        <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
          {isCompleteProfileMode
            ? "Akunmu sudah masuk. Pilih asal kampus agar tergabung ke Dominion dan bisa membuka materi."
            : "Wajib masuk untuk memilih materi dan mengerjakan pretest/posttest."}
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {!isCompleteProfileMode && mode === "register" && (
            <div>
              <label className="block text-xs font-medium">Nama panggilan</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              />
            </div>
          )}

          {showCampusFields && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium">Tahap</label>
                <select
                  value={educationStage}
                  onChange={(e) => setEducationStage(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  <option value="preklinik">Preklinik</option>
                  <option value="koas">Klinik / Koas</option>
                  <option value="dokter">Dokter</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium">Asal kampus (wajib)</label>
                <select
                  required
                  value={academicAffiliation}
                  onChange={(e) => setAcademicAffiliation(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  <option value="">Pilih kampus</option>
                  {INDONESIAN_FK_LIST.map((campus) => (
                    <option key={campus} value={campus}>
                      {campus}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              {academicAffiliation === "Lainnya" && (
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    required
                    placeholder="Tulis nama kampus"
                    value={customCampus}
                    onChange={(e) => setCustomCampus(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                    style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                  />
                </div>
              )}
            </div>
          )}

          {!isCompleteProfileMode && (
            <>
              <div>
                <label className="block text-xs font-medium">Handle / username</label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@sejawat"
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                />
              </div>

              {mode !== "forgot" && (
                <div>
                  <label className="block text-xs font-medium">Password</label>
                  <input
                    type="password"
                    required
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                    style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                  />
                </div>
              )}

              {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && mode !== "forgot" ? (
                <TurnstileWidget
                  siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                  onToken={setTurnstileToken}
                />
              ) : null}

              {mode === "login" && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setResetMsg(null);
                    }}
                    className="text-xs underline"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    Lupa password?
                  </button>
                </div>
              )}
            </>
          )}

          {resetMsg && (
            <p className="rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-3.5 py-2 text-xs text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]">
              {resetMsg}
            </p>
          )}

          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="dr-btn-primary w-full rounded-full py-2.5 text-sm font-semibold disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {loading
              ? "Memproses…"
              : isCompleteProfileMode
                ? "Simpan & lanjut ke materi"
                : mode === "login"
                  ? "Masuk"
                  : mode === "register"
                    ? "Daftar akun"
                    : "Kirim permintaan reset"}
          </button>
        </form>
      </div>

      {welcomeModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/65 px-4 py-6">
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border p-6 sm:p-8"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: "var(--dr-forest)" }}
            >
              Selamat datang di Dominion
            </p>
            <h2 className="mt-1 font-editorial text-3xl leading-tight sm:text-4xl">
              {welcomeModal.name}
            </h2>

            <DominionMapPreview dominion={welcomeModal} />

            {welcomeModal.campuses.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold" style={{ color: "var(--dr-forest)" }}>
                  Daftar kampus di {welcomeModal.name}:
                </p>
                <p
                  className="mt-2 text-base leading-relaxed"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {welcomeModal.campuses.join(", ")}.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={closeWelcomeAndGo}
              className="dr-btn-primary mt-7 w-full rounded-full py-3.5 text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              Lanjut ke materi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat…</div>}>
      <AuthPageContent />
    </Suspense>
  );
}
