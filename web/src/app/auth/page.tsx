"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { INDONESIAN_FK_LIST } from "@/lib/constants/fk";

type Mode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("register");
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [educationStage, setEducationStage] = useState("preklinik");
  const [selectedCampus, setSelectedCampus] = useState("");
  const [customCampus, setCustomCampus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const academicAffiliation =
        selectedCampus === "__other__" ? customCampus.trim() : selectedCampus;
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { handle, password, displayName, educationStage, academicAffiliation }
          : { handle, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal memproses akun.");
        return;
      }

      setSuccess(
        mode === "register"
          ? `Selamat datang di-rumah, ${data.handle}!`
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
    <div className="mx-auto max-w-md py-4">
      <div
        className="rounded-2xl border p-6 sm:p-8"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div
          className="mb-6 flex gap-2 rounded-xl p-1"
          style={{ backgroundColor: "var(--dr-surface-soft)" }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className="flex-1 rounded-lg py-2 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: mode === "register" ? "var(--dr-surface)" : "transparent",
              color: mode === "register" ? "var(--dr-forest)" : "var(--dr-muted)",
            }}
          >
            Buat Akun
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className="flex-1 rounded-lg py-2 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: mode === "login" ? "var(--dr-surface)" : "transparent",
              color: mode === "login" ? "var(--dr-forest)" : "var(--dr-muted)",
            }}
          >
            Masuk
          </button>
        </div>

        <h1 className="font-editorial text-2xl">
          {mode === "register" ? "Mulai sebagai sejawat." : "Selamat datang kembali."}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          {mode === "register"
            ? "Default menggunakan identitas pseudonim. Nama asli & kampus bersifat opsional."
            : "Masuk dengan @handle untuk melanjutkan belajar dan diskusi di-rumah."}
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">@handle</label>
            <div className="flex items-center overflow-hidden rounded-lg border" style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}><span className="select-none border-r px-3 py-2 text-sm font-bold" style={{ borderColor: "var(--dr-border)", color: "var(--dr-forest)", backgroundColor: "var(--dr-surface-soft)" }}>@</span><input
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/^@+/, ""))}
              placeholder="renalraccoon"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full  border-0 outline-none px-3.5 py-2.5 text-sm outline-none"
              style={{ borderColor: "var(--dr-border-0 outline-none)", backgroundColor: "var(--dr-paper)" }}
            /></div>
          </div>

          {mode === "register" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Nama Tampilan / Pseudonim (opsional)
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Renal Raccoon"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Tahap Studi</label>
                <select
                  value={educationStage}
                  onChange={(e) => setEducationStage(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  <option value="preklinik">Preklinik (Tahun 1–4)</option>
                  <option value="koas">Klinik / Koas</option>
                  <option value="internship">Internship / Dokter Muda</option>
                  <option value="dokter">Dokter</option>
                  <option value="umum">Umum</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Universitas / Fakultas Kedokteran (opsional)
                </label>
                <select
                  value={selectedCampus}
                  onChange={(e) => setSelectedCampus(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                >
                  <option value="">Belum memilih / Rahasiakan</option>
                  {INDONESIAN_FK_LIST.map((fk) => (
                    <option key={fk} value={fk}>
                      {fk}
                    </option>
                  ))}
                  <option value="__other__">FK / Kampus Lainnya (ketik manual)</option>
                </select>
                {selectedCampus === "__other__" && (
                  <input
                    type="text"
                    value={customCampus}
                    onChange={(e) => setCustomCampus(e.target.value)}
                    placeholder="Ketik nama FK / kampusmu"
                    className="mt-2 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                    style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                  />
                )}
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Minimal 8 karakter" : "Masukkan password"}
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {loading
              ? "Memproses..."
              : mode === "register"
                ? "Buat Akun di-rumah"
                : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
