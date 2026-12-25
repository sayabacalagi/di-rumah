"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(
          updateErr.message ||
            "Tautan reset tidak valid atau kedaluwarsa. Minta tautan baru dari halaman masuk."
        );
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.replace("/auth");
        router.refresh();
      }, 1200);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <div
        className="rounded-2xl border p-6 sm:p-7"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <h1 className="font-editorial text-2xl">Buat password baru</h1>
        <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
          Masukkan password baru untuk akunmu setelah membuka tautan pemulihan.
        </p>

        {done ? (
          <p className="mt-5 rounded-xl border border-emerald-600/30 bg-emerald-600/10 px-4 py-3 text-xs text-emerald-800">
            Password berhasil diperbarui. Mengarahkan ke halaman masuk…
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium">Password baru</label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Konfirmasi password baru</label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="dr-btn-primary w-full rounded-full py-2.5 text-sm font-semibold disabled:opacity-60"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {loading ? "Menyimpan…" : "Simpan password baru"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
