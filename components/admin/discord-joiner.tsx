"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, FileUp, Loader2, Play, RotateCcw, Square, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Status = "joined" | "already" | "boost" | "invalid" | "failed" | "ratelimit";

type Row = { index: number; token: string; status: Status; reason: string; user?: string };

const LABEL: Record<Status, string> = {
  joined: "beigetreten",
  already: "schon drin",
  boost: "geboostet",
  invalid: "Token ungültig",
  failed: "Fehler",
  ratelimit: "Rate Limit",
};

const TONE: Record<Status, string> = {
  joined: "border-emerald/35 bg-emerald/10 text-emerald",
  already: "border-border bg-surface text-muted",
  boost: "border-amber-300/35 bg-amber-300/10 text-amber-200",
  invalid: "border-danger/35 bg-danger/10 text-danger",
  failed: "border-danger/35 bg-danger/10 text-danger",
  ratelimit: "border-amber-300/35 bg-amber-300/10 text-amber-200",
};

function parseTokens(text: string) {
  const seen = new Set<string>();
  for (const part of text.split(/[\s,;]+/)) {
    const token = part.trim().replace(/^["'`]+|["'`]+$/g, "").replace(/^Bearer\s+/i, "");
    if (token.length >= 20) seen.add(token);
  }
  return [...seen];
}

function parseInvite(input: string) {
  const raw = input.trim();
  const hit = raw.match(/(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]+)/i);
  if (hit) return hit[1];
  const bare = raw.replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "");
  return /^[A-Za-z0-9-]{2,32}$/.test(bare) ? bare : "";
}

