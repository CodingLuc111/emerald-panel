import { db } from "@/lib/db";

export async function agentFromRequest(req: Request) {
  const auth = req.headers.get("authorization");
  const token = auth?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const user = await db.user.findUnique({ where: { agentToken: token } });
  return user;
}

export async function agentTokenFromUrl(url: URL) {
  const token = url.searchParams.get("token");
  if (!token) return null;
  return db.user.findUnique({ where: { agentToken: token } });
}

export function versionTuple(version: string | null | undefined) {
  return (version ?? "0.0.0")
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0)
    .slice(0, 4);
}
