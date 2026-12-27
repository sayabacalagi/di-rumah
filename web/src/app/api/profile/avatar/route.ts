import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

function detectImageMime(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

interface R2BucketLike {
  put(
    key: string,
    value: Uint8Array,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }
  ): Promise<unknown>;
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "File foto tidak ditemukan." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Format foto harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: "Ukuran foto maksimal 2 MB." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedType = detectImageMime(bytes);
    if (!detectedType) {
      return NextResponse.json(
        { ok: false, error: "Isi file bukan gambar JPG, PNG, atau WebP yang valid." },
        { status: 400 }
      );
    }

    const ext = detectedType === "image/png" ? "png" : detectedType === "image/webp" ? "webp" : "jpg";
    const objectKey = `avatars/${user.id}/avatar-${Date.now()}.${ext}`;

    let avatarUrl: string;

    // Utamakan Cloudflare R2 jika binding tersedia (Workers)
    let r2Bucket: R2BucketLike | undefined;
    try {
      const { env } = await getCloudflareContext({ async: true });
      r2Bucket = (env as unknown as { MEDIA_BUCKET?: R2BucketLike }).MEDIA_BUCKET;
    } catch (err) {
      console.error("[api/profile/avatar]", err);
      r2Bucket = undefined;
    }

    if (r2Bucket) {
      await r2Bucket.put(objectKey, bytes, {
        httpMetadata: {
          contentType: detectedType,
          cacheControl: "public, max-age=31536000, immutable",
        },
      });
      const publicBase = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.replace(/\/$/, "");
      avatarUrl = publicBase ? `${publicBase}/${objectKey}` : `/api/media/${objectKey}`;
    } else {
      // Fallback ke Supabase Storage (misalnya saat npm run dev lokal)
      const admin = createAdminClient();
      const { data: bucket } = await admin.storage.getBucket("avatars");
      if (!bucket) {
        await admin.storage.createBucket("avatars", { public: true });
      }
      const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await admin.storage.from("avatars").upload(filePath, bytes, {
        contentType: detectedType,
        upsert: true,
      });
      if (uploadErr) {
        return NextResponse.json({ ok: false, error: "Gagal mengunggah foto." }, { status: 500 });
      }
      const { data: pub } = admin.storage.from("avatars").getPublicUrl(filePath);
      avatarUrl = pub.publicUrl;
    }

    const { error: updErr } = await supabase
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id);

    if (updErr) {
      return NextResponse.json({ ok: false, error: "Gagal menyimpan URL foto." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, avatarUrl });
  } catch (err) {
    console.error("[api/profile/avatar]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal menghapus foto profil." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/profile/avatar]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
