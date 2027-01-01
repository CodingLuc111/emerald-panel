"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CircleDot,
  Clock,
  FolderOpen,
  ListTree,
  Monitor,
  MonitorSmartphone,
  PlaySquare,
  Plus,
  RotateCw,
  Search,
  Server,
  Skull,
  SquareTerminal,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RemoteProvider } from "@/components/remote/remote-context";
import { FileManager } from "@/components/remote/file-manager";
import { TaskManager } from "@/components/remote/task-manager";
import { ScreenView } from "@/components/remote/screen-view";
import { RemoteShell } from "@/components/remote/remote-shell";
import { RunExecutable } from "@/components/remote/run-executable";
import { PowerTools } from "@/components/remote/power-tools";
import { useRemoteSocket } from "@/lib/use-remote-socket";
import { cn, durationSince, timeAgo } from "@/lib/utils";
import type { RemoteClient, RemoteEvent } from "@/lib/remote-types";

const TABS = [
  { id: "files", label: "File Manager", icon: FolderOpen },
  { id: "tasks", label: "Task Manager", icon: ListTree },
  { id: "screen", label: "Screen", icon: Monitor },
  { id: "shell", label: "Remote Shell", icon: SquareTerminal },
  { id: "run", label: "Run Executable", icon: PlaySquare },
  { id: "power", label: "Power Tools", icon: RotateCw },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function RemoteWorkspace({ initialClients }: { initialClients: RemoteClient[] }) {
  const [clients, setClients] = useState<RemoteClient[]>(initialClients);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialClients.find((c) => c.online)?.id ?? null,
  );
  const [query, setQuery] = useState("");
  const [openTabs, setOpenTabs] = useState<TabId[]>(TABS.map((t) => t.id));
  const [active, setActive] = useState<TabId>("files");
  const [killOpen, setKillOpen] = useState(false);
  const [killing, setKilling] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  const onClients = useCallback((next: RemoteClient[]) => {
    setClients(next);
    setSelectedId((current) => {
      if (current && next.some((c) => c.id === current)) return current;
      return next.find((c) => c.online)?.id ?? next[0]?.id ?? null;
    });
  }, []);
  const onEvent = useCallback((_e: RemoteEvent & { clientId: string }) => {}, []);
  const { connected, send, subscribe } = useRemoteSocket({ onClients, onEvent });

  const selected = clients.find((c) => c.id === selectedId) ?? null;
  const online = clients.filter((c) => c.online).length;

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    async function refresh() {
      try {
        const res = await fetch("/api/remote/clients", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { clients: RemoteClient[] };
        setClients((prev) => {
          const merged = [...data.clients];
          for (const p of prev) if (!merged.some((c) => c.id === p.id) && p.online) merged.push(p);
          return merged;
        });
      } catch {
        // surfaced through the socket indicator
      }
    }
    timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    const list = [...clients].sort((a, b) => Number(b.online) - Number(a.online));
    if (!q) return list;
    return list.filter((c) =>
      `${c.hostname} ${c.user} ${c.ip} ${c.version ?? ""}`.toLowerCase().includes(q),
    );
  }, [clients, query]);

  function closeTab(id: TabId) {
    setOpenTabs((tabs) => {
      const next = tabs.filter((t) => t !== id);
      if (active === id) {
        const idx = TABS.findIndex((t) => t.id === id);
        setActive(next[Math.max(0, Math.min(idx, next.length - 1))] ?? "files");
      }
      return next;
    });
  }

  async function killClient() {
    if (!selected) return;
    setKilling(true);
    try {
      await send(selected.clientId, "sys.kill", {}, 10000);
      setClients((prev) =>
        prev.map((c) => (c.id === selected.id ? { ...c, online: false, lastSeen: new Date().toISOString() } : c)),
      );
      toast.success(`${selected.hostname} received the kill signal`);
      setKillOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setKilling(false);
    }
  }

  async function removeClient() {
    if (!selected) return;
    setRemoving(true);
    const res = await fetch(`/api/sessions/${selected.id}`, { method: "DELETE" });
    setRemoving(false);
    if (!res.ok) {
      toast.error("Could not remove client");
      return;
    }
    toast.success(`${selected.hostname} and its hits were deleted`);
    setClients((prev) => prev.filter((c) => c.id !== selected.id));
    setSelectedId((prev) => (prev === selected.id ? null : prev));
    setRemoveOpen(false);
  }

  return (
    <RemoteProvider client={selected} connected={connected} send={send} subscribe={subscribe}>
      <div className="mx-auto flex max-w-[1500px] flex-col">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
              <MonitorSmartphone className="size-3.5 text-ink" /> Live control
            </div>
            <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Remote Clients</h1>
            <p className="mt-2 text-[12.5px] text-muted">
              Persistent WebSocket sessions with 30s command timeouts and a strict command whitelist.
            </p>
          </div>
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-medium",
              connected
                ? "border-white/10 bg-white/[0.04] text-ink"
                : "border-amber-400/25 bg-amber-400/[0.06] text-amber-300",
            )}
          >
            {connected ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
            {connected ? "Panel socket connected" : "Panel socket reconnecting"}
          </span>
        </div>

        <div className="grid min-h-[660px] grid-cols-1 gap-3 lg:grid-cols-[268px_1fr]">
          <section className="flex min-h-[420px] flex-col overflow-hidden rounded-card border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-muted">
                  Online clients
                </h2>
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-ink">
                  {online}
                </span>
              </div>
              <Badge variant="outline" className="normal-case tracking-normal">
                {clients.length} total
              </Badge>
            </div>
            <div className="relative border-b border-border p-2">
              <Search className="pointer-events-none absolute left-4.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="PC, user, IP, version…"
                className="field h-8 pl-8 text-[11px]"
                aria-label="Search clients"
              />
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <EmptyState
                  compact
                  icon={Server}
                  title="No online clients"
                  description="Launch a built stub on a test PC. It will appear here after the handshake."
                  action="Build"
                  href="/build"
                />
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={cn(
                      "group w-full border-b border-border/50 px-3 py-2.5 text-left transition-colors hover:bg-hover",
                      selectedId === c.id && "bg-white/[0.04]",
                      !c.online && "opacity-60",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          c.online ? "bg-white live-dot" : "bg-faint",
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold">
                        {c.hostname}
                      </span>
                      <span className="shrink-0 text-[9px] text-faint">v{c.version ?? "—"}</span>
                    </div>
                    <div className="mt-1 truncate pl-3.5 font-mono text-[9.5px] text-muted">
                      {c.user} · {c.ip}
                    </div>
                    <div className="mt-1 flex items-center gap-2 pl-3.5 text-[9px] text-faint" suppressHydrationWarning>
                      <span className="truncate">{c.os}</span>
                      <span className="ml-auto flex shrink-0 items-center gap-1">
                        <Wifi className="size-2.5" /> {c.ping || "—"}ms
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 pl-3.5 text-[9px] text-faint" suppressHydrationWarning>
                      <Clock className="size-2.5" />
                      {c.online ? `up ${durationSince(c.connectedAt)}` : `seen ${timeAgo(c.lastSeen)}`}
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[9px] text-faint">
              <span>Auto-refresh 15s</span>
              <button
                className="flex items-center gap-1 hover:text-ink"
                onClick={() => {
                  void fetch("/api/remote/clients", { cache: "no-store" })
                    .then((r) => r.json())
                    .then((d: { clients: RemoteClient[] }) => setClients(d.clients))
                    .catch(() => toast.error("Refresh failed"));
                }}
              >
                <RotateCw className="size-2.5" /> Refresh
              </button>
            </div>
          </section>

          <section className="flex min-h-[520px] min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
                <span className={cn("size-1.5 rounded-full", selected?.online ? "bg-white live-dot" : "bg-faint")} />
                {selected ? selected.hostname : "No clients"}
              </div>
              <span className="text-[9px] text-faint">
                {online === 0 ? "No clients" : `${online} ${online === 1 ? "client" : "clients"}`}
              </span>
              <div className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" onClick={() => setAddOpen(true)} aria-label="Add a window">
                  <Plus />
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!selected || !selected.online}
                  onClick={() => setKillOpen(true)}
                >
                  <Skull /> Kill
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selected}
                  onClick={() => setRemoveOpen(true)}
                >
                  <Trash2 /> Remove
                </Button>
              </div>
            </div>

            <div className="scrollbar-thin flex items-stretch gap-px overflow-x-auto border-b border-border bg-[#0A0E0C] px-1 pt-1">
              {openTabs.map((id) => {
                const tab = TABS.find((t) => t.id === id)!;
                return (
                  <div
                    key={id}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-t-md border border-b-0 px-2.5 py-1.5 text-[10.5px]",
                      active === id
                        ? "border-border bg-card text-ink"
                        : "border-transparent text-muted hover:bg-hover/60 hover:text-ink",
                    )}
                  >
                    <button onClick={() => setActive(id)} className="flex items-center gap-1.5">
                      <tab.icon className={cn("size-3.5", active === id && "text-ink")} />
                      {tab.label}
                    </button>
                    <button
                      onClick={() => closeTab(id)}
                      aria-label={`Close ${tab.label}`}
                      className="rounded p-0.5 text-faint hover:bg-border hover:text-ink"
                    >
                      <X className="size-2.5" />
                    </button>
                  </div>
                );
              })}
              {openTabs.length === 0 ? (
                <button
                  onClick={() => setAddOpen(true)}
                  className="self-center px-3 py-2 text-[10px] text-faint hover:text-ink"
                >
                  + Add window
                </button>
              ) : null}
            </div>

            <div className="min-h-0 flex-1">
              {!selected ? (
                <EmptyState
                  icon={MonitorSmartphone}
                  title="Select a client"
                  description="Choose an online machine in the list. Its file system, processes, screen and shell open in the windows above."
                  className="h-full"
                />
              ) : openTabs.length === 0 ? (
                <EmptyState
                  icon={CircleDot}
                  title="All windows closed"
                  description="Add a window to keep working with this client."
                  action="Add window"
                  href="#"
                  className="h-full"
                />
              ) : active === "files" ? (
                <FileManager />
              ) : active === "tasks" ? (
                <TaskManager />
              ) : active === "screen" ? (
                <ScreenView />
              ) : active === "shell" ? (
                <RemoteShell />
              ) : active === "power" ? (
                <PowerTools />
              ) : (
                <RunExecutable />
              )}
            </div>

            {selected && !selected.online ? (
              <div className="border-t border-amber-400/20 bg-amber-400/[0.05] px-3 py-1.5 text-[9.5px] text-amber-300">
                This client is offline. Commands will fail until the stub reconnects (last seen{" "}
                {timeAgo(selected.lastSeen)}).
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <Dialog open={killOpen} onOpenChange={setKillOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kill {selected?.hostname}?</DialogTitle>
            <DialogDescription>
              The stub terminates gracefully, closes its WebSocket and stops reconnecting. The
              machine drops out of Remote immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setKillOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => void killClient()} loading={killing}>
              <Skull /> Kill process
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {selected?.hostname}?</DialogTitle>
            <DialogDescription>
              Deletes the client together with every hit it produced (cookies, logins, cards,
              wallets). The stub keeps working and re-registers on its next start.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRemoveOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => void removeClient()} loading={removing}>
              <Trash2 /> Remove client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a remote window</DialogTitle>
            <DialogDescription>Closed windows stay available for this client.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            {TABS.filter((t) => !openTabs.includes(t.id)).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setOpenTabs((tabs) => [...tabs, t.id]);
                  setActive(t.id);
                  setAddOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-border bg-[#0D1210] px-3 py-2.5 text-left text-[12px] text-muted hover:bg-hover hover:text-ink"
              >
                <t.icon className="size-4 text-ink" /> {t.label}
              </button>
            ))}
            {TABS.every((t) => openTabs.includes(t.id)) ? (
              <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[11px] text-faint">
                Every window is already open.
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </RemoteProvider>
  );
}

