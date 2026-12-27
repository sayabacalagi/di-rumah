"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function CopyProfileLinkButton({ handle }: { handle: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const clean = handle.replace(/^@+/, "");
    const url = `${window.location.origin}/u/${clean}`;
    void navigator.clipboard?.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-paper)",
        color: copied ? "var(--dr-forest)" : "var(--dr-ink)",
      }}
      aria-label="Salin tautan profil"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true"  strokeWidth={1.75}/>
          <span>Tersalin</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Bagikan</span>
        </>
      )}
    </button>
  );
}
