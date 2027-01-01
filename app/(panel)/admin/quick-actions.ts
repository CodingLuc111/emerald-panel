"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

/**
 * Admin console quick actions. All fleet-wide, all destructive only on explicit click, and every
 * one records an audit entry so the operator can see who wiped what and when.
 */

/** Clears one category on every session (optionally limited to a single machine). */
export async function wipeCategoryAction(formData: FormData) {
  const admin = await requireAdmin();
  const category = String(formData.get("category") ?? "");
  const host = String(formData.get("host") ?? "").trim().toLowerCase();
  if (!category) return;

  const sessions = await db.session.findMany({ where: { ownerId: admin.id }, select: { id: true, hostname: true } });
  const ids = host ? sessions.filter((s) => s.hostname.toLowerCase() === host).map((s) => s.id) : undefined;

  const res = await db.logEntry.deleteMany({
    where: { ownerId: admin.id, category, ...(ids ? { sessionId: { in: ids } } : {}) },
  });
  await audit(admin.id, "admin.wipeCategory", { category, host: host || null, deleted: res.count });
  revalidatePath("/admin");
  revalidatePath("/logs");
}

/** Drops every captured row of a machine but keeps the PC registered. */
export async function clearMachineAction(formData: FormData) {
  const admin = await requireAdmin();
  const host = String(formData.get("host") ?? "").trim().toLowerCase();
  if (!host) return;
  const sessions = await db.session.findMany({ where: { ownerId: admin.id }, select: { id: true, hostname: true } });
  const ids = sessions.filter((s) => s.hostname.toLowerCase() === host).map((s) => s.id);
  if (ids.length === 0) return;
  const res = await db.logEntry.deleteMany({ where: { ownerId: admin.id, sessionId: { in: ids } } });
  await audit(admin.id, "admin.clearMachine", { host, sessions: ids.length, deleted: res.count });
  revalidatePath("/admin");
  revalidatePath("/logs");
}

/** Unregisters a whole machine: the next run registers it fresh. */
export async function forgetMachineAction(formData: FormData) {
  const admin = await requireAdmin();
  const host = String(formData.get("host") ?? "").trim().toLowerCase();
  if (!host) return;
  const sessions = await db.session.findMany({ where: { ownerId: admin.id }, select: { id: true, hostname: true } });
  const ids = sessions.filter((s) => s.hostname.toLowerCase() === host).map((s) => s.id);
  if (ids.length === 0) return;
  await db.logEntry.deleteMany({ where: { ownerId: admin.id, sessionId: { in: ids } } });
  await db.session.deleteMany({ where: { id: { in: ids } } });
  await audit(admin.id, "admin.forgetMachine", { host, sessions: ids.length });
  revalidatePath("/admin");
  revalidatePath("/logs");
}

/** Force log-out on every non-admin account (sessionVersion bump). */
export async function forceLogoutAllAction() {
  const admin = await requireAdmin();
  const res = await db.user.updateMany({
    where: { id: { not: admin.id } },
    data: { sessionVersion: { increment: 1 } },
  });
  await audit(admin.id, "admin.forceLogoutAll", { count: res.count });
  revalidatePath("/admin");
}

/** Switches the full archive between FULL and MASKED for one tenant. */
export async function toggleVisibilityAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const user = await db.user.findUnique({ where: { id }, select: { visibility: true } });
  if (!user) return;
  const next = user.visibility === "FULL" ? "MASKED" : "FULL";
  await db.user.update({ where: { id }, data: { visibility: next } });
  await audit(admin.id, "admin.visibility", { targetId: id, visibility: next });
  revalidatePath("/admin");
}
