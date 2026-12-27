import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function apiUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.sessionVersion !== session.user.version) return null;
  return user;
}

export function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, init);
}

export function unauthorized() {
  return json({ error: "Unauthorized" }, { status: 401 });
}
