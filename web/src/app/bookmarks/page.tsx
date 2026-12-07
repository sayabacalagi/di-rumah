import Link from "next/link";
import { PostCard } from "@/components/feed/PostCard";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <h1 className="font-editorial text-2xl">Koleksi Tersimpan</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--dr-muted)" }}>
          Masuk dengan @handle untuk melihat catatan dan diskusi yang kamu simpan.
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-xl px-5 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk ke di-rumah
        </Link>
      </div>
    );
  }

  const { data: bms } = await supabase
    .from("bookmarks")
    .select("post_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const ids = (bms ?? []).map((b) => b.post_id);
  let posts: FeedPost[] = [];

  if (ids.length > 0) {
    const { data } = await supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .in("id", ids);
    posts = (data ?? []) as FeedPost[];
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
          MY LIBRARY
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Koleksi Tersimpan</h1>
      </header>

      {posts.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada postingan tersimpan.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Klik tombol Simpan pada diskusi atau catatan mini di Home agar mudah kamu baca ulang sebelum ujian.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}
