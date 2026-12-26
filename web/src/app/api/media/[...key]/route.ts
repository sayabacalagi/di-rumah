import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

interface R2ObjectBodyLike {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

interface R2BucketLike {
  get(key: string): Promise<R2ObjectBodyLike | null>;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await context.params;
    const objectKey = key.join("/");
    if (!objectKey || objectKey.includes("..")) {
      return NextResponse.json({ error: "Invalid key" }, { status: 400 });
    }

    const { env } = await getCloudflareContext({ async: true });
    const bucket = (env as unknown as { MEDIA_BUCKET?: R2BucketLike }).MEDIA_BUCKET;
    if (!bucket) {
      return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
    }

    const obj = await bucket.get(objectKey);
    if (!obj) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return new NextResponse(obj.body, {
      status: 200,
      headers: {
        "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("[api/media/[...key]]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
