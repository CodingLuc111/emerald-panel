"use client";

import { useState, useTransition } from "react";
import { Bot, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/input";
import { saveWormAction } from "@/app/(panel)/settings/discord/actions";
import { cn } from "@/lib/utils";

export function WormEditor({
  initialEnabled,
  initialMessages,
}: {
  initialEnabled: boolean;
  initialMessages: string[];
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [messages, setMessages] = useState(
    Array.from({ length: 5 }, (_, i) => initialMessages[i] ?? ""),
  );
  const [preview, setPreview] = useState(0);
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const res = await saveWormAction({ enabled, messages }).catch(() => ({
        ok: false,
        error: "Save failed",
      }));
      if (res.ok) toast.success("Worm settings saved");
      else toast.error(res.error || "Could not save");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-card border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg border border-emerald/20 bg-emerald/10 text-emerald">
            <Bot className="size-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[13.5px] font-semibold">Enable Discord Worm</h2>
              <Badge variant={enabled ? "solid" : "outline"}>{enabled ? "ACTIVE" : "PAUSED"}</Badge>
            </div>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Rotated across recipients after a token hit. Max 5 DMs per minute, 40 recipients.
            </p>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable Discord worm" />
      </div>

      <div className="rounded-card border border-border bg-card p-5">
        <div className="space-y-4">
          {messages.map((text, i) => (
            <div key={i}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted">Message {i + 1}</span>
                <span className={cn("text-[9px]", text.length > 1400 ? "text-amber-300" : "text-faint")}>
                  {text.length} / 1500
                </span>
              </div>
              <Textarea
                value={text}
                onChange={(e) =>
                  setMessages((prev) => prev.map((m, idx) => (idx === i ? e.target.value : m)))
                }
                onFocus={() => setPreview(i)}
                maxLength={1500}
                rows={2}
              />
            </div>
          ))}
        </div>
        <Button variant="primary" size="sm" className="mt-4" onClick={save} loading={pending} disabled={pending}>
          <Save /> Save messages
        </Button>
      </div>

      <div className="rounded-card border border-border bg-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <Send className="size-3.5 text-emerald" />
          <h2 className="text-[12px] font-semibold">Preview</h2>
          <select
            value={preview}
            onChange={(e) => setPreview(Number(e.target.value))}
            className="field ml-auto h-7 w-auto text-[10px]"
          >
            {messages.map((_, i) => (
              <option key={i} value={i}>Slot {i + 1}</option>
            ))}
          </select>
        </div>
        <div className="rounded-xl bg-[#313338] p-3">
          <div className="flex gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald text-[12px] font-bold text-[#04120C]">
              E
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-semibold text-white">Emerald</span>
                <span className="rounded bg-[#5865F2] px-1 py-px text-[8px] font-semibold uppercase text-white">bot</span>
                <span className="text-[8.5px] text-[#949BA4]">Today at 14:02</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-[1.4] text-[#DBDEE1]">
                {messages[preview] || <span className="italic text-[#949BA4]">Message preview…</span>}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
