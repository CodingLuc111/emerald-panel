import Link from "next/link";
import { requireUser } from "@/lib/auth-helpers";
import { AppShell } from "@/components/shell/app-shell";
import { isMasked } from "@/lib/visibility";
import { EyeOff, Sparkles } from "lucide-react";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const masked = isMasked(user);
  return (
    <AppShell
      user={{ username: user.username, email: user.email, plan: user.plan }}
      isAdmin={user.role === "ADMIN"}
    >
      {masked ? (
        <div className="mx-auto mb-4 flex max-w-[1500px] flex-wrap items-center gap-2 rounded-lg border border-emerald/20 bg-emerald/[0.055] px-3 py-2 text-[10px] text-emerald">
          <EyeOff className="size-3" />
          <span>
            <strong>Free account:</strong> you see the five newest cookies per session. Passwords,
            wallets, cards and Discord tokens stay with the operator.
          </span>
          <Link
            href="/settings/account"
            className="ml-auto flex items-center gap-1 rounded-full border border-emerald/30 px-2 py-0.5 text-[9px] font-semibold hover:bg-emerald/10"
          >
            <Sparkles className="size-2.5" /> Upgrade
          </Link>
        </div>
      ) : null}
      {children}
    </AppShell>
  );
}
