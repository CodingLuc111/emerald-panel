"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, Loader2, TerminalSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRemote } from "@/components/remote/remote-context";
import { cn } from "@/lib/utils";

export function RemoteShell() {
  const { client, send, connected } = useRemote();
  const mountRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<import("@xterm/xterm").Terminal | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    async function setup() {
      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);
      await import("@xterm/xterm/css/xterm.css");
      if (disposed || !mountRef.current) return;

      const term = new Terminal({
        theme: {
          background: "#050807",
          foreground: "#D8E6DE",
          cursor: "#34D399",
          selectionBackground: "rgba(52,211,153,0.25)",
          black: "#0A0C0B",
          red: "#EF4444",
          green: "#34D399",
          yellow: "#FBBF24",
          blue: "#60A5FA",
          magenta: "#A78BFA",
          cyan: "#67E8F9",
          white: "#E9F1ED",
        },
        fontFamily: "var(--font-mono), Consolas, monospace",
        fontSize: 12,
        lineHeight: 1.35,
        cursorBlink: true,
        convertEol: true,
        scrollback: 4000,
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(mountRef.current);
      fit.fit();
      termRef.current = term;

      const prompt = `PS ${client?.hostname ?? "remote"}> `;
      term.writeln("\x1b[38;2;52;211;153mEmerald remote shell\x1b[0m — cmd.exe wrapper, 30s timeout");
      term.writeln(`Connected to \x1b[1m${client?.hostname}\x1b[0m as \x1b[1m${client?.user}\x1b[0m.`);
      term.writeln("Every command runs through the agent whitelist. Use ↑/↓ for history.\r\n");
      term.write(prompt);

      let buffer = "";
      let busy = false;
      const history: string[] = [];
      let cursor = 0;

      function redraw() {
        term.write("\r\x1b[2K" + prompt + buffer);
      }

      const disposable = term.onData(async (data) => {
        if (busy) return;
        if (data === "\r") {
          const command = buffer.trim();
          term.write("\r\n");
          if (!command) {
            term.write(prompt);
            return;
          }
          history.push(command);
          cursor = history.length;
          buffer = "";
          busy = true;
          setRunning(true);
          setError(null);
          try {
            const res = await send<{ stdout?: string; stderr?: string; exitCode?: number }>(
              "shell.exec",
              { command },
              32000,
            );
            const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
            if (out.trim()) term.write(out.replace(/\n/g, "\r\n"));
            else term.writeln("\x1b[38;2;139;154;147m(no output)\x1b[0m");
            term.writeln(
              `\x1b[38;2;${res.exitCode === 0 ? "52;211;153" : "239;68;68"}mexit ${res.exitCode ?? 0}\x1b[0m`,
            );
          } catch (e) {
            const message = (e as Error).message;
            setError(message);
            term.writeln(`\x1b[38;2;239;68;68m${message}\x1b[0m`);
          } finally {
            busy = false;
            setRunning(false);
            term.write(prompt);
          }
          return;
        }
        if (data === "\x7f") {
          buffer = buffer.slice(0, -1);
          redraw();
          return;
        }
        if (data === "\u0003") {
          term.writeln("^C");
          buffer = "";
          redraw();
          return;
        }
        if (data === "\u000c") {
          term.clear();
          redraw();
          return;
        }
        if (data === "\u001b[A") {
          if (cursor > 0) {
            cursor--;
            buffer = history[cursor] ?? "";
            redraw();
          }
          return;
        }
        if (data === "\u001b[B") {
          if (cursor < history.length - 1) {
            cursor++;
            buffer = history[cursor] ?? "";
          } else {
            cursor = history.length;
            buffer = "";
          }
          redraw();
          return;
        }
        if (data >= " " || data === "\t") {
          buffer += data;
          term.write(data);
        }
      });

      const resize = () => {
        try {
          fit.fit();
        } catch {
          // container may be hidden
        }
      };
      const observer = new ResizeObserver(resize);
      observer.observe(mountRef.current);
      cleanup = () => {
        observer.disconnect();
        disposable.dispose();
        term.dispose();
      };
      term.focus();
    }

    void setup();
    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.id]);

  if (!client) return null;

  return (
    <div className="flex h-full min-h-[440px] flex-col">
      <div className="flex items-center gap-2 border-b border-border p-2">
        <span className={cn("flex items-center gap-1.5 text-[10px]", connected ? "text-emerald" : "text-amber-300")}>
          <TerminalSquare className="size-3.5" />
          {connected ? "cmd.exe ready" : "waiting for socket"}
        </span>
        {running ? (
          <span className="flex items-center gap-1 text-[10px] text-muted">
            <Loader2 className="size-3 animate-spin" /> running
          </span>
        ) : null}
        {error ? <span className="truncate text-[10px] text-danger">{error}</span> : null}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => {
            termRef.current?.clear();
            termRef.current?.focus();
          }}
        >
          <Eraser /> Clear
        </Button>
      </div>
      <div className="relative flex-1 overflow-hidden bg-[#050807] p-2">
        <div ref={mountRef} className="h-full w-full" />
      </div>
      <div className="border-t border-border px-3 py-1.5 text-[9px] text-faint">
        Whitelisted commands only · 30s timeout · output truncated at 256 KB
      </div>
    </div>
  );
}
