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

const MAX_CACHE_ENTRIES = 150;
const r2Cache = new Map<string, string>();

function setCache(key: string, value: string) {
  if (r2Cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = r2Cache.keys().next().value;
    if (oldest) r2Cache.delete(oldest);
  }
  r2Cache.set(key, value);
}

export function readLocalMarkdown(relPath: string): string {
  if (process.env.NODE_ENV === "production") return "";
  const cleanKey = relPath.replace(/^\/+/, "");
  if (!cleanKey || cleanKey.includes("..")) return "";
  try {
    const candidates = [
      path.resolve(/* turbopackIgnore: true */ process.cwd(), "..", cleanKey),
      path.resolve(/* turbopackIgnore: true */ process.cwd(), cleanKey),
    ];
    for (const full of candidates) {
      if (
        fs.existsSync(/* turbopackIgnore: true */ full) &&
        fs.statSync(/* turbopackIgnore: true */ full).isFile()
      ) {
        return fs.readFileSync(/* turbopackIgnore: true */ full, "utf8");
      }
    }
  } catch {
    // Worker runtime does not have local filesystem access
  }
  return "";
}

export async function readR2MarkdownWithMeta(relPath: string): Promise<MarkdownReadResult> {
  const cleanKey = relPath.replace(/^\/+/, "");
  if (!cleanKey || cleanKey.includes("..")) {
    return { text: "", source: "none", error: "invalid_key" };
  }

  const cached = r2Cache.get(cleanKey);
  if (cached !== undefined) {
    return { text: cached, source: "r2", hasBucket: true };
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const envMap = env as unknown as Record<string, unknown>;
    const bucket = envMap["MEDIA_BUCKET"] as R2TextBucketLike | undefined;

    if (!bucket) {
      return { text: "", source: "none", hasBucket: false, error: "missing_binding_MEDIA_BUCKET" };
    }

    const obj = await bucket.get(cleanKey);
    if (!obj) {
      return { text: "", source: "none", hasBucket: true, error: "object_not_found" };
    }
    const text = await obj.text();
    setCache(cleanKey, text);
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
