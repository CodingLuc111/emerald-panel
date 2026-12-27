"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createOperatorAction } from "@/app/(panel)/admin/actions-operators";
import { setVisibilityAction } from "@/app/(panel)/admin/actions-operators";

export function CreateOperator() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  return (
    <>
      <Button size="sm" variant="secondary" className="h-8 text-[10.5px]" onClick={() => setOpen(true)}>
        <UserPlus className="size-3.5" /> New operator
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            className="w-full max-w-sm rounded-card border border-border bg-card p-5 shadow-pop"
            action={(fd) => {
              start(async () => {
                await createOperatorAction(fd);
                toast.success("Operator created");
                setOpen(false);
              });
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">Create operator</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-faint hover:text-ink">✕</button>
            </div>
            <div className="space-y-3">
              <div>
                <Label htmlFor="op-email">Email</Label>
                <Input id="op-email" name="email" type="email" required />
              </div>
              <div>
                <Label htmlFor="op-user">Username</Label>
                <Input id="op-user" name="username" required minLength={3} maxLength={24} />
              </div>
              <div>
                <Label htmlFor="op-pass">Password</Label>
                <Input id="op-pass" name="password" type="password" required minLength={8} />
              </div>
              <div>
                <Label htmlFor="op-vis">Data visibility</Label>
                <select id="op-vis" name="visibility" className="field">
                  <option value="FULL">Full — sees everything</option>
                  <option value="MASKED">Masked — 5 cookies only</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={pending}>Create</Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

export function VisibilityToggle({ id, visibility }: { id: string; visibility: string }) {
  const [pending, start] = useTransition();
  const masked = visibility !== "FULL";
  return (
    <form
      action={(fd) =>
        start(async () => {
          await setVisibilityAction(fd);
          toast.success(masked ? "Visibility: FULL" : "Visibility: MASKED");
        })
      }
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="visibility" value={masked ? "FULL" : "MASKED"} />
      <Button
        type="submit"
        size="sm"
        variant={masked ? "ghost" : "outline"}
        className="h-6 gap-1 px-1.5 text-[9px]"
        title={masked ? "Upgrade to full visibility" : "Mask this tenant"}
        disabled={pending}
      >
        {pending ? <Loader2 className="size-2.5 animate-spin" /> : masked ? <EyeOff className="size-2.5" /> : <Eye className="size-2.5" />}
        {masked ? "masked" : "full"}
      </Button>
    </form>
  );
}
