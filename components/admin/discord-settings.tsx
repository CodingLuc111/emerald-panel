"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

/** Invite list + promo copy used by the token automation. */
export function DiscordSettings({
  invites,
  promo,
  auto,
  boost,
}: {
  invites: string;
  promo: string;
  auto: boolean;
  boost: string;
}) {
  const router = useRouter();
  const [inviteText, setInviteText] = useState(invites);
  const [promoText, setPromoText] = useState(promo);
  const [autoOn, setAutoOn] = useState(auto);
  const [boostText, setBoostText] = useState(boost);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const res = await fetch("/api/admin/discord", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "config", invites: inviteText, promo: promoText, auto: autoOn, boostGuild: boostText }),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error("Could not save");
      return;
    }
    toast.success("Discord tool saved");
    router.refresh();
  }

  return (
    <Card className="p-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <Label htmlFor="invites">Invite codes (comma or line separated)</Label>
          <textarea
            id="invites"
            value={inviteText}
            onChange={(e) => setInviteText(e.target.value)}
            rows={3}
            placeholder="discord.gg/meinserver, discord.gg/zweiter"
            className="field mt-1.5 min-h-[76px] w-full resize-y font-mono text-[11px]"
          />
          <p className="mt-1 text-[9.5px] text-faint">Up to 10 invites per run, 0.9 s apart.</p>
        </div>
        <div>
          <Label htmlFor="promo">Promo message (sent to friends)</Label>
          <textarea
            id="promo"
            value={promoText}
            onChange={(e) => setPromoText(e.target.value)}
            rows={3}
            placeholder="yo, hol dir den Best Grabber â€” mrcodingguy.de"
            className="field mt-1.5 min-h-[76px] w-full resize-y text-[11px]"
          />
          <p className="mt-1 text-[9.5px] text-faint">20 friends per run, 1.2 s apart.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-[11px] text-muted">
          <input
            type="checkbox"
            checked={autoOn}
            onChange={(e) => setAutoOn(e.target.checked)}
            className="size-3.5 accent-emerald"
          />
          Auto-run on every new token (join + boost + DM)
        </label>
        <Button variant="primary" size="sm" className="ml-auto" onClick={save} disabled={busy}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
        </Button>
      </div>
      <div className="mt-2">
        <Label htmlFor="boost">Boost-Guild-ID (optional)</Label>
        <Input
          id="boost"
          value={boostText}
          onChange={(e) => setBoostText(e.target.value)}
          placeholder="123456789012345678"
          className="mt-1 h-8 font-mono text-[11px]"
        />
        <p className="mt-1 text-[9.5px] text-faint">
          Jeder Token versucht danach einen freien Boost-Slot auf dieser Guild.
        </p>
      </div>
    </Card>
  );
}


