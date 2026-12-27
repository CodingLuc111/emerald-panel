"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  CheckSquare,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  File,
  FileArchive,
  Folder,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  Laptop,
  Lock,
  Music,
  PackageOpen,
  Pencil,
  RefreshCw,
  Scissors,
  Search,
  Trash2,
  Upload,
  Video,
  Copy,
  Clipboard,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { useRemote } from "@/components/remote/remote-context";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { FileEntry, FileList as RemoteFileList } from "@/lib/remote-types";

const QUICK = [
  { label: "Home", path: "%USERPROFILE%", icon: Home },
  { label: "Desktop", path: "%USERPROFILE%\\Desktop", icon: Laptop },
  { label: "Downloads", path: "%USERPROFILE%\\Downloads", icon: Download },
  { label: "Documents", path: "%USERPROFILE%\\Documents", icon: File },
  { label: "Pictures", path: "%USERPROFILE%\\Pictures", icon: ImageIcon },
  { label: "Music", path: "%USERPROFILE%\\Music", icon: Music },
  { label: "Videos", path: "%USERPROFILE%\\Videos", icon: Video },
  { label: "AppData", path: "%APPDATA%", icon: PackageOpen },
  { label: "Temp", path: "%TEMP%", icon: FileArchive },
];

type SortKey = "name" | "size" | "modified" | "type";
type Transfer = { name: string; size: number; received: number; chunks: string[] };

function iconFor(entry: FileEntry) {
  if (entry.isDir) return Folder;
  const ext = entry.name.split(".").pop()?.toLowerCase();
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext ?? "")) return FileArchive;
  if (["png", "jpg", "jpeg", "gif", "webp", "ico"].includes(ext ?? "")) return ImageIcon;
  if (["mp3", "wav", "flac", "ogg"].includes(ext ?? "")) return Music;
  if (["mp4", "mov", "mkv", "webm"].includes(ext ?? "")) return Video;
  return File;
}

