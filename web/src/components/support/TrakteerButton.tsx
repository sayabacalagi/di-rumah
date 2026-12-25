"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { X } from "lucide-react";

const TRAKTEER_MODAL_URL =
  "https://trakteer.id/v1/ygzt4inicizp97y9peqc/tip/embed/modal";
const TRAKTEER_ICON_URL =
  "https://cdn.trakteer.id/images/mix/cendol.png";

export function TrakteerButton({
  label = "Dukung Saya di Trakteer",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-full font-medium text-white transition-opacity hover:opacity-90 ${
          compact ? "px-3.5 py-1.5 text-xs" : "px-4 py-2 text-xs sm:text-sm"
        }`}
        style={{ backgroundColor: "#254C43" }}
      >
        <img
          src={TRAKTEER_ICON_URL}
          alt=""
          aria-hidden="true"
          className={compact ? "h-4 w-4 object-contain" : "h-5 w-5 object-contain"}
        />
        <span>{label}</span>
      </button>

      {open && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Dukung di Trakteer"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-4 py-3"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold">
                <img
                  src={TRAKTEER_ICON_URL}
                  alt=""
                  aria-hidden="true"
                  className="h-4 w-4 object-contain"
                />
                Dukung di-rumah di Trakteer
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup jendela Trakteer"
                className="rounded-full p-1 transition-opacity hover:opacity-70"
                style={{ color: "var(--dr-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <iframe
              src={TRAKTEER_MODAL_URL}
              title="Trakteer Support Modal"
              className="h-[580px] max-h-[78vh] w-full border-0 bg-white"
              loading="lazy"
            />
          </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
