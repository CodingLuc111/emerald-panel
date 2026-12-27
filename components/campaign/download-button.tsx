"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";

export function CampaignDownloadButton({
  slug,
  filename,
  size,
  initialReady,
  accent,
}: {
  slug: string;
  filename: string;
  size: number | null;
  initialReady: boolean;
  accent: string;
}) {
  const [ready, setReady] = useState(initialReady);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (ready) return;
    const timer = setInterval(async () => {
      setChecking(true);
      try {
        const res = await fetch(`/api/campaigns/${slug}/status`, { cache: "no-store" });
        const data = (await res.json()) as { ready?: boolean };
        if (data.ready) {
          setReady(true);
          clearInterval(timer);
        }
      } catch {
        // retry
      } finally {
        setChecking(false);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [ready, slug]);

  if (!ready) {
    return (
      <div className="w-full max-w-sm">
        <Button size="lg" disabled className="h-12 w-full gap-2 text-[13px]">
          {checking ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          {checking ? "Warming up download…" : "Preparing download…"}
        </Button>
        <div className="mt-2 text-center text-[10px] text-muted">
          The stub is being compiled. This page updates itself.
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <Button
        asChild
        size="lg"
        className="h-12 w-full gap-2 text-[13px] font-bold"
        style={{ background: accent, color: "#04120C" }}
      >
        <a href={`/api/campaigns/${slug}/download`} download={filename}>
          <Download className="size-4" /> Download for Windows
        </a>
      </Button>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9.5px] text-muted">
        <span className="flex items-center gap-1"><ShieldCheck className="size-3 text-emerald" /> Scanned</span>
        <span className="flex items-center gap-1"><CheckCircle2 className="size-3 text-emerald" /> Windows 10/11 x64</span>
        <span>{formatBytes(size)}</span>
        <span className="font-mono">{filename}</span>
      </div>
    </div>
  );
}
