"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!["USER", "ADMIN"].includes(role)) return;
  if (id === admin.id) return;
  await db.user.update({ where: { id }, data: { role } });
  await audit(admin.id, "admin.role", { targetId: id, role });
  revalidatePath("/admin");
}

export async function forceLogoutAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await db.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } });
  await audit(admin.id, "admin.forceLogout", { targetId: id });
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
