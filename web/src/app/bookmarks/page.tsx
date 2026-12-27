import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/feed/PostCard";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";


export const metadata: Metadata = {
  title: "Simpanan catatanmu",
};

export default async function BookmarksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Masuk untuk melihat koleksi tersimpan.
        </h1>
        <p
          className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Catatan dan diskusi yang kamu simpan akan muncul di sini.
        </p>
        <Link
          href="/auth"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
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
    const byId = new Map(((data ?? []) as FeedPost[]).map((item) => [item.id, item]));
    const ordered = ids
      .map((id) => byId.get(id))
      .filter((item): item is FeedPost => Boolean(item));
    posts = await hydrateFeedPosts(supabase, ordered, user.id);
  }

  return (
    <div className="mx-auto max-w-[620px] space-y-8">
      <h1 className="sr-only">Tersimpan</h1>

      {posts.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada kiriman tersimpan.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Simpan catatan atau diskusi di Feed agar mudah dibaca ulang.
          </p>
        </div>
      ) : (
        <div className="border-t" style={{ borderColor: "var(--dr-divider)" }}>
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}
