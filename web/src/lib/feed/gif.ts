export interface GifAttachment {
  id: string;
  url: string;
  previewUrl: string;
  alt: string;
  width?: number;
  height?: number;
  provider: "giphy" | "tenor";
}

const ALLOWED_GIF_HOSTS = [
  "giphy.com",
  "tenor.com",
];

export function isAllowedGifUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_GIF_HOSTS.some((d) => host === d || host.endsWith("." + d));
  } catch {
    return false;
  }
}

export function sanitizeGifAttachment(input: unknown): GifAttachment | null {
  if (!input || typeof input !== "object") return null;
  const obj = input as Record<string, unknown>;
  const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 80) : "";
  const url = typeof obj.url === "string" ? obj.url.trim() : "";
  const previewUrl =
    typeof obj.previewUrl === "string" && obj.previewUrl.trim()
      ? obj.previewUrl.trim()
      : url;
  const alt =
    typeof obj.alt === "string" ? obj.alt.trim().slice(0, 140) : "GIF";
  const provider =
    obj.provider === "tenor" || obj.provider === "giphy" ? obj.provider : null;

  if (!id || !provider || !isAllowedGifUrl(url) || !isAllowedGifUrl(previewUrl)) {
    return null;
  }

  const width =
    typeof obj.width === "number" && Number.isFinite(obj.width) && obj.width > 0
      ? Math.min(1200, Math.round(obj.width))
      : undefined;
  const height =
    typeof obj.height === "number" && Number.isFinite(obj.height) && obj.height > 0
      ? Math.min(1200, Math.round(obj.height))
      : undefined;

  return { id, url, previewUrl, alt: alt || "GIF", width, height, provider };
}
