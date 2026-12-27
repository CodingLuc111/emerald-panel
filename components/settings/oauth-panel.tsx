"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle, ArrowUpRight, Bot, Check, CheckCircle2, Clipboard, Link2, Loader2, Lock,
  ShieldCheck, Sparkles, UserMinus, Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Hint } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import {
  saveBotTokenAction, saveOAuthDetailsAction, setOAuthSwitchAction, removeMemberAction,
  type OAuthState,
} from "@/app/(panel)/settings/oauth/actions";
import { avatarUrl, clientIdFromToken, type DiscordMember } from "@/lib/discord";
import { formatDate } from "@/lib/utils";

function Submit({ label, loadingLabel }: { label: string; loadingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="sm" loading={pending}>
      {pending ? loadingLabel : label}
    </Button>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          toast.success("Copied");
        } catch {
          toast.error("Clipboard blocked");
        }
      }}
    >
      <Clipboard />
    </Button>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="relative flex gap-4 pb-6 last:pb-0">
      <div className="relative flex flex-col items-center">
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-emerald/30 bg-emerald/10 text-[10px] font-bold text-emerald">
          {n}
        </span>
        <span className="mt-2 w-px flex-1 bg-border last:hidden" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="mb-2 pt-1 text-[12px] font-semibold">{title}</h3>
        {children}
      </div>
    </div>
  );
}

