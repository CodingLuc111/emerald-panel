"use client";

import Link from "next/link";
import { Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export type CredRow = {
  id: string;
  url: string;
  username: string;
  password: string;
  browser: string;
  hostname: string;
  ip: string;
  sessionId: string;
  at: string;
  /** true when the password was stored sealed (v10/v20) or the row came from a non-browser app */
  sealed?: boolean;
};

function monogram(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").slice(0, 2).toUpperCase();
  } catch {
    return "PW";
  }
}

function stamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Classic credential list: URL · USERNAME · PASSWORD · BROWSER · SOURCE PC (the reference layout). */
export function CredentialTable({ rows }: { rows: CredRow[] }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-[#0A0A0A]">
      <div className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <div key={row.id} className="px-4 py-3.5">
            <div className="flex items-center gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-white/[0.04] font-mono text-[9px] font-bold">
                {monogram(row.url)}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{row.url}</span>
              <CopyCell value={row.password} />
            </div>
            <div className="mt-1.5 grid gap-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-muted">{row.username || "—"}</span>
                <span className="shrink-0 font-mono text-[11.5px] font-semibold">{row.password}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-[9px] text-faint">
                <span>{row.browser || "Browser"}</span>
                <span className="truncate">{row.hostname} · {row.ip}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border">
              {["URL", "USERNAME", "PASSWORD", "BROWSER", "SOURCE PC", ""].map((h, i) => (
                <th key={i} className="px-5 py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="group border-b border-border/70 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-4">
                  <span className="flex max-w-[330px] items-center gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-[5px] border border-border bg-white/[0.04] font-mono text-[8.5px] font-bold text-muted">
                      {monogram(row.url)}
                    </span>
                    <span className="truncate font-mono text-[11.5px] text-ink/90" title={row.url}>
                      {row.url || "—"}
                    </span>
                  </span>
                </td>
                <td className="max-w-[220px] truncate px-5 py-4 text-[12.5px] text-ink/90" title={row.username}>
                  {row.username || "—"}
                </td>
                <td className="px-5 py-4">
                  <span className={cn("font-mono text-[12.5px] font-semibold", row.sealed ? "text-muted" : "text-white")}>
                    {row.password || "—"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-[11.5px] text-muted">{row.browser || "—"}</td>
                <td className="px-5 py-4">
                  <Link href={`/clients/${row.sessionId}`} className="block max-w-[190px] truncate text-[11.5px] font-semibold hover:text-white">
                    {row.hostname}
                  </Link>
                  <span className="block max-w-[190px] truncate font-mono text-[9.5px] text-faint">{row.ip}</span>
                </td>
                <td className="px-5 py-4 text-right">
                  <CopyCell value={`${row.url}:${row.username}:${row.password}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CopyCell({ value }: { value: string }) {
  return (
    <CopyAction value={value} />
  );
}

function CopyAction({ value }: { value: string }) {
  return (
    <form action={() => undefined} className="inline-flex">
      <button
        type="button"
        title="Copy"
        onClick={(e) => {
          e.stopPropagation();
          void navigator.clipboard?.writeText(value).catch(() => {});
          const el = e.currentTarget;
          el.dataset.copied = "1";
          setTimeout(() => delete el.dataset.copied, 800);
        }}
        className="grid size-7 place-items-center rounded-[6px] text-faint transition-colors hover:bg-white/[0.06] hover:text-ink data-[copied=1]:text-white"
      >
        <Copy className="size-3" />
      </button>
    </form>
  );
}
