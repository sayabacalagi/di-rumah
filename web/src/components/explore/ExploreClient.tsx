"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import type { FeedPost } from "@/types/social";

interface ProfileHit {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  education_stage: string;
  academic_affiliation: string;
}

interface CommunityHit {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
}

export function ExploreClient({
  initialPosts,
  initialCommunities,
}: {
  initialPosts: FeedPost[];
  initialCommunities: CommunityHit[];
}) {
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [profiles, setProfiles] = useState<ProfileHit[]>([]);
  const [communities, setCommunities] = useState<CommunityHit[]>(initialCommunities);
  const [loading, setLoading] = useState(false);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/explore?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (res.ok && data.ok) {
        setPosts(data.posts ?? []);
        setProfiles(data.profiles ?? []);
        setCommunities(data.communities ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSearch} className="flex gap-2">
        <div
          className="flex flex-1 items-center gap-2 rounded-xl border px-3.5 py-2.5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--dr-muted)" }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari topik diskusi, @handle, kampus, atau komunitas..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          {loading ? "Mencari..." : "Cari"}
        </button>
      </form>

      {profiles.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-editorial text-xl">Sejawat</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profiles.map((p) => (
              <Link
                key={p.id}
                href={`/u/${p.handle.replace(/^@/, "")}`}
                className="rounded-xl border p-4 transition-colors hover:border-emerald-700/50"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <p className="text-sm font-bold">{p.display_name}</p>
                <p className="text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                  {p.handle}
                </p>
                <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
                  {p.education_stage}
                  {p.academic_affiliation ? ` · ${p.academic_affiliation}` : ""}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {communities.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-editorial text-xl">Komunitas</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {communities.map((c) => (
              <Link
                key={c.id}
                href={`/communities/${c.slug}`}
                className="rounded-xl border p-4 transition-colors hover:border-emerald-700/50"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <p className="font-editorial text-lg">{c.name}</p>
                <p className="mt-1 line-clamp-2 text-xs" style={{ color: "var(--dr-muted)" }}>
                  {c.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-editorial text-xl">Diskusi &amp; Catatan</h2>
        {posts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
            Tidak ada diskusi yang cocok dengan kata kunci tersebut.
          </p>
        ) : (
          posts.map((p) => <PostCard key={p.id} post={p} />)
        )}
      </section>
    </div>
  );
}
