import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Wallet } from "lucide-react";

export const metadata = { title: "Exodus Injection" };
export const dynamic = "force-dynamic";

export default async function ExodusInjectionPage() {
  const user = await requireUser();
  const flag = await db.featureFlag.findUnique({
    where: { ownerId_key: { ownerId: user.id, key: "exodus_injection" } },
  });

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-5">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">Exodus Injection</h1>
        <p className="mt-1.5 text-[11.5px] text-muted">
          Reads the unlocked Exodus vault while the wallet is open.
        </p>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald/10 text-emerald">
            <Wallet className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold">Exodus vault reader</h2>
              <Badge variant={flag?.enabled ? "emerald" : "outline"}>
                {flag?.enabled ? "enabled" : "disabled"}
              </Badge>
            </div>
            <p className="mt-0.5 text-[10.5px] text-muted">
              %APPDATA%\Exodus\exodus.wallet · relies on the logged-in, unlocked app.
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 border-t border-border pt-4 text-[10px] leading-5 text-muted">
          <li>· Detects the running Exodus process and reads the memory-mapped vault.</li>
          <li>· Recovers wallet labels, addresses and, if unlocked, the mnemonic seed.</li>
          <li>· Posts one wallet log entry per detected account.</li>
        </ul>
        <Button asChild variant="secondary" size="sm" className="mt-4">
          <Link href="/settings/features">Configure in General Features</Link>
        </Button>
      </Card>
    </div>
  );
}
