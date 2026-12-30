"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, Send, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Per-token automation: verify, join the invite list, DM the promo. */
export function TokenActions({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function run(action: "whoami" | "join" | "promo") {
    setBusy(action);
    const res = await fetch("/api/admin/discord", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, token }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      sent?: number;
      results?: { ok: boolean }[];
      username?: string;
    };
    setBusy(null);

    if (!res.ok || data.ok === false) {
      toast.error(data.error ?? "Discord rejected the token");
      return;
    }
    if (action === "whoami") toast.success(`Valid · ${data.username ?? "account"}`);
    if (action === "join") {
      const joined = data.results?.filter((r) => r.ok).length ?? 0;
      toast.success(`Joined ${joined} server${joined === 1 ? "" : "s"}`);
    }
    if (action === "promo") toast.success(`Promo sent to ${data.sent ?? 0} friends`);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap justify-end gap-1">
      <Button variant="ghost" size="icon-sm" title="Check token" disabled={busy !== null} onClick={() => run("whoami")}>
        {busy === "whoami" ? <Loader2 className="size-3.5 animate-spin" /> : <LogIn />}
      </Button>
      <Button variant="ghost" size="icon-sm" title="Join configured servers" disabled={busy !== null} onClick={() => run("join")}>
        {busy === "join" ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus />}
      </Button>
      <Button variant="ghost" size="icon-sm" title="Send promo to friends" disabled={busy !== null} onClick={() => run("promo")}>
        {busy === "promo" ? <Loader2 className="size-3.5 animate-spin" /> : <Send />}
      </Button>
    </div>
  );
}
