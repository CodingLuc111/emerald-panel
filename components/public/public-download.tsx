"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Loader2, ShieldCheck } from "lucide-react";
import { formatBytes } from "@/lib/utils";

export function PublicDownload({
  filename,
  size,
  available,
}: {
  filename: string;
  size: number | null;
  available: boolean;
}) {
  const [ready, setReady] = useState(available);
  const [clicked, setClicked] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (ready) return;
    const timer = setInterval(async () => {
      setChecking(true);
      try {
        const res = await fetch("/api/public/build", { cache: "no-store" });
        const data = (await res.json()) as { ready?: boolean };
        if (data.ready) setReady(true);
      } catch {
        // retry on the next tick
      } finally {
        setChecking(false);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [ready]);

  if (!ready) {
    return (
      <div className="w-full max-w-sm">
        <button
          disabled
          className="flex h-11 w-full items-center justify-center gap-2 rounded-input bg-emerald/60 px-4 text-[12.5px] font-semibold text-[#04120C]"
        >
          {checking ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {checking ? "Building installer…" : "Installer is compiling"}
        </button>
        <div className="mt-1.5 text-center text-[9.5px] text-faint">
          The current build lands in a few seconds. This button unlocks itself.
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <a
        href="/api/public/download"
        onClick={() => {
          setClicked(true);
          setTimeout(() => setClicked(false), 4000);
        }}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-input bg-emerald px-4 text-[12.5px] font-bold text-[#04120C] shadow-[0_0_30px_-10px_rgba(52,211,153,0.9)] transition-colors hover:bg-emerald-300"
      >
        {clicked ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {clicked ? "Starting download…" : "Download free for Windows"}
      </a>
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9px] text-faint">
        <span className="flex items-center gap-1"><ShieldCheck className="size-2.5 text-emerald" /> Scanned</span>
        <span className="flex items-center gap-1"><CheckCircle2 className="size-2.5 text-emerald" /> Win 10/11 x64</span>
        <span>{formatBytes(size)}</span>
        <span className="font-mono">{filename}</span>
      </div>
    </div>
  );
}
