"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Braces, Check, ChevronRight, Clipboard, Copy, Cookie, Download, ExternalLink, FileJson,
  KeyRound, Loader2, Search, Trash2, Wallet, X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDate, humanCategory, timeAgo } from "@/lib/utils";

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

const PAYLOAD_HEADER: Record<string, string> = {
  cookies: "Domain / Name / Value",
  passwords: "URL / User / Password",
  creditcards: "Card / Holder / Expiry",
  discord: "Account / Token",
  wallets: "Wallet / Secret",
  autofills: "Field / Value",
  keywords: "Keyword / File",
};

function PayloadCell({ category, data }: { category: string; data: Record<string, unknown> }) {
  const copy = async (value: unknown) => {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      toast.success("Copied");
    } catch {
      toast.error("Clipboard blocked");
    }
  };
  const mono = (value: unknown, cls = "") => (
    <button
      type="button"
      title="Click to copy"
      onClick={(e) => {
        e.stopPropagation();
        void copy(value);
      }}
      className={cn(
        "block max-w-[320px] truncate text-left font-mono text-[10.5px] hover:text-emerald",
        cls,
      )}
    >
      {String(value ?? "")}
    </button>
  );

  if (category === "cookies") {
    return (
      <>
        <div className="max-w-[320px] truncate text-[11px]">
          <span className="text-ink/85">{String(data.domain ?? "")}</span>
          <span className="text-faint"> / {String(data.name ?? "")}</span>
        </div>
        {mono(data.value, "text-emerald/80")}
      </>
    );
  }
  if (category === "passwords") {
    return (
      <>
        {mono(data.url, "text-ink/85")}
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          {mono(data.username, "text-muted")}
          <span className="rounded border border-emerald/25 bg-emerald/[0.07] px-1.5 py-0.5 font-mono text-[10.5px] text-emerald">
            {String(data.password ?? "")}
          </span>
        </div>
      </>
    );
  }
  if (category === "creditcards") {
    return (
      <>
        {mono(data.number, "text-ink/90")}
        <div className="mt-0.5 flex flex-wrap gap-2 text-[9.5px] text-faint">
          <span>{String(data.brand ?? "")}</span>
          <span>{String(data.holder ?? "no holder")}</span>
          <span>{String(data.expiry ?? "")}</span>
        </div>
      </>
    );
  }
  if (category === "discord") {
    return (
      <>
        <div className="text-[11px] font-medium">{String(data.username ?? "unknown")}</div>
        {mono(data.token ?? data.value, "text-emerald/80")}
      </>
    );
  }
  if (category === "wallets") {
    return (
      <>
        <div className="text-[11px] font-medium">{String(data.wallet ?? "wallet")}</div>
        {mono(data.seed ?? data.value ?? data.cipher ?? "", "text-emerald/80")}
      </>
    );
  }
  if (category === "autofills") {
    return (
      <>
        <div className="text-[11px]">{String(data.field ?? "")}</div>
        {mono(data.value, "text-muted")}
      </>
    );
  }
  if (row0(category)) {
    return <span className="text-[10.5px] text-muted">{JSON.stringify(data).slice(0, 160)}</span>;
  }
  return null;
}

