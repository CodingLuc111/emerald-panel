"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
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

/** Same offer form as the FOR SALE dialog, embedded on /sale. */
export function SaleForm() {
  const [state, action] = useActionState<InterestState, FormData>(submitInterestAction, {});
  const field =
    "h-11 w-full rounded-[7px] border border-border bg-[#0A0A0A] px-3 text-[13px] text-ink outline-none placeholder:text-faint focus:border-[#5a5a5a]";

  if (state.ok) {
    return (
      <div className="mt-4 flex items-start gap-2 rounded-[9px] border border-white/15 bg-white/[0.05] px-4 py-3 text-[12.5px] leading-5">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        Offer sent — the owner has your contact and will reach out.
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 space-y-2.5">
      <div className="text-[12px] font-semibold">…oder Angebot hier lassen</div>
      {state.error ? (
        <div className="rounded-[7px] border border-[#6b2323] bg-[#2a1111] px-3 py-2 text-[12px] text-[#ff9b9b]">{state.error}</div>
      ) : null}
      <input name="name" placeholder="Your name / nickname" className={field} required maxLength={80} />
      <input name="contact" placeholder="Discord, Telegram or e-mail" className={field} required maxLength={140} />
      <input name="budget" placeholder="Your offer (optional)" className={field} maxLength={40} />
      <textarea
        name="message"
        placeholder="Anything the owner should know (optional)"
        className="min-h-[84px] w-full resize-y rounded-[7px] border border-border bg-[#0A0A0A] px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-faint focus:border-[#5a5a5a]"
        maxLength={800}
      />
      <SendButton />
    </form>
  );
}
