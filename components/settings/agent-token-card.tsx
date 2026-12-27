"use client";

import { useState } from "react";
import { Check, Clipboard, Eye, EyeOff, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { rotateAgentTokenAction } from "@/app/(panel)/settings/account/actions";

export function AgentTokenCard({ token }: { token: string }) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="rounded-card border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[12.5px] font-semibold">Agent token</h2>
          <p className="text-[10px] text-muted">Embedded into every stub you compile.</p>
        </div>
        <form action={rotateAgentTokenAction}>
          <Button variant="secondary" size="sm" type="submit">
            <RotateCw /> Rotate
          </Button>
        </form>
      </div>
      <div className="mt-3 flex items-center gap-1 rounded-input border border-border bg-[#0D1210] py-1 pl-3 pr-1">
        <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-muted">
          {visible ? token : `${token.slice(0, 8)}${"•".repeat(28)}${token.slice(-4)}`}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide token" : "Show token"}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(token);
              setCopied(true);
              toast.success("Agent token copied");
              setTimeout(() => setCopied(false), 1200);
            } catch {
              toast.error("Clipboard blocked");
            }
          }}
          aria-label="Copy token"
        >
          {copied ? <Check className="text-emerald" /> : <Clipboard />}
        </Button>
      </div>
      <p className="mt-2 text-[9.5px] leading-4 text-faint">
        Rotating does not invalidate existing sessions until their next build, but new builds use
        the new token. Built stubs with the old token stop registering.
      </p>
    </div>
  );
}