function row0(_category: string) {
  return true;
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

export function LogsTable({
  rows,
  canManage,
  filter,
  sessionId,
}: {
  rows: LogRow[];
  canManage: boolean;
  filter: { category: string; q: string; time?: string };
  sessionId?: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<LogRow | null>(null);
  const [view, setView] = useState<"data" | "json">("data");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<"row" | "bulk" | null>(null);

  useEffect(() => {
    setPicked(new Set());
  }, [rows]);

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

  const allPicked = rows.length > 0 && picked.size === rows.length;

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function removeRow(row: LogRow) {
    setBusy("row");
    const isMachine = row.id.startsWith("pc-");
    const res = await fetch(isMachine ? `/api/sessions/${row.session.id}` : `/api/logs/${row.id}`, {
      method: "DELETE",
    });
    setBusy(null);
    if (!res.ok) {
      toast.error("Delete failed");
      return;
    }
    toast.success(isMachine ? "Machine removed" : "Entry deleted");
    setSelected(null);
    router.refresh();
  }

  async function bulk(payload: Record<string, unknown>, label: string) {
    setBusy("bulk");
    const res = await fetch("/api/logs/bulk-delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { deleted?: number; error?: string };
    setBusy(null);
    if (!res.ok) {
      toast.error(data.error ?? "Delete failed");
      return;
    }
    toast.success(`${data.deleted ?? 0} ${label} deleted`);
    setPicked(new Set());
    router.refresh();
  }

  return (
    <>
      {canManage ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-[#0B100D]/60 px-3 py-2 text-[10px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald" />
            {picked.size ? `${picked.size} selected` : "Delete rows, clients or whole categories"}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={busy !== null}
              onClick={() => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r.id)))}
            >
              {allPicked ? "Clear" : "Page"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={busy !== null || picked.size === 0}
              onClick={() => bulk({ ids: [...picked] }, "entries")}
            >
              {busy === "bulk" ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
              Selected
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={busy !== null}
              onClick={() => bulk({ category: filter.category, sessionId, q: filter.q, time: filter.time }, `${humanCategory(filter.category).toLowerCase()} entries`)}
            >
              <Trash2 className="size-3" /> This tab
            </Button>
            <Button
              variant="danger"
              size="sm"
              className="h-7 px-2 text-[10px]"
              disabled={busy !== null}
              onClick={() => bulk({ q: filter.q, time: filter.time, sessionId }, "matching")}
            >
              <Trash2 className="size-3" /> All filtered
            </Button>
          </div>
        </div>
      ) : null}

      <div className="divide-y divide-border sm:hidden">
        {rows.map((row) => {
          const preview = JSON.stringify(row.data);
          return (
            <div key={row.id} className={cn("px-3 py-2.5", picked.has(row.id) && "bg-emerald/[0.045]")}>
              <div className="flex items-center gap-2.5">
                {canManage ? (
                  <span
                    role="checkbox"
                    aria-checked={picked.has(row.id)}
                    onClick={() => toggle(row.id)}
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded border transition-colors",
                      picked.has(row.id) ? "border-emerald bg-emerald text-[#04120C]" : "border-border",
                    )}
                  >
                    {picked.has(row.id) ? <Check className="size-2.5" /> : null}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => { setSelected(row); setView("data"); }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-[#0D1210] text-[9px] font-bold text-emerald">
                    {row.session.hostname.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold">{row.session.hostname}</span>
                    <span className="block truncate font-mono text-[9.5px] text-faint">{row.session.user} · {row.session.ip}</span>
                  </span>
                  <span className="shrink-0 text-[9.5px] text-faint">{timeAgo(row.createdAt)}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => { setSelected(row); setView("data"); }}
                className="mt-2 block w-full truncate rounded-md border border-border bg-[#0B100D] px-2 py-1.5 text-left font-mono text-[9.5px] text-muted"
              >
                {preview.length > 120 ? `${preview.slice(0, 120)}…` : preview}
              </button>

              <div className="mt-1.5 flex items-center gap-1">
                <CopyButton value={JSON.stringify(row.data, null, 2)} label="Copy raw JSON" />
                <Button asChild variant="ghost" size="icon-sm" title="Download this entry">
                  <a href={row.id.startsWith("pc-") ? `/api/export/all?session=${row.session.id}` : `/api/logs/${row.id}/download`}>
                    <Download />
                  </a>
                </Button>
                {row.category === "cookies" ? (
                  <Button asChild variant="ghost" size="icon-sm" title="Cookie jar">
                    <a href={`/api/cookies/export?session=${row.session.id}`}>
                      <Cookie />
                    </a>
                  </Button>
                ) : null}
                {canManage ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="ml-auto text-danger hover:text-danger"
                    title="Delete entry"
                    onClick={() => removeRow(row)}
                  >
                    <Trash2 />
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="table-dense w-full min-w-[760px]">
          <thead>
            <tr>
              {canManage ? <th className="w-8" /> : null}
              <th className="w-[150px] sm:w-[210px]">Client</th>
              <th className="hidden sm:table-cell">{PAYLOAD_HEADER[filter.category] ?? "Payload"}</th>
              <th className="w-[120px]">Time</th>
              <th className="w-[140px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                tabIndex={0}
                onClick={() => { setSelected(row); setView("data"); }}
                onKeyDown={(e) => { if (e.key === "Enter") { setSelected(row); setView("data"); } }}
                className={cn("cursor-pointer", picked.has(row.id) && "bg-emerald/[0.045]")}
              >
                {canManage ? (
                  <td onClick={(e) => { e.stopPropagation(); toggle(row.id); }}>
                    <span
                      role="checkbox"
                      aria-checked={picked.has(row.id)}
                      className={cn(
                        "grid size-4 place-items-center rounded border transition-colors",
                        picked.has(row.id)
                          ? "border-emerald bg-emerald text-[#04120C]"
                          : "border-border hover:border-emerald/50",
                      )}
                    >
                      {picked.has(row.id) ? <Check className="size-2.5" /> : null}
                    </span>
                  </td>
                ) : null}
                <td>
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-[#0D1210] text-[9px] font-bold text-emerald">
                      {row.session.hostname.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/clients/${row.session.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="block max-w-[200px] truncate text-[12px] font-semibold hover:text-emerald"
                      >
                        {row.session.hostname}
                      </Link>
                      <div className="max-w-[190px] truncate font-mono text-[9.5px] text-faint">
                        {row.session.user} · {row.session.ip}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="hidden sm:table-cell">
                  <PayloadCell category={row.category} data={row.data} />
                </td>
                <td className="whitespace-nowrap text-[10px] text-faint">{timeAgo(row.createdAt)}</td>
                <td>
                  <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <CopyButton value={JSON.stringify(row.data, null, 2)} label="Copy raw JSON" />
                    <Button asChild variant="ghost" size="icon-sm" title="Download this entry">
                      <a
                        href={
                          row.id.startsWith("pc-")
                            ? `/api/export/all?session=${row.session.id}`
                            : `/api/logs/${row.id}/download`
                        }
                      >
                        <Download />
                      </a>
                    </Button>
                    {row.category === "cookies" ? (
                      <Button asChild variant="ghost" size="icon-sm" title="Download cookie jar for this client">
                        <a href={`/api/cookies/export?session=${row.session.id}`}>
                          <Cookie />
                        </a>
                      </Button>
                    ) : null}
                    {canManage ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Delete entry"
                        className="text-danger hover:text-danger"
                        onClick={() => removeRow(row)}
                      >
                        <Trash2 />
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
                <Button asChild variant="outline" size="sm">
                  <a href={`/api/logs/${selected.id}/download`}><Download className="size-3.5" /> File</a>
                </Button>
                {selected.category === "cookies" ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={`/api/cookies/export?session=${selected.session.id}`}><Cookie className="size-3.5" /> Jar</a>
                  </Button>
                ) : null}
                {canManage ? (
                  <Button variant="outline" size="sm" className="border-danger/40 text-danger" onClick={() => removeRow(selected)}>
                    {busy === "row" ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Delete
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
