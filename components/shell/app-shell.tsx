"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Cookie,
  Globe2,
  Hammer,
  Headphones,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  Rocket,
  ScrollText,
  Settings2,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Workflow,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, initials } from "@/lib/utils";
import { CommandPalette } from "@/components/shell/command-palette";
import { logoutAction } from "@/app/(auth)/actions";
import { BRAND } from "@/lib/brand";

type NavItem = { label: string; href: string; icon: typeof Share2 };

const groups: NavItem[][] = [
  [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Socials", href: "/socials", icon: Share2 },
    { label: "Account", href: "/accounts", icon: Users },
  ],
  [
    { label: "General Features", href: "/settings/features", icon: SlidersHorizontal },
    { label: "Discord Worm", href: "/settings/discord", icon: Workflow },
    { label: "Discord Injection", href: "/settings/injections", icon: Workflow },
    { label: "Exodus Injection", href: "/settings/injections-exodus", icon: Workflow },
    { label: "OAuth Pull + Server Boost", href: "/settings/oauth", icon: Globe2 },
    { label: "Notification", href: "/settings/notifications", icon: Settings2 },
    { label: "Site Campaigns", href: "/settings/campaigns", icon: Cookie },
  ],
  [
    { label: "Build", href: "/build", icon: Hammer },
    { label: "Logs", href: "/logs", icon: ScrollText },
    { label: "Remote", href: "/remote", icon: MonitorSmartphone },
    { label: "Chat / Support", href: "/support", icon: Headphones },
  ],
];

function RailLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const link = (
    <Link
      href={item.href}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative grid size-9 place-items-center rounded-[9px] transition-colors",
        active ? "bg-emerald/[0.1] text-emerald" : "text-[#7E9087] hover:bg-white/[0.045] hover:text-ink",
      )}
    >
      {active ? <span className="absolute -left-[11px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-emerald" /> : null}
      <item.icon className="size-[17px]" strokeWidth={active ? 2.1 : 1.7} />
    </Link>
  );
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}


function MobileTab({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-2.5 text-[9.5px] font-medium",
        active ? "text-emerald" : "text-[#7E9087]",
      )}
    >
      <item.icon className="size-[18px]" strokeWidth={active ? 2.1 : 1.7} />
      {item.label}
    </Link>
  );
}

export function AppShell({
  user,
  isAdmin,
  children,
}: {
  user: { username: string; email: string; plan: string };
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const expanded = pinned || hovered;

  useEffect(() => {
    if (localStorage.getItem("emerald.rail") === "expanded") setPinned(true);
  }, []);

  function toggle() {
    setPinned((prev) => {
      localStorage.setItem("emerald.rail", prev ? "collapsed" : "expanded");
      return !prev;
    });
  }

  return (
    <div className="min-h-screen">
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="fixed inset-y-0 left-0 z-40 hidden w-[60px] flex-col items-center border-r border-border bg-[#080B09] md:flex"
      >
        <div className="flex h-[62px] w-full shrink-0 items-center justify-center border-b border-border/60">
          <Link href="/dashboard" aria-label={BRAND} className="grid size-9 place-items-center rounded-full border border-emerald/30 bg-emerald/10">
            <span className="block size-2.5 rotate-45 rounded-[2px] bg-emerald" />
          </Link>
        </div>

        <nav className="scrollbar-thin flex flex-1 flex-col items-center gap-1 overflow-y-auto py-3">
          {groups.map((group, gi) => (
            <div key={gi} className={cn("flex flex-col items-center gap-1", gi > 0 && "pt-2")}>
              {gi > 0 ? <span className="mb-1 h-px w-6 bg-border/80" /> : null}
              {group.map((item) => <RailLink key={item.href} item={item} />)}
            </div>
          ))}
          {isAdmin ? (
            <>
              <span className="my-1 h-px w-6 bg-border/80" />
              <RailLink item={{ label: "Admin", href: "/admin", icon: ShieldCheck }} />
              <RailLink item={{ label: "Landing page", href: "/admin/site", icon: Rocket }} />
            </>
          ) : null}
        </nav>

        <button onClick={toggle} aria-label="Expand navigation" className="mb-2 grid size-8 place-items-center rounded-lg text-faint transition-colors hover:bg-hover hover:text-ink">
          {pinned ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
      </aside>

      {expanded ? (
        <aside className="fixed inset-y-0 left-[60px] z-30 hidden w-[190px] overflow-y-auto border-r border-border bg-[#080B09] pt-[68px] md:block">
          {groups.map((group, gi) => (
            <div key={gi} className="px-2 pb-2">
              {group.map((item) => (
                <Link key={item.href} href={item.href} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px] text-muted hover:bg-hover hover:text-ink">
                  <item.icon className="size-3.5" /> {item.label}
                </Link>
              ))}
              <span className="mt-2 block h-px bg-border/60" />
            </div>
          ))}
          {isAdmin ? (
            <div className="px-2 pb-2">
              <Link href="/admin" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px] text-muted hover:bg-hover hover:text-ink">
                <ShieldCheck className="size-3.5" /> Admin
              </Link>
              <Link href="/admin/site" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px] text-muted hover:bg-hover hover:text-ink">
                <Rocket className="size-3.5" /> Landing page
              </Link>
            </div>
          ) : null}
        </aside>
      ) : null}

      <div className={cn("flex min-h-screen flex-col transition-[margin] duration-200", expanded ? "md:ml-[250px]" : "md:ml-[60px]")}>
        <header className="sticky top-0 z-20 flex h-[62px] shrink-0 items-center gap-4 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex w-full max-w-[560px] items-center">
            <CommandPalette />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2.5">
            <Link href="/settings/account" className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-[8px] bg-emerald text-[11px] font-bold text-[#04120C]">
                {initials(user.username)}
              </span>
              <span className="hidden text-[12.5px] font-medium text-ink sm:block">{user.username}</span>
            </Link>
            <form action={logoutAction}>
              <button type="submit" aria-label="Log out" className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-ink">
                <LogOut className="size-[17px]" />
              </button>
            </form>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden px-4 pb-24 pt-5 sm:px-6 md:pb-5 lg:px-7">{children}</main>
        <footer className="border-t border-border/60 px-4 py-3 text-[9px] text-faint sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-emerald" /> All systems operational</span>
            <span className="flex items-center gap-3"><KeyRound className="size-2.5" /> Ctrl+K palette <span>{BRAND} v1.5.7</span></span>
          </div>
        </footer>
      </div>

        <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-border bg-[#080B09]/95 backdrop-blur md:hidden">
          {groups[0].concat(groups[2].slice(0, 2)).slice(0, 3).map((item) => (
            <MobileTab key={item.href} item={item} />
          ))}
          <MobileTab item={{ label: "Logs", href: "/logs", icon: ScrollText }} />
          <MobileTab item={{ label: "Remote", href: "/remote", icon: MonitorSmartphone }} />
          <MobileTab item={{ label: isAdmin ? "Admin" : "Account", href: isAdmin ? "/admin" : "/settings/account", icon: isAdmin ? ShieldCheck : Settings2 }} />
        </nav>
    </div>
  );
}

