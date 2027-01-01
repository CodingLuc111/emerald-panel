"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { loginAction, registerAction, type AuthState } from "@/app/(auth)/actions";

function SubmitButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-[7px] bg-[#ededed] text-[14px] font-bold text-black transition-colors hover:bg-white disabled:opacity-60"
    >
      {pending ? busy : label}
      <ArrowRight className="size-4" />
    </button>
  );
}

function Card({ children, mode, next }: { children: ReactNode; mode: "signin" | "signup"; next?: string }) {
  return (
    <div className="w-full max-w-[500px]">
      <div className="mb-8 flex items-center gap-3">
        <BrandMark />
        <span className="text-[22px] font-extrabold tracking-[-0.02em]">{BRAND.toUpperCase()}</span>
      </div>

      <div className="rounded-[14px] border border-border bg-[#0A0A0A] p-4 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <BrandMark size="lg" />
          <span className="text-[26px] font-extrabold leading-none tracking-[-0.02em]">{BRAND.toUpperCase()}</span>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-2 border-b border-border pb-3">
          <Link
            href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            className={`flex h-11 items-center justify-center rounded-[7px] border text-[13.5px] font-semibold transition-colors ${
              mode === "signin" ? "border-border bg-[#141414] text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className={`flex h-11 items-center justify-center rounded-[7px] border text-[13.5px] font-semibold transition-colors ${
              mode === "signup" ? "border-border bg-[#141414] text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Create account
          </Link>
        </div>

        {children}
      </div>

      <p className="mt-5 text-center font-mono text-[10px] text-faint">
        Session IP logged · encrypted cookie · {BRAND}
      </p>
    </div>
  );
}

function BrandMark({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-12" : "size-9";
  return (
    <span className={`grid ${box} shrink-0 place-items-center rounded-[9px] border border-border bg-black`}>
      <span className="block size-3 rotate-45 rounded-[2px] bg-[#ededed]" />
    </span>
  );
}

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[7px] border border-[#6b2323] bg-[#2a1111] px-3 py-3 text-[12.5px] leading-5 text-[#ff9b9b]"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      {message}
    </div>
  );
}

const field =
  "h-12 w-full rounded-[7px] border border-border bg-[#0A0A0A] pl-10 pr-3 text-[13.5px] text-ink outline-none placeholder:text-faint focus:border-[#5a5a5a]";

export function LoginForm({ next, hint }: { next?: string; hint?: string }) {
  const [state, formAction] = useActionState<AuthState, FormData>(loginAction, {});
  const [show, setShow] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [hintEmail, hintPassword] = (hint ?? "").split(":");

  return (
    <Card mode="signin" next={next}>
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="next" value={next ?? ""} />
        <input type="hidden" name="email" value={identifier} />

        <ErrorBox message={state.error} />

        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="email"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="Username or email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={field}
            required
          />
        </div>

        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${field} pr-10`}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-2 text-faint hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        <SubmitButton label="Sign in" busy="Signing in…" />
      </form>

      {hintEmail && hintPassword ? (
        <button
          type="button"
          onClick={() => {
            setIdentifier(hintEmail);
            setPassword(hintPassword);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-[7px] border border-dashed border-border px-3 py-2 text-[11px] text-muted transition-colors hover:border-[#3a3a3a] hover:text-ink"
        >
          Operator <span className="text-ink">{hintEmail}</span>
          <span className="text-faint">/</span>
          <span className="text-ink">{hintPassword}</span>
        </button>
      ) : null}
    </Card>
  );
}

export function RegisterForm({ firstRun }: { firstRun: boolean }) {
  const [state, formAction] = useActionState<AuthState, FormData>(registerAction, {});
  const [show, setShow] = useState(false);

  return (
    <Card mode="signup">
      <form action={formAction} className="space-y-3">
        <ErrorBox message={state.error} />

        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="username"
            name="username"
            autoComplete="username"
            placeholder="Username"
            minLength={3}
            maxLength={24}
            className={field}
            required
          />
        </div>

        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Email"
            className={field}
            required
          />
        </div>

        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Password (8+ characters)"
            minLength={8}
            className={`${field} pr-10`}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-2 text-faint hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm password"
            minLength={8}
            className={field}
            required
          />
        </div>

        {firstRun ? (
          <p className="rounded-[7px] border border-border bg-[#0F0F0F] px-3 py-2 text-[10.5px] leading-5 text-muted">
            First account becomes the instance operator with full data access.
          </p>
        ) : null}

        <SubmitButton label="Create account" busy="Creating…" />
      </form>
    </Card>
  );
}
