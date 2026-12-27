"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

/** Self-service upgrade request: writes a support message + audit entry, admin approves. */
export async function requestUpgradeAction() {
  const user = await requireUser();
  await db.supportMessage.create({
    data: {
      ownerId: user.id,
      role: "user",
      body: "Upgrade request: please switch my account to operator visibility (full logs, wallets, Discord tokens, remote control).",
    },
  });
  await db.auditLog.create({
    data: { ownerId: user.id, action: "account.upgradeRequest" },
  });
  revalidatePath("/settings/account");
  revalidatePath("/support");
  return { ok: true };
}
