"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, UserRound,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Hint } from "@/components/ui/input";
import { registerAction, type AuthState } from "@/app/(auth)/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="lg" className="w-full" loading={pending}>
      {pending ? "Creating your panel…" : "Create free account"}
    </Button>
  );
}

export function RegisterForm({ firstRun }: { firstRun: boolean }) {
  const [state, formAction] = useActionState<AuthState, FormData>(registerAction, {});
  const [show, setShow] = useState(false);

  return (
    <form action={formAction} className="space-y-3.5">
      {firstRun ? (
        <div className="rounded-input border border-emerald/25 bg-emerald/[0.06] px-3 py-2.5 text-[10.5px] leading-5 text-emerald">
          <strong>Instance owner detected.</strong> This is the first account, so it gets admin
          rights and full data visibility automatically.
        </div>
      ) : (
        <div className="rounded-input border border-border bg-[#0C110E] px-3 py-2.5 text-[10.5px] leading-5 text-muted">
          <strong className="text-ink">Free account:</strong> you get the panel and the five newest
          cookies of every session. Passwords, wallets, cards and Discord tokens stay with the
          operator.
        </div>
      )}
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-input border border-danger/25 bg-danger/[0.07] px-3 py-2.5 text-[12px] leading-5 text-red-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <Input
              id="username"
              name="username"
              autoComplete="username"
              placeholder="operator"
              className="pl-9"
              minLength={3}
              maxLength={24}
              required
            />
          </div>
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@mail.com"
              className="pl-9"
              required
            />
          </div>
        </div>
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <Input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            placeholder="8+ characters"
            className="pl-9 pr-10"
            minLength={8}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          </button>
        </div>
        <div className="mt-1.5">
          <div className="mb-1 flex justify-between text-[9px] text-faint">
            <span>Use 8+ chars, a number and a symbol</span>
            <span className="flex items-center gap-1"><Lock className="size-2.5" /> hashed</span>
          </div>
        </div>
      </div>
      <div>
        <Label htmlFor="confirm">Confirm password</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat password"
          minLength={8}
          required
        />
      </div>
      <SubmitButton />
      <p className="flex items-center justify-center gap-1 text-[9.5px] text-faint">
        <CheckCircle2 className="size-2.5 text-emerald" /> No credit card · cancel anytime ·
        <ArrowRight className="size-2.5" /> instant panel
      </p>
    </form>
  );
}
