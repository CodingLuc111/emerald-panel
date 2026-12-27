"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Expand, Loader2, Monitor, Power, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useRemote } from "@/components/remote/remote-context";
import { cn } from "@/lib/utils";

const FPS_OPTIONS = [1, 2, 5, 10, 15];

export function ScreenView() {
  const { client, send, subscribe, connected } = useRemote();
  const [fps, setFps] = useState(5);
  const [streaming, setStreaming] = useState(false);
  const [frame, setFrame] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastAt, setLastAt] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(true);

  const stop = useCallback(async () => {
    activeRef.current = false;
    try {
      await send("screen.stop", {}, 8000);
    } catch {
      // agent may already be gone
    }
    setStreaming(false);
  }, [send]);

  const start = useCallback(async () => {
    activeRef.current = true;
    setError(null);
    try {
      await send("screen.start", { fps, quality: fps >= 10 ? 55 : 70 }, 30000);
      setStreaming(true);
    } catch (e) {
      setStreaming(false);
      setError((e as Error).message);
    }
  }, [fps, send]);

  useEffect(() => {
    if (!connected || !client) return;
    void start();
    return () => {
      void stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.clientId, fps, connected]);

  useEffect(() => {
    return subscribe((evt) => {
      if (evt.clientId !== client?.clientId) return;
      if (evt.event === "screen.frame") {
        const data = evt.data as { data?: string; mime?: string };
        if (data.data) {
          setFrame(`data:${data.mime ?? "image/jpeg"};base64,${data.data}`);
          setLastAt(Date.now());
          setError(null);
        }
      }
      if (evt.event === "screen.stopped") setStreaming(false);
      if (evt.event === "screen.error") setError(String(evt.data.error ?? "Capture failed"));
    });
  }, [subscribe, client?.id]);

  const stale = Date.now() - lastAt > 3500;

  async function save() {
    if (!frame || !client) return;
    setSaving(true);
    try {
      const res = await fetch("/api/screenshots", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: client.clientId ?? client.id, dataUrl: frame }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Screenshot failed");
      toast.success("Screenshot stored in private storage");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!client) return null;

  return (
    <div className="flex h-full min-h-[440px] flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-2">
        <div className="flex items-center gap-1.5 rounded-md border border-border bg-[#0D1210] px-2 py-1 text-[10px] text-muted">
          <span className={cn("size-1.5 rounded-full", streaming ? "bg-emerald live-dot" : "bg-faint")} />
          {streaming ? "Streaming" : "Idle"}
          {lastAt ? <span className="text-faint">· {Math.max(0, Math.round((Date.now() - lastAt) / 1000))}s</span> : null}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-faint">FPS</span>
          <div className="flex rounded-md border border-border bg-[#0D1210] p-0.5">
            {FPS_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => setFps(n)}
                className={cn(
                  "rounded px-2 py-1 text-[10px]",
                  fps === n ? "bg-emerald/15 text-emerald" : "text-muted hover:text-ink",
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void (streaming ? stop() : start())}>
          {streaming ? <Power /> : <RefreshCw />} {streaming ? "Stop" : "Start"}
        </Button>
        <div className="ml-auto flex gap-1">
          <Button variant="secondary" size="sm" onClick={() => void save()} loading={saving} disabled={!frame}>
            <Camera /> Save screenshot
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!frame}
            onClick={() => frameRef.current?.requestFullscreen?.().catch(() => toast.error("Fullscreen blocked"))}
          >
            <Expand /> Fullscreen
          </Button>
        </div>
      </div>

      <div ref={frameRef} className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#050706] p-3">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-20" />
        {frame ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={frame}
            alt={`Live screen of ${client.hostname}`}
            className="relative max-h-full max-w-full rounded-md border border-border object-contain shadow-pop"
          />
        ) : (
          <div className="relative">
            {streaming && connected ? (
              <div className="flex flex-col items-center gap-3 py-20 text-muted">
                <Loader2 className="size-6 animate-spin text-emerald" />
                <div className="text-[12px]">Negotiating screen capture…</div>
                <div className="text-[10px] text-faint">The agent samples the primary display through GDI.</div>
              </div>
            ) : (
              <EmptyState
                compact
                icon={Monitor}
                title="No frame yet"
                description={error ?? "Start the stream to see this desktop live. Frames never touch disk unless you save them."}
                action={error ? "Retry" : undefined}
                href={error ? undefined : undefined}
                className="py-16"
              />
            )}
            {streaming && stale && lastAt ? (
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[9px] text-amber-300">
                frame delay detected
              </div>
            ) : null}
          </div>
        )}
        <div className="absolute bottom-3 left-3 rounded-md border border-border bg-black/60 px-2 py-1 font-mono text-[9px] text-muted backdrop-blur">
          {client.hostname} · {fps} FPS · JPEG
        </div>
      </div>
    </div>
  );
}


