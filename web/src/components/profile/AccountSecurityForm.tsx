"use client";

import { useState } from "react";
import { KeyRound, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function AccountSecurityForm({ currentEmail }: { currentEmail: string }) {
  const [newEmail, setNewEmail] = useState(currentEmail);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailMsg, setEmailMsg] = useState("");
  const [emailErr, setEmailErr] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState("");
  const [passErr, setPassErr] = useState("");

  async function handleUpdateEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailMsg("");
    setEmailErr("");

    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setEmailErr("Masukkan alamat email yang valid.");
      return;
    }
    if (trimmed === currentEmail.trim().toLowerCase()) {
      setEmailErr("Email baru sama dengan email yang terdaftar saat ini.");
      return;
    }

    setEmailSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ email: trimmed });
      if (error) {
        setEmailErr(error.message || "Gagal memperbarui email.");
        return;
      }
      setEmailMsg(
        "Tautan konfirmasi telah dikirim ke email baru. Klik tautan tersebut untuk mengaktifkan perubahan."
      );
    } catch {
      setEmailErr("Koneksi bermasalah. Coba lagi.");
    } finally {
      setEmailSaving(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg("");
    setPassErr("");

    if (newPassword.length < 6) {
      setPassErr("Password baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErr("Konfirmasi password tidak cocok.");
      return;
    }

    setPassSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPassErr(error.message || "Gagal memperbarui password.");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPassMsg("Password berhasil diperbarui.");
    } catch {
      setPassErr("Koneksi bermasalah. Coba lagi.");
    } finally {
      setPassSaving(false);
    }
  }

  return (
    <section
      className="space-y-8 border-t pt-8"
      style={{ borderColor: "var(--dr-divider)" }}
    >
      <div className="space-y-1">
        <h2 className="font-editorial text-2xl leading-snug">Keamanan akun</h2>
        <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
          Perbarui email login atau ganti password akunmu.
        </p>
      </div>

      {/* Ganti Email */}
      <form onSubmit={handleUpdateEmail} className="space-y-3">
        <label
          htmlFor="settings-email-input"
          className="inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: "var(--dr-muted)" }}
        >
          <Mail className="h-3.5 w-3.5" />
          Email akun
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="settings-email-input"
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="nama@email.com"
            className="flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
          <button
            type="submit"
            disabled={emailSaving}
            className="shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          >
            {emailSaving ? "Menyimpan…" : "Ganti email"}
          </button>
        </div>
        {emailMsg && (
          <p className="text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
            {emailMsg}
          </p>
        )}
        {emailErr && (
          <p className="text-xs font-medium text-red-700 dark:text-red-300">{emailErr}</p>
        )}
      </form>

      {/* Ganti Password */}
      <form
        onSubmit={handleUpdatePassword}
        className="space-y-3 border-t pt-6"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <p
          className="inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: "var(--dr-muted)" }}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Ganti password
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-new-pass" className="sr-only">
              Password baru
            </label>
            <input
              id="settings-new-pass"
              type="password"
              minLength={6}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru (min. 6 karakter)"
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          </div>

          <div>
            <label htmlFor="settings-confirm-pass" className="sr-only">
              Konfirmasi password baru
            </label>
            <input
              id="settings-confirm-pass"
              type="password"
              minLength={6}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            />
          </div>
        </div>

        {passMsg && (
          <p className="text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
            {passMsg}
          </p>
        )}
        {passErr && (
          <p className="text-xs font-medium text-red-700 dark:text-red-300">{passErr}</p>
        )}

        <button
          type="submit"
          disabled={passSaving || !newPassword || !confirmPassword}
          className="rounded-full px-5 py-2 text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          {passSaving ? "Memperbarui…" : "Perbarui password"}
        </button>
      </form>
    </section>
  );
}
