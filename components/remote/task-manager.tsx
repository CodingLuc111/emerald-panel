"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Cpu, MemoryStick, Play, RefreshCw, Skull } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useRemote } from "@/components/remote/remote-context";
import { cn, formatBytes } from "@/lib/utils";
import type { ProcessInfo } from "@/lib/remote-types";

export function TaskManager() {
  const { client, send, connected } = useRemote();
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"cpu" | "ram" | "name">("cpu");
  const [startOpen, setStartOpen] = useState(false);
  const [startName, setStartName] = useState("notepad.exe");
  const [startArgs, setStartArgs] = useState("");
  const [startDir, setStartDir] = useState("");

  const load = useCallback(async () => {
    if (!client) return;
    setLoading(true);
    try {
      const res = await send<{ processes: ProcessInfo[] }>("proc.list", {});
      setProcesses(res.processes ?? []);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client, send]);

  useEffect(() => {
    void load();
    if (!connected) return;
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load, connected]);

  const rows = useMemo(() => {
    const filtered = query
      ? processes.filter((p) => `${p.name} ${p.pid}`.toLowerCase().includes(query.toLowerCase()))
      : processes;
    return [...filtered].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "ram") return b.ram - a.ram;
      return b.cpu - a.cpu;
    });
  }, [processes, query, sort]);

  async function kill(pid: number, name: string) {
    try {
      await send("proc.kill", { pid });
      toast.success(`Killed ${name} (${pid})`);
      setProcesses((p) => p.filter((x) => x.pid !== pid));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function start() {
    if (!startName.trim()) return;
    try {
      const res = await send<{ pid?: number }>("proc.start", {
        path: startName.trim(),
        args: startArgs.trim(),
        dir: startDir.trim(),
      });
      toast.success(res.pid ? `Started with PID ${res.pid}` : "Process started");
      setStartOpen(false);
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (!client) return null;

  return (
    <div className="flex h-full min-h-[440px] flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-2">
        <div className="relative min-w-[150px] flex-1">
          <Cpu className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter processes by name or PID…"
            className="h-8 pl-8 text-[11px]"
          />
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw /> Refresh
        </Button>
        <Button variant="primary" size="sm" onClick={() => setStartOpen(true)}>
          <Play /> Start
        </Button>
      </div>

      <div className="flex items-center gap-3 border-b border-border bg-card px-3 py-1.5 text-[9.5px] text-faint">
        <span>{processes.length} processes</span>
        <button className="ml-auto hover:text-ink" onClick={() => setSort("name")}>Sort: Name</button>
        <button className="hover:text-ink" onClick={() => setSort("cpu")}>CPU</button>
        <button className="hover:text-ink" onClick={() => setSort("ram")}>RAM</button>
      </div>

      <div className="flex-1 overflow-auto">
        {error ? (
          <EmptyState compact icon={Cpu} title="Process list failed" description={error} className="py-12" />
        ) : rows.length === 0 && !loading ? (
          <EmptyState compact icon={Cpu} title="No processes" description="Nothing matches this filter." className="py-12" />
        ) : (
          <table className="w-full min-w-[480px] text-[11.5px]">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border text-[9px] uppercase tracking-wider text-faint">
                <th className="px-3 py-2 text-left">PID</th>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-right">CPU</th>
                <th className="px-3 py-2 text-right">RAM</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.pid} className="border-b border-border/50 hover:bg-hover">
                  <td className="px-3 py-1.5 font-mono text-[10.5px] text-faint">{p.pid}</td>
                  <td className="max-w-[220px] truncate px-3 py-1.5 font-medium">{p.name}</td>
                  <td className="px-3 py-1.5 text-right">
                    <span className={cn("font-mono text-[10.5px]", p.cpu > 5 ? "text-amber-300" : "text-muted")}>
                      {p.cpu.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono text-[10.5px] text-muted">
                    {formatBytes(p.ram)}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <Button variant="danger-ghost" size="sm" onClick={() => void kill(p.pid, p.name)}>
                      <Skull /> Kill
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border px-3 py-1.5 text-[9.5px] text-faint">
        <MemoryStick className="size-3" /> Auto-refresh every 4 seconds · kill asks the agent for a graceful taskkill
      </div>

      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a process</DialogTitle>
            <DialogDescription>
              The path can be an absolute file or a command resolvable through PATH.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="start-name">Executable or command</Label>
              <Input id="start-name" value={startName} onChange={(e) => setStartName(e.target.value)} autoFocus />
            </div>
            <div>
              <Label htmlFor="start-args">Arguments</Label>
              <Input id="start-args" value={startArgs} onChange={(e) => setStartArgs(e.target.value)} placeholder="--flag value" />
            </div>
            <div>
              <Label htmlFor="start-dir">Working directory</Label>
              <Input id="start-dir" value={startDir} onChange={(e) => setStartDir(e.target.value)} placeholder="%USERPROFILE%" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setStartOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => void start()}>
              <Play /> Start process
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
