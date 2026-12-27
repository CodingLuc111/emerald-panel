"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, KeyRound, Mail, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  updateIdentityAction, changePasswordAction, deleteAccountAction, type AccountState,
} from "@/app/(panel)/settings/account/actions";

function SaveButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="sm" loading={pending}>
      {pending ? "Saving…" : children}
    </Button>
  );
}

function State({ state }: { state: AccountState }) {
  if (state.error) {
    return (
      <p className="flex items-start gap-1.5 rounded-md border border-danger/25 bg-danger/[0.06] px-2.5 py-2 text-[10.5px] text-red-300">
        <AlertCircle className="mt-0.5 size-3 shrink-0" /> {state.error}
      </p>
    );
  }
  if (state.ok) {
    return (
      <p className="flex items-center gap-1.5 text-[10.5px] text-emerald">
        <CheckCircle2 className="size-3" /> {state.ok}
      </p>
    );
  }
  return null;
}

export function IdentityForms({ username, email }: { username: string; email: string }) {
  const [identityState, identityAction] = useActionState<AccountState, FormData>(updateIdentityAction, {});
  const [pwState, pwAction] = useActionState<AccountState, FormData>(changePasswordAction, {});

  return (
    <div className="space-y-4">
      <section className="rounded-card border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border p-4">
          <UserRound className="size-4 text-emerald" />
          <div>
            <h2 className="text-[12.5px] font-semibold">Identity</h2>
            <p className="text-[10px] text-muted">Name and sign-in address.</p>
          </div>
        </div>
        <form action={identityAction} className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input id="username" name="username" defaultValue={username} minLength={3} maxLength={24} />
            </div>
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input id="email" name="email" type="email" defaultValue={email} />
            </div>
          </div>
          <State state={identityState} />
          <SaveButton><Mail /> Save identity</SaveButton>
        </form>
      </section>

      <section className="rounded-card border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border p-4">
          <KeyRound className="size-4 text-emerald" />
          <div>
            <h2 className="text-[12.5px] font-semibold">Password</h2>
            <p className="text-[10px] text-muted">Changing it invalidates every active panel session.</p>
          </div>
        </div>
        <form action={pwAction} className="space-y-3 p-4">
          <div>
            <Label htmlFor="current">Current password</Label>
            <Input id="current" name="current" type="password" autoComplete="current-password" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="next">New password</Label>
              <Input id="next" name="next" type="password" autoComplete="new-password" minLength={8} />
            </div>
            <div>
              <Label htmlFor="confirm">Confirm</Label>
              <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} />
            </div>
          </div>
          <State state={pwState} />
          <SaveButton><KeyRound /> Change password</SaveButton>
        </form>
      </section>
    </div>
  );
}

export function DeleteAccount({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<AccountState, FormData>(deleteAccountAction, {});

  return (
    <>
      <section className="rounded-card border border-danger/25 bg-danger/[0.03]">
        <div className="flex items-center gap-2 border-b border-danger/20 p-4">
          <ShieldAlert className="size-4 text-danger" />
          <div>
            <h2 className="text-[12.5px] font-semibold">Danger zone</h2>
            <p className="text-[10px] text-muted">Deleting removes sessions, logs, builds and campaigns.</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 p-4">
          <p className="max-w-lg text-[10.5px] leading-4 text-muted">
            This cannot be undone. Stub tokens stop working immediately and all storage artifacts
            are left for the retention sweep.
          </p>
          <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
            <Trash2 /> Delete account
          </Button>
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              Type <span className="font-mono text-ink">{username}</span> to confirm. You will be
              signed out and the tenant is removed.
            </DialogDescription>
          </DialogHeader>
          <form action={action} className="space-y-3">
            <Input name="confirmation" placeholder={username} autoFocus />
            <State state={state} />
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="danger" onClick={() => toast.loading("Deleting account…")}>
                <Trash2 /> Delete forever
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
