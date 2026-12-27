"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Globe2,
  Hammer,
  LayoutDashboard,
  MonitorSmartphone,
  Rocket,
  ScrollText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const items = [
  { group: "Pages", label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { group: "Pages", label: "Session logs", href: "/logs", icon: ScrollText },
  { group: "Pages", label: "Remote clients", href: "/remote", icon: MonitorSmartphone },
  { group: "Pages", label: "Build studio", href: "/build", icon: Hammer },
  { group: "Pages", label: "Accounts", href: "/accounts", icon: Users },
  { group: "Pages", label: "Account settings", href: "/settings/account", icon: UserRound },
  { group: "Settings", label: "General features", href: "/settings/features", icon: SlidersHorizontal },
  { group: "Settings", label: "Discord worm", href: "/settings/discord", icon: Globe2 },
  { group: "Settings", label: "Discord injection", href: "/settings/injections", icon: Globe2 },
  { group: "Settings", label: "Exodus injection", href: "/settings/injections-exodus", icon: Globe2 },
  { group: "Settings", label: "OAuth pull", href: "/settings/oauth", icon: Globe2 },
  { group: "Settings", label: "Notifications", href: "/settings/notifications", icon: Bell },
  { group: "Settings", label: "Site campaigns", href: "/settings/campaigns", icon: Globe2 },
  { group: "Admin", label: "Admin console", href: "/admin", icon: ShieldCheck },
  { group: "Admin", label: "Landing page", href: "/admin/site", icon: Rocket },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => `${i.label} ${i.group}`.toLowerCase().includes(q));
  }, [query]);

  function go(href?: string) {
    const target = href ?? filtered[active]?.href;
    if (!target) return;
    setOpen(false);
    router.push(target);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-9 w-full items-center gap-2.5 rounded-[9px] border border-border bg-[#0B100D] px-3 text-left text-[12px] text-faint transition-colors hover:border-[#2B3B33] hover:text-muted"
        aria-label="Search pages and actions (Ctrl+K)"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="truncate">Search pages and actions…</span>
        <kbd className="ml-auto hidden shrink-0 rounded border border-border px-1.5 py-0.5 font-sans text-[9.5px] text-muted sm:block">
          Ctrl K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent hideClose className="max-w-[540px] overflow-hidden p-0">
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <Search className="size-4 text-faint" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, filtered.length - 1));
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                }
                if (e.key === "Enter") {
                  e.preventDefault();
                  go();
                }
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Search pages and actions…"
              className="h-12 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint"
            />
            <kbd className="rounded border border-border px-1.5 py-0.5 text-[9px] text-faint">ESC</kbd>
          </div>
          <div className="max-h-[340px] overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="px-3 py-10 text-center text-[12px] text-muted">
                No pages match “{query}”.
              </div>
            ) : (
              filtered.map((item, i) => (
                <button
                  key={item.href}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item.href)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    active === i ? "bg-hover text-ink" : "text-muted",
                  )}
                >
                  <item.icon className={cn("size-4", active === i && "text-emerald")} />
                  <span className="text-[12.5px] font-medium">{item.label}</span>
                  <span className="ml-auto text-[9.5px] uppercase tracking-wider text-faint">
                    {item.group}
                  </span>
                  {active === i ? <ArrowRight className="size-3.5 text-emerald" /> : null}
                </button>
              ))
            )}
          </div>
          <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[10px] text-faint">
            <span>↑ ↓ navigate</span>
            <span>↵ open</span>
            <span className="ml-auto">Ctrl+K anytime</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

