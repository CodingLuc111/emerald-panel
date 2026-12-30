"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("role") ?? "");
  let role = "USER";
  if (next === "ADMIN") role = "ADMIN";
  if (next === "COOWNER") role = "COOWNER";
  if (id === admin.id) return;

  // Co-owners see the full archive, so visibility flips with the role.
  await db.user.update({
    where: { id },
    data: { role, ...(role === "USER" ? {} : { visibility: "FULL" }) },
  });
  await audit(admin.id, "admin.role", { targetId: id, role });
  revalidatePath("/admin");
}

export async function setVisibilityAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const visibility = String(formData.get("visibility") ?? "");
  if (!["FULL", "MASKED"].includes(visibility)) return;
  await db.user.update({ where: { id }, data: { visibility } });
  await audit(admin.id, "admin.visibility", { targetId: id, visibility });
  revalidatePath("/admin");
}

export async function forceLogoutAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await db.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } });
  await audit(admin.id, "admin.forceLogout", { targetId: id });
  revalidatePath("/admin");
}

export async function toggleSuspendAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id === admin.id) return;
  const user = await db.user.findUnique({ where: { id }, select: { suspended: true } });
  if (!user) return;
  await db.user.update({
    where: { id },
    data: { suspended: !user.suspended, sessionVersion: { increment: 1 } },
  });
  await audit(admin.id, "admin.suspend", { targetId: id, suspended: !user.suspended });
  revalidatePath("/admin");
}

export async function setNoteAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 200);
  await db.user.update({ where: { id }, data: { note } });
  await audit(admin.id, "admin.note", { targetId: id });
  revalidatePath("/admin");
}

export async function setPlanAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const plan = String(formData.get("plan") ?? "");
  if (!["Free", "Pro", "Lifetime"].includes(plan)) return;
  await db.user.update({ where: { id }, data: { plan } });
  await audit(admin.id, "admin.plan", { targetId: id, plan });
  revalidatePath("/admin");
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id === admin.id) return;
  await db.user.delete({ where: { id } });
  await audit(admin.id, "admin.deleteUser", { targetId: id });
  revalidatePath("/admin");
}
