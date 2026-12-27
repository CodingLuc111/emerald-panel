"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export type AccountState = { error?: string; ok?: string };

const emailSchema = z.string().email("Enter a valid email address.");

export async function updateIdentityAction(
  _: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const user = await requireUser();
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (username.length < 3 || username.length > 24) return { error: "Username must be 3–24 characters." };
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) return { error: "Username has invalid characters." };
  if (!emailSchema.safeParse(email).success) return { error: "Enter a valid email address." };
  const clash = await db.user.findUnique({ where: { email } });
  if (clash && clash.id !== user.id) return { error: "That email is already in use." };
  await db.user.update({ where: { id: user.id }, data: { username, email } });
  await audit(user.id, "account.identity", { email });
  revalidatePath("/settings/account");
  return { ok: "Profile updated. The new name appears on the next request." };
}

export async function changePasswordAction(
  _: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const user = await requireUser();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    return { error: "Current password is incorrect." };
  }
  if (next.length < 8) return { error: "New password needs at least 8 characters." };
  if (next !== confirm) return { error: "New passwords do not match." };
  const passwordHash = await bcrypt.hash(next, 12);
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  await audit(user.id, "account.password");
  await signOut({ redirectTo: "/login?reason=session-invalidated" });
  return { ok: "Password changed." };
}

export async function invalidateSessionsAction() {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await audit(user.id, "account.sessions.invalidate");
  await signOut({ redirectTo: "/login?reason=session-invalidated" });
}

export async function deleteAccountAction(_: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  const confirmation = String(formData.get("confirmation") ?? "").trim();
  if (confirmation !== user.username) {
    return { error: `Type "${user.username}" exactly to confirm.` };
  }
  await db.user.delete({ where: { id: user.id } });
  await signOut({ redirectTo: "/login" });
  return { ok: "Account deleted." };
}

export async function rotateAgentTokenAction() {
  const user = await requireUser();
  await db.user.update({
    where: { id: user.id },
    data: { agentToken: crypto.randomUUID().replace(/-/g, "") },
  });
  await audit(user.id, "account.agentToken.rotate");
  revalidatePath("/settings/account");
  redirect("/settings/account?rotated=1");
}