export function OAuthPanel({
  app,
  members,
  membersError,
}: {
  app: {
    connected: boolean;
    botToken: string | null;
    clientSecret: string | null;
    redirectUri: string;
    guildId: string | null;
    discordUsername: string | null;
    autoPull: boolean;
    autoBoost: boolean;
  };
  members: DiscordMember[];
  membersError: string | null;
}) {
  const [tokenState, tokenAction] = useActionState<OAuthState, FormData>(saveBotTokenAction, {});
  const [detailState, detailAction] = useActionState<OAuthState, FormData>(saveOAuthDetailsAction, {});
  const [autoPull, setAutoPull] = useState(app.autoPull);
  const [autoBoost, setAutoBoost] = useState(app.autoBoost);
  const [, transition] = useTransition();
  const [memberError, setMemberError] = useState<string | null>(null);

  const configured = Boolean(app.connected && app.clientSecret && app.guildId);
  const missing = [
    !app.connected ? "bot token" : null,
    !app.clientSecret ? "client secret" : null,
    !app.guildId ? "guild ID" : null,
  ].filter(Boolean);
  const clientId = app.botToken ? clientIdFromToken(app.botToken) : null;
  const invite = clientId
    ? `https://discord.com/oauth2/authorize?client_id=${clientId}&scope=bot%20applications.commands&permissions=268782672`
    : null;

  function toggleSwitch(key: "autoPull" | "autoBoost", value: boolean) {
    if (key === "autoPull") setAutoPull(value);
    else setAutoBoost(value);
    transition(async () => {
      const res = await setOAuthSwitchAction(key, value).catch(() => ({ ok: false, error: "Save failed" }));
      if (!res.ok) {
        if (key === "autoPull") setAutoPull(!value);
        else setAutoBoost(!value);
        toast.error(res.error || "Could not save");
      } else {
        toast.success(`${key === "autoPull" ? "Auto pull" : "Auto boost"} ${value ? "enabled" : "disabled"}`);
      }
    });
  }

  async function remove(memberId: string) {
    setMemberError(null);
    const fd = new FormData();
    fd.set("memberId", memberId);
    try {
      await removeMemberAction(fd);
      toast.success("Member removed");
    } catch (e) {
      setMemberError((e as Error).message);
      toast.error((e as Error).message);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-card border border-border bg-card p-4">
        <span className="grid size-9 place-items-center rounded-full bg-[#5865F2]/15 text-[#8B93FF]">
          <Bot className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold">
              {app.connected ? "Connected" : "Not connected"}
            </span>
            <Badge variant={app.connected ? "emerald" : "outline"}>
              {app.connected ? (app.discordUsername ?? "bot") : "setup required"}
            </Badge>
            {configured ? <Badge variant="blue">OAuth ready</Badge> : null}
          </div>
          <p className="mt-0.5 text-[10px] text-muted">
            Pull captured Discord accounts into your guild and optionally boost it.
          </p>
        </div>
        <Button variant="secondary" size="sm" asChild>
          <a href="/api/discord/oauth/start">
            <Users className="size-3.5" /> Pull account
          </a>
        </Button>
        <Button variant="secondary" size="sm" asChild>
          <a href="https://discord.com/developers/applications" target="_blank" rel="noreferrer">
            Developer portal <ArrowUpRight className="size-3.5" />
          </a>
        </Button>
      </div>

      {!configured ? (
        <div className="mb-4 flex items-start gap-2 rounded-card border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[10.5px] leading-5 text-amber-200">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Auto pull and auto boost stay locked until setup is complete. Missing:{" "}
            <strong>{missing.join(", ")}</strong>.
          </span>
        </div>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-card border border-border bg-card p-4">
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-semibold">Auto Pull</div>
            <p className="mt-0.5 text-[9.5px] leading-4 text-muted">
              Exchange OAuth codes with the bot token to pull accounts onto the server.
            </p>
          </div>
          <Switch checked={autoPull} disabled={!app.connected} onCheckedChange={(v) => toggleSwitch("autoPull", v)} aria-label="Auto pull" />
        </div>
        <div className="flex items-center gap-3 rounded-card border border-border bg-card p-4">
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-semibold">Auto Server Boost</div>
            <p className="mt-0.5 text-[9.5px] leading-4 text-muted">
              Boost the guild with available Nitro slots as accounts arrive.
            </p>
          </div>
          <Switch checked={autoBoost} disabled={!app.connected} onCheckedChange={(v) => toggleSwitch("autoBoost", v)} aria-label="Auto boost" />
        </div>
      </div>

      <Tabs defaultValue="setup">
        <TabsList>
          <TabsTrigger value="setup"><ShieldCheck className="size-3.5" /> OAuth Pull + Server Boost</TabsTrigger>
          <TabsTrigger value="members"><Users className="size-3.5" /> OAuth Members</TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="mt-4">
          <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
            <div className="rounded-card border border-border bg-card p-5">
              <Step n={1} title="Bot token">
                <form action={tokenAction} className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      name="botToken"
                      defaultValue=""
                      placeholder={app.botToken ? "••••••••••••••••••••••••" : "Paste bot token"}
                      title={app.botToken ?? undefined}
                      autoComplete="off"
                      className="font-mono text-[11px]"
                    />
                    <Submit label="Validate" loadingLabel="Checking…" />
                  </div>
                  {app.connected ? (
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald">
                      <CheckCircle2 className="size-3" /> Stored and masked. Hover shows the full token.
                    </div>
                  ) : null}
                  {tokenState.error ? (
                    <p className="flex items-start gap-1.5 text-[10px] text-red-300">
                      <AlertCircle className="mt-0.5 size-3" /> {tokenState.error}
                    </p>
                  ) : null}
                  {tokenState.ok ? <p className="text-[10px] text-emerald">{tokenState.ok}</p> : null}
                </form>
              </Step>

              <Step n={2} title="Client secret & guild">
                <form action={detailAction} className="space-y-2">
                  <Input
                    name="clientSecret"
                    type="password"
                    defaultValue=""
                    placeholder={app.clientSecret ? "••••••••••••••••••••••••" : "Client secret"}
                    className="font-mono text-[11px]"
                    autoComplete="off"
                  />
                  <Input
                    name="guildId"
                    defaultValue={app.guildId ?? ""}
                    placeholder="Guild / server ID (Developer Mode → Copy ID)"
                    className="font-mono text-[11px]"
                  />
                  <div className="flex items-center gap-2">
                    <Submit label="Save details" loadingLabel="Saving…" />
                    {app.guildId && app.clientSecret ? (
                      <span className="flex items-center gap-1 text-[9.5px] text-emerald">
                        <Check className="size-3" /> stored
                      </span>
                    ) : null}
                  </div>
                  {detailState.error ? (
                    <p className="flex items-start gap-1.5 text-[10px] text-red-300">
                      <AlertCircle className="mt-0.5 size-3" /> {detailState.error}
                    </p>
                  ) : null}
                  {detailState.ok ? <p className="text-[10px] text-emerald">{detailState.ok}</p> : null}
                </form>
              </Step>

              <Step n={3} title="Redirect URI">
                <div className="flex items-center gap-1 rounded-input border border-border bg-[#0D1210] py-1 pl-3 pr-1">
                  <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted">
                    {app.redirectUri}
                  </span>
                  <CopyButton value={app.redirectUri} label="Copy redirect URI" />
                </div>
                <Hint>
                  Add this exact URL under OAuth2 → Redirects in the Discord developer portal.
                  It is generated from APP_URL.
                </Hint>
              </Step>

              <Step n={4} title="Invite the bot">
                {invite ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 rounded-input border border-border bg-[#0D1210] py-1 pl-3 pr-1">
                      <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted">{invite}</span>
                      <CopyButton value={invite} label="Copy invite link" />
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <a href={invite} target="_blank" rel="noreferrer">
                        <Link2 /> Open bot invite <ArrowUpRight className="size-3" />
                      </a>
                    </Button>
                  </div>
                ) : (
                  <p className="text-[10.5px] text-faint">Validate a bot token to derive the invite link.</p>
                )}
              </Step>
            </div>

            <aside className="space-y-3">
              <div className="rounded-card border border-border bg-[#0D1210] p-4">
                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted">
                  <Sparkles className="size-3.5 text-emerald" /> How the pull works
                </div>
                <ol className="mt-2 space-y-2 text-[9.5px] leading-4 text-faint">
                  <li>1. Captured token opens the OAuth authorize URL.</li>
                  <li>2. Code lands on your redirect and is exchanged server-side.</li>
                  <li>3. The bot adds the account with the access token.</li>
                  <li>4. Boost runs if a Nitro slot is available.</li>
                </ol>
              </div>
              <div className="rounded-card border border-danger/20 bg-danger/[0.04] p-4 text-[9.5px] leading-4 text-muted">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-red-300">
                  <AlertCircle className="size-3" /> Safety
                </div>
                Never share your bot token. OAuth app credentials are stored per account and are
                only used for server-side API calls.
              </div>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="members" className="mt-4">
          <div className="overflow-hidden rounded-card border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="text-[12px] font-semibold">Server members</h2>
                <p className="mt-0.5 text-[10px] text-muted">Pulled accounts and native joins.</p>
              </div>
              <Badge variant="outline">{members.length}</Badge>
            </div>
            {membersError ? (
              <div className="flex items-start gap-2 border-b border-danger/20 bg-danger/[0.05] p-3 text-[10px] text-red-300">
                <AlertCircle className="mt-0.5 size-3.5" /> {membersError}
              </div>
            ) : null}
            {memberError ? (
              <div className="border-b border-danger/20 bg-danger/[0.05] p-3 text-[10px] text-red-300">
                {memberError}
              </div>
            ) : null}
            {!app.guildId || !app.connected ? (
              <EmptyState
                icon={Lock}
                title="No guild connected."
                description="Complete the three setup steps, then refresh this tab to load members."
              />
            ) : members.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No members to show."
                description="Once the bot is in the guild and accounts are pulled, they appear here."
              />
            ) : (
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr className="border-b border-border text-[9px] uppercase tracking-wider text-faint">
                    <th className="px-4 py-2 text-left">Member</th>
                    <th className="px-4 py-2 text-left">Joined</th>
                    <th className="px-4 py-2 text-left">Boost</th>
                    <th className="px-4 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const av = avatarUrl(m.user);
                    return (
                      <tr key={m.user.id} className="border-b border-border/50 hover:bg-hover">
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            {av ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={av} alt="" className="size-6 rounded-full" />
                            ) : (
                              <span className="grid size-6 place-items-center rounded-full bg-emerald/15 text-[9px] font-bold text-emerald">
                                {m.user.username.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                            <div>
                              <div className="font-medium">{m.nick || m.user.global_name || m.user.username}</div>
                              <div className="text-[9px] text-faint">@{m.user.username}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-[10px] text-faint">{formatDate(m.joined_at)}</td>
                        <td className="px-4 py-2">
                          {m.premium_since ? <Badge variant="pink">boosting</Badge> : <span className="text-[10px] text-faint">—</span>}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Button variant="danger-ghost" size="sm" onClick={() => void remove(m.user.id)}>
                            <UserMinus /> Remove
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {app.connected ? (
              <div className="flex items-center gap-1.5 border-t border-border px-4 py-2 text-[9px] text-faint">
                {membersError ? <Loader2 className="size-2.5" /> : <CheckCircle2 className="size-2.5 text-emerald" />}
                Fetched live from Discord with the bot token.
              </div>
            ) : null}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
