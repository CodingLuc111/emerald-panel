"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, CircleDot, Radio, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

type FeedEvent = {
  id: string;
  kind: "capture" | "login" | "admin";
  at: string;
  title: string;
  detail: string;
  sessionId: string | null;
};

type Machine = { id: string; hostname: string; user: string; ip: string; os: string; online: boolean; lastSeen: string };

type Payload = {
  now: string;
  events: FeedEvent[];
  online: number;
  machines: Machine[];
  counts: Record<string, number>;
};

const KIND: Record<FeedEvent["kind"], string> = {
  capture: "capture",
  login: "login",
  admin: "admin",
};

function ago(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** Live activity feed for the admin console — polls every 5 s and shows new rows first. */
export function ActivityFeed() {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [online, setOnline] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pulse, setPulse] = useState(0);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const res = await fetch("/api/admin/activity", { cache: "no-store" });
      if (!res.ok) {
        setError(res.status === 403 ? "Admin only" : `HTTP ${res.status}`);
        return;
      }
      const data = (await res.json()) as Payload;
      setError(null);
      setMachines(data.machines);
      setOnline(data.online);
      setCounts(data.counts);
      setEvents((prev) => {
        const seen = new Set(prev.slice(0, 200).map((e) => e.id));
        const fresh = data.events.filter((e) => !seen.has(e.id));
        if (fresh.length > 0) setPulse((p) => p + 1);
        return [...fresh, ...prev].slice(0, 120);
      });
    } catch {
      setError("offline");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="overflow-hidden rounded-[10px] border border-border bg-[#0A0A0A]">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
          <Radio className={cn("size-3.5", pulse % 2 ? "text-white" : "text-faint")} />
          <h2 className="text-[11.5px] font-semibold">Live activity</h2>
          <span className="ml-auto flex items-center gap-2 font-mono text-[9.5px] text-faint">
            <span className={cn("size-1.5 rounded-full", error ? "bg-[#7a3030]" : "bg-white live-dot")} />
            {error ?? "polling / 5s"}
            <button onClick={() => void load()} className="rounded p-1 hover:bg-white/[0.06] hover:text-ink" aria-label="Refresh feed">
              <RefreshCw className={cn("size-3", loading && "animate-spin")} />
            </button>
          </span>
        </div>
        <div className="max-h-[520px] divide-y divide-border/70 overflow-y-auto">
          {events.length === 0 ? (
            <div className="px-4 py-8 text-center text-[11px] text-muted">
              {error ? "Feed unavailable." : "Nothing captured yet — the feed fills the moment a client reports."}
            </div>
          ) : (
            events.map((e) => (
              <div key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-[10.5px]">
                <span className="w-9 shrink-0 text-right font-mono text-[9.5px] text-faint">{ago(e.at)}</span>
                <span
                  className={cn(
                    "w-[62px] shrink-0 rounded-[4px] px-1.5 py-0.5 text-center font-mono text-[8.5px] font-semibold uppercase",
                    e.kind === "capture" && "bg-white/[0.08] text-ink",
                    e.kind === "login" && "border border-border text-muted",
                    e.kind === "admin" && "border border-white/20 text-ink",
                  )}
                >
                  {KIND[e.kind]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] text-ink">{e.title}</span>
                  <span className="block truncate font-mono text-[9px] text-faint">{e.detail}</span>
                </span>
                {e.sessionId ? (
                  <Link href={`/clients/${e.sessionId}`} className="shrink-0 text-[9.5px] text-muted underline underline-offset-2 hover:text-ink">
                    open
                  </Link>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-[10px] border border-border bg-[#0A0A0A] p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold">
            <CircleDot className="size-3.5" /> Online now
            <span className="ml-auto font-mono text-[11px] text-muted">{online}</span>
          </div>
          <div className="mt-3 space-y-2">
            {machines.length === 0 ? (
              <div className="text-[10.5px] text-muted">No machines yet.</div>
            ) : (
              machines.map((m) => (
                <Link key={m.id} href={`/clients/${m.id}`} className="flex items-center gap-2 text-[10.5px] hover:text-white">
                  <span className={cn("size-1.5 shrink-0 rounded-full", m.online ? "bg-white live-dot" : "bg-[#3a3a3a]")} />
                  <span className="truncate">{m.hostname}</span>
                  <span className="truncate text-[9px] text-faint">{m.user}</span>
                  <span className="ml-auto shrink-0 font-mono text-[9px] text-faint">{m.online ? "live" : ago(m.lastSeen)}</span>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-[10px] border border-border bg-[#0A0A0A] p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold">
            <Activity className="size-3.5" /> Archive totals
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {Object.entries(counts)
              .sort((a, b) => b[1] - a[1])
              .map(([k, v]) => (
                <div key={k} className="rounded-[7px] border border-border px-2.5 py-2">
                  <div className="font-mono text-[9px] uppercase text-faint">{k}</div>
                  <div className="font-mono text-[14px] font-semibold tabular-nums">{v.toLocaleString("en-US")}</div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
