import Link from "next/link";
import { KeyRound, MonitorSmartphone } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Toolbar for the password archive: text search, time range, browser chips (Edge, Chrome, …) and
 * the two exports. Server component so the page can hand over its own `qs` link builder.
 */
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
