"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export type GroupRow = {
  sessionId: string;
  hostname: string;
  user: string;
  ip: string;
  count: number;
  preview: string;
  lastAt: string;
  /** true = the count is the number of single captures inside the row, false = plain PC row */
  compact?: boolean;
};

function stamp(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Cookie-style archive view: one row per machine with the number of captured files and the
 * newest capture, exactly like the reference. Everything behind the row opens on the client page.
 */
export function GroupedTable({ rows, unit }: { rows: GroupRow[]; unit: string }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-[#0A0A0A]">
      <div className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <Link key={row.sessionId} href={`/clients/${row.sessionId}`} className="block px-4 py-3.5 hover:bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[13px] font-semibold">{row.hostname}</span>
              <span className="inline-grid h-6 min-w-6 shrink-0 place-items-center rounded-[5px] bg-white/[0.07] px-1.5 font-mono text-[10.5px] font-semibold">
                {row.count}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted">
              <span className="truncate">{row.user || "�"} � <span className="font-mono">{row.ip}</span></span>
              <span className="shrink-0 font-mono text-[10px] text-faint">{stamp(row.lastAt)}</span>
            </div>
            {row.preview ? <div className="mt-1 truncate font-mono text-[9.5px] text-faint">{row.preview}</div> : null}
          </Link>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {["PC NAME", "USERNAME", "IP", unit, "DATE"].map((h) => (
                <th key={h} className="px-5 py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.sessionId} className="group border-b border-border/70 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-4">
                  <Link href={`/clients/${row.sessionId}`} className="block max-w-[280px] truncate text-[13.5px] font-semibold hover:text-white">
                    {row.hostname}
                  </Link>
                  {row.preview ? (
                    <span className="mt-0.5 block max-w-[190px] truncate font-mono text-[9.5px] text-faint">{row.preview}</span>
                  ) : null}
                </td>
                <td className="max-w-[150px] truncate px-5 py-4 text-[13px] text-ink/90">{row.user || "—"}</td>
                <td className="whitespace-nowrap px-5 py-4 font-mono text-[11.5px] text-muted">{row.ip}</td>
                <td className="px-5 py-4">
                  <span className="inline-grid h-7 min-w-7 place-items-center rounded-[5px] bg-white/[0.07] px-2 font-mono text-[11.5px] font-semibold text-ink">
                    {row.count}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 font-mono text-[11.5px] text-muted">{stamp(row.lastAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Compact action buttons above the grouped table (Export). */
export function ExportButton({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="secondary" size="sm" className="h-9 rounded-[7px] px-3.5 text-[11.5px]">
      <a href={href}>
        <Download className="size-3.5" /> {label}
      </a>
    </Button>
  );
}
