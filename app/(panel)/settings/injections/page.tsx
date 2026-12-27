import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Workflow } from "lucide-react";

export const metadata = { title: "Discord Injection" };
export const dynamic = "force-dynamic";

export default async function DiscordInjectionPage() {
  const user = await requireUser();
  const flag = await db.featureFlag.findUnique({
    where: { ownerId_key: { ownerId: user.id, key: "discord_injection" } },
  });
  const options = (flag?.config as { options?: Record<string, boolean> } | null)?.options ?? {};

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-5">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">Discord Injection</h1>
        <p className="mt-1.5 text-[11.5px] text-muted">
          Patches the local Discord clients before the token module runs.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Workflow className="size-3.5 text-emerald" />
          <h2 className="text-[12px] font-semibold">Client targets</h2>
          <Badge variant={flag?.enabled ? "emerald" : "outline"} className="ml-auto">
            {flag?.enabled ? "enabled" : "disabled"}
          </Badge>
        </div>
        <div className="divide-y divide-border/60">
          {[
            ["stable", "Discord Stable", "%APPDATA%\\discord"],
            ["ptb", "Discord PTB", "%APPDATA%\\discordptb"],
            ["canary", "Discord Canary", "%APPDATA%\\discordcanary"],
          ].map(([key, label, path]) => (
            <div key={key} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] font-medium">{label}</div>
                <div className="font-mono text-[9px] text-faint">{path}</div>
              </div>
              <Badge variant={options[key] !== false ? "emerald" : "outline"}>
                {options[key] !== false ? "patched" : "skipped"}
              </Badge>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border p-3">
          <p className="text-[9.5px] text-faint">
            Configure targets in General Features → Discord injection.
          </p>
          <Button asChild variant="secondary" size="sm">
            <Link href="/settings/features">Open features</Link>
          </Button>
        </div>
      </Card>

      <Card className="mt-4 p-4">
        <h2 className="text-[12px] font-semibold">How it runs</h2>
        <p className="mt-1.5 text-[10.5px] leading-5 text-muted">
          The injection rewrites the client&apos;s <code className="text-emerald">index.js</code> to add a
          capture hook, restarts the process if it is running, and reverts the change after the
          token payload is posted. The original file is backed up next to it.
        </p>
      </Card>
    </div>
  );
}
