"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

/**
 * Tiny floating player for the TikTok promo (public pages only). The video stays muted until the
 * visitor presses play — browsers block autoplay with sound.
 */
export function PromoPlayer() {
  const ref = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    if (!open || !ref.current) return;
    ref.current.currentTime = 0;
    ref.current.muted = muted;
    void ref.current.play().catch(() => {});
  }, [open, muted]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-4 left-4 z-40 flex h-11 items-center gap-2 rounded-full border border-border bg-[#0A0A0A]/95 px-4 text-[12.5px] font-semibold text-ink shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur transition-colors hover:border-[#3a3a3a] hover:bg-[#111]"
        aria-label="Promo video"
      >
        <span className="grid size-5 place-items-center rounded-full bg-white text-black">
          <svg viewBox="0 0 24 24" className="size-3" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        </span>
        Watch promo
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="relative w-full max-w-[360px] overflow-hidden rounded-[16px] border border-border bg-black shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <video
              ref={ref}
              src="/emerald-tiktok.mp4"
              playsInline
              loop
              controls
              muted={muted}
              className="aspect-[9/16] w-full bg-black"
              onClick={(e) => {
                const v = e.currentTarget;
                if (v.paused) void v.play().catch(() => {});
                else v.pause();
              }}
            />
            <div className="absolute right-2 top-2 flex gap-1">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="grid size-8 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 place-items-center rounded-full bg-black/60 px-3 text-[11px] font-semibold text-white hover:bg-black/80"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
