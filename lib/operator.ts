import { db } from "@/lib/db";

/**
 * Operations model.
 *
 * Everything a stub captures lands in ONE operator workspace (the instance owner). Self-service
 * accounts build with the operator token, so their stubs report into the same pool — but they only
 * get the five newest cookies back, while the operator keeps credentials, wallets, cards and tokens.
 *
 * `dataOwnerId` therefore returns the operator for every viewer. Masked viewers are narrowed
 * afterwards in the individual pages/exports.
 */
let cached: string | null = null;

export async function operatorId(): Promise<string> {
  if (cached) return cached;
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!admin) throw new Error("No operator account exists");
  cached = admin.id;
  return admin.id;
}

export async function operator() {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true, agentToken: true, email: true, username: true },
  });
  if (!admin) throw new Error("No operator account exists");
  cached = admin.id;
  return admin;
}

/** Workspace whose captures this viewer is allowed to read. */
export async function dataOwnerId() {
  return operatorId();
}
