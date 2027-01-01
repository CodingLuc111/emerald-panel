import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Code2, ShieldCheck, Zap } from "lucide-react";
import { auth } from "@/auth";
import { BRAND, IMPRINT } from "@/lib/brand";
import { SaleBadge } from "@/components/public/sale-badge";
import { PromoPlayer } from "@/components/public/promo-player";
import { getSiteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Emerald Driver — free Windows optimizer",
  description:
    "Free Windows driver and optimizer with audio profiles, latency tuning and unlocked overlays. One installer, no account required.",
};

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const config = await getSiteConfig();
  const telegram = (config.telegramUrl ?? "").trim();
  return (
    <div className="flex min-h-screen flex-col">
      <SaleBadge telegram={telegram} />
      <PromoPlayer />
      <header className="sticky top-0 z-40 border-b border-border/70 bg-[#070A08]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full border border-white/10 bg-white/10">
              <span className="size-2.5 rotate-45 rounded-[1px] bg-white" />
            </span>
            <span className="leading-none">
              <span className="block text-[13px] font-bold tracking-tight">{BRAND.toLowerCase()}</span>
              <span className="block text-[8px] font-semibold uppercase tracking-[0.18em] text-faint">
                driver suite
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-[11.5px] text-muted md:flex">
            <Link href="/#features" className="hover:text-ink">Features</Link>
            <Link href="/#compare" className="hover:text-ink">Compare</Link>
            <Link href="/pricing" className="hover:text-ink">Preise</Link>
            <Link href="/#faq" className="hover:text-ink">FAQ</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-ink sm:flex">
              <ShieldCheck className="size-2.5" /> Scanned build
            </span>
            {session?.user?.id ? (
              <Link
                href="/dashboard"
                className="flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[11.5px] font-semibold text-[#04120C]"
              >
                Open panel <ArrowUpRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden h-8 items-center rounded-lg px-2.5 text-[11.5px] text-muted hover:text-ink sm:flex">
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[11.5px] font-semibold text-[#04120C] transition-colors hover:bg-white"
                >
                  Get access <Zap className="size-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border/70 bg-[#070A08]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-full border border-white/10 bg-white/10">
                  <span className="size-2 rotate-45 rounded-[1px] bg-white" />
                </span>
                <span className="text-[12px] font-semibold">{BRAND} driver suite</span>
              </div>
              <p className="mt-2 text-[10.5px] leading-5 text-faint">
                A Windows tuning suite built by operators, for operators. Free tier, no bundled
                offers, no account gate on the download.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-10 gap-y-2 text-[10.5px] text-muted sm:grid-cols-3">
              <Link href="/#features" className="hover:text-ink">Features</Link>
              <Link href="/register" className="hover:text-ink">Create account</Link>
              <Link href="/login" className="hover:text-ink">Sign in</Link>
              <Link href="/pricing" className="hover:text-ink">Preise</Link>
            <Link href="/#faq" className="hover:text-ink">FAQ</Link>
              <span className="flex items-center gap-1">Status <span className="size-1.5 rounded-full bg-white" /></span>
              <span className="flex items-center gap-1"><Code2 className="size-3" /> Source</span>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4 text-[9px] text-faint">
            <span>© {new Date().getFullYear()} {IMPRINT}. Not affiliated with any vendor named above.</span>
            <span className="flex items-center gap-3">
              <span>Privacy</span><span>Terms</span><span>DMCA</span><span>v1.6.0</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}


