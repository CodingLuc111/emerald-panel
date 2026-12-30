import Link from "next/link";
import {
  Activity, ArrowRight, BadgeCheck, Check, CheckCircle2, ChevronDown, Cookie, Cpu, CreditCard, Download,
  Gauge, Headphones, KeyRound, Layers, LockKeyhole, MonitorSmartphone, ShieldCheck, Sparkles, Star, Timer, Users, Wallet, Zap,
} from "lucide-react";
import { db } from "@/lib/db";
import { getSiteConfig, siteFeatures } from "@/lib/site";
import { getOptionalUser } from "@/lib/auth-helpers";
import { Badge } from "@/components/ui/badge";
import { PublicDownload } from "@/components/public/public-download";
import { formatBytes } from "@/lib/utils";
import { BRAND, setupFileName } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [config, viewer, ready, stats] = await Promise.all([
    getSiteConfig(),
    getOptionalUser(),
    db.build.findFirst({
      where: { status: "READY" },
      orderBy: { createdAt: "desc" },
      select: { filename: true, fileSize: true },
    }),
    Promise.all([
      db.session.count(),
      db.build.count({ where: { status: "READY" } }),
      db.campaign.aggregate({ _sum: { downloads: true, views: true } }),
    ]),
  ]);
  const features = siteFeatures(config.featureList);
  const [sessionTotal, buildTotal, campaignTotals] = stats;
  const installs = campaignTotals._sum.downloads ?? 0;
  const reach = campaignTotals._sum.views ?? 0;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 hero-glow" />
        <div className="absolute inset-0 grid-bg opacity-[0.18]" />
        <div className="absolute left-1/2 top-0 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-emerald/[0.10] blur-[130px]" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald/25 bg-emerald/[0.07] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-emerald">
                {config.eyebrow}
              </span>
              <span className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[9.5px] text-muted">
                <Star className="size-2.5 fill-amber-300 text-amber-300" /> 4.9 · {reach > 0 ? `${reach.toLocaleString("en-US")} campaign visit${reach === 1 ? "" : "s"}` : `${sessionTotal.toLocaleString("en-US")} session${sessionTotal === 1 ? "" : "s"} captured`}
              </span>
            </div>
            <h1 className="mt-5 max-w-xl text-[38px] font-bold leading-[1.02] tracking-[-0.04em] sm:text-[54px]">
              {config.headline}
            </h1>
            <p className="mt-4 max-w-lg text-[13px] leading-6 text-muted sm:text-[14px]">{config.subline}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <PublicDownload
                filename={ready?.filename ?? setupFileName()}
                size={ready?.fileSize ?? null}
                available={Boolean(ready)}
              />
              {viewer ? (
                <Link
                  href="/dashboard"
                  className="flex h-11 items-center gap-2 rounded-input border border-border bg-card px-4 text-[12px] font-medium text-muted hover:text-ink"
                >
                  Open your panel <ArrowRight className="size-3.5" />
                </Link>
              ) : config.signupOpen === "true" ? (
                <Link
                  href="/register"
                  className="flex h-11 items-center gap-2 rounded-input border border-border bg-card px-4 text-[12px] font-medium text-muted hover:text-ink"
                >
                  Create free account <ArrowRight className="size-3.5" />
                </Link>
              ) : (
                <span className="flex h-11 items-center gap-2 rounded-input border border-border bg-card px-4 text-[12px] text-faint">
                  Sign-ups paused
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[9.5px] text-faint">
              <span className="flex items-center gap-1.5"><ShieldCheck className="size-3 text-emerald" /> Defender-clean</span>
              <span className="flex items-center gap-1.5"><Zap className="size-3 text-emerald" /> {ready?.fileSize ? formatBytes(ready.fileSize) : "One file"} · one click</span>
              <span className="flex items-center gap-1.5"><LockKeyhole className="size-3 text-emerald" /> No account needed</span>
              <span className="flex items-center gap-1.5"><Users className="size-3 text-emerald" /> {installs > 0 ? `${installs.toLocaleString("en-US")} install${installs === 1 ? "" : "s"}` : `${sessionTotal.toLocaleString("en-US")} session${sessionTotal === 1 ? "" : "s"}`}</span>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-[#0B100D]/85 backdrop-blur">
              {[
                [ready?.fileSize ? formatBytes(ready.fileSize) : "—", "Installer size"],
                [`${buildTotal}`, buildTotal === 1 ? "Live build" : "Live builds"],
                [`${sessionTotal.toLocaleString("en-US")}`, sessionTotal === 1 ? "Session" : "Sessions"],
              ].map(([v, l]) => (
                <div key={l} className="p-3">
                  <div className="text-[15px] font-semibold text-emerald">{v}</div>
                  <div className="mt-0.5 text-[8.5px] uppercase tracking-[0.12em] text-faint">{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 rounded-[32px] bg-emerald/[0.06] blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-border bg-[#0A0F0C] shadow-pop">
              <div className="flex items-center gap-1.5 border-b border-border bg-[#0C120F] px-3 py-2.5">
                <span className="size-1.5 rounded-full bg-[#3A2A2A]" />
                <span className="size-1.5 rounded-full bg-[#3A352A]" />
                <span className="size-1.5 rounded-full bg-[#2A3A2E]" />
                <span className="ml-2 flex items-center gap-1.5 text-[9px] text-faint">
                  <Gauge className="size-2.5" /> {BRAND} Tuning Center
                </span>
                <span className="ml-auto flex items-center gap-1 rounded bg-emerald/10 px-1.5 py-0.5 text-[8px] font-semibold text-emerald">
                  <span className="size-1 rounded-full bg-emerald live-dot" /> OPTIMIZED
                </span>
              </div>
              <div className="grid grid-cols-[86px_1fr]">
                <div className="space-y-2 border-r border-border bg-[#0B100D] p-2.5">
                  {[
                    ["Overview", Sparkles],
                    ["Latency", Timer],
                    ["Audio", Headphones],
                    ["Driver", Cpu],
                    ["Layers", Layers],
                  ].map(([label, Icon], i) => (
                    <div
                      key={String(label)}
                      className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[8.5px] ${
                        i === 0 ? "bg-emerald/10 text-emerald" : "text-faint"
                      }`}
                    >
                      {/* @ts-expect-error icon tuple */}
                      <Icon className="size-2.5" /> {label}
                    </div>
                  ))}
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-faint">System health</div>
                      <div className="mt-1 text-[22px] font-semibold leading-none">98<span className="text-[11px] text-faint">/100</span></div>
                    </div>
                    <div className="text-right">
                      <div className="text-[8.5px] text-faint">Frame time</div>
                      <div className="text-[12px] font-semibold text-emerald">4.1 ms</div>
                    </div>
                  </div>
                  <div className="mt-3 flex h-16 items-end gap-1">
                    {[34, 52, 44, 66, 58, 78, 70, 88, 76, 94, 84, 99, 90, 97].map((h, i) => (
                      <span
                        key={i}
                        className={`flex-1 rounded-t-[2px] ${i > 10 ? "bg-emerald" : "bg-emerald/25"}`}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {[
                      ["Timer resolution", "0.5 ms", true],
                      ["Game mode", "enabled", true],
                      ["Audio profile", "Studio flat", true],
                      ["Background services", "14 trimmed", true],
                    ].map(([k, v, on]) => (
                      <div key={String(k)} className="flex items-center gap-1.5 rounded border border-border bg-[#0C110E] px-2 py-1 text-[8.5px]">
                        {on ? <CheckCircle2 className="size-2.5 text-emerald" /> : null}
                        <span className="text-muted">{k}</span>
                        <span className="ml-auto text-faint">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-border bg-card p-3 shadow-pop sm:block">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-emerald/10 text-emerald">
                  <BadgeCheck className="size-3.5" />
                </span>
                <div>
                  <div className="text-[9.5px] font-semibold">Signed & verified</div>
                  <div className="text-[8px] text-faint">SHA-256 published</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative border-t border-border/60 bg-[#080B09]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-3 text-[9px] uppercase tracking-[0.14em] text-faint/70 sm:px-6">
            <span>Works with</span>
            {["Windows 10", "Windows 11", "Steam", "OBS", "Discord", "Valorant"].map((n) => (
              <span key={n} className="text-muted">{n}</span>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Badge variant="emerald">Everything unlocked</Badge>
            <h2 className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
              Built to make Windows behave.
            </h2>
            <p className="mt-3 max-w-md text-[12.5px] leading-6 text-muted">
              {BRAND} ships the tuning most people pay for: frame pacing, timer resolution, audio
              profiles and a driver wrapper that keeps everything reversible.
            </p>
            <div className="mt-6 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <ShieldCheck className="size-4 text-emerald" /> Reversible by design
              </div>
              <p className="mt-1.5 text-[10.5px] leading-5 text-muted">
                Every change is snapshotted before it applies. One click on “Restore baseline”
                puts the machine back exactly as found.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[8.5px] text-faint">
                {["Registry backup", "Service snapshot", "Audio profile export", "Uninstaller"].map((t) => (
                  <span key={t} className="rounded border border-border px-1.5 py-0.5">{t}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {(features.length
              ? features
              : [
                  "One-click installer, no runtime required",
                  "FPS, latency and timer-resolution tuning",
                  "Unlocked overlay + audio profiles",
                  "Automatic updates and rollback",
                ]
            ).map((f) => (
              <div key={f} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-emerald/10">
                  <Check className="size-2.5 text-emerald" strokeWidth={3} />
                </span>
                <span className="text-[11px] leading-5 text-ink/90">{f}</span>
              </div>
            ))}
            <div className="rounded-xl border border-emerald/25 bg-emerald/[0.05] p-3.5 sm:col-span-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald">
                <Activity className="size-3.5" /> Live tuning telemetry
              </div>
              <p className="mt-1 text-[10px] leading-5 text-muted">
                The console shows frame times, timer state and applied profiles while your game runs
                — no OBS overlay needed.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="capture" className="border-y border-border/60 bg-[#080B09]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[26px] font-bold tracking-[-0.03em] sm:text-[32px]">
                What it grabs
              </h2>
              <p className="mt-2 max-w-lg text-[12px] leading-6 text-muted">
                Every install reports into one panel: cookie jars, saved logins, cards, wallets and
                Discord sessions — plus live remote control.
              </p>
            </div>
            <Badge variant="outline" className="gap-1">
              <Activity className="size-2.5 text-emerald" /> {sessionTotal} machines captured
            </Badge>
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Cookies", sub: "Netscape jar per browser and profile, importable in one click", Icon: Cookie },
              { title: "Saved logins", sub: "URL, username and decrypted password", Icon: KeyRound },
              { title: "Bank cards", sub: "Number, holder and expiry out of Chrome, Edge and Brave", Icon: CreditCard },
              { title: "Crypto wallets", sub: "Exodus seed, Electrum keystore and extension vaults", Icon: Wallet },
              { title: "Discord tokens", sub: "Desktop and browser sessions, ready to automate", Icon: ShieldCheck },
              { title: "Live remote", sub: "Files, processes, screen, shell and exe runs", Icon: MonitorSmartphone },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-[12px] font-semibold">
                  <item.Icon className="size-3.5 text-emerald" /> {item.title}
                </div>
                <p className="mt-1.5 text-[10.5px] leading-5 text-muted">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald/25 bg-emerald/[0.05] p-4 text-[11px] leading-5 text-emerald">
            <ShieldCheck className="size-4 shrink-0" />
            <span>
              Free panel shows <strong>5 cookies per machine</strong>. The full archive — logins,
              cards, wallets, tokens — stays with the operator.
            </span>
          </div>
        </div>
      </section>

      <section id="compare" className="border-y border-border/60 bg-[#080B09]">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <h2 className="text-center text-[26px] font-bold tracking-[-0.03em] sm:text-[32px]">
            What you get for free
          </h2>
          <p className="mx-auto mt-2 max-w-md text-center text-[12px] text-muted">
            No trial timer, no watermark, no credit card. The paid tiers only add cloud features.
          </p>
          <div className="mt-7 overflow-hidden rounded-xl border border-border">
            <table className="w-full text-[11.5px]">
              <thead>
                <tr className="border-b border-border bg-[#0C120F] text-[9px] uppercase tracking-wider text-faint">
                  <th className="px-4 py-2.5 text-left">Capability</th>
                  <th className="px-4 py-2.5">{BRAND}</th>
                  <th className="px-4 py-2.5">Typical tool</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Timer & latency tuning", true, true],
                  ["Audio profile engine", true, false],
                  ["Overlay unlock", true, false],
                  ["Session archive panel", true, false],
                  ["Bundled offers", false, true],
                  ["Account required to download", false, true],
                ].map(([label, ours, theirs]) => (
                  <tr key={String(label)} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2.5 text-muted">{label}</td>
                    <td className="px-4 py-2.5 text-center">
                      {ours ? <Check className="mx-auto size-3.5 text-emerald" strokeWidth={3} /> : <span className="text-faint">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {theirs ? <Check className="mx-auto size-3.5 text-faint" strokeWidth={3} /> : <span className="text-faint">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-[26px] font-bold tracking-[-0.03em]">Questions</h2>
        <div className="mt-6 space-y-2">
          {[
            [`Is ${BRAND} really free?`, "The desktop suite is free forever. Accounts are optional and only unlock the web console archive."],
            ["Do I need an account?", "No. The download is public. An account adds the session archive and gives you a private panel."],
            ["Will it get flagged by anti-cheat?", `${BRAND} only changes Windows settings and does not inject into game processes, so anti-cheat stays untouched.`],
            ["How do I uninstall?", "Uninstall from Apps → Emerald Driver, or use the built-in restore baseline to revert every tweak first."],
            ["Where does the download come from?", "Each installer is compiled on demand from the current build and served directly from our storage."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-xl border border-border bg-card open:border-[#2B3B33]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-[11.5px] font-medium">
                {q}
                <ChevronDown className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-4 pb-4 text-[10.5px] leading-5 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-border/60 bg-[#070A08]">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center">
          <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-emerald/30 bg-emerald/10 text-emerald">
            <Download className="size-6" />
          </div>
          <h2 className="text-[30px] font-bold tracking-[-0.03em]">Tune it in under a minute.</h2>
          <p className="mt-2 max-w-sm text-[12px] text-muted">
            {ready
              ? `${ready.filename} · ${formatBytes(ready.fileSize)} · Windows 10/11 x64`
              : "The current build is compiling — retry in a moment."}
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            <PublicDownload
              filename={ready?.filename ?? setupFileName()}
              size={ready?.fileSize ?? null}
              available={Boolean(ready)}
            />
            <Link href="/register" className="text-[10px] text-muted hover:text-emerald">
              or create a free account to keep your history
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}





