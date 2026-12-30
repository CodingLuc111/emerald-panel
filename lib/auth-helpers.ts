import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { cache } from "react";

export const requireUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user) redirect("/api/session/expire?reason=missing");
  if (user.sessionVersion !== session.user.version) {
    redirect("/api/session/expire?reason=session-invalidated");
  }
  if (session.user.jti) {
    const device = await db.authSession.findUnique({ where: { jti: session.user.jti } });
    if (device?.revokedAt) redirect("/api/session/expire?reason=session-invalidated");
    if (device) {
      void db.authSession
        .update({ where: { id: device.id }, data: { lastUsedAt: new Date() } })
        .catch(() => {});
    }
  }
  return user;
});

export const getOptionalUser = async () => {
  const session = await auth();
  if (!session?.user?.id) return null;
  return db.user.findUnique({ where: { id: session.user.id } });
};

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** Admin or co-owner: sees everything, but destructive actions stay with the admin. */
export async function requireStaff() {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "COOWNER") redirect("/dashboard");
  return user;
}

export function isAdminRole(role: string) {
  return role === "ADMIN";
}

export async function isFirstRun() {
  return (await db.user.count()) === 0;
}
