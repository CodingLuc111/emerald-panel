"use client";

import Link from "next/link";
import { Download } from "lucide-react";

export type GroupRow = {
  /** Representative session (newest capture of this PC). */
  sessionId: string;
  host: string;
  hostname: string;
  user: string;
  ip: string;
  count: number;
  preview: string;
  lastAt: string;
};

function stamp(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * One row per machine — every capture of that PC sits behind it. Exactly the reference layout:
 * PC NAME (with a hint of what was captured), USERNAME, IP, count badge, DATE and a download action.
 */
export function GroupedTable({ rows, unit, category }: { rows: GroupRow[]; unit: string; category?: string }) {
  const zip = (host: string) => `/api/export/all?host=${encodeURIComponent(host)}`;
  const exportHref = (host: string) => {
    if (category === "cookies") return `/api/cookies/export?host=${encodeURIComponent(host)}&format=json`;
    return zip(host);
  };
  const isCookies = category === "cookies";

  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-[#0A0A0A]">
      <div className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <div key={row.host} className="px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/clients/${row.sessionId}`} className="truncate text-[13px] font-semibold hover:text-white">
                {row.hostname}
              </Link>
              <span className="inline-grid h-6 min-w-6 shrink-0 place-items-center rounded-[5px] bg-white/[0.07] px-1.5 font-mono text-[10.5px] font-semibold">
                {row.count}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted">
              <span className="truncate">{row.user || "—"} · <span className="font-mono">{row.ip}</span></span>
              <span className="shrink-0 font-mono text-[10px] text-faint">{stamp(row.lastAt)}</span>
            </div>
            {row.preview ? <div className="mt-1 truncate font-mono text-[9.5px] text-faint">{row.preview}</div> : null}
            <div className="mt-2 flex items-center gap-2">
              <Link href={`/clients/${row.sessionId}`} className="text-[10px] font-semibold text-ink underline underline-offset-2">
                Open
              </Link>
              <a href={exportHref(row.host)} className="flex items-center gap-1 text-[10px] text-muted hover:text-ink">
                <Download className="size-3" /> {isCookies ? "Cookies" : "ZIP"}
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {["PC NAME", "USERNAME", "IP", unit, "DATE", ""].map((h, i) => (
                <th key={i} className="px-5 py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.host} className="group border-b border-border/70 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-4">
                  <Link
                    href={`/clients/${row.sessionId}`}
                    className="block max-w-[280px] truncate text-[13.5px] font-semibold hover:text-white"
                  >
                    {row.hostname}
                  </Link>
                  {row.preview ? (
                    <span className="mt-0.5 block max-w-[220px] truncate font-mono text-[9.5px] text-faint">{row.preview}</span>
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
                <td className="px-5 py-4 text-right">
                  <a
                    href={exportHref(row.host)}
                    title={isCookies ? "Cookies dieses PCs als Datei" : "Alles von diesem PC als ZIP"}
                    className="inline-flex size-7 items-center justify-center rounded-[6px] text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <Download className="size-3.5" />
                  </a>
                </td>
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
    <a
      href={href}
      className="inline-flex h-9 items-center gap-2 rounded-[7px] border border-border bg-[#101011] px-3.5 text-[11.5px] font-semibold text-ink transition-colors hover:border-[#3a3a3a] hover:bg-hover"
    >
      <Download className="size-3.5" /> {label}
    </a>
  );
}