export function DiscordMassJoiner() {
  const [invite, setInvite] = useState("");
  const [text, setText] = useState("");
  const [concurrency, setConcurrency] = useState(2);
  const [delay, setDelay] = useState(1000);
  const [boost, setBoost] = useState(false);
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [guild, setGuild] = useState("");
  const [counts, setCounts] = useState({ joined: 0, already: 0, boost: 0, failed: 0, invalid: 0, total: 0 });
  const abort = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("emerald.joinerInvite");
    if (saved) setInvite(saved);
  }, []);

  const tokens = useMemo(() => parseTokens(text), [text]);
  const code = useMemo(() => parseInvite(invite), [invite]);
  const finished = rows.length > 0 && !running && rows.length >= counts.total;

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Datei größer als 8 MB");
      return;
    }
    const content = await file.text();
    setText((current) => (current ? `${current}\n${content}` : content));
    toast.success(`${file.name} geladen`);
  };

  const stop = () => {
    abort.current?.abort();
    setRunning(false);
  };

  const reset = () => {
    stop();
    setRows([]);
    setGuild("");
    setCounts({ joined: 0, already: 0, boost: 0, failed: 0, invalid: 0, total: 0 });
  };

  const start = useCallback(async () => {
    if (!code) {
      toast.error("Invite-Link fehlt");
      return;
    }
    if (tokens.length === 0) {
      toast.error("Keine Tokens geladen");
      return;
    }

    setRows([]);
    setGuild("");
    setCounts({ joined: 0, already: 0, boost: 0, failed: 0, invalid: 0, total: tokens.length });
    setRunning(true);
    const controller = new AbortController();
    abort.current = controller;

    try {
      const res = await fetch("/api/discord/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tokens: tokens.join("\n"), invite: code, concurrency, delay, boost }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const message = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        toast.error((message as { error?: string }).error ?? "Start fehlgeschlagen");
        setRunning(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          if (event.type === "start") {
            setGuild(String(event.guild ?? ""));
            setCounts((c) => ({ ...c, total: Number(event.total) || c.total }));
          } else if (event.type === "row") {
            const row = event as unknown as Row;
            setRows((all) => [...all, row]);
            setCounts((c) => ({ ...c, [row.status]: (c[row.status as keyof typeof c] ?? 0) + 1 }));
          } else if (event.type === "done") {
            setRunning(false);
          }
        }
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Verbindung abgebrochen");
    } finally {
      setRunning(false);
      abort.current = null;
    }
  }, [boost, code, concurrency, delay, tokens]);

  const failedTokens = rows.filter((r) => r.status !== "joined" && r.status !== "already").length;

  const copyFailed = () => {
    const list = rows
      .filter((r) => r.status === "failed" || r.status === "ratelimit")
      .map((r) => r.token)
      .join("\n");
    navigator.clipboard.writeText(list).then(
      () => toast.success(`${list ? list.split("\n").length : 0} Tokens kopiert`),
      () => toast.error("Clipboard blockiert"),
    );
  };

  const exportCsv = () => {
    const lines = ["token;status;account;grund", ...rows.map((r) => `${r.token};${r.status};${r.user ?? ""};${r.reason}`)];
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `joiner-${code || "report"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const progress = counts.total ? Math.round((rows.length / counts.total) * 100) : 0;

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] font-semibold">
          <Users className="size-3.5 text-emerald" /> Discord Massen-Joiner
        </div>
        {guild ? (
          <Badge variant="emerald" className="normal-case">
            {guild}
          </Badge>
        ) : null}
      </div>
      <p className="mt-1 text-[10px] leading-5 text-muted">
        Token-Datei laden, Invite einfügen, los. Jeder Token wird erst geprüft (Account-Name im
        Report), dann gejoint — Rate-Limits werden automatisch abgewartet.
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="joiner-invite">Invite</Label>
          <Input
            id="joiner-invite"
            value={invite}
            onChange={(e) => {
              setInvite(e.target.value);
              localStorage.setItem("emerald.joinerInvite", e.target.value);
            }}
            placeholder="https://discord.gg/xxxxxxx"
            className="mt-1 h-9 font-mono text-[11px]"
          />
          <div className="mt-1 font-mono text-[9px] text-faint">
            {code ? `→ Code: ${code}` : "discord.gg-Link oder nur der Code"}
          </div>
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="joiner-tokens">Tokens ({tokens.length})</Label>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" className="h-6 text-[9.5px]" onClick={() => fileInput.current?.click()}>
                <FileUp className="size-3" /> Datei
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-[9.5px]"
                disabled={!text}
                onClick={() => {
                  setText("");
                  setRows([]);
                  setCounts({ joined: 0, already: 0, boost: 0, failed: 0, invalid: 0, total: 0 });
                }}
              >
                Leeren
              </Button>
            </div>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,.csv,.json,.log,text/plain"
            className="hidden"
            onChange={(e) => {
              void loadFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <textarea
            id="joiner-tokens"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void loadFile(e.dataTransfer.files?.[0]);
            }}
            spellCheck={false}
            placeholder={"Token pro Zeile\nMTIzNDU2Nzg5…\nOTg3NjU0MzIx…  (Datei hierher ziehen)"}
            className="mt-1 h-24 w-full resize-y rounded-[10px] border border-border bg-[#0B100D] px-2.5 py-2 font-mono text-[10px] leading-5 text-foreground outline-none placeholder:text-faint focus:border-emerald/50"
          />
        </div>

        <div>
          <Label htmlFor="joiner-conc">Gleichzeitig</Label>
          <select
            id="joiner-conc"
            value={concurrency}
            onChange={(e) => setConcurrency(Number(e.target.value))}
            className="mt-1 h-9 w-full rounded-[10px] border border-border bg-[#0B100D] px-2 text-[11px] outline-none focus:border-emerald/50"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="joiner-delay">Pause (ms)</Label>
          <Input
            id="joiner-delay"
            value={delay}
            onChange={(e) => setDelay(Math.max(200, Number(e.target.value) || 1000))}
            className="mt-1 h-9 font-mono text-[11px]"
            inputMode="numeric"
          />
        </div>

        <label className="flex items-center gap-2 text-[10.5px] text-muted sm:col-span-2">
          <input
            type="checkbox"
            checked={boost}
            onChange={(e) => setBoost(e.target.checked)}
            className="size-3.5 accent-emerald"
          />
          Danach Server boosten (nur Accounts mit freiem Boost-Slot)
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {running ? (
          <Button size="sm" variant="danger" className="h-8" onClick={stop}>
            <Square className="size-3" /> Stoppen
          </Button>
        ) : (
          <Button size="sm" className="h-8" onClick={() => void start()} disabled={!code || tokens.length === 0}>
            <Play className="size-3" /> {tokens.length} Tokens joinen
          </Button>
        )}
        {rows.length > 0 ? (
          <>
            <Button size="sm" variant="ghost" className="h-8" onClick={reset}>
              <RotateCcw className="size-3" /> Zurücksetzen
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={exportCsv}>
              <Download className="size-3" /> CSV
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={copyFailed} disabled={!failedTokens}>
              <Copy className="size-3" /> Fehlgeschlagene
            </Button>
          </>
        ) : null}
        {running ? (
          <span className="flex items-center gap-1.5 self-center font-mono text-[9.5px] text-faint">
            <Loader2 className="size-3 animate-spin" /> {rows.length}/{counts.total}
          </span>
        ) : null}
      </div>

      {(running || rows.length > 0) && (
        <div className="mt-3">
          <div className="h-1 overflow-hidden rounded-full bg-border">
            <div className="h-full bg-emerald transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[9px]">
            <span className="rounded border border-emerald/30 bg-emerald/10 px-1.5 py-0.5 text-emerald">
              joined {counts.joined}
            </span>
            <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-muted">
              schon drin {counts.already}
            </span>
            {boost ? (
              <span className="rounded border border-amber-300/30 bg-amber-300/10 px-1.5 py-0.5 text-amber-200">
                boost {counts.boost}
              </span>
            ) : null}
            <span className="rounded border border-danger/30 bg-danger/10 px-1.5 py-0.5 text-danger">
              fehler {counts.failed}
            </span>
            <span className="rounded border border-danger/30 bg-danger/10 px-1.5 py-0.5 text-danger">
              invalid {counts.invalid}
            </span>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-3 max-h-[280px] overflow-auto rounded-[10px] border border-border">
          <table className="table-dense w-full">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <th className="w-10">#</th>
                <th>Token</th>
                <th>Account</th>
                <th>Status</th>
                <th>Grund</th>
              </tr>
            </thead>
            <tbody>
              {[...rows].reverse().map((row) => (
                <tr key={`${row.index}-${row.token}`}>
                  <td className="font-mono text-[9px] text-faint">{row.index + 1}</td>
                  <td className="font-mono text-[9.5px] text-muted">{row.token}</td>
                  <td className="text-[10px]">{row.user || "—"}</td>
                  <td>
                    <span className={cn("rounded border px-1.5 py-0.5 font-mono text-[9px]", TONE[row.status])}>
                      {LABEL[row.status] ?? row.status}
                    </span>
                  </td>
                  <td className="text-[9.5px] text-faint">{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {finished && failedTokens === 0 && counts.joined + counts.already > 0 ? (
        <p className="mt-2 font-mono text-[9.5px] text-emerald">
          Fertig — {counts.joined} beigetreten, {counts.already} waren schon drin.
        </p>
      ) : null}
    </Card>
  );
}
