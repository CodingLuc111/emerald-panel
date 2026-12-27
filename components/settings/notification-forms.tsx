"use client";

import { useActionState, useTransition, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, BellRing, CheckCircle2, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Hint } from "@/components/ui/input";
import {
  saveWebhookAction,
  testWebhookAction,
  deleteWebhookAction,
  type HookState,
} from "@/app/(panel)/settings/notifications/actions";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="sm" loading={pending}>
      {pending ? "Saving…" : "Save"}
    </Button>
  );
}

function HookCard({
  type,
  title,
  description,
  urlLabel,
  urlPlaceholder,
  secretLabel,
  secretPlaceholder,
  existing,
}: {
  type: "discord" | "telegram";
  title: string;
  description: string;
  urlLabel: string;
  urlPlaceholder: string;
  secretLabel?: string;
  secretPlaceholder?: string;
  existing: { url: string; secret: string | null } | null;
}) {
  const [state, formAction] = useActionState<HookState, FormData>(saveWebhookAction, {});
  const [testState, setTestState] = useState<{ error?: string; ok?: string }>({});
  const [testing, startTest] = useTransition();
  const [deleting, startDelete] = useTransition();

  function test() {
    setTestState({});
    startTest(async () => {
      const res = await testWebhookAction(type);
      setTestState(res);
      if (res.ok) toast.success(res.ok);
      if (res.error) toast.error(res.error);
    });
  }

  function remove() {
    startDelete(async () => {
      const fd = new FormData();
      fd.set("type", type);
      await deleteWebhookAction(fd);
      toast.success("Configuration removed");
    });
  }

  return (
    <form action={formAction} className="overflow-hidden rounded-card border border-border bg-card">
      <input type="hidden" name="type" value={type} />
      <div className="flex items-start gap-3 border-b border-border p-5">
        <span className="grid size-9 place-items-center rounded-lg border border-border bg-[#0D1210] text-muted">
          {type === "discord" ? <BellRing className="size-4" /> : <Send className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-semibold">{title}</h2>
            <Badge variant={existing ? "emerald" : "outline"}>
              {existing ? "configured" : "not configured"}
            </Badge>
          </div>
          <p className="mt-1 text-[11px] text-muted">{description}</p>
        </div>
        {existing ? (
          <Button type="button" variant="ghost" size="icon-sm" onClick={remove} loading={deleting} aria-label="Remove">
            <Trash2 />
          </Button>
        ) : null}
      </div>
      <div className="space-y-3 p-5">
        <div>
          <Label htmlFor={`${type}-url`}>{urlLabel}</Label>
          <Input
            id={`${type}-url`}
            name="url"
            defaultValue={existing?.url ?? ""}
            placeholder={urlPlaceholder}
            autoComplete="off"
          />
        </div>
        {secretLabel ? (
          <div>
            <Label htmlFor={`${type}-secret`}>{secretLabel}</Label>
            <Input
              id={`${type}-secret`}
              name="secret"
              defaultValue={existing?.secret ?? ""}
              placeholder={secretPlaceholder}
            />
          </div>
        ) : null}
        <Hint>
          {type === "discord"
            ? "Channel Settings → Integrations → Webhooks. Treat the URL like a password."
            : "Message @BotFather for a token, then get the chat ID from @userinfobot."}
        </Hint>
      </div>
      {state.error ? (
        <p className="mx-5 mb-3 flex items-start gap-1.5 rounded-md border border-danger/25 bg-danger/[0.06] px-2.5 py-2 text-[10px] text-red-300">
          <AlertCircle className="mt-0.5 size-3 shrink-0" /> {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="mx-5 mb-3 flex items-center gap-1.5 text-[10px] text-emerald">
          <CheckCircle2 className="size-3" /> {state.ok}
        </p>
      ) : null}
      {testState.error ? (
        <p className="mx-5 mb-3 flex items-start gap-1.5 rounded-md border border-danger/25 bg-danger/[0.06] px-2.5 py-2 text-[10px] text-red-300">
          <AlertCircle className="mt-0.5 size-3 shrink-0" /> {testState.error}
        </p>
      ) : null}
      {testState.ok ? (
        <p className="mx-5 mb-3 flex items-center gap-1.5 text-[10px] text-emerald">
          <CheckCircle2 className="size-3" /> {testState.ok}
        </p>
      ) : null}
      <div className="flex gap-2 border-t border-border px-5 py-3">
        <SaveButton />
        <Button type="button" variant="secondary" size="sm" onClick={test} loading={testing} disabled={!existing}>
          <Send /> {testing ? "Sending…" : "Test"}
        </Button>
      </div>
    </form>
  );
}

export function NotificationForms({
  discord,
  telegram,
}: {
  discord: { url: string; secret: string | null } | null;
  telegram: { url: string; secret: string | null } | null;
}) {
  return (
    <div className="space-y-4">
      <HookCard
        type="discord"
        title="Discord Webhook"
        description="Post a message when a new log arrives."
        urlLabel="Discord Webhook URL"
        urlPlaceholder="https://discord.com/api/webhooks/…"
        existing={discord}
      />
      <HookCard
        type="telegram"
        title="Telegram Bot"
        description="Send log alerts to a Telegram chat via bot token."
        urlLabel="Bot Token"
        urlPlaceholder="e.g. 123456789:AABBCC…"
        secretLabel="Chat ID"
        secretPlaceholder="e.g. -100123456789"
        existing={telegram}
      />
      <div className="rounded-card border border-border bg-[#0C110E] p-4 text-[10px] leading-5 text-muted">
        <strong className="text-ink">Dispatch behavior:</strong> one notification per ingested log,
        sent in parallel and fire-and-forget. Failures never block log persistence. The Test button
        calls the provider from the server, so CORS does not apply.
      </div>
    </div>
  );
}
