const API = "https://discord.com/api/v10";

export function clientIdFromToken(token: string) {
  try {
    const first = token.split(".")[0];
    const decoded = Buffer.from(first, "base64").toString("utf8");
    return /^\d{15,25}$/.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export async function discordMe(token: string) {
  const res = await fetch(`${API}/users/@me`, {
    headers: { authorization: `Bot ${token}`, "user-agent": "EmeraldPanel/1.0" },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Discord rejected the token (${res.status})${text ? `: ${text.slice(0, 120)}` : ""}`);
  }
  return (await res.json()) as {
    id: string;
    username: string;
    global_name?: string | null;
    avatar?: string | null;
  };
}

export async function discordGuild(guildId: string, token: string) {
  const res = await fetch(`${API}/guilds/${guildId}`, {
    headers: { authorization: `Bot ${token}`, "user-agent": "EmeraldPanel/1.0" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Guild ${guildId} not reachable (${res.status})`);
  return (await res.json()) as { id: string; name: string; premium_tier?: number };
}

export type DiscordMember = {
  user: { id: string; username: string; global_name?: string | null; avatar?: string | null };
  nick?: string | null;
  joined_at: string;
  premium_since?: string | null;
  avatar_url?: string;
};

export async function discordMembers(guildId: string, token: string) {
  const res = await fetch(`${API}/guilds/${guildId}/members?limit=100`, {
    headers: { authorization: `Bot ${token}`, "user-agent": "EmeraldPanel/1.0" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load members (${res.status})`);
  const data = (await res.json()) as DiscordMember[];
  return data.sort((a, b) => new Date(b.joined_at).getTime() - new Date(a.joined_at).getTime());
}

export async function discordRemoveMember(guildId: string, userId: string, token: string) {
  const res = await fetch(`${API}/guilds/${guildId}/members/${userId}`, {
    method: "DELETE",
    headers: { authorization: `Bot ${token}`, "user-agent": "EmeraldPanel/1.0" },
  });
  if (!res.ok) throw new Error(`Remove failed (${res.status})`);
}

export function avatarUrl(user: { id: string; avatar?: string | null }) {
  if (!user.avatar) return null;
  const ext = user.avatar.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=64`;
}
