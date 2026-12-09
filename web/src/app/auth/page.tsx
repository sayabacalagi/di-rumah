"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { INDONESIAN_FK_LIST } from "@/lib/constants/fk";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Mode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [educationStage, setEducationStage] = useState("preklinik");
  const [selectedCampus, setSelectedCampus] = useState("");
  const [customCampus, setCustomCampus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (mode === "register" && TURNSTILE_SITE_KEY && !turnstileToken) {
      setError("Selesaikan verifikasi keamanan terlebih dahulu.");
      return;
    }
    setLoading(true);

    try {
      const academicAffiliation =
        selectedCampus === "__other__" ? customCampus.trim() : selectedCampus;
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { handle, password, displayName, educationStage, academicAffiliation, turnstileToken }
          : { handle, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal memproses akun.");
        if (mode === "register" && TURNSTILE_SITE_KEY) {
          setTurnstileReset((n) => n + 1);
        }
        return;
      }

      setSuccess(
        mode === "register"
          ? `Selamat datang di-rumah, ${data.handle}.`
          : `Berhasil masuk sebagai ${data.handle}.`
      );
      router.push("/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Periksa koneksi internetmu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm space-y-8 py-6 sm:py-12">
      <header className="space-y-2">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight">
          {mode === "register" ? "Buat akun." : "Masuk."}
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          {mode === "register"
            ? "Identitas default menggunakan @handle. Nama asli & kampus bersifat opsional."
            : "Lanjutkan belajar dan diskusi dengan @handle kamu."}
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Pilih mode autentikasi"
        className="inline-flex w-full items-center gap-1 rounded-full p-1"
        style={{ backgroundColor: "var(--dr-surface-soft)" }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => {
            setMode("login");
            setError("");
            setSuccess("");
          }}
          className="flex-1 rounded-full py-2 text-xs font-medium transition-colors sm:text-sm"
          style={{
            backgroundColor: mode === "login" ? "var(--dr-surface)" : "transparent",
            color: mode === "login" ? "var(--dr-ink)" : "var(--dr-muted)",
            fontWeight: mode === "login" ? 600 : 500,
          }}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => {
            setMode("register");
            setError("");
            setSuccess("");
          }}
          className="flex-1 rounded-full py-2 text-xs font-medium transition-colors sm:text-sm"
          style={{
            backgroundColor: mode === "register" ? "var(--dr-surface)" : "transparent",
            color: mode === "register" ? "var(--dr-ink)" : "var(--dr-muted)",
            fontWeight: mode === "register" ? 600 : 500,
          }}
        >
          Buat akun
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="auth-handle"
            className="mb-1.5 block text-xs font-medium"
            style={{ color: "var(--dr-muted)" }}
          >
            @handle
          </label>
          <div
            className="flex items-center overflow-hidden rounded-xl border transition-colors focus-within:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <span
              className="select-none pl-3.5 text-sm font-medium"
              style={{ color: "var(--dr-muted)" }}
            >
              @
            </span>
            <input
              id="auth-handle"
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/^@+/, ""))}
              placeholder="renalraccoon"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full border-0 bg-transparent py-2.5 pl-1 pr-3.5 text-sm outline-none"
              style={{ color: "var(--dr-ink)" }}
            />
          </div>
        </div>

        {mode === "register" && (
          <>
            <div>
              <label
                htmlFor="auth-display-name"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: "var(--dr-muted)" }}
              >
                Nama tampilan (opsional)
              </label>
              <input
                id="auth-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Renal Raccoon"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--dr-forest)]"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              />
            </div>

            <div>
              <label
                htmlFor="auth-stage"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: "var(--dr-muted)" }}
              >
                Jenjang / tahap studi
              </label>
              <select
                id="auth-stage"
                value={educationStage}
                onChange={(e) => setEducationStage(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--dr-forest)]"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <option value="preklinik">Preklinik (Tahun 1–4)</option>
                <option value="koas">Klinik / Koas</option>
                <option value="internship">Internship / Dokter Muda</option>
                <option value="dokter">Dokter</option>
                <option value="umum">Umum</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="auth-campus"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: "var(--dr-muted)" }}
              >
                Universitas / FK (opsional)
              </label>
              <select
                id="auth-campus"
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--dr-forest)]"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <option value="">Belum memilih / Rahasiakan</option>
                {INDONESIAN_FK_LIST.map((fk) => (
                  <option key={fk} value={fk}>
                    {fk}
                  </option>
                ))}
                <option value="__other__">FK / Kampus lainnya (ketik manual)</option>
              </select>
              {selectedCampus === "__other__" && (
                <input
                  type="text"
                  value={customCampus}
                  onChange={(e) => setCustomCampus(e.target.value)}
                  placeholder="Ketik nama FK / kampusmu"
                  className="mt-2 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--dr-forest)]"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
                />
              )}
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1.5 block text-xs font-medium"
            style={{ color: "var(--dr-muted)" }}
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "register" ? "Minimal 8 karakter" : "Masukkan password"}
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        </div>

        {mode === "register" && TURNSTILE_SITE_KEY && (
          <TurnstileWidget
            siteKey={TURNSTILE_SITE_KEY}
            onToken={setTurnstileToken}
            resetSignal={turnstileReset}
          />
        )}

        {error && (
          <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
        )}
        {success && (
          <p className="text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-full py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          {loading
            ? "Memproses…"
            : mode === "register"
              ? "Buat akun"
              : "Masuk"}
        </button>
      </form>
    </div>
  );
}
