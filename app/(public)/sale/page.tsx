import Link from "next/link";
import { ArrowLeft, Check, Heart, Send, ShieldCheck, Wallet, Zap } from "lucide-react";
import { BRAND, IMPRINT } from "@/lib/brand";
import { db } from "@/lib/db";
import { getSiteConfig } from "@/lib/site";
import { formatBytes, timeAgo } from "@/lib/utils";
import { SaleForm } from "@/components/public/sale-form";

export const metadata = { title: `Buy ${BRAND}` };
export const dynamic = "force-dynamic";

/** /sale — the "project for sale" page the floating FOR SALE badge points to. */
export default async function SalePage() {
  const [config, publicBuild, counts] = await Promise.all([
    getSiteConfig(),
    db.build.findFirst({ where: { status: "READY" }, orderBy: { createdAt: "desc" }, select: { fileSize: true, createdAt: true } }),
    Promise.all([
      db.user.count(),
      db.session.count(),
      db.logEntry.count(),
      db.build.count({ where: { status: "READY" } }),
      db.campaign.count(),
    ]),
  ]);
  const telegram = (config.telegramUrl ?? "").trim();
  const [users, sessions, logs, builds, campaigns] = counts;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-[11.5px] text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Back to {BRAND}
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Heart className="size-3" /> Project for sale
          </div>
          <h1 className="mt-4 text-[38px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[50px]">
            This whole panel
            <br />
            <span className="text-[#8d8d8d]">can be yours.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[13.5px] leading-6 text-muted">
            Domain, source code, database and the complete stealer + remote stack. Built for operators
            who want their own{" "}
            <span className="text-ink">{BRAND}</span> — ready to run, no setup needed.{" "}
            <span className="text-ink">Open to offers</span>, the owner replies on Telegram.
          </p>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {[
              ["Cookie- & Login-Stealer", "Chrome, Edge, Brave, Firefox, Opera, Vivaldi"],
              ["Remote-Control", "Screen, Shell, Dateien, Prozesse, Power Tools"],
              ["Volles Panel", `${logs.toLocaleString("en-US")} Captures · ${builds} Builds · ${campaigns} Kampagnen`],
              ["Discord-Automation", "Auto-Join, Boost, Promo, Injection"],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-[12px] border border-border bg-[#0A0A0A] p-4">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                  <Check className="size-3.5 text-ink" /> {title}
                </div>
                <div className="mt-1.5 text-[11px] leading-5 text-muted">{sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["User", users.toLocaleString("en-US")],
              ["Sessions", sessions.toLocaleString("en-US")],
              ["Einträge", logs.toLocaleString("en-US")],
              ["Installer", publicBuild?.fileSize ? formatBytes(publicBuild.fileSize) : "—"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[10px] border border-border bg-[#0A0A0A] px-4 py-3">
                <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-faint">{label}</div>
                <div className="mt-2 truncate font-mono text-[20px] font-semibold tabular-nums">{value}</div>
              </div>
            ))}
          </div>
          {publicBuild ? (
            <p className="mt-2 font-mono text-[9.5px] text-faint">
              Letzter Build {timeAgo(publicBuild.createdAt)} · Domain {IMPRINT}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-[14px] border border-border bg-[#0A0A0A] p-5">
            <h2 className="text-[15px] font-semibold">Direkt schreiben</h2>
            <p className="mt-1 text-[11.5px] leading-5 text-muted">
              Der schnellste Weg: schreib mir auf Telegram, dann reden wir über den Preis.
            </p>
            {telegram ? (
              <a
                href={telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[9px] bg-[#26A5E4] text-[14px] font-bold text-white transition-colors hover:bg-[#3bb6f0]"
              >
                <Send className="size-4" /> Write me on Telegram
              </a>
            ) : null}
            <form action="/sale" className="mt-4 hidden" />
            <SaleForm />
          </div>

          <div className="rounded-[14px] border border-border bg-[#0A0A0A] p-5">
            <div className="flex items-center gap-2 text-[12px] font-semibold">
              <ShieldCheck className="size-3.5" /> Was du bekommst
            </div>
            <ul className="mt-3 space-y-1.5 text-[11px] leading-5 text-muted">
              <li>· kompletten Quellcode (Next.js + Go-Client)</li>
              <li>· Domain + Datenbank + Builds</li>
              <li>· Admin-Panel, Checker, Discord-Tools</li>
              <li>· Support beim Umzug</li>
            </ul>
            <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-[10.5px] text-faint">
              <Wallet className="size-3.5" /> Preis: Open to offers
              <span className="ml-auto flex items-center gap-1"><Zap className="size-3" /> heute verfügbar</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
