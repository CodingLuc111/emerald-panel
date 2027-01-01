"use client";

import Link from "next/link";
import { Copy, KeyRound, MonitorSmartphone } from "lucide-react";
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

/** Summary chips + browser filter toolbar used above the credential list. */
export function PasswordToolbar({
  total,
  browsers,
  activeBrowser,
  activeTime,
  q,
  qs,
}: {
  total: number;
  browsers: { name: string; count: number }[];
  activeBrowser: string;
  activeTime: string;
  q: string;
  qs: (patch: Record<string, string | number | undefined>) => string;
}) {
  return (
    <div className="rounded-[10px] border border-border bg-[#0A0A0A] p-2.5">
      <form className="flex flex-wrap items-center gap-2" action="/logs">
        <input type="hidden" name="tab" value="passwords" />
        {activeBrowser ? <input type="hidden" name="browser" value={activeBrowser} /> : null}
        <div className="relative min-w-[180px] flex-1">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search URL, username, password…"
            className="h-9 w-full rounded-input border border-border bg-black pl-9 pr-3 text-[12px] outline-none focus:border-[#3a3a3a]"
            aria-label="Search credentials"
          />
        </div>
        <div className="flex items-center gap-1">
          {[["all", "All"], ["today", "Today"], ["week", "Week"], ["month", "Month"]].map(([v, l]) => (
            <Link
              key={v}
              href={qs({ time: v, page: undefined })}
              className={cn(
                "flex h-9 items-center rounded-[6px] border px-2.5 text-[11.5px] font-medium",
                activeTime === v ? "border-white/15 bg-white/[0.07] text-ink" : "border-border text-muted hover:text-ink",
              )}
            >
              {l}
            </Link>
          ))}
        </div>
        <span className="mx-0.5 hidden h-6 w-px bg-border sm:block" />
        <a
          href={`/api/password/export${activeBrowser ? `?browser=${encodeURIComponent(activeBrowser)}` : ""}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-border px-3 text-[11.5px] font-medium text-muted transition-colors hover:border-[#3a3a3a] hover:text-ink"
        >
          Export Brute.txt
        </a>
        <a
          href={`/api/logs/export?tab=passwords&format=json${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-border px-3 text-[11.5px] font-medium text-muted transition-colors hover:border-[#3a3a3a] hover:text-ink"
        >
          Export Full
        </a>
      </form>

      {browsers.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
          {browsers.map((b) => {
            const active = b.name.toLowerCase() === activeBrowser.toLowerCase();
            return (
              <Link
                key={b.name}
                href={qs({ browser: active ? undefined : b.name, page: undefined })}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-[10.5px] font-medium",
                  active ? "border-white/20 bg-white/[0.08] text-ink" : "border-border text-muted hover:text-ink",
                )}
              >
                <MonitorSmartphone className="size-3 text-faint" />
                {b.name}
                <span className="font-mono text-[9px] text-faint">{b.count}</span>
              </Link>
            );
          })}
          <span className="ml-auto font-mono text-[9.5px] text-faint">
            {total.toLocaleString("en-US")} unique password{total === 1 ? "" : "s"}
          </span>
        </div>
      ) : null}
    </div>
  );
}

