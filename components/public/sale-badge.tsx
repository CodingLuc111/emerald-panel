"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, CheckCircle2, Heart, X } from "lucide-react";
import { submitInterestAction, type InterestState } from "@/app/(public)/interest-actions";

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-[7px] bg-[#ededed] text-[13.5px] font-bold text-black transition-colors hover:bg-white disabled:opacity-60"
    >
      {pending ? "Sending…" : "Send offer"} <ArrowRight className="size-4" />
    </button>
  );
}

/**
 * Bottom-right "FOR SALE · Project" pill (the Bombay-style floating badge) and the offer dialog.
 * Anyone can send their contact; the message shows up in the owner's support inbox + audit log.
 */
export function SaleBadge({
  price = "Open to offers",
  telegram = "",
}: {
  price?: string;
  telegram?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<InterestState, FormData>(submitInterestAction, {});

  const field =
    "h-11 w-full rounded-[7px] border border-border bg-[#0A0A0A] px-3 text-[13px] text-ink outline-none placeholder:text-faint focus:border-[#5a5a5a]";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 flex h-11 items-center gap-2 rounded-full border border-border bg-[#0A0A0A]/95 px-4 text-[12.5px] font-semibold text-ink shadow-[0_12px_40px_rgba(0,0,0,0.7)] backdrop-blur transition-colors hover:border-[#3a3a3a] hover:bg-[#111]"
        aria-label="Buy this project"
      >
        <Heart className="size-4 text-[#ededed]" />
        FOR SALE
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-[520px] rounded-[14px] border border-border bg-[#0A0A0A] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.8)] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                  <Heart className="size-3" /> Project for sale
                </div>
                <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
                  Buy this website
                </h2>
                <p className="mt-1 text-[12px] leading-5 text-muted">
                  Full source, domain, database, builds, Discord tooling and the stealer client.{" "}
                  <span className="text-ink">{price}</span> — the owner replies via your contact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid size-8 shrink-0 place-items-center rounded-[7px] text-faint hover:bg-white/[0.06] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            {state.ok ? (
              <div className="mt-5 flex items-start gap-2 rounded-[9px] border border-white/15 bg-white/[0.05] px-4 py-3 text-[12.5px] leading-5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                Offer sent — the owner has your contact and will reach out.
              </div>
            ) : (
              <form action={formAction} className="mt-5 space-y-2.5">
                {state.error ? (
                  <div className="rounded-[7px] border border-[#6b2323] bg-[#2a1111] px-3 py-2 text-[12px] text-[#ff9b9b]">
                    {state.error}
                  </div>
                ) : null}
                <input name="name" placeholder="Your name / nickname" className={field} required maxLength={80} />
                <input
                  name="contact"
                  placeholder="Discord, Telegram or e-mail"
                  className={field}
                  required
                  maxLength={140}
                />
                <input name="budget" placeholder="Your offer (optional)" className={field} maxLength={40} />
                <textarea
                  name="message"
                  placeholder="Anything the owner should know (optional)"
                  className="min-h-[84px] w-full resize-y rounded-[7px] border border-border bg-[#0A0A0A] px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-faint focus:border-[#5a5a5a]"
                  maxLength={800}
                />
                <SendButton />
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
