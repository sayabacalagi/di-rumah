import { NextResponse } from "next/server";
import type { GifAttachment } from "@/lib/feed/gif";

export const dynamic = "force-dynamic";

async function fetchFromGiphy(apiKey: string, q: string, limit: number): Promise<GifAttachment[]> {
  const endpoint = q
    ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}&limit=${limit}&rating=pg&lang=id`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(apiKey)}&limit=${limit}&rating=pg`;

  const res = await fetch(endpoint, { next: { revalidate: 120 } });
  if (!res.ok) throw new Error(`Giphy HTTP ${res.status}`);
  const json = (await res.json()) as {
    data?: Array<{
      id?: string;
      title?: string;
      images?: {
        fixed_width?: { url?: string; width?: string; height?: string };
        fixed_width_small?: { url?: string };
        downsized_medium?: { url?: string; width?: string; height?: string };
      };
    }>;
  };

  return (json.data ?? [])
    .map((item): GifAttachment | null => {
      const main = item.images?.fixed_width ?? item.images?.downsized_medium;
      const preview = item.images?.fixed_width_small ?? main;
      if (!item.id || !main?.url) return null;
      return {
        id: item.id,
        url: main.url,
        previewUrl: preview?.url || main.url,
        alt: (item.title || "GIF").trim().slice(0, 140),
        width: Number(main.width) || undefined,
        height: Number(main.height) || undefined,
        provider: "giphy",
      };
    })
    .filter((x): x is GifAttachment => Boolean(x));
}

async function fetchFromTenor(apiKey: string, q: string, limit: number): Promise<GifAttachment[]> {
  const base = q
    ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(q)}`
    : "https://tenor.googleapis.com/v2/featured?";
  const sep = q ? "&" : "";
  const endpoint = `${base}${sep}key=${encodeURIComponent(apiKey)}&client_key=di-rumah&limit=${limit}&contentfilter=medium&media_filter=gif,tinygif`;

  const res = await fetch(endpoint, { next: { revalidate: 120 } });
  if (!res.ok) throw new Error(`Tenor HTTP ${res.status}`);
  const json = (await res.json()) as {
    results?: Array<{
      id?: string;
      content_description?: string;
      media_formats?: {
        gif?: { url?: string; dims?: [number, number] };
        tinygif?: { url?: string; dims?: [number, number] };
      };
    }>;
  };

  return (json.results ?? [])
    .map((item): GifAttachment | null => {
      const tiny = item.media_formats?.tinygif;
      const full = item.media_formats?.gif ?? tiny;
      if (!item.id || !full?.url) return null;
      const dims = full.dims ?? tiny?.dims;
      return {
        id: item.id,
        url: full.url,
        previewUrl: tiny?.url || full.url,
        alt: (item.content_description || "GIF").trim().slice(0, 140),
        width: dims?.[0],
        height: dims?.[1],
        provider: "tenor",
      };
    })
    .filter((x): x is GifAttachment => Boolean(x));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const limitRaw = Number(searchParams.get("limit") ?? "18");
  const limit = Math.min(24, Math.max(6, Number.isFinite(limitRaw) ? limitRaw : 18));

  const giphyKey = process.env.GIPHY_API_KEY?.trim();
  const tenorKey = process.env.TENOR_API_KEY?.trim();

  if (!giphyKey && !tenorKey) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: "Penyedia GIF belum terhubung. Tambahkan GIPHY_API_KEY atau TENOR_API_KEY di environment.",
      },
      { status: 503 }
    );
  }

  try {
    const provider = giphyKey ? "giphy" : "tenor";
    const items = giphyKey
      ? await fetchFromGiphy(giphyKey, q, limit)
      : await fetchFromTenor(tenorKey!, q, limit);

    return NextResponse.json(
      { ok: true, configured: true, provider, items },
      { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } }
    );
  } catch (err) {
    console.error("[api/gifs]", err);
    return NextResponse.json(
      { ok: false, configured: true, error: "Gagal memuat GIF dari penyedia. Coba lagi sebentar." },
      { status: 502 }
    );
  }
}
