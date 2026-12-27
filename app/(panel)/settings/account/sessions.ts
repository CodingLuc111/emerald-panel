"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth, signOut } from "@/auth";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export async function revokeSessionAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const device = await db.authSession.findFirst({ where: { id, userId: user.id } });
  if (!device) return;
  await db.authSession.update({ where: { id: device.id }, data: { revokedAt: new Date() } });
  await audit(user.id, "account.session.revoke", { sessionId: device.id });
  revalidatePath("/settings/account");
}

export async function revokeAllSessionsAction() {
  const user = await requireUser();
  const session = await auth();
  await db.authSession.updateMany({
    where: { userId: user.id, revokedAt: null, ...(session?.user.jti ? { jti: { not: session.user.jti } } : {}) },
    data: { revokedAt: new Date() },
  });
  await audit(user.id, "account.sessions.revokeAll");
  revalidatePath("/settings/account");
}

/** Nuke every session including the current one and force a fresh login. */
export async function logoutEverywhereAction() {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await db.authSession.updateMany({ where: { userId: user.id }, data: { revokedAt: new Date() } });
  await audit(user.id, "account.sessions.nuke");
  await signOut({ redirectTo: "/login?reason=session-invalidated" });
}

/** Log out only this browser. */
export async function endThisSessionAction() {
  const session = await auth();
  const user = await requireUser();
  if (session?.user.jti) {
    await db.authSession.updateMany({
      where: { userId: user.id, jti: session.user.jti },
      data: { revokedAt: new Date() },
    });
  }
  await signOut({ redirectTo: "/login" });
}

export async function refreshDeviceGeo(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const device = await db.authSession.findFirst({ where: { id, userId: user.id } });
  if (!device) return;
  const { lookupGeo } = await import("@/lib/audit");
  const geo = await lookupGeo(device.ip);
  await db.authSession.update({ where: { id: device.id }, data: { geo } });
  revalidatePath("/settings/account");
  if (false) redirect("/settings/account");
}

export async function recordCurrentIpAction() {
  // called after sign-in from the account page to backfill ip/ua on the current jti
  const session = await auth();
  if (!session?.user.jti) return;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  await db.authSession
    .update({
      where: { jti: session.user.jti },
      data: { ip, userAgent: h.get("user-agent") ?? null },
    })
    .catch(() => {});
}
