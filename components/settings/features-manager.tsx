"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ChevronDown, Cookie, FileText, KeyRound, MonitorDown, Search, SlidersHorizontal, Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";
import { BROWSERS, type BrowserConfig } from "@/lib/browsers";
import {
  bulkBrowsers, bulkFeatures, toggleBrowser, toggleBrowserData, toggleFeature, updateFeatureConfig,
} from "@/app/(panel)/settings/features/actions";

type Flag = { key: string; enabled: boolean; config: Record<string, unknown> | null };

export function FeaturesManager({
  initialFlags,
  initialBrowsers,
}: {
  initialFlags: Flag[];
  initialBrowsers: BrowserConfig;
}) {
  const [flags, setFlags] = useState<Flag[]>(initialFlags);
  const [browsers, setBrowsers] = useState<BrowserConfig>(initialBrowsers);
  const [tab, setTab] = useState<"browser" | "general">("browser");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FEATURES;
    return FEATURES.filter((f) => `${f.label} ${f.description}`.toLowerCase().includes(q));
  }, [query]);

  const toggles = filtered.filter((f) => f.kind === "toggle");
  const configurable = filtered.filter((f) => f.kind === "configurable");
  const browserMatches = BROWSERS.filter((b) => b.name.toLowerCase().includes(query.trim().toLowerCase()));

  function flagOf(key: string): Flag {
    return (
      flags.find((f) => f.key === key) ?? {
        key,
        enabled: FEATURES.find((f) => f.key === key)?.defaultEnabled ?? true,
        config: {},
      }
    );
  }

  function patch(key: string, update: Partial<Flag>) {
    setFlags((prev) => {
      const exists = prev.some((f) => f.key === key);
      if (!exists) return [...prev, { ...flagOf(key), ...update }];
      return prev.map((f) => (f.key === key ? { ...f, ...update } : f));
    });
  }

  function toggle(key: string, enabled: boolean) {
    const before = flagOf(key).enabled;
    patch(key, { enabled });
    startTransition(async () => {
      const res = await toggleFeature(key, enabled).catch(() => ({ ok: false }));
      if (!res.ok) {
        patch(key, { enabled: before });
        toast.error("Could not save");
      }
    });
  }

  function setOption(key: string, option: string, checked: boolean) {
    const current = (flagOf(key).config?.options ?? {}) as Record<string, boolean>;
    const options = { ...current, [option]: checked };
    patch(key, { config: { ...(flagOf(key).config ?? {}), options } });
    startTransition(async () => {
      const res = await updateFeatureConfig(key, { options }).catch(() => ({ ok: false }));
      if (!res.ok) toast.error("Could not save module option");
    });
  }

  function bulk(enabled: boolean) {
    const scope = tab === "browser" ? filtered.filter((f) => f.browsers).map((f) => f.key) : toggles.map((f) => f.key);
    if (scope.length === 0) return;
    setFlags((prev) => prev.map((f) => (scope.includes(f.key) ? { ...f, enabled } : f)));
    startTransition(async () => {
      await bulkFeatures(scope, enabled).catch(() => null);
      if (tab === "browser") await bulkBrowsers(enabled).catch(() => null);
      setBrowsers((prev) => ({ ...prev, browsers: enabled ? BROWSERS.map((b) => b.key) : [] }));
      toast.success(enabled ? "Enabled all" : "Disabled all");
    });
  }

  function setBrowser(key: string, enabled: boolean) {
    setBrowsers((prev) => ({
      ...prev,
      browsers: enabled ? [...new Set([...prev.browsers, key])] : prev.browsers.filter((b) => b !== key),
    }));
    startTransition(async () => {
      const res = await toggleBrowser(key, enabled).catch(() => ({ ok: false }));
      if (!res.ok) toast.error("Could not save browser");
    });
  }

  function setDataType(browser: string, type: string, enabled: boolean) {
    setBrowsers((prev) => {
      const current = new Set(prev.dataTypes[browser] ?? []);
      if (enabled) current.add(type);
      else current.delete(type);
      return { ...prev, dataTypes: { ...prev.dataTypes, [browser]: [...current] } };
    });
    startTransition(async () => {
      const res = await toggleBrowserData(browser, type, enabled).catch(() => ({ ok: false }));
      if (!res.ok) toast.error("Could not save data type");
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all features…"
            className="h-11 w-full rounded-xl border border-border bg-[#0B100D] pl-10 pr-4 text-[12px] text-ink outline-none placeholder:text-faint focus:ring-2 focus:ring-emerald/40"
          />
        </div>
        <Button variant="secondary" size="md" onClick={() => bulk(true)}>Enable all</Button>
        <Button variant="secondary" size="md" onClick={() => bulk(false)}>Disable all</Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-[#0B100D] p-1.5">
        {(
          [
            ["browser", "Browser extraction"],
            ["general", "General Modules"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-lg text-[12.5px] font-medium transition-colors",
              tab === key ? "bg-[#16211B] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]" : "text-muted hover:text-ink",
            )}
          >
            {key === "browser" ? <MonitorDown className="size-4" /> : <SlidersHorizontal className="size-4" />} {label}
          </button>
        ))}
      </div>

      {tab === "browser" ? (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 px-1 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Configurable modules
          </div>
          {(query ? browserMatches : BROWSERS).map((b) => {
            const enabled = browsers.browsers.includes(b.key);
            const open = expanded === b.key;
            const types = browsers.dataTypes[b.key] ?? [];
            return (
              <div key={b.key} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex items-center gap-3 p-3.5">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-[10px] font-bold"
                    style={{ background: `${b.color}22`, color: b.color }}
                  >
                    {b.short}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold">{b.name}</div>
                    <div className="mt-0.5 text-[10px] text-muted">
                      {enabled ? `Enabled · ${types.length} data types active` : "Disabled"}
                    </div>
                  </div>
                  <button
                    onClick={() => setExpanded(open ? null : b.key)}
                    className="rounded p-1.5 text-faint hover:bg-hover hover:text-ink"
                    aria-label={`Configure ${b.name}`}
                  >
                    <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                  </button>
                  <Switch checked={enabled} onCheckedChange={(v) => setBrowser(b.key, v)} aria-label={`Toggle ${b.name}`} />
                </div>
                {open ? (
                  <div className="border-t border-border/60 bg-[#0B100D] px-4 py-3 pl-16">
                    <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-faint">Data types</div>
                    <div className="flex flex-wrap gap-1.5">
                      {b.types.map((t) => {
                        const on = types.includes(t.key);
                        return (
                          <button
                            key={t.key}
                            onClick={() => setDataType(b.key, t.key, !on)}
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors",
                              on ? "border-emerald/30 bg-emerald/10 text-emerald" : "border-border text-faint hover:text-ink",
                            )}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          <div className="flex items-center gap-2 px-1 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Module toggles
          </div>
          {configurable.map((f) => {
            const flag = flagOf(f.key);
            return (
              <div key={f.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#141B18] text-muted">
                  <Cookie className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold">{f.label}</div>
                  <div className="mt-0.5 text-[10px] text-muted">{f.description}</div>
                </div>
                <Switch checked={flag.enabled} onCheckedChange={(v) => toggle(f.key, v)} aria-label={`Toggle ${f.label}`} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {toggles.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-10 text-center text-[11px] text-muted">
              No modules match “{query}”.
            </div>
          ) : (
            toggles.map((f) => {
              const flag = flagOf(f.key);
              const Icon = f.key.includes("discord") ? KeyRound
                : f.key.includes("wallet") || f.key.includes("exodus") ? Wallet
                : f.key.includes("keyword") ? FileText : Cookie;
              return (
                <div key={f.key} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#141B18] text-muted">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold">{f.label}</span>
                      <Badge variant={flag.enabled ? "emerald" : "outline"}>{flag.enabled ? "on" : "off"}</Badge>
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted">{f.description}</div>
                  </div>
                  <Switch checked={flag.enabled} onCheckedChange={(v) => toggle(f.key, v)} aria-label={`Toggle ${f.label}`} />
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="mt-4 rounded-xl border border-border bg-[#0B100D] p-3.5 text-[10px] leading-5 text-muted">
        <span className="font-semibold text-ink">How it applies:</span> every switch persists immediately
        and is embedded into the next build. Browser toggles also drive the per-browser data types the
        agent extracts.
      </div>
    </div>
  );
}
