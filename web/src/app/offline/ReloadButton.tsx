"use client";

export function ReloadButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="dr-btn-primary rounded-full px-6 py-2.5 text-sm font-semibold"
    >
      Coba Muat Ulang
    </button>
  );
}
