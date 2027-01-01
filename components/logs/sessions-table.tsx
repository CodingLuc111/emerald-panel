"use client";

import Link from "next/link";
import { ArrowUpRight, Download, Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";

export type SessionRow = {
  id: string;
  hostname: string;
  user: string;
  ip: string;
  os: string;
  browser: string | null;
  stub: string | null;
  wallets: number;
  apps: number;
  lastSeen: string;
};

function initials(hostname: string) {
  return hostname.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "PC";
}

/** One row per machine, every capture behind it — the archive opens from here. */
export function SessionsTable({ rows }: { rows: SessionRow[] }) {
  return (
    <>
      <div className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <Link key={row.id} href={`/clients/${row.id}`} className="flex items-center gap-3 px-3 py-3 hover:bg-hover/60">
            <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-[#101011] font-mono text-[10px] font-bold text-ink">
              {initials(row.hostname)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">{row.hostname}</span>
              <span className="block truncate font-mono text-[9.5px] text-faint">
                {row.user} · {row.ip}
              </span>
              <span className="mt-1 flex items-center gap-2 font-mono text-[9px] text-faint">
                <span>{row.os || "Windows"}</span>
                <span className="text-border">·</span>
                <span>{row.browser || "Browser"}</span>
                {row.wallets ? <span className="text-ink">W {row.wallets}</span> : null}
                <span className="ml-auto">{timeAgo(row.lastSeen)}</span>
              </span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-faint" />
          </Link>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {["Client", "IP Address", "Environment", "Stub", "Browser", "Wallets", "Apps", "Time", "Actions"].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-faint"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="group border-b border-border/70 transition-colors hover:bg-hover/50">
                <td className="px-4 py-3">
                  <Link href={`/clients/${row.id}`} className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-[#101011] font-mono text-[10px] font-bold text-ink">
                      {initials(row.hostname)}
                    </span>
                    <span className="min-w-0">
                      <span className="block max-w-[180px] truncate text-[12.5px] font-semibold group-hover:text-white">
                        {row.hostname}
                      </span>
                      <span className="block max-w-[170px] truncate font-mono text-[9.5px] text-faint">{row.user}</span>
                    </span>
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[10.5px] text-muted">{row.ip}</td>
                <td className="whitespace-nowrap px-4 py-3 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    {/android|ios|phone/i.test(row.os) ? <Smartphone className="size-3 text-faint" /> : <Monitor className="size-3 text-faint" />}
                    {row.os || "Windows"}
                  </span>
                </td>
                <td className="max-w-[130px] truncate px-4 py-3 font-mono text-[10px] text-faint">{row.stub || "—"}</td>
                <td className="max-w-[120px] truncate px-4 py-3 text-[11px] text-muted">{row.browser || "—"}</td>
                <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-ink">{row.wallets}</td>
                <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-ink">{row.apps}</td>
                <td className="whitespace-nowrap px-4 py-3 text-[10.5px] text-faint">{timeAgo(row.lastSeen)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button asChild variant="ghost" size="icon-sm" title="Alles von diesem PC (ZIP)">
                      <a href={`/api/export/all?session=${row.id}`}>
                        <Download />
                      </a>
                    </Button>
                    <Button asChild variant="ghost" size="icon-sm" title="Client öffnen">
                      <Link href={`/clients/${row.id}`}>
                        <ArrowUpRight />
                      </Link>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