export function FileManager() {
  const { client, send, connected, upload, subscribe } = useRemote();
  const [path, setPath] = useState("%APPDATA%");
  const [pathInput, setPathInput] = useState("%APPDATA%");
  const [list, setList] = useState<RemoteFileList | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showHidden, setShowHidden] = useState(false);
  const [sort, setSort] = useState<SortKey>("name");
  const [asc, setAsc] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [clipboard, setClipboard] = useState<{ mode: "copy" | "cut"; paths: string[] } | null>(null);
  const [dialog, setDialog] = useState<"folder" | "rename" | "delete" | null>(null);
  const [dialogValue, setDialogValue] = useState("");
  const [uploading, setUploading] = useState<number | null>(null);
  const [downloads, setDownloads] = useState<Record<string, { name: string; pct: number }>>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const transfers = useRef(new Map<string, Transfer>());
  const pathRef = useRef(path);
  pathRef.current = path;

  const load = useCallback(
    async (target: string, pushHistory = true) => {
      if (!client) return;
      setLoading(true);
      setError(null);
      setSelected(new Set());
      try {
        const result = await send<RemoteFileList>("fs.list", { path: target, hidden: showHidden });
        setList(result);
        if (pushHistory && target !== pathRef.current) setHistory((h) => [...h, pathRef.current]);
        setPath(target);
        setPathInput(result.path);
      } catch (err) {
        setError((err as Error).message);
        setList(null);
      } finally {
        setLoading(false);
      }
    },
    [client, send, showHidden],
  );

  useEffect(() => {
    if (client && connected) {
      setHistory([]);
      void load("%APPDATA%", false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.clientId, connected]);

  useEffect(() => {
    if (client && list) void load(path, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHidden]);

  // Download streaming
  useEffect(() => {
    return subscribe((evt) => {
      if (evt.clientId !== client?.clientId) return;
      const data = evt.data as {
        transferId?: string;
        name?: string;
        size?: number;
        seq?: number;
        data?: string;
      };
      if (evt.event === "fs.download.begin" && data.transferId) {
        transfers.current.set(data.transferId, {
          name: data.name ?? "download.bin",
          size: data.size ?? 0,
          received: 0,
          chunks: [],
        });
        setDownloads((d) => ({
          ...d,
          [data.transferId!]: { name: data.name ?? "download.bin", pct: 0 },
        }));
      }
      if (evt.event === "fs.download.chunk" && data.transferId) {
        const t = transfers.current.get(data.transferId);
        if (!t) return;
        t.chunks.push(data.data ?? "");
        t.received += Math.floor(((data.data ?? "").length * 3) / 4);
        setDownloads((d) => ({
          ...d,
          [data.transferId!]: {
            name: t.name,
            pct: Math.min(99, Math.round((t.received / Math.max(1, t.size)) * 100)),
          },
        }));
      }
      if (evt.event === "fs.download.end" && data.transferId) {
        const t = transfers.current.get(data.transferId);
        if (!t) return;
        const blob = new Blob(
          t.chunks.map((c) => Uint8Array.from(atob(c), (ch) => ch.charCodeAt(0))),
          { type: "application/octet-stream" },
        );
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = t.name.split(/[\\/]/).pop() || "download.bin";
        a.click();
        URL.revokeObjectURL(url);
        transfers.current.delete(data.transferId);
        setDownloads((d) => {
          const next = { ...d };
          delete next[data.transferId!];
          return next;
        });
        toast.success(`Downloaded ${t.name}`);
      }
    });
  }, [subscribe, client?.id]);

  const entries = useMemo(() => {
    const base = list?.entries ?? [];
    const filtered = query
      ? base.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
      : base;
    return [...filtered].sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      const dir = asc ? 1 : -1;
      if (sort === "size") return (a.size - b.size) * dir;
      if (sort === "modified") return (new Date(a.modified).getTime() - new Date(b.modified).getTime()) * dir;
      if (sort === "type") return (a.type || "").localeCompare(b.type || "") * dir;
      return a.name.localeCompare(b.name) * dir;
    });
  }, [list, query, sort, asc]);

  const selectedPaths = [...selected].map((name) => join(path, name));
  const allChecked = entries.length > 0 && entries.every((e) => selected.has(e.name));

  function join(base: string, name: string) {
    return `${base.replace(/[\\/]+$/, "")}\\${name}`;
  }

  function toggleSort(key: SortKey) {
    if (sort === key) setAsc((v) => !v);
    else {
      setSort(key);
      setAsc(true);
    }
  }

  function up() {
    const normalized = (list?.path ?? path).replace(/[\\/]+$/, "");
    const parent = normalized.replace(/[\\/][^\\/]+$/, "");
    if (parent && parent !== normalized) void load(parent);
  }

  function back() {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    void load(prev, false);
  }

  async function createFolder() {
    if (!dialogValue.trim()) return;
    try {
      await send("fs.mkdir", { path: join(path, dialogValue.trim()) });
      toast.success("Folder created");
      setDialog(null);
      void load(path, false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function rename() {
    const name = selectedPaths.length === 1 ? [...selected][0] : null;
    if (!name || !dialogValue.trim()) return;
    try {
      await send("fs.rename", { path: join(path, name), name: dialogValue.trim() });
      toast.success("Renamed");
      setDialog(null);
      void load(path, false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function remove() {
    try {
      await send("fs.delete", { paths: selectedPaths });
      toast.success(`Deleted ${selectedPaths.length} item(s)`);
      setDialog(null);
      setSelected(new Set());
      void load(path, false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function paste() {
    if (!clipboard) return;
    try {
      await send("fs.paste", {
        sources: clipboard.paths,
        dest: path,
        move: clipboard.mode === "cut",
      });
      toast.success(clipboard.mode === "cut" ? "Moved here" : "Copied here");
      if (clipboard.mode === "cut") setClipboard(null);
      void load(path, false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function zip() {
    try {
      const res = await send<{ path: string }>("fs.zip", { paths: selectedPaths, dest: path });
      toast.success("Archive created");
      await downloadFile(res.path);
      void load(path, false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function downloadFile(target: string) {
    try {
      await send("fs.download", { path: target }, 30000);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function onFiles(files: globalThis.FileList | null) {
    if (!files?.length || !client) return;
    for (const file of Array.from(files)) {
      try {
        setUploading(0);
        await upload(file, path, setUploading);
        void load(path, false);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setUploading(null);
      }
    }
  }

  if (!client) return null;

  return (
    <div className="flex h-full min-h-[440px]">
      <aside className="w-[150px] shrink-0 border-r border-border bg-[#0B100D] p-2.5">
        <div className="mb-2 px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
          Quick access
        </div>
        <div className="space-y-0.5">
          {QUICK.map((q) => (
            <button
              key={q.label}
              onClick={() => void load(q.path)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] text-muted transition-colors hover:bg-hover hover:text-ink"
            >
              <q.icon className="size-3.5 shrink-0" /> {q.label}
            </button>
          ))}
        </div>
        <div className="mt-3 border-t border-border/60 pt-2.5">
          <div className="mb-1.5 px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
            Drives
          </div>
          {(list?.drives ?? ["C:", "D:"]).map((drive) => (
            <button
              key={drive}
              onClick={() => void load(`${drive}\\`)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11px] text-muted hover:bg-hover hover:text-ink"
            >
              <HardDrive className="size-3.5" /> {drive}
            </button>
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-border p-2">
          <Button variant="ghost" size="icon-sm" onClick={back} disabled={!history.length} aria-label="Back">
            <ArrowLeft />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={up} aria-label="Up">
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => void load(path, false)} aria-label="Reload">
            <RefreshCw className={cn(loading && "animate-spin")} />
          </Button>
          <form
            className="flex min-w-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              void load(pathInput);
            }}
          >
            <div className="relative flex-1">
              <HardDrive className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
              <Input
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                className="h-8 pl-8 font-mono text-[11px]"
                aria-label="Current path"
                spellCheck={false}
              />
            </div>
          </form>
          <div className="relative w-[130px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter…"
              className="h-8 pl-8 text-[11px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card px-2 py-1.5">
          <Button variant="ghost" size="sm" onClick={() => { setDialogValue("New folder"); setDialog("folder"); }}>
            <FolderPlus className="size-3.5" /> New Folder
          </Button>
          <span className="mx-1 h-4 w-px bg-border" />
          <Button
            variant="ghost"
            size="sm"
            disabled={!selected.size}
            onClick={() => setClipboard({ mode: "cut", paths: selectedPaths })}
          >
            <Scissors className="size-3.5" /> Cut
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!selected.size}
            onClick={() => setClipboard({ mode: "copy", paths: selectedPaths })}
          >
            <Copy className="size-3.5" /> Copy
          </Button>
          <Button variant="ghost" size="sm" disabled={!clipboard} onClick={() => void paste()}>
            <Clipboard className="size-3.5" /> Paste
            {clipboard ? <span className="text-[9px] text-emerald">({clipboard.paths.length})</span> : null}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!selected.size}
            onClick={() => { setDialogValue([...selected][0] ?? ""); setDialog("rename"); }}
          >
            <Pencil className="size-3.5" /> Rename
          </Button>
          <Button
            variant="danger-ghost"
            size="sm"
            disabled={!selected.size}
            onClick={() => setDialog("delete")}
          >
            <Trash2 className="size-3.5" /> Delete
          </Button>
          <Button variant="ghost" size="sm" disabled={!selected.size} onClick={() => void zip()}>
            <FileArchive className="size-3.5" /> Zip
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!selected.size}
            onClick={() => void downloadFile(selectedPaths[0])}
          >
            <Download className="size-3.5" /> Download
          </Button>
          <Button variant="ghost" size="sm" onClick={() => fileInput.current?.click()}>
            <Upload className="size-3.5" /> Upload
          </Button>
          <input
            ref={fileInput}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              void onFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() => setShowHidden((v) => !v)}
            aria-pressed={showHidden}
          >
            {showHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            Hidden
          </Button>
        </div>

        {uploading !== null ? (
          <div className="border-b border-border bg-[#0D1210] px-3 py-2">
            <div className="mb-1 flex justify-between text-[10px] text-muted">
              <span>Uploading…</span>
              <span>{uploading}%</span>
            </div>
            <Progress value={uploading} />
          </div>
        ) : null}

        {Object.entries(downloads).map(([id, d]) => (
          <div key={id} className="border-b border-border bg-[#0D1210] px-3 py-2">
            <div className="mb-1 flex justify-between text-[10px] text-muted">
              <span className="truncate">Downloading {d.name}</span>
              <span>{d.pct}%</span>
            </div>
            <Progress value={d.pct} />
          </div>
        ))}

        <div className="flex-1 overflow-auto">
          {error ? (
            <EmptyState
              compact
              icon={Lock}
              title="Could not read this folder"
              description={`${error} — the client may be offline or the path is protected.`}
              className="py-12"
            />
          ) : loading && !list ? (
            <div className="space-y-1 p-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton h-8 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <EmptyState
              compact
              icon={Folder}
              title="Empty folder"
              description="Nothing here yet. Drop files with Upload, or create a folder."
              className="py-12"
            />
          ) : (
            <table className="w-full min-w-[520px] text-[11.5px]">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border text-[9px] uppercase tracking-wider text-faint">
                  <th className="w-8 px-2 py-2">
                    <Checkbox
                      checked={allChecked}
                      aria-label="Select all"
                      onCheckedChange={(v) =>
                        setSelected(v ? new Set(entries.map((e) => e.name)) : new Set())
                      }
                    />
                  </th>
                  {([
                    ["name", "Name"],
                    ["modified", "Date Modified"],
                    ["size", "Size"],
                    ["type", "Type"],
                  ] as [SortKey, string][]).map(([key, label]) => (
                    <th key={key} className={cn("px-2 py-2 text-left", key === "size" && "text-right")}>
                      <button className="flex items-center gap-1 hover:text-ink" onClick={() => toggleSort(key)}>
                        {label}
                        {sort === key ? <ChevronDown className={cn("size-3", !asc && "rotate-180")} /> : null}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const Icon = iconFor(entry);
                  const isSelected = selected.has(entry.name);
                  return (
                    <tr
                      key={entry.name}
                      className={cn("group border-b border-border/50 hover:bg-hover", isSelected && "bg-emerald/[0.06]")}
                      onDoubleClick={() => {
                        if (entry.isDir) void load(join(path, entry.name));
                        else void downloadFile(join(path, entry.name));
                      }}
                    >
                      <td className="px-2 py-1.5">
                        <Checkbox
                          checked={isSelected}
                          aria-label={`Select ${entry.name}`}
                          onCheckedChange={(v) =>
                            setSelected((prev) => {
                              const next = new Set(prev);
                              if (v) next.add(entry.name);
                              else next.delete(entry.name);
                              return next;
                            })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <button
                          className="flex max-w-[280px] items-center gap-2 text-left"
                          onClick={() => {
                            if (entry.isDir) void load(join(path, entry.name));
                            else setSelected(new Set([entry.name]));
                          }}
                        >
                          <Icon className={cn("size-4 shrink-0", entry.isDir ? "text-emerald" : "text-muted")} />
                          <span className={cn("truncate", entry.isDir && "font-medium text-ink")}>{entry.name}</span>
                          {entry.hidden ? <BadgeMini>hidden</BadgeMini> : null}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-[10.5px] text-faint">
                        {formatDate(entry.modified)}
                      </td>
                      <td className="px-2 py-1.5 text-right text-[10.5px] text-muted">
                        {entry.isDir ? "—" : formatBytes(entry.size)}
                      </td>
                      <td className="px-2 py-1.5 text-[10.5px] text-faint">
                        {entry.isDir ? "Folder" : entry.type || entry.name.split(".").pop()?.toUpperCase() || "File"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-3 py-1.5 text-[9.5px] text-faint">
          <span>{selected.size} selected · {entries.length} items</span>
          <span className={cn("flex items-center gap-1", connected ? "text-emerald" : "text-amber-300")}>
            <span className={cn("size-1.5 rounded-full", connected ? "bg-emerald" : "bg-amber-300")} />
            {connected ? "socket ready" : "reconnecting"}
          </span>
        </div>
      </div>

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-[380px]">
          <DialogHeader>
            <DialogTitle>
              {dialog === "folder" ? "New folder" : dialog === "rename" ? "Rename item" : "Delete items"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "delete"
                ? `${selectedPaths.length} item(s) will be permanently deleted on the remote machine.`
                : "Changes apply to the selected remote folder."}
            </DialogDescription>
          </DialogHeader>
          {dialog !== "delete" ? (
            <Input
              autoFocus
              value={dialogValue}
              onChange={(e) => setDialogValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void (dialog === "folder" ? createFolder() : rename());
              }}
            />
          ) : (
            <div className="max-h-32 overflow-y-auto rounded-md border border-border bg-[#0D1210] p-2 font-mono text-[10px] text-muted">
              {selectedPaths.map((p) => (
                <div key={p} className="truncate">{p}</div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button>
            <Button
              variant={dialog === "delete" ? "danger" : "primary"}
              onClick={() => void (dialog === "folder" ? createFolder() : dialog === "rename" ? rename() : remove())}
            >
              {dialog === "delete" ? "Delete" : dialog === "rename" ? "Rename" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BadgeMini({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded border border-border px-1 py-px text-[8px] uppercase tracking-wider text-faint">
      {children}
    </span>
  );
}


