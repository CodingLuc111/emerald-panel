import { apiUser, json, unauthorized } from "@/lib/api";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API = "https://discord.com/api/v9";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function inviteCode(input: string) {
  const raw = input.trim();
  const hit = raw.match(/(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]+)/i);
  if (hit) return hit[1];
  const bare = raw.replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "");
  return /^[A-Za-z0-9-]{2,32}$/.test(bare) ? bare : "";
}

function cleanToken(input: string) {
  return input
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/^(authorization|token)\s*[:=]\s*/i, "")
    .replace(/^Bearer\s+/i, "");
}

function headers(token: string) {
  return {
    authorization: token,
    "content-type": "application/json",
    "user-agent": UA,
    "x-super-properties": Buffer.from(
      JSON.stringify({ os: "Windows", browser: "Chrome", device: "" }),
    ).toString("base64"),
  };
}

type CallResult = { status: number; body: Record<string, unknown> | null; retryAfter?: number };

async function call(token: string, path: string, init: RequestInit = {}): Promise<CallResult> {
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { ...headers(token), ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let body: Record<string, unknown> | null = null;
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
    } catch {
      // empty join answer (204/200 with nothing) is normal
    }
    const header = Number(res.headers.get("retry-after"));
    const field = Number((body as { retry_after?: number } | null)?.retry_after);
    return {
      status: res.status,
      body,
      retryAfter: Number.isFinite(header) && header > 0 ? header : Number.isFinite(field) && field > 0 ? field : undefined,
    };
  } catch {
    return { status: 0, body: null };
  }
}

/**
 * Mass joiner: takes a pile of user tokens from a file and pushes every one of them into the
 * invite the operator pastes. Streams one NDJSON row per token so the UI can count live.
 */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as {
    tokens?: string;
    invite?: string;
    concurrency?: number;
    delay?: number;
    boost?: boolean;
  };

  const code = inviteCode(body.invite ?? "");
  if (!code) return json({ error: "Kein gültiger Invite-Link" }, { status: 400 });

  const tokens: string[] = [];
  const seen = new Set<string>();
  for (const part of (body.tokens ?? "").split(/[\s,;]+/)) {
    const token = cleanToken(part);
    if (token.length < 20 || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
    if (tokens.length >= 500) break;
  }
  if (tokens.length === 0) return json({ error: "Keine Tokens in der Datei" }, { status: 400 });

  const probe = await call("", `/invites/${code}?with_counts=true&with_expiration=true`);
  const preview = probe.body ?? {};
  if (probe.status === 404) return json({ error: "Invite ungültig oder abgelaufen" }, { status: 400 });
  if (probe.status === 0) return json({ error: "Discord nicht erreichbar" }, { status: 502 });

  const guild = (preview.guild as { name?: string; id?: string } | undefined)?.name ?? "Unbekannter Server";
  const channel = (preview.channel as { name?: string } | undefined)?.name ?? "";
  const concurrency = Math.min(Math.max(Number(body.concurrency) || 2, 1), 6);
  const delay = Math.min(Math.max(Number(body.delay) || 1000, 200), 5000);
  const boost = Boolean(body.boost);

  const encoder = new TextEncoder();
  let cancelled = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: unknown) => {
        if (cancelled) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        } catch {
          cancelled = true;
        }
      };

      const counts = { joined: 0, already: 0, boost: 0, failed: 0, invalid: 0 };
      send({ type: "start", total: tokens.length, guild, channel, concurrency, delay });
      req.signal.addEventListener("abort", () => {
        cancelled = true;
      });

      let cursor = 0;
      const lane = async () => {
        while (!cancelled) {
          const index = cursor++;
          if (index >= tokens.length) return;
          const token = tokens[index];
          const masked = `${token.slice(0, 8)}…${token.slice(-5)}`;

          const me = await call(token, "/users/@me");
          if (me.status === 401) {
            counts.invalid++;
            send({ type: "row", index, token: masked, status: "invalid", reason: "Token ungültig" });
            await sleep(delay);
            continue;
          }
          if (me.status === 0) {
            counts.failed++;
            send({ type: "row", index, token: masked, status: "failed", reason: "Netzwerk/Timeout" });
            continue;
          }
          const who = me.body as { username?: string; discriminator?: string } | null;
          const name = who?.username
            ? `${who.username}${who.discriminator && who.discriminator !== "0" ? `#${who.discriminator}` : ""}`
            : "";

          let result = await call(token, `/invites/${code}`, {
            method: "POST",
            body: "{}",
            headers: { "x-context-properties": "e30=" },
          });
          for (let retry = 0; retry < 3 && result.status === 429; retry++) {
            await sleep(Math.min((result.retryAfter ?? 2) * 1000 + 400, 12_000));
            result = await call(token, `/invites/${code}`, {
              method: "POST",
              body: "{}",
              headers: { "x-context-properties": "e30=" },
            });
          }

          if (result.status === 200 || result.status === 204) {
            const already = !result.body || Object.keys(result.body).length === 0;
            if (already) {
              counts.already++;
              send({ type: "row", index, token: masked, status: "already", user: name, reason: "schon drin" });
            } else {
              counts.joined++;
              send({ type: "row", index, token: masked, status: "joined", user: name, reason: "beigetreten" });
            }
            if (boost && name) {
              const boostRes = await call(token, "/users/@me/guilds/premium/subscription-slots");
              const slots = (boostRes.body as { id: string; premium_guild_subscription?: unknown }[] | null) ?? [];
              const free = Array.isArray(slots) ? slots.find((s) => !s.premium_guild_subscription) : undefined;
              const guildId = (preview.guild as { id?: string } | undefined)?.id;
              if (free && guildId) {
                const put = await call(token, `/guilds/${guildId}/premium/subscriptions`, {
                  method: "PUT",
                  body: JSON.stringify({ user_premium_guild_subscription_slot_ids: [free.id] }),
                });
                if (put.status === 200 || put.status === 204) {
                  counts.boost++;
                  send({ type: "row", index, token: masked, status: "boost", user: name, reason: "geboostet" });
                }
              }
            }
          } else if (result.status === 429) {
            counts.failed++;
            send({ type: "row", index, token: masked, status: "ratelimit", user: name, reason: "Rate Limit" });
          } else if (result.status === 401) {
            counts.invalid++;
            send({ type: "row", index, token: masked, status: "invalid", user: name, reason: "Token ungültig" });
          } else {
            const message = String(
              (result.body as { message?: string } | null)?.message ?? `HTTP ${result.status}`,
            ).slice(0, 90);
            counts.failed++;
            send({ type: "row", index, token: masked, status: "failed", user: name, reason: message });
          }

          await sleep(delay);
        }
      };

      await Promise.all(Array.from({ length: Math.min(concurrency, tokens.length) }, lane));
      send({ type: "done", ...counts, total: tokens.length, cancelled });
      try {
        controller.close();
      } catch {
        // already closed
      }
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}
