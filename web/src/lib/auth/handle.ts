import { z } from "zod";

export const HANDLE_REGEX = /^@[a-z0-9_.-]{2,32}$/;

export function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!cleaned) return "";
  const withAt = cleaned.startsWith("@") ? cleaned : `@${cleaned}`;
  return `@${withAt.slice(1).replace(/[^a-z0-9_.-]/g, "")}`;
}

export function handleToInternalEmail(handle: string): string {
  const normalized = normalizeHandle(handle);
  return `${normalized.slice(1)}@users.di-rumah.internal`;
}

export const registerSchema = z.object({
  handle: z
    .string()
    .transform(normalizeHandle)
    .refine((v) => HANDLE_REGEX.test(v), {
      message: "Handle harus 2–32 karakter (huruf, angka, titik, _, atau -).",
    }),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(128, "Password maksimal 128 karakter."),
  displayName: z
    .string()
    .trim()
    .max(80, "Nama tampilan maksimal 80 karakter.")
    .optional(),
  educationStage: z
    .enum(["preklinik", "koas", "internship", "dokter", "umum"])
    .default("preklinik"),
  academicAffiliation: z.string().trim().max(120).optional().default(""),
});

export const loginSchema = z.object({
  handle: z
    .string()
    .transform(normalizeHandle)
    .refine((v) => HANDLE_REGEX.test(v), {
      message: "Format @handle tidak valid.",
    }),
  password: z.string().min(1, "Masukkan password terlebih dahulu."),
});
