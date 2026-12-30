"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Eye, EyeOff, KeyRound, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { loginAction, type AuthState } from "@/app/(auth)/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="lg" className="w-full" loading={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export function LoginForm({ next, hint }: { next?: string; hint?: string }) {
  const [state, formAction] = useActionState<AuthState, FormData>(loginAction, {});
  const [show, setShow] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [hintEmail, hintPassword] = (hint ?? "").split(":");

  function fillDemo() {
    if (emailRef.current && hintEmail) emailRef.current.value = hintEmail;
    if (passwordRef.current && hintPassword) passwordRef.current.value = hintPassword;
    emailRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
    passwordRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-input border border-danger/25 bg-danger/[0.07] px-3 py-2.5 text-[12px] leading-5 text-red-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </div>
      ) : null}
      <div>
        <Label htmlFor="email">Email address</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            className="pl-9"
            ref={emailRef}
            required
          />
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <button
            type="button"
            className="mb-1.5 text-[11px] text-muted hover:text-emerald"
            onClick={() => alert("Password recovery is handled by your panel administrator.")}
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <Input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••••••"
            className="pl-9 pr-10"
            ref={passwordRef}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:bg-hover hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <SubmitButton />
      {hintEmail && hintPassword ? (
        <button
          type="button"
          onClick={fillDemo}
          className="flex w-full items-center gap-2 rounded-input border border-dashed border-border px-3 py-2.5 text-left text-[11.5px] leading-4 text-muted transition-colors hover:border-emerald/30 hover:text-ink"
        >
          <Sparkles className="size-3.5 shrink-0 text-emerald" />
          <span>
            <span className="font-semibold text-ink">Operator account</span> · {hintEmail} /{" "}
            {hintPassword} <span className="text-emerald">— click to fill</span>
          </span>
        </button>
      ) : null}
    </form>
  );
}
