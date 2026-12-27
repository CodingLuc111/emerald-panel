"use client";

import { useTransition } from "react";
import { Globe2, LogOut, MonitorSmartphone, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  endThisSessionAction, logoutEverywhereAction, refreshDeviceGeo, revokeAllSessionsAction,
  revokeSessionAction,
} from "@/app/(panel)/settings/account/sessions";
import { timeAgo } from "@/lib/utils";

export type Device = {
  id: string;
  ip: string;
  geo: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
};

function deviceLabel(ua: string | null) {
  if (!ua) return "Unknown client";
  if (/Edg\//.test(ua)) return "Microsoft Edge";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Safari\//.test(ua)) return "Safari";
  if (/curl/i.test(ua)) return "curl";
  return "Browser";
}

function os(ua: string | null) {
  if (!ua) return "—";
  if (/Windows NT 10/.test(ua)) return "Windows";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Android/.test(ua)) return "Android";
  if (/iPhone|iPad/.test(ua)) return "iOS";
  if (/Linux/.test(ua)) return "Linux";
  return "—";
}

export function DeviceList({ devices }: { devices: Device[] }) {
  const [pending, start] = useTransition();

  function run(fn: () => Promise<unknown>, message: string) {
    start(async () => {
      await fn().catch(() => null);
      toast.success(message);
    });
  }

  return (
    <section className="rounded-card border border-border bg-card">
      <div className="border-b border-border p-4">
        <h2 className="text-[12.5px] font-semibold">Active sessions</h2>
        <p className="mt-0.5 text-[10px] text-muted">
          Each row is one signed-in browser or device. End a session to sign that device out only.
        </p>
      </div>
      <div className="divide-y divide-border/60">
        {devices.length === 0 ? (
          <div className="px-4 py-6 text-center text-[11px] text-muted">No tracked sessions yet.</div>
        ) : (
          devices.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-[#0D1210] text-muted">
                <MonitorSmartphone className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="font-mono">{d.ip}</span>
                  {d.current ? <Badge variant="emerald">this device</Badge> : null}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[9px] text-faint">
                  <span>{deviceLabel(d.userAgent)} · {os(d.userAgent)}</span>
                  <span>·</span>
                  <span>active {timeAgo(d.lastUsedAt)}</span>
                  {d.geo ? <span className="flex items-center gap-0.5"><Globe2 className="size-2.5" /> {d.geo}</span> : null}
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-[9.5px]"
                  onClick={() => {
                    const fd = new FormData();
                    fd.set("id", d.id);
                    run(() => refreshDeviceGeo(fd), "Location refreshed");
                  }}
                >
                  <Globe2 /> Geo
                </Button>
                {d.current ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 text-[9.5px]"
                    onClick={() => start(async () => { await endThisSessionAction(); })}
                  >
                    <LogOut /> End
                  </Button>
                ) : (
                  <Button
                    variant="danger-ghost"
                    size="sm"
                    className="h-7 text-[9.5px]"
                    disabled={pending}
                    onClick={() => {
                      const fd = new FormData();
                      fd.set("id", d.id);
                      run(() => revokeSessionAction(fd), "Session ended");
                    }}
                  >
                    <X /> End
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3">
        <div className="flex items-center gap-1.5 text-[9.5px] text-faint">
          <ShieldCheck className="size-3 text-emerald" /> Revocation is immediate on the next request.
        </div>
        <div className="flex gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => run(revokeAllSessionsAction, "All other sessions ended")}
          >
            Log out others
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => { await logoutEverywhereAction(); })}
          >
            Log out everywhere
          </Button>
        </div>
      </div>
    </section>
  );
}
