import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { db } from "@/lib/db";
import { Activity, ArrowUpRight, Globe2, LockKeyhole, ShieldCheck, Zap } from "lucide-react";

export const dynamic = "force-dynamic";

/** Split-screen auth shell. The left side mirrors the real fleet instead of a static mock. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const [users, sessions, online, recent] = await Promise.all([
    db.user.count(),
    db.session.count(),
    db.session.count({ where: { online: true, lastSeen: { gte: new Date(Date.now() - 120000) } } }),
    db.session.findMany({
      orderBy: { lastSeen: "desc" },
      take: 2,
      select: { hostname: true, user: true, geo: true },
    }),
  ]);

  return (
    <div className="relative grid min-h-screen grid-cols-1 lg:grid-cols-[1.08fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-border bg-[#070A08] p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 grid-bg opacity-25" />
        <div className="absolute -left-24 top-1/4 size-[520px] rounded-full bg-emerald/[0.09] blur-[110px]" />
        <div className="absolute -right-20 bottom-10 size-[380px] rounded-full bg-emerald/[0.05] blur-[100px]" />

        <div className="relative flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full border border-emerald/35 bg-emerald/10">
              <span className="block size-3 rotate-45 rounded-[2px] bg-emerald" />
            </span>
            <span>
              <span className="block text-[14px] font-bold tracking-tight">{BRAND.toLowerCase()}</span>
              <span className="block text-[8px] font-semibold uppercase tracking-[0.18em] text-faint">
                Control panel
              </span>
            </span>
          </Link>
          <span className="flex items-center gap-1.5 rounded-full border border-emerald/20 bg-emerald/[0.05] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-emerald">
            <span className="size-1.5 rounded-full bg-emerald live-dot" /> {online} live
          </span>
        </div>

        <div className="relative max-w-md py-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-[#0C120F] px-3 py-1.5 text-[9.5px] font-medium text-muted">
            <ShieldCheck className="size-3 text-emerald" />
            {users} operator{users === 1 ? "" : "s"}
            <span className="h-3 w-px bg-border" />
            <span className="text-emerald">v1.5.7</span>
          </div>
          <h1 className="text-[44px] font-bold leading-[1.03] tracking-[-0.04em]">
            Every session.
            <br />
            <span className="text-emerald">Every machine.</span>
            <br />
            One console.
          </h1>
          <p className="mt-5 max-w-sm text-[13px] leading-6 text-muted">
            Build the stub, launch the campaign, watch hits land — then take over the desktop
            live. Built for operators who want signal, not noise.
          </p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-[#0B100D] shadow-pop">
            <div className="flex items-center gap-2 border-b border-border bg-[#0D1210] px-3.5 py-2.5">
              <span className="size-1.5 rounded-full bg-[#3A2A2A]" />
              <span className="size-1.5 rounded-full bg-[#3A352A]" />
              <span className="size-1.5 rounded-full bg-[#2A3A2E]" />
              <span className="ml-2 flex items-center gap-1.5 text-[9px] text-faint">
                <LockKeyhole className="size-2.5" /> panel/dashboard
              </span>
              <span className="ml-auto flex items-center gap-1 text-[8.5px] text-emerald">
                <span className="size-1 rounded-full bg-emerald" /> live
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[9px] uppercase tracking-[0.12em] text-faint">Session volume</div>
                  <div className="mt-1 text-[21px] font-semibold">
                    {sessions.toLocaleString("en-US")}
                  </div>
                </div>
                <span className="rounded-md border border-emerald/20 bg-emerald/[0.06] px-2 py-1 text-[9px] text-emerald">
                  {online} online
                </span>
              </div>
              <div className="mt-4 flex h-24 items-end gap-1.5">
                {[28, 44, 36, 58, 48, 72, 62, 86, 68, 94, 80, 100, 88, 96].map((h, i) => (
                  <span
                    key={i}
                    className={i > 10 ? "flex-1 rounded-t-sm bg-emerald" : "flex-1 rounded-t-sm bg-emerald/20"}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(recent.length ? recent : [{ hostname: "no sessions yet", user: "—", geo: null }]).map(
                  (row) => (
                    <div
                      key={row.hostname}
                      className="rounded-lg border border-border bg-[#0C110E] p-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="size-1 rounded-full bg-emerald" />
                        <span className="truncate text-[9px] font-semibold">{row.hostname}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[8px] text-faint">
                        {row.user}
                        {row.geo ? ` · ${row.geo}` : ""}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-5 text-[9.5px] text-faint">
            <span className="flex items-center gap-1.5"><Zap className="size-3 text-emerald" /> 30 s command timeout</span>
            <span className="flex items-center gap-1.5"><Globe2 className="size-3 text-emerald" /> IP logged</span>
            <span className="flex items-center gap-1.5"><Activity className="size-3 text-emerald" /> live socket</span>
          </div>
        </div>

        <div className="relative flex items-center justify-between text-[9.5px] text-faint">
          <span>© 2026 Emerald Labs</span>
          <span className="flex items-center gap-3">
            <span>Privacy</span>
            <span>Status</span>
            <span className="flex items-center gap-1">Docs <ArrowUpRight className="size-2.5" /></span>
          </span>
        </div>
      </div>

      <div className="relative flex items-center justify-center px-5 py-12">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald/30 to-transparent lg:hidden" />
        <div className="absolute right-5 top-5 lg:hidden">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald/20 bg-emerald/[0.05] px-2.5 py-1 text-[9px] text-emerald">
            <span className="size-1.5 rounded-full bg-emerald live-dot" /> live
          </span>
        </div>
        <div className="w-full max-w-[380px]">{children}</div>
      </div>
    </div>
  );
}
