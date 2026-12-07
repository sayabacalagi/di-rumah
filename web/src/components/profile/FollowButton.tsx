"use client";

import { useState } from "react";

export function FollowButton({
  targetUserId,
  initialFollowing,
  initialFollowers,
}: {
  targetUserId: string;
  initialFollowing: boolean;
  initialFollowers: number;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialFollowers);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const next = Boolean(data.following);
        setFollowing(next);
        setCount((c) => Math.max(0, c + (next ? 1 : -1)));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        type="button"
        disabled={loading}
        onClick={() => void toggle()}
        className="rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{
          backgroundColor: following ? "var(--dr-surface-soft)" : "var(--dr-forest)",
          color: following ? "var(--dr-forest)" : "var(--dr-on-primary)",
        }}
      >
        {following ? "Mengikuti" : "Ikuti Sejawat"}
      </button>
      <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
        {count} pengikut
      </span>
    </div>
  );
}
