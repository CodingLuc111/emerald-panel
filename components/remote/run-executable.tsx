"use client";

import { useRef, useState } from "react";
import { FileUp, Link2, Play, SquareTerminal, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useRemote } from "@/components/remote/remote-context";
import { cn, formatBytes } from "@/lib/utils";

type RunResult = {
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  pid?: number;
  path?: string;
};

export function RunExecutable() {
  const { client, send, upload } = useRemote();
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [args, setArgs] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function run() {
    if (!client) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      let path = url.trim();
      if (mode === "upload") {
        if (!file) throw new Error("Choose an executable first");
        if (file.size > 200 * 1024 * 1024) throw new Error("File exceeds 200 MB");
        setProgress(0);
        const uploaded = await upload(file, "%TEMP%", setProgress);
        path = uploaded.path;
      } else if (!/^https?:\/\//i.test(path)) {
        throw new Error("Enter an https:// URL or switch to upload");
      }
      const res = await send<RunResult>("exe.run", { path, args: args.trim() }, 36000);
      setResult(res);
      toast.success("Execution finished");
    } catch (e) {
      setError((e as Error).message);
      toast.error((e as Error).message);
    } finally {
      setRunning(false);
      setProgress(null);
    }
  }

  if (!client) return null;

  return (
    <div className="flex h-full min-h-[440px] flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <div className="flex rounded-md border border-border bg-[#0D1210] p-0.5">
          <button
            onClick={() => setMode("upload")}
            className={cn(
              "flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px]",
              mode === "upload" ? "bg-hover text-ink" : "text-muted",
            )}
          >
            <UploadCloud className="size-3.5" /> Upload file
          </button>
          <button
            onClick={() => setMode("url")}
            className={cn(
              "flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px]",
              mode === "url" ? "bg-hover text-ink" : "text-muted",
            )}
          >
            <Link2 className="size-3.5" /> From URL
          </button>
        </div>
        <span className="ml-auto text-[9.5px] text-faint">Execution is capped at 30 seconds of wall time.</span>
      </div>

      <div className="space-y-4 p-4">
        {mode === "upload" ? (
          <div>
            <Label>Executable</Label>
            <button
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files[0];
                if (dropped) setFile(dropped);
              }}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-[#0D1210] px-4 py-8 text-center transition-colors hover:border-emerald/40 hover:bg-hover"
            >
              <FileUp className="size-6 text-emerald" />
              {file ? (
                <>
                  <span className="text-[12px] font-medium">{file.name}</span>
                  <span className="text-[10px] text-faint">{formatBytes(file.size)} · uploaded to %TEMP%</span>
                </>
              ) : (
                <>
                  <span className="text-[12px] font-medium">Drop an executable or click to browse</span>
                  <span className="text-[10px] text-faint">.exe, .bat, .cmd, .msi · max 200 MB · chunked transfer</span>
                </>
              )}
            </button>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept=".exe,.bat,.cmd,.msi,.com"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
        ) : (
          <div>
            <Label htmlFor="exe-url">Direct download URL</Label>
            <Input
              id="exe-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/payload.exe"
            />
            <p className="mt-1.5 text-[10px] text-faint">The agent downloads with WinHTTP and runs from %TEMP%.</p>
          </div>
        )}

        <div>
          <Label htmlFor="exe-args">Arguments</Label>
          <Input
            id="exe-args"
            value={args}
            onChange={(e) => setArgs(e.target.value)}
            placeholder="--silent /install"
          />
        </div>

        {progress !== null ? (
          <div>
            <div className="mb-1 flex justify-between text-[10px] text-muted">
              <span>Uploading to remote temp…</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        ) : null}

        <Button variant="primary" onClick={() => void run()} loading={running} disabled={!client.online}>
          <Play /> {running ? "Running…" : "Execute"}
        </Button>
      </div>

      <div className="mx-4 mb-4 flex-1 overflow-hidden rounded-xl border border-border bg-[#050807]">
        <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-[9.5px] text-faint">
          <SquareTerminal className="size-3" /> RESULT
          {result ? (
            <span
              className={cn(
                "ml-auto rounded px-1.5 py-0.5 font-mono",
                (result.exitCode ?? 0) === 0 ? "bg-emerald/10 text-emerald" : "bg-danger/10 text-danger",
              )}
            >
              exit {result.exitCode ?? "—"}
            </span>
          ) : null}
        </div>
        <div className="h-full overflow-auto p-3 font-mono text-[11px] leading-5">
          {error ? <div className="text-danger">{error}</div> : null}
          {result ? (
            <>
              {result.path ? <div className="text-faint">path: {result.path}</div> : null}
              {result.pid ? <div className="text-faint">pid: {result.pid}</div> : null}
              <div className="whitespace-pre-wrap text-emerald-100/90">
                {result.stdout || result.stderr || "(no output)"}
              </div>
            </>
          ) : !error ? (
            <div className="text-faint">Output and the exit code appear here after execution.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
