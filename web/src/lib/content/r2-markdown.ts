import fs from "node:fs";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

interface R2TextBucketLike {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
}

export interface MarkdownReadResult {
  text: string;
  source: "local" | "r2" | "none";
  error?: string;
  hasBucket?: boolean;
}

export function readLocalMarkdown(relPath: string): string {
  const cleanKey = relPath.replace(/^\/+/, "");
  if (!cleanKey || cleanKey.includes("..")) return "";
  try {
    const candidates = [
      path.resolve(process.cwd(), "..", cleanKey),
      path.resolve(process.cwd(), cleanKey),
    ];
    for (const full of candidates) {
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        return fs.readFileSync(full, "utf8");
      }
    }
  } catch {
    // Worker runtime tidak punya akses filesystem lokal
  }
  return "";
}

export async function readR2MarkdownWithMeta(relPath: string): Promise<MarkdownReadResult> {
  const cleanKey = relPath.replace(/^\/+/, "");
  if (!cleanKey || cleanKey.includes("..")) {
    return { text: "", source: "none", error: "invalid_key" };
  }
  try {
    const { env } = await getCloudflareContext({ async: true });
    const envMap = env as unknown as Record<string, unknown>;
    const bucket = envMap["MEDIA_BUCKET"] as R2TextBucketLike | undefined;

    if (!bucket) {
      return { text: "", source: "none", hasBucket: false, error: "missing_binding_" + "MEDIA_BUCKET" };
    }

    const obj = await bucket.get(cleanKey);
    if (!obj) {
      return { text: "", source: "none", hasBucket: true, error: "object_not_found" };
    }
    const text = await obj.text();
    return { text, source: "r2", hasBucket: true };
  } catch (err) {
    return {
      text: "",
      source: "none",
      error: err instanceof Error ? err.message : "r2_read_error",
    };
  }
}

export async function readMarkdownWithMeta(relPath: string): Promise<MarkdownReadResult> {
  const local = readLocalMarkdown(relPath);
  if (local) return { text: local, source: "local" };
  return await readR2MarkdownWithMeta(relPath);
}

export async function readR2Markdown(relPath: string): Promise<string> {
  const res = await readR2MarkdownWithMeta(relPath);
  return res.text;
}

export async function readMarkdownContent(relPath: string): Promise<string> {
  const res = await readMarkdownWithMeta(relPath);
  return res.text;
}
