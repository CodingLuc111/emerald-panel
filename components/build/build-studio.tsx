"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, Check, ChevronDown, Download, FileArchive, FileCode2, FileUp, Hammer,
  ImagePlus, Loader2, Monitor, Package, RefreshCw, Sparkles, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { BUILD_FORMATS, LATEST_STUB_VERSION, PE_PLACEHOLDERS } from "@/lib/defaults";
import { startBuildAction, deleteBuildAction, type BuildActionState } from "@/app/(panel)/build/actions";
import { cn, formatBytes, timeAgo } from "@/lib/utils";

export type BuildItem = {
  id: string;
  format: string;
  filename: string;
  pumpSize: number;
  status: string;
  progress: number;
  stage: string | null;
  error: string | null;
  fileUrl: string | null;
  fileSize: number | null;
  createdAt: string;
  advancedZip: boolean;
};

export function BuildStudio({ recent, activeModules }: { recent: BuildItem[]; activeModules: number }) {
  const [state, formAction, pending] = useActionState<BuildActionState, FormData>(startBuildAction, {});
  const [format, setFormat] = useState("EXE");
  const [filename, setFilename] = useState("Client");
  const [pump, setPump] = useState(0);
  const [icon, setIcon] = useState<File | null>(null);
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [binder, setBinder] = useState<File | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [advancedZip, setAdvancedZip] = useState(false);
  const [jobs, setJobs] = useState<BuildItem[]>(recent);
  const [activeId, setActiveId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const ext = format === "EXE" ? "exe" : format === "DLL" ? "dll" : "jar";

  useEffect(() => {
    setJobs(recent);
  }, [recent]);

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.buildId) {
      setActiveId(state.buildId);
      setJobs((prev) => [
        {
          id: state.buildId!,
          format,
          filename: `${filename || "client"}.${ext}`,
          pumpSize: pump,
          status: "QUEUED",
          progress: 0,
          stage: "Queued",
          error: null,
          fileUrl: null,
          fileSize: null,
          createdAt: new Date().toISOString(),
          advancedZip,
        },
        ...prev,
      ]);
      toast.success("Build queued");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (!activeId) return;
    let stop = false;
    async function poll() {
      try {
        const res = await fetch(`/api/builds/${activeId}/status`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<BuildItem>;
        setJobs((prev) =>
          prev.map((j) =>
            j.id === activeId
              ? { ...j, ...data, status: data.status ?? j.status, progress: data.progress ?? j.progress }
              : j,
          ),
        );
        if (data.status === "READY") {
          toast.success("Build ready — download link is live");
          setActiveId(null);
          router.refresh();
        }
        if (data.status === "FAILED") {
          toast.error(data.error || "Build failed");
          setActiveId(null);
        }
      } catch {
        // keep polling
      }
    }
    const timer = setInterval(() => {
      if (!stop) void poll();
    }, 1400);
    void poll();
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [activeId, router]);

  const active = jobs.find((j) => j.id === activeId);

  function selectIcon(file: File) {
    if (!file.name.toLowerCase().endsWith(".ico")) {
      toast.error("Only .ico files are accepted");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Icon exceeds 2 MB");
      return;
    }
    setIcon(file);
    setIconUrl(URL.createObjectURL(file));
  }

  function randomize() {
    const version = `1${Math.floor(Math.random() * 8) + 1}.${Math.floor(Math.random() * 90)}.${Math.floor(Math.random() * 9)}.${Math.floor(Math.random() * 9)}`;
    const set = (name: string, value: string) => {
      const el = formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
      if (el) el.value = value;
    };
    set("fileDescription", PE_PLACEHOLDERS.description);
    set("fileVersion", version);
    set("productName", PE_PLACEHOLDERS.productName);
    set("productVersion", version.replace(/^1/, "2"));
    set("companyName", PE_PLACEHOLDERS.company);
    set("originalFilename", PE_PLACEHOLDERS.originalFilename);
    set("copyright", PE_PLACEHOLDERS.copyright);
    toast.success("PE metadata randomized");
  }

  function clearMeta() {
    for (const name of [
      "fileDescription", "fileVersion", "productName", "productVersion",
      "companyName", "originalFilename", "copyright",
    ]) {
      const el = formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
      if (el) el.value = "";
    }
    toast.success("Metadata cleared");
  }

  return (
    <div className="mx-auto max-w-[1100px]">
      <form ref={formRef} action={formAction} className="space-y-4">
        <input type="hidden" name="format" value={format} />

        <Card className="p-5">
          <h2 className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-faint">Format</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BUILD_FORMATS.map((f) => {
              const activeFormat = format === f.id;
              return (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  aria-pressed={activeFormat}
                  className={cn(
                    "relative rounded-xl border p-4 text-left transition-all",
                    activeFormat
                      ? "border-emerald/60 bg-[#111B15] shadow-[0_0_0_1px_rgba(52,211,153,0.18),inset_0_0_28px_-14px_rgba(52,211,153,0.6)]"
                      : "border-border bg-[#0C110E] hover:border-[#2B3B33] hover:bg-hover",
                  )}
                >
                  <div className="text-[12.5px] font-bold uppercase tracking-[0.04em]">{f.title}</div>
                  <div className="mt-1 text-[10.5px] text-muted">{f.sub}</div>
                  {activeFormat ? (
                    <span className="absolute right-3 top-3 grid size-4 place-items-center rounded-full bg-emerald text-[#04120C]">
                      <Check className="size-2.5" strokeWidth={3} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-[13px] font-semibold">Build configuration</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <Label htmlFor="filename" className="text-[9.5px] uppercase tracking-[0.12em] text-faint">
                Output filename
              </Label>
              <div className="flex">
                <Input
                  id="filename"
                  name="filename"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value.replace(/\.(exe|dll|jar)$/i, ""))}
                  required
                  className="rounded-r-none"
                />
                <span className="flex items-center rounded-r-input border border-l-0 border-border bg-[#131A17] px-3 font-mono text-[11px] text-muted">
                  .{ext}
                </span>
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <Label className="mb-0 text-[9.5px] uppercase tracking-[0.12em] text-faint">Pump size</Label>
                <span className="font-mono text-[11px] text-ink">{pump.toFixed(1)} MB</span>
              </div>
              <div className="mt-2">
                <Slider
                  value={[pump]}
                  onValueChange={(v) => setPump(v[0])}
                  min={0}
                  max={660}
                  step={10}
                  aria-label="Pump padding in megabytes"
                />
              </div>
              <input type="hidden" name="pump" value={pump} />
              <div className="mt-1.5 flex justify-between text-[9px] text-faint">
                <span>0 MB</span><span>660 MB</span>
              </div>
            </div>

            <div>
              <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Icon (.ico)</Label>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files[0];
                  if (f) selectIcon(f);
                }}
                className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#2B3B33] bg-[#0B100D] p-4 text-center transition-colors hover:border-emerald/50 hover:bg-hover"
              >
                {iconUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={iconUrl} alt="Selected icon" className="size-9 rounded object-contain" />
                    <span className="text-[10px] text-muted">{icon?.name}</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="size-5 text-emerald" />
                    <span className="text-[11px] font-medium">Click to upload .ico</span>
                    <span className="text-[8.5px] uppercase tracking-wider text-faint">or drag and drop here</span>
                  </>
                )}
                <input
                  type="file"
                  name="icon"
                  accept=".ico,image/x-icon"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) selectIcon(f);
                  }}
                />
              </label>
            </div>
            <div>
              <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">File binder</Label>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files[0];
                  if (f) setBinder(f);
                }}
                className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#2B3B33] bg-[#0B100D] p-4 text-center transition-colors hover:border-emerald/50 hover:bg-hover"
              >
                <FileUp className="size-5 text-emerald" />
                <span className="text-[11px] font-medium">{binder ? binder.name : "Select .exe to bind"}</span>
                <span className="text-[8.5px] uppercase tracking-wider text-faint">
                  {binder ? formatBytes(binder.size) : "max binder size: 200 MB"}
                </span>
                <input
                  type="file"
                  name="binder"
                  accept=".exe"
                  className="hidden"
                  onChange={(e) => setBinder(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-[13px] font-semibold">File Version &amp; Description (Optional)</h3>
                <p className="mt-0.5 max-w-xl text-[10px] leading-4 text-faint">
                  Customize or randomize the PE version properties shown in Windows Explorer (Details tab). Leave empty for no embedded version info.
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={randomize}>
                  <Sparkles /> Randomize
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={clearMeta}>Clear</Button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">File Description</Label>
                <Input name="fileDescription" placeholder="e.g. Realtek High Definition Audio Service" maxLength={200} />
              </div>
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">File Version</Label>
                <Input name="fileVersion" placeholder="e.g. 10.42.0" />
              </div>
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Product Name</Label>
                <Input name="productName" placeholder="e.g. Realtek HD Audio Manager" maxLength={200} />
              </div>
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Product Version</Label>
                <Input name="productVersion" placeholder="e.g. 10.42.0" />
              </div>
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Company Name</Label>
                <Input name="companyName" placeholder="e.g. Realtek Semiconductor Corp." maxLength={200} />
              </div>
              <div>
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Original Filename</Label>
                <Input name="originalFilename" placeholder="e.g. RtkAudUService64.exe" maxLength={200} />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-[9.5px] uppercase tracking-[0.12em] text-faint">Copyright</Label>
                <Input name="copyright" placeholder="e.g. Copyright (C) 2026 All rights reserved." maxLength={300} />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <button
            type="button"
            onClick={() => setAdvanced((v) => !v)}
            className="flex w-full items-center justify-between p-4 text-left"
            aria-expanded={advanced}
          >
            <div>
              <h2 className="text-[13px] font-semibold">Advanced options</h2>
              <p className="mt-0.5 text-[10px] text-muted">SmartScreen ZIP and related — only enable if you need them.</p>
            </div>
            <ChevronDown className={cn("size-4 text-muted transition-transform", advanced && "rotate-180")} />
          </button>
          {advanced ? (
            <div className="flex items-center justify-between gap-4 border-t border-border p-4">
              <div>
                <div className="text-[11.5px] font-medium">SmartScreen-ZIP</div>
                <p className="mt-0.5 text-[10px] text-muted">Also produce a ZIP with the stub and a README to raise trust.</p>
              </div>
              <input type="hidden" name="advancedZip" value={advancedZip ? "on" : ""} />
              <Switch checked={advancedZip} onCheckedChange={setAdvancedZip} aria-label="SmartScreen ZIP" />
            </div>
          ) : null}
        </Card>

        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-[9.5px] leading-4 text-faint">
            {activeModules} modules · v{LATEST_STUB_VERSION} · {format} · {pump} MB pump
          </div>
          <Button type="submit" variant="primary" size="lg" className="min-w-[170px]" loading={pending} disabled={pending}>
            <Hammer /> Build Now
          </Button>
        </Card>
      </form>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[12px] font-semibold">Build job</h2>
            {active ? (
              <Badge variant={active.status === "FAILED" ? "danger" : "emerald"}>{active.status}</Badge>
            ) : (
              <Badge variant="outline">idle</Badge>
            )}
          </div>
          {active ? (
            <div className="p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px]">
                <Loader2 className="size-3.5 animate-spin text-emerald" />
                <span className="truncate font-medium">{active.filename}</span>
              </div>
              <Progress value={active.progress} />
              <div className="mt-2 flex justify-between text-[9.5px] text-faint">
                <span>{active.stage ?? "Working…"}</span>
                <span>{active.progress}%</span>
              </div>
              {active.status === "FAILED" && active.error ? (
                <div className="mt-3 rounded-md border border-danger/25 bg-danger/[0.06] p-2 text-[10px] leading-4 text-red-300">
                  {active.error}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-4 text-[11px] leading-5 text-muted">
              No job running. Queue a build and the compiler progress appears here live.
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-[12px] font-semibold">Recent builds</h2>
            <Badge variant="outline">{jobs.length}</Badge>
          </div>
          {jobs.length === 0 ? (
            <div className="p-6 text-center text-[11px] text-muted">No builds yet.</div>
          ) : (
            <div className="max-h-[320px] divide-y divide-border/60 overflow-y-auto">
              {jobs.slice(0, 10).map((job) => (
                <div key={job.id} className="p-3">
                  <div className="flex items-center gap-2">
                    <FileArchive className="size-3.5 shrink-0 text-faint" />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{job.filename}</span>
                    <Badge variant={job.status === "READY" ? "emerald" : job.status === "FAILED" ? "danger" : "warn"}>
                      {job.status}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-2 pl-5 text-[9px] text-faint">
                    <span>{job.format}</span>
                    <span>·</span>
                    <span>{job.fileSize ? formatBytes(job.fileSize) : `${job.pumpSize} MB pump`}</span>
                    <span>·</span>
                    <span>{timeAgo(job.createdAt)}</span>
                  </div>
                  {job.status === "READY" ? (
                    <div className="mt-2 flex gap-1 pl-5">
                      <Button asChild variant="outline" size="sm" className="h-7 flex-1">
                        <a href={`/api/builds/${job.id}/download`}>
                          <Download className="size-3" /> Download
                        </a>
                      </Button>
                      <form action={deleteBuildAction}>
                        <input type="hidden" name="id" value={job.id} />
                        <Button type="submit" variant="ghost" size="icon-sm" title="Delete build">
                          <Trash2 />
                        </Button>
                      </form>
                    </div>
                  ) : null}
                  {job.status === "FAILED" ? (
                    <div className="mt-1.5 pl-5 text-[9px] leading-4 text-red-300/80">{job.error}</div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
