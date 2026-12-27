"use client";

import { useEffect, useState } from "react";
import {
  Braces, Check, ChevronRight, Clipboard, Copy, Cookie, Download, ExternalLink, FileJson,
  KeyRound, Search, Settings2, Wallet, X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDate, humanCategory } from "@/lib/utils";

export type LogRow = {
  id: string;
  category: string;
  module: string;
  createdAt: string;
  data: Record<string, unknown>;
  session: {
    id: string;
    hostname: string;
    user: string;
    ip: string;
    os: string;
    browser: string | null;
    version: string | null;
    stubId: string | null;
  };
  wallets: number;
  apps: number;
};

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Clipboard access blocked");
    }
  }
  return (
    <Button type="button" variant="ghost" size="icon-sm" onClick={copy} aria-label={label} title={label}>
      {copied ? <Check className="text-emerald" /> : <Copy />}
    </Button>
  );
}

function DataRows({ data }: { data: Record<string, unknown> }) {
  return (
    <div className="space-y-0.5">
      {Object.entries(data).map(([key, value]) => {
        const text =
          value && typeof value === "object" ? JSON.stringify(value) : String(value ?? "—");
        return (
          <div key={key} className="group flex items-start gap-3 rounded-md px-2.5 py-2 hover:bg-hover">
            <span className="w-[135px] shrink-0 truncate pt-0.5 text-[10px] font-medium uppercase tracking-wider text-faint">
              {key.replace(/_/g, " ")}
            </span>
            <span className="min-w-0 flex-1 break-all font-mono text-[11.5px] leading-5 text-ink/90">
              {text || "—"}
            </span>
            <CopyButton value={text} label={`Copy ${key}`} />
          </div>
        );
      })}
    </div>
  );
}

export function LogsTable({ rows }: { rows: LogRow[] }) {
  const [selected, setSelected] = useState<LogRow | null>(null);
  const [view, setView] = useState<"data" | "json">("data");

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [selected]);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="table-dense w-full min-w-[980px]">
          <thead>
            <tr>
              <th>Client</th>
              <th>IP Address</th>
              <th>Environment</th>
              <th>Stub</th>
              <th>Browser</th>
              <th>Wallets</th>
              <th>Apps</th>
              <th>Time</th>
              <th className="w-24 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                tabIndex={0}
                onClick={() => { setSelected(row); setView("data"); }}
                onKeyDown={(e) => { if (e.key === "Enter") { setSelected(row); setView("data"); } }}
                className="cursor-pointer"
              >
                <td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-[#0D1210] text-[9px] font-bold text-emerald">
                      {row.session.hostname.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="max-w-[200px] truncate text-[12px] font-semibold">{row.session.hostname}</div>
                      <div className="max-w-[200px] truncate text-[10px] text-faint">
                        {row.session.user} · {humanCategory(row.category)}
                      </div>
                    </div>
                  </div>
                </td>
                <td><span className="font-mono text-[11px] text-muted">{row.session.ip}</span></td>
                <td><div className="max-w-[180px] truncate text-[11px] text-ink/80">{row.session.os}</div></td>
                <td><Badge variant="outline" className="font-mono normal-case">v{row.session.version ?? "—"}</Badge></td>
                <td><div className="max-w-[150px] truncate text-[11px] text-muted">{row.session.browser ?? "—"}</div></td>
                <td>
                  {row.wallets > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald"><Wallet className="size-3" /> {row.wallets}</span>
                  ) : (
                    <span className="text-[11px] text-faint">0</span>
                  )}
                </td>
                <td><span className="text-[11px] text-muted">{row.apps}</span></td>
                <td className="whitespace-nowrap text-[10.5px] text-faint">{formatDate(row.createdAt)}</td>
                <td>
                  <div className="flex items-center justify-end gap-0.5">
                    <CopyButton value={JSON.stringify(row.data, null, 2)} label="Copy raw JSON" />
                    {row.category === "cookies" ? (
                      <Button asChild variant="ghost" size="icon-sm" title="Download cookie jar">
                        <a href={`/api/cookies/export?session=${row.session.id}`} onClick={(e) => e.stopPropagation()}>
                          <Download />
                        </a>
                      </Button>
                    ) : null}
                    <ChevronRight className="size-3.5 text-faint" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" aria-label="Close log detail" onClick={() => setSelected(null)} />
          <aside
            className="relative flex h-full w-full max-w-[600px] animate-slide-in flex-col border-l border-border bg-[#0A0E0C] shadow-pop"
            role="dialog"
            aria-modal="true"
            aria-label={`Log detail for ${selected.session.hostname}`}
          >
            <div className="flex items-start gap-3 border-b border-border p-5">
              <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-emerald/20 bg-emerald/10 text-emerald">
                <FileJson className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-[15px] font-semibold">{humanCategory(selected.category)} hit</h2>
                  <Badge variant="emerald">captured</Badge>
                </div>
                <p className="mt-1 text-[11px] text-muted">
                  {selected.session.hostname} · {selected.session.user} · <span className="font-mono">{selected.session.ip}</span>
                </p>
                <p className="mt-0.5 text-[10px] text-faint">{selected.module} · {formatDate(selected.createdAt)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelected(null)} aria-label="Close"><X /></Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2">
              <div className="flex rounded-md border border-border p-0.5">
                <button onClick={() => setView("data")} className={cn("flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px]", view === "data" ? "bg-hover text-ink" : "text-muted")}>
                  <Clipboard className="size-3" /> Fields
                </button>
                <button onClick={() => setView("json")} className={cn("flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px]", view === "json" ? "bg-hover text-ink" : "text-muted")}>
                  <Braces className="size-3" /> JSON
                </button>
              </div>
              <div className="ml-auto flex gap-1">
                <Button variant="ghost" size="sm" onClick={async () => {
                  try { await navigator.clipboard.writeText(JSON.stringify(selected.data, null, 2)); toast.success("Raw JSON copied"); }
                  catch { toast.error("Clipboard access blocked"); }
                }}>
                  <Copy className="size-3.5" /> JSON
                </Button>
                {selected.category === "cookies" ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={`/api/cookies/export?session=${selected.session.id}`}><Cookie className="size-3.5" /> Jar</a>
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {view === "data" ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-faint">
                      <KeyRound className="size-3.5" /> Captured payload
                    </div>
                    <DataRows data={selected.data} />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-faint">
                      <ExternalLink className="size-3.5" /> Session context
                    </div>
                    <DataRows
                      data={{
                        hostname: selected.session.hostname,
                        windows_user: selected.session.user,
                        ip: selected.session.ip,
                        os: selected.session.os,
                        browser: selected.session.browser,
                        stub_version: selected.session.version,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <pre className="overflow-x-auto rounded-xl border border-border bg-[#0D1210] p-4 font-mono text-[11.5px] leading-5 text-emerald-200/90">
                  {JSON.stringify(selected.data, null, 2)}
                </pre>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-border p-4 text-[10px] text-faint">
              <span>Esc closes this drawer</span>
              <span className="flex items-center gap-1"><Search className="size-2.5" /> {selected.session.id.slice(-6)}</span>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
