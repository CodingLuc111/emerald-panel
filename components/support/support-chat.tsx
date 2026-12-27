"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Headphones, SendHorizonal, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendSupportMessage } from "@/app/(panel)/support/actions";
import { cn, formatDate } from "@/lib/utils";

export type SupportMessage = {
  id: string;
  role: string;
  body: string;
  createdAt: string;
};

const QUICK = [
  "My build fails with a compiler error",
  "Campaign download is not ready",
  "Telegram test says chat not found",
  "A remote command keeps timing out",
];

export function SupportChat({
  initialMessages,
  username,
}: {
  initialMessages: SupportMessage[];
  username: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 10000);
    return () => clearInterval(timer);
  }, [router]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setText("");
    const optimistic: SupportMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      body,
      createdAt: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);
    startTransition(async () => {
      const res = await sendSupportMessage(body).catch(() => ({ ok: false, error: "Send failed" }));
      if (!res.ok) {
        toast.error(res.error || "Send failed");
        setMessages((m) => m.filter((x) => x.id !== optimistic.id));
      }
      router.refresh();
    });
  }

  return (
    <div className="flex h-[calc(100vh-220px)] min-h-[520px] overflow-hidden rounded-card border border-border bg-card">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <span className="grid size-8 place-items-center rounded-full bg-emerald/10 text-emerald">
            <Headphones className="size-4" />
          </span>
          <div>
            <div className="flex items-center gap-2 text-[12px] font-semibold">
              Emerald Support <span className="size-1.5 rounded-full bg-emerald live-dot" />
            </div>
            <div className="text-[9.5px] text-faint">Typically replies in 12 minutes · private thread</div>
          </div>
        </div>

        <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m) => {
            const mine = m.role === "user";
            return (
              <div key={m.id} className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-[9px] font-bold",
                    mine ? "bg-emerald text-[#04120C]" : "border border-emerald/20 bg-emerald/10 text-emerald",
                  )}
                >
                  {mine ? username.slice(0, 1).toUpperCase() : <Headphones className="size-3.5" />}
                </span>
                <div className={cn("max-w-[75%]", mine && "text-right")}>
                  <div
                    className={cn(
                      "inline-block rounded-xl px-3.5 py-2.5 text-left text-[11.5px] leading-5",
                      mine
                        ? "rounded-tr-sm bg-emerald text-[#04120C]"
                        : "rounded-tl-sm border border-border bg-[#0D1210] text-ink",
                    )}
                  >
                    {m.body}
                  </div>
                  <div className="mt-1 px-1 text-[8.5px] text-faint">
                    {m.role === "support" ? "Support" : username} · {formatDate(m.createdAt)}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        <div className="border-t border-border p-3">
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              maxLength={4000}
              placeholder="Describe the issue, include the build or client ID…"
              className="field-area min-h-[44px] flex-1 py-2.5 text-[11.5px]"
            />
            <Button variant="primary" size="icon" onClick={send} loading={pending} className="size-10" aria-label="Send message">
              <SendHorizonal />
            </Button>
          </div>
          <div className="mt-1.5 flex justify-between text-[8.5px] text-faint">
            <span>Enter sends · Shift+Enter adds a line</span>
            <span>{text.length} / 4000</span>
          </div>
        </div>
      </div>

      <aside className="hidden w-[220px] shrink-0 border-l border-border bg-[#0B100D] p-3 lg:block">
        <div className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-faint">
          <Sparkles className="size-3 text-emerald" /> Quick topics
        </div>
        <div className="space-y-1.5">
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => setText(q)}
              className="w-full rounded-lg border border-border bg-card px-2.5 py-2 text-left text-[9.5px] leading-4 text-muted hover:border-emerald/30 hover:text-ink"
            >
              {q}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-lg border border-border bg-card p-2.5 text-[9px] leading-4 text-faint">
          Include a build ID for compiler issues. For remote problems, mention the command name and
          the client hostname.
        </div>
      </aside>
    </div>
  );
}
